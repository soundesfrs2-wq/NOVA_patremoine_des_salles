const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { put } = require('@vercel/blob');

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(__dirname, '.env'));

let Pool = null;
try {
  ({ Pool } = require('pg'));
} catch (_) {
  Pool = null;
}

const app = express();
app.use(express.json());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

const dataDir = path.join(__dirname, 'data');
const storePath = path.join(dataDir, 'store.json');
const rootLegacyStorePath = path.join(__dirname, 'store.json');
const uploadDir = path.join(__dirname, 'uploads');
const IS_VERCEL = process.env.VERCEL === '1';

if (!IS_VERCEL) {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = IS_VERCEL
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_, __, cb) => cb(null, uploadDir),
      filename: (_, file, cb) => {
        const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(file.originalname)}`;
        cb(null, safeName);
      },
    });
const upload = multer({
  storage,
  limits: { fileSize: IS_VERCEL ? 512 * 1024 : 5 * 1024 * 1024, files: 5 },
});
if (!IS_VERCEL) app.use('/uploads', express.static(uploadDir));

const USE_PG = Boolean(process.env.DATABASE_URL && Pool);
if (IS_VERCEL && !USE_PG) {
  app.use('/api', (_req, res) =>
    res.status(503).json({ error: 'Set DATABASE_URL to a persistent PostgreSQL database in Vercel.' })
  );
}
const isLocalPg =
  USE_PG &&
  (process.env.DATABASE_URL.includes('localhost') || process.env.DATABASE_URL.includes('127.0.0.1'));
const pgPool = USE_PG
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: isLocalPg ? false : { rejectUnauthorized: false },
      max: 1,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 5000,
    })
  : null;

let clockOffsetMs = 0;
function getNow() {
  return new Date(Date.now() + clockOffsetMs);
}
function getNowIso() {
  return getNow().toISOString();
}

function normalizeUrgency(raw) {
  const val = String(raw || 'NORMAL').toUpperCase();
  if (val === 'URGENT' || val === 'CRITIQUE') return 'URGENT';
  if (val === 'IMPORTANT' || val === 'ELEVEE') return 'IMPORTANT';
  return 'NORMAL';
}

function getDueHoursByUrgency(urgency) {
  const norm = normalizeUrgency(urgency);
  if (norm === 'URGENT') return 24;
  if (norm === 'IMPORTANT') return 72;
  return 24 * 7; // 168h = 7 jours
}

function getInitialStore() {
  const baseTime = Date.now();
  return {
    salles: [
      {
        id: '11111111-1111-4111-8111-111111111101',
        code: 'R13-B1-01',
        nom: 'Salle R13-B1-01 (TD_TP)',
        statut: 'DISPONIBLE',
        entite_rattachement: 'Département Informatique',
        unite_nom: 'Bâtiment A - Pédagogie',
      },
      {
        id: '11111111-1111-4111-8111-111111111102',
        code: 'R13-B1-07',
        nom: 'Salle R13-B1-07 (LABO)',
        statut: 'DISPONIBLE',
        entite_rattachement: 'Département Informatique',
        unite_nom: 'Bâtiment B - Laboratoires',
      },
    ],
    reservations: [
      {
        id: '22222222-2222-4222-8222-222222222201',
        salle_id: '11111111-1111-4111-8111-111111111101',
        demandeur_id: '33333333-3333-4333-8333-333333333301',
        debut: new Date(baseTime + 2 * 3600 * 1000).toISOString(),
        fin: new Date(baseTime + 3.5 * 3600 * 1000).toISOString(),
        motif: 'Séance TP Réseaux',
        type_usage: 'COURS_REGULIERS',
        source: 'R2',
        appel_ouvert: false,
        utilisee: null,
        statut: 'CONFIRMEE',
        effectif: 30,
      },
    ],
    tickets: [],
    notifications: [],
    journal: [],
  };
}

function loadStoreFromDisk() {
  if (!fs.existsSync(storePath)) {
    let initial = getInitialStore();
    if (fs.existsSync(rootLegacyStorePath)) {
      try {
        const legacy = JSON.parse(fs.readFileSync(rootLegacyStorePath, 'utf8'));
        initial = { ...initial, ...legacy };
      } catch (_) {}
    }
    if (!IS_VERCEL) fs.writeFileSync(storePath, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8'));
  return {
    salles: parsed.salles || [],
    reservations: parsed.reservations || [],
    tickets: parsed.tickets || [],
    notifications: parsed.notifications || [],
    journal: parsed.journal || [],
  };
}

function saveStoreToDisk(store) {
  fs.writeFileSync(storePath, JSON.stringify(store, null, 2), 'utf8');
}

let pgInitPromise = null;

async function initPgIfNeeded() {
  if (!USE_PG) return;
  if (!pgInitPromise) {
    pgInitPromise = (async () => {
      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS app_state (
          id TEXT PRIMARY KEY,
          payload JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      const res = await pgPool.query('SELECT payload FROM app_state WHERE id = $1', ['r13_maint_cal']);
      if (res.rowCount === 0) {
        const seed = loadStoreFromDisk();
        await pgPool.query('INSERT INTO app_state (id, payload) VALUES ($1, $2::jsonb)', [
          'r13_maint_cal',
          JSON.stringify(seed),
        ]);
      }
    })().catch((err) => {
      pgInitPromise = null;
      throw err;
    });
  }
  return pgInitPromise;
}

async function readStore() {
  if (USE_PG) {
    await initPgIfNeeded();
    const res = await pgPool.query('SELECT payload FROM app_state WHERE id = $1', ['r13_maint_cal']);
    return res.rows[0].payload;
  }
  return loadStoreFromDisk();
}

async function writeStore(store) {
  if (USE_PG) {
    await initPgIfNeeded();
    await pgPool.query(
      'UPDATE app_state SET payload = $2::jsonb, updated_at = NOW() WHERE id = $1',
      ['r13_maint_cal', JSON.stringify(store)]
    );
  } else if (!IS_VERCEL) {
    saveStoreToDisk(store);
  } else {
    throw new Error('Persistent PostgreSQL storage is required on Vercel.');
  }
}

const sseClients = new Set();

function broadcastCalendarEvent(eventType, payload) {
  const message = `event: ${eventType}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    if (!client.writableEnded) client.write(message);
  }
}

const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function logJournal(store, { action, auteur = 'SYSTEM', objet, avant = null, apres = null, motif = '' }) {
  store.journal.unshift({
    id: crypto.randomUUID(),
    action,
    auteur,
    objet,
    avant,
    apres,
    motif,
    horodatage: getNowIso(),
  });
}

function addNotification(store, { userId = null, profil = null, typeNotif, titre, contenu, meta = {} }) {
  const notif = {
    id: crypto.randomUUID(),
    utilisateur_id: userId,
    profil,
    type_notif: typeNotif,
    titre,
    contenu,
    meta,
    lu: false,
    created_at: getNowIso(),
  };
  store.notifications.unshift(notif);
  console.log(`[MOCK EMAIL] -> User ${userId || profil || 'ALL'} | ${titre}: ${contenu}`);
  return notif;
}

function evaluateEscalationsAndRecurrence(store) {
  const nowMs = getNow().getTime();
  let changed = false;

  for (const ticket of store.tickets) {
    if (ticket.statut === 'CLOS' || !ticket.due_at) continue;
    const createdMs = new Date(ticket.created_at).getTime();
    const dueMs = new Date(ticket.due_at).getTime();
    const durationMs = Math.max(dueMs - createdMs, 3600 * 1000);
    const doubleDueMs = dueMs + durationMs;

    if (nowMs >= doubleDueMs && (ticket.escalation_level || 0) < 2) {
      ticket.escalation_level = 2;
      ticket.escalated_at_2 = getNowIso();
      ticket.updated_at = getNowIso();
      changed = true;

      addNotification(store, {
        profil: 'N2_SG_FACULTE',
        typeNotif: 'ESCALATION_LEVEL_2',
        titre: `Escalade niveau 2 (Délai doublé) — Ticket ${ticket.numero}`,
        contenu: `Le ticket ${ticket.numero} a dépassé le double du délai prévu.`,
        meta: { ticketId: ticket.id, numero: ticket.numero, niveau: 2 },
      });
      logJournal(store, {
        action: 'ESCALATION_2',
        objet: `ticket:${ticket.numero}`,
        apres: { niveau: 2 },
        motif: 'Délai doublé dépassé (RG-13)',
      });
    } else if (nowMs >= dueMs && (ticket.escalation_level || 0) < 1) {
      ticket.escalation_level = 1;
      ticket.escalated_at_1 = getNowIso();
      ticket.updated_at = getNowIso();
      changed = true;

      addNotification(store, {
        profil: 'RESPONSABLE_MAINTENANCE',
        typeNotif: 'ESCALATION_LEVEL_1',
        titre: `Escalade niveau 1 (Délai dépassé) — Ticket ${ticket.numero}`,
        contenu: `Le ticket ${ticket.numero} a dépassé son échéance (${ticket.due_at}).`,
        meta: { ticketId: ticket.id, numero: ticket.numero, niveau: 1 },
      });
      logJournal(store, {
        action: 'ESCALATION_1',
        objet: `ticket:${ticket.numero}`,
        apres: { niveau: 1 },
        motif: 'Délai d’intervention dépassé (RG-13)',
      });
    }
  }

  return changed;
}

function getRoomMaintenanceSummary(store, salleId) {
  const nowMs = getNow().getTime();
  const thirtyDaysMs = 30 * 24 * 3600 * 1000;
  const roomTickets = store.tickets.filter((t) => t.salle_id === salleId);
  const last30DaysTickets = roomTickets.filter(
    (t) => nowMs - new Date(t.created_at).getTime() <= thirtyDaysMs
  );
  const coutCumule = roomTickets.reduce((sum, t) => sum + Number(t.cout_final ?? t.devis ?? 0), 0);

  return {
    total_tickets: roomTickets.length,
    tickets_30j: last30DaysTickets.length,
    panne_recurrente: last30DaysTickets.length >= 3,
    cout_cumule: coutCumule,
    historique: roomTickets,
  };
}

app.get('/api/v1/health', asyncHandler(async (req, res) => {
  res.json({
    ok: true,
    storage: USE_PG ? 'postgresql' : 'json_store',
    virtualClock: getNowIso(),
    clockOffsetMs,
  });
}));

app.post('/api/v1/clock/advance', asyncHandler(async (req, res) => {
  const { hours = 0, minutes = 0, reset = false } = req.body || {};
  if (reset) {
    clockOffsetMs = 0;
  } else {
    clockOffsetMs += (Number(hours) * 3600 + Number(minutes) * 60) * 1000;
  }

  const store = await readStore();
  evaluateEscalationsAndRecurrence(store);
  await writeStore(store);

  res.json({
    ok: true,
    virtualClock: getNowIso(),
    clockOffsetMs,
  });
}));

app.get('/api/v1/salles', asyncHandler(async (req, res) => {
  const store = await readStore();
  if (evaluateEscalationsAndRecurrence(store)) {
    await writeStore(store);
  }
  const salles = store.salles.map((s) => ({
    ...s,
    maintenance_summary: getRoomMaintenanceSummary(store, s.id),
  }));
  res.json({ salles });
}));

app.get('/api/v1/calendar/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  sseClients.add(res);
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, at: getNowIso() })}\n\n`);

  req.on('close', () => {
    sseClients.delete(res);
  });
});

app.post('/api/v1/calendar/broadcast', asyncHandler(async (req, res) => {
  const store = await readStore();
  const { event = 'CALENDAR_UPDATED', data = {}, reservation } = req.body || {};

  if (reservation && reservation.salle_id) {
    const newRes = {
      id: reservation.id || crypto.randomUUID(),
      salle_id: reservation.salle_id,
      demandeur_id: reservation.demandeur_id || null,
      debut: reservation.debut,
      fin: reservation.fin,
      motif: reservation.motif || 'Réservation externe',
      type_usage: reservation.type_usage || 'REUNIONS',
      source: reservation.source || 'UI',
      appel_ouvert: Boolean(reservation.appel_ouvert),
      utilisee: reservation.utilisee ?? null,
      statut: reservation.statut || 'CONFIRMEE',
      effectif: reservation.effectif || 20,
    };
    store.reservations.push(newRes);
    logJournal(store, {
      action: 'RESERVATION_SYNCED',
      auteur: reservation.demandeur_id || 'API',
      objet: `reservation:${newRes.id}`,
      apres: newRes,
      motif: 'Synchronisation calendrier',
    });
    await writeStore(store);
  }

  broadcastCalendarEvent(event, { ...data, reservation, timestamp: getNowIso() });
  res.json({ broadcasted: true });
}));

app.get('/api/v1/calendar', asyncHandler(async (req, res) => {
  const store = await readStore();
  const { salleId, entite, typeUsage, statut } = req.query;

  const items = store.reservations
    .filter((r) => (statut ? r.statut === statut : ['CONFIRMEE', 'DEMANDEE'].includes(r.statut)))
    .map((r) => {
      const salle = store.salles.find((s) => s.id === r.salle_id) || {};
      const estUtilisee = r.source === 'R2' ? Boolean(r.appel_ouvert) : r.utilisee === true;
      return {
        ...r,
        est_utilisee: estUtilisee,
        code_salle: salle.code || 'SALLE',
        nom_salle: salle.nom || 'Salle',
        statut_salle: salle.statut || 'DISPONIBLE',
        entite_rattachement: salle.entite_rattachement || '',
        unite_nom: salle.unite_nom || '',
      };
    })
    .filter((item) => {
      if (salleId && item.salle_id !== salleId) return false;
      if (entite && item.entite_rattachement !== entite) return false;
      if (typeUsage && item.type_usage !== typeUsage) return false;
      return true;
    });

  res.json({ items });
}));

app.post('/api/v1/reservations/:id/usage', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { utilisee, appelOuvert, auteur = null } = req.body || {};
  const store = await readStore();
  const booking = store.reservations.find((r) => r.id === id);
  if (!booking) {
    return res.status(404).json({ error: 'Réservation introuvable' });
  }

  const avant = { appel_ouvert: booking.appel_ouvert, utilisee: booking.utilisee };
  if (typeof appelOuvert === 'boolean') booking.appel_ouvert = appelOuvert;
  if (typeof utilisee === 'boolean') booking.utilisee = utilisee;

  logJournal(store, {
    action: 'USAGE_DECLARED',
    auteur: auteur || booking.demandeur_id || 'USER',
    objet: `reservation:${booking.id}`,
    avant,
    apres: { appel_ouvert: booking.appel_ouvert, utilisee: booking.utilisee },
    motif: 'Déclaration occupation réelle (RG-11)',
  });

  await writeStore(store);
  res.json({ reservation: booking });
}));

app.get('/api/v1/occupancy/stats', asyncHandler(async (req, res) => {
  const store = await readStore();
  const { salleId } = req.query;

  const targetSalles = salleId
    ? store.salles.filter((s) => s.id === salleId)
    : store.salles;

  const stats = targetSalles.map((salle) => {
    const bookings = store.reservations.filter(
      (r) => r.salle_id === salle.id && r.statut === 'CONFIRMEE'
    );
    const totalReservations = bookings.length;
    const usedCount = bookings.filter((r) =>
      r.source === 'R2' ? Boolean(r.appel_ouvert) : r.utilisee === true
    ).length;

    const bookedHours = bookings.reduce((acc, r) => {
      const h = (new Date(r.fin).getTime() - new Date(r.debut).getTime()) / (3600 * 1000);
      return acc + Math.max(0, h);
    }, 0);

    const usedHours = bookings
      .filter((r) => (r.source === 'R2' ? Boolean(r.appel_ouvert) : r.utilisee === true))
      .reduce((acc, r) => {
        const h = (new Date(r.fin).getTime() - new Date(r.debut).getTime()) / (3600 * 1000);
        return acc + Math.max(0, h);
      }, 0);

    const tauxReservePct =
      totalReservations > 0 ? Number(((usedCount / totalReservations) * 100).toFixed(1)) : 0;
    const tauxReelPct =
      bookedHours > 0 ? Number(((usedHours / bookedHours) * 100).toFixed(1)) : 0;

    return {
      salle_id: salle.id,
      code_salle: salle.code,
      nom_salle: salle.nom,
      total_reservations: totalReservations,
      seances_utilisees: usedCount,
      heures_reservees: Number(bookedHours.toFixed(2)),
      heures_utilisees: Number(usedHours.toFixed(2)),
      taux_occupation_reservee_pct: tauxReservePct,
      taux_occupation_reelle_pct: tauxReelPct,
      sous_utilisee: tauxReelPct < 40,
    };
  });

  res.json({ stats });
}));

app.get('/api/v1/maintenance/tickets', asyncHandler(async (req, res) => {
  const store = await readStore();
  if (evaluateEscalationsAndRecurrence(store)) {
    await writeStore(store);
  }
  const tickets = store.tickets.map((t) => {
    const salle = store.salles.find((s) => s.id === t.salle_id) || {};
    return {
      ...t,
      code_salle: salle.code || 'SALLE',
      nom_salle: salle.nom || 'Salle',
    };
  });
  res.json({ tickets });
}));

app.post('/api/v1/maintenance/tickets', upload.array('photos', 5), asyncHandler(async (req, res) => {
  const { salleId, declarantId = null, description, urgence = 'NORMAL' } = req.body;
  if (!salleId || !description) {
    return res.status(400).json({ error: 'salleId et description sont obligatoires' });
  }

  const store = await readStore();
  const normalizedUrgency = normalizeUrgency(urgence);
  const dueHours = getDueHoursByUrgency(normalizedUrgency);
  const nowDate = getNow();
  const nowIso = nowDate.toISOString();
  const dueIso = new Date(nowDate.getTime() + dueHours * 3600 * 1000).toISOString();

  const uploadedFiles = req.files || [];
  if (IS_VERCEL && uploadedFiles.length && !process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: 'Set BLOB_READ_WRITE_TOKEN to enable ticket photo uploads.' });
  }
  const photos = await Promise.all(
    uploadedFiles.map(async (file) => {
      if (IS_VERCEL) {
        const blob = await put(
          `tickets/${crypto.randomUUID()}${path.extname(file.originalname)}`,
          file.buffer,
          { access: 'public', contentType: file.mimetype }
        );
        return blob.url;
      }
      return `/uploads/${file.filename}`;
    })
  );
  const numero = `TCK-${nowDate.getFullYear()}-${String(nowDate.getTime()).slice(-5)}`;

  const ticket = {
    id: crypto.randomUUID(),
    numero,
    salle_id: salleId,
    declarant_id: declarantId,
    description,
    photos,
    urgence: normalizedUrgency,
    due_at: dueIso,
    escalation_level: 0,
    statut: 'OUVERT',
    avancement_pct: 0,
    prestataire: null,
    date_intervention: null,
    devis: null,
    cout_final: null,
    created_at: nowIso,
    updated_at: nowIso,
  };

  store.tickets.unshift(ticket);
  logJournal(store, {
    action: 'TICKET_CREATED',
    auteur: declarantId || 'USER',
    objet: `ticket:${ticket.numero}`,
    apres: ticket,
    motif: `Déclaration panne (${normalizedUrgency}, échéance ${dueHours}h)`,
  });

  addNotification(store, {
    userId: declarantId,
    typeNotif: 'TICKET_CREATED',
    titre: `Accusé de réception — Ticket ${numero}`,
    contenu: `Votre déclaration (${normalizedUrgency}) est enregistrée. Échéance : ${dueIso}.`,
    meta: { ticketId: ticket.id, numero, dueAt: dueIso },
  });

  const roomSummary = getRoomMaintenanceSummary(store, salleId);
  let recurrentAlertTriggered = false;
  if (roomSummary.tickets_30j >= 3) {
    recurrentAlertTriggered = true;
    addNotification(store, {
      profil: 'RESPONSABLE_MAINTENANCE',
      typeNotif: 'RECURRENT_BREAKDOWN',
      titre: `Alerte panne récurrente — ${roomSummary.historique[0]?.code_salle || salleId}`,
      contenu: `${roomSummary.tickets_30j} pannes enregistrées en 30 jours sur ce local.`,
      meta: { salleId, tickets30j: roomSummary.tickets_30j },
    });
    addNotification(store, {
      profil: 'N2_SG_FACULTE',
      typeNotif: 'RECURRENT_BREAKDOWN',
      titre: `Alerte panne récurrente (N2)`,
      contenu: `${roomSummary.tickets_30j} pannes enregistrées en 30 jours sur le local ${salleId}.`,
      meta: { salleId, tickets30j: roomSummary.tickets_30j },
    });
    logJournal(store, {
      action: 'RECURRENT_BREAKDOWN_ALERT',
      objet: `salle:${salleId}`,
      apres: { tickets_30j: roomSummary.tickets_30j },
      motif: '3 pannes en 30 jours (RG-13)',
    });
  }

  await writeStore(store);
  broadcastCalendarEvent('TICKET_CREATED', { ticket, recurrentAlertTriggered });

  res.status(201).json({
    ticket,
    recurrentAlertTriggered,
    tickets30j: roomSummary.tickets_30j,
    timeline: [
      { etape: 'Déclaration enregistrée', etat: 'FAIT', date: ticket.created_at },
      { etape: 'Qualification & planification (A3)', etat: 'EN_COURS', date: null },
      { etape: 'Intervention & réception', etat: 'A_VENIR', date: null },
      { etape: 'Clôture & remise en service', etat: 'A_VENIR', date: null },
    ],
  });
}));

app.patch('/api/v1/maintenance/tickets/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    statut,
    avancementPct,
    prestataire,
    dateIntervention,
    devis,
    coutFinal,
    mettreSalleEnMaintenance = false,
    motif = 'Mise à jour ticket',
  } = req.body;

  const store = await readStore();
  const ticket = store.tickets.find((t) => t.id === id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket introuvable' });
  }

  const avant = { ...ticket };
  const nextStatut = statut || ticket.statut;
  const nextAvancement =
    typeof avancementPct === 'number'
      ? avancementPct
      : nextStatut === 'RECEPTIONNE' || nextStatut === 'CLOS'
      ? 100
      : nextStatut === 'PLANIFIE'
      ? Math.max(ticket.avancement_pct, 20)
      : ticket.avancement_pct;

  ticket.statut = nextStatut;
  ticket.avancement_pct = nextAvancement;
  if (prestataire !== undefined) ticket.prestataire = prestataire;
  if (dateIntervention !== undefined) ticket.date_intervention = dateIntervention;
  if (devis !== undefined) ticket.devis = devis;
  if (coutFinal !== undefined) ticket.cout_final = coutFinal;
  ticket.updated_at = getNowIso();

  const salle = store.salles.find((s) => s.id === ticket.salle_id);
  let impactedReservations = [];
  const nowMs = getNow().getTime();

  if (mettreSalleEnMaintenance && nextStatut !== 'CLOS') {
    if (salle) salle.statut = 'MAINTENANCE';
    impactedReservations = store.reservations.filter(
      (r) =>
        r.salle_id === ticket.salle_id &&
        ['CONFIRMEE', 'DEMANDEE'].includes(r.statut) &&
        new Date(r.fin).getTime() >= nowMs
    );

    for (const booking of impactedReservations) {
      addNotification(store, {
        userId: booking.demandeur_id,
        typeNotif: 'ROOM_MAINTENANCE_ALERT',
        titre: `Salle indisponible — Ticket ${ticket.numero}`,
        contenu: `Votre réservation (${booking.motif}) est impactée par une maintenance.`,
        meta: { reservationId: booking.id, salleId: ticket.salle_id, ticketId: ticket.id },
      });
    }
  }

  if (nextStatut === 'CLOS' && salle) {
    salle.statut = 'DISPONIBLE';
  }

  logJournal(store, {
    action: 'TICKET_UPDATED',
    auteur: prestataire || 'A3_MAINTENANCE',
    objet: `ticket:${ticket.numero}`,
    avant,
    apres: ticket,
    motif,
  });

  addNotification(store, {
    userId: ticket.declarant_id,
    typeNotif: 'TICKET_UPDATED',
    titre: `Mise à jour Ticket ${ticket.numero} (${nextStatut})`,
    contenu: `Statut: ${nextStatut} | Avancement: ${nextAvancement}%.`,
    meta: { ticketId: ticket.id, statut: nextStatut, avancementPct: nextAvancement },
  });

  await writeStore(store);
  broadcastCalendarEvent('MAINTENANCE_UPDATED', {
    ticket,
    salleId: ticket.salle_id,
    impactedReservationsCount: impactedReservations.length,
  });

  res.json({
    ticket,
    impactedReservations,
    alternativesHint:
      impactedReservations.length > 0
        ? 'Des créneaux alternatifs peuvent être proposés via le moteur de réservation.'
        : 'Aucune réservation impactée.',
  });
}));

app.get('/api/v1/notifications', asyncHandler(async (req, res) => {
  const store = await readStore();
  if (evaluateEscalationsAndRecurrence(store)) {
    await writeStore(store);
  }
  const { userId, profil } = req.query;
  const list = store.notifications.filter((n) => {
    if (userId && profil) {
      return n.utilisateur_id === userId || n.profil === profil || (!n.utilisateur_id && !n.profil);
    }
    if (userId) return n.utilisateur_id === userId || (!n.utilisateur_id && !n.profil);
    if (profil) return n.profil === profil || (!n.utilisateur_id && !n.profil);
    return true;
  });
  res.json({ notifications: list.slice(0, 50) });
}));

app.get('/api/v1/journal', asyncHandler(async (req, res) => {
  const store = await readStore();
  res.json({ journal: store.journal.slice(0, 100) });
}));

const PORT = process.env.PORT || 4004;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Module Maintenance & Calendar listening on http://localhost:${PORT}`);
  });
}

app.use((err, _req, res, next) => {
  if (res.headersSent) return next(err);
  console.error('API request failed:', err);
  if (err instanceof multer.MulterError) {
    return res.status(err.code === 'LIMIT_FILE_SIZE' || err.code === 'LIMIT_FILE_COUNT' ? 413 : 400)
      .json({ error: err.message });
  }
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;

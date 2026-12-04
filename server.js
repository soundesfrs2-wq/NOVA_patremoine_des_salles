const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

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
const uploadDir = path.join(__dirname, 'uploads');

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadDir),
  filename: (_, file, cb) => {
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(file.originalname)}`;
    cb(null, safeName);
  },
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });
app.use('/uploads', express.static(uploadDir));

function getInitialStore() {
  const now = Date.now();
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
        statut: 'MAINTENANCE',
        entite_rattachement: 'Département Informatique',
        unite_nom: 'Bâtiment B - Laboratoires',
      },
    ],
    reservations: [
      {
        id: '22222222-2222-4222-8222-222222222201',
        salle_id: '11111111-1111-4111-8111-111111111101',
        demandeur_id: '33333333-3333-4333-8333-333333333301',
        debut: new Date(now + 2 * 3600 * 1000).toISOString(),
        fin: new Date(now + 3.5 * 3600 * 1000).toISOString(),
        motif: 'Séance TP Réseaux',
        type_usage: 'COURS_REGULIERS',
        statut: 'CONFIRMEE',
        effectif: 30,
      },
    ],
    tickets: [],
    notifications: [],
  };
}

function loadStore() {
  if (!fs.existsSync(storePath)) {
    const initial = getInitialStore();
    fs.writeFileSync(storePath, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  return JSON.parse(fs.readFileSync(storePath, 'utf8'));
}

function saveStore(store) {
  fs.writeFileSync(storePath, JSON.stringify(store, null, 2), 'utf8');
}

const sseClients = new Set();

function broadcastCalendarEvent(eventType, payload) {
  const message = `event: ${eventType}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    client.write(message);
  }
}

function addNotification(store, { userId = null, typeNotif, titre, contenu, meta = {} }) {
  const notif = {
    id: crypto.randomUUID(),
    utilisateur_id: userId,
    type_notif: typeNotif,
    titre,
    contenu,
    meta,
    lu: false,
    created_at: new Date().toISOString(),
  };
  store.notifications.unshift(notif);
  console.log(`[MOCK EMAIL] -> User ${userId || 'ALL'} | ${titre}: ${contenu}`);
  return notif;
}

app.get('/api/v1/salles', (req, res) => {
  const store = loadStore();
  res.json({ salles: store.salles });
});

app.get('/api/v1/calendar/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  sseClients.add(res);
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, at: new Date().toISOString() })}\n\n`);

  req.on('close', () => {
    sseClients.delete(res);
  });
});

app.post('/api/v1/calendar/broadcast', (req, res) => {
  const store = loadStore();
  const { event = 'CALENDAR_UPDATED', data = {}, reservation } = req.body || {};

  if (reservation && reservation.salle_id) {
    store.reservations.push({
      id: reservation.id || crypto.randomUUID(),
      salle_id: reservation.salle_id,
      demandeur_id: reservation.demandeur_id || null,
      debut: reservation.debut,
      fin: reservation.fin,
      motif: reservation.motif || 'Réservation externe',
      type_usage: reservation.type_usage || 'REUNIONS',
      statut: reservation.statut || 'CONFIRMEE',
      effectif: reservation.effectif || 20,
    });
    saveStore(store);
  }

  broadcastCalendarEvent(event, { ...data, reservation, timestamp: new Date().toISOString() });
  res.json({ broadcasted: true });
});

app.get('/api/v1/calendar', (req, res) => {
  const store = loadStore();
  const { salleId, entite } = req.query;

  const items = store.reservations
    .filter((r) => ['CONFIRMEE', 'DEMANDEE'].includes(r.statut))
    .map((r) => {
      const salle = store.salles.find((s) => s.id === r.salle_id) || {};
      return {
        ...r,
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
      return true;
    });

  res.json({ items });
});

app.get('/api/v1/maintenance/tickets', (req, res) => {
  const store = loadStore();
  const tickets = store.tickets.map((t) => {
    const salle = store.salles.find((s) => s.id === t.salle_id) || {};
    return {
      ...t,
      code_salle: salle.code || 'SALLE',
      nom_salle: salle.nom || 'Salle',
    };
  });
  res.json({ tickets });
});

app.post('/api/v1/maintenance/tickets', upload.array('photos', 5), (req, res) => {
  const { salleId, declarantId = null, description, urgence = 'MOYENNE' } = req.body;
  if (!salleId || !description) {
    return res.status(400).json({ error: 'salleId et description sont obligatoires' });
  }

  const store = loadStore();
  const photos = (req.files || []).map((f) => `/uploads/${f.filename}`);
  const numero = `TCK-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
  const nowIso = new Date().toISOString();

  const ticket = {
    id: crypto.randomUUID(),
    numero,
    salle_id: salleId,
    declarant_id: declarantId,
    description,
    photos,
    urgence,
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
  addNotification(store, {
    userId: declarantId,
    typeNotif: 'TICKET_CREATED',
    titre: `Accusé de réception — Ticket ${numero}`,
    contenu: `Votre déclaration (${urgence}) a bien été enregistrée.`,
    meta: { ticketId: ticket.id, numero },
  });
  saveStore(store);

  broadcastCalendarEvent('TICKET_CREATED', { ticket });

  res.status(201).json({
    ticket,
    timeline: [
      { etape: 'Déclaration enregistrée', etat: 'FAIT', date: ticket.created_at },
      { etape: 'Qualification & planification (A3)', etat: 'EN_COURS', date: null },
      { etape: 'Intervention & réception', etat: 'A_VENIR', date: null },
      { etape: 'Clôture & remise en service', etat: 'A_VENIR', date: null },
    ],
  });
});

app.patch('/api/v1/maintenance/tickets/:id', (req, res) => {
  const { id } = req.params;
  const {
    statut,
    avancementPct,
    prestataire,
    dateIntervention,
    devis,
    coutFinal,
    mettreSalleEnMaintenance = false,
  } = req.body;

  const store = loadStore();
  const ticket = store.tickets.find((t) => t.id === id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket introuvable' });
  }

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
  ticket.updated_at = new Date().toISOString();

  const salle = store.salles.find((s) => s.id === ticket.salle_id);
  let impactedReservations = [];

  if (mettreSalleEnMaintenance && nextStatut !== 'CLOS') {
    if (salle) salle.statut = 'MAINTENANCE';
    impactedReservations = store.reservations.filter(
      (r) =>
        r.salle_id === ticket.salle_id &&
        ['CONFIRMEE', 'DEMANDEE'].includes(r.statut) &&
        new Date(r.fin).getTime() >= Date.now()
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

  addNotification(store, {
    userId: ticket.declarant_id,
    typeNotif: 'TICKET_UPDATED',
    titre: `Mise à jour Ticket ${ticket.numero} (${nextStatut})`,
    contenu: `Statut: ${nextStatut} | Avancement: ${nextAvancement}%.`,
    meta: { ticketId: ticket.id, statut: nextStatut, avancementPct: nextAvancement },
  });

  saveStore(store);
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
});

app.get('/api/v1/notifications', (req, res) => {
  const store = loadStore();
  const { userId } = req.query;
  const list = userId
    ? store.notifications.filter((n) => n.utilisateur_id === userId || n.utilisateur_id === null)
    : store.notifications;
  res.json({ notifications: list.slice(0, 50) });
});

const PORT = process.env.PORT || 4004;
app.listen(PORT, () => {
  console.log(`Module Maintenance & Calendar listening on http://localhost:${PORT}`);
});

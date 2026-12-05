const express = require('express');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

const storeApi = require('../lib/store');
const {
  normalizeUrgency,
  getDueHoursByUrgency,
  overlaps,
  findConflictingReservation,
} = require('../lib/rules');

const readStore = storeApi.readStore.bind(storeApi);
const writeStore = storeApi.writeStore.bind(storeApi);
const broadcastCalendarEvent = storeApi.broadcastCalendarEvent.bind(storeApi);
const logJournal = storeApi.logJournal.bind(storeApi);
const addNotification = storeApi.addNotification.bind(storeApi);
const evaluateEscalationsAndRecurrence = storeApi.evaluateEscalationsAndRecurrence.bind(storeApi);
const getRoomMaintenanceSummary = storeApi.getRoomMaintenanceSummary.bind(storeApi);
const getNow = storeApi.getNow.bind(storeApi);
const getNowIso = storeApi.getNowIso.bind(storeApi);
const uploadDir = storeApi.uploadDir;
const sseClients = storeApi.sseClients;
const getClockOffsetMs = () => storeApi.clockOffsetMs;
const setClockOffsetMs = (v) => { storeApi.clockOffsetMs = v; };

const upload = multer({
  storage: multer.diskStorage({
    destination: (_, __, cb) => cb(null, uploadDir),
    filename: (_, file, cb) => {
      const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(file.originalname)}`;
      cb(null, safeName);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
});

function registerApi(app) {
  app.use('/uploads', express.static(uploadDir));

  app.get('/api/v1/health', async (req, res) => {
    res.json({
      ok: true,
      storage: process.env.SUPABASE_URL ? 'supabase' : 'json_store',
      virtualClock: getNowIso(),
      clockOffsetMs: getClockOffsetMs(),
    });
  });

  app.post('/api/v1/clock/advance', async (req, res) => {
    const { hours = 0, minutes = 0, reset = false } = req.body || {};
    const currentOffset = getClockOffsetMs();
    if (reset) {
      setClockOffsetMs(0);
    } else {
      setClockOffsetMs((currentOffset || 0) + (Number(hours) * 3600 + Number(minutes) * 60) * 1000);
    }

    const store = await readStore();
    const changed = evaluateEscalationsAndRecurrence(store);
    if (changed) await writeStore(store);

    res.json({
      ok: true,
      virtualClock: getNowIso(),
      clockOffsetMs: getClockOffsetMs(),
    });
  });

  app.get('/api/v1/clock', (req, res) => {
    res.json({ virtualClock: getNowIso(), clockOffsetMs: getClockOffsetMs() });
  });

  app.get('/api/v1/salles', async (req, res) => {
    const store = await readStore();
    const changed = evaluateEscalationsAndRecurrence(store);
    if (changed) await writeStore(store);
    const salles = store.salles.map((s) => ({
      ...s,
      maintenance_summary: getRoomMaintenanceSummary(store, s.id),
    }));
    res.json({ salles });
  });

  app.get('/api/v1/salles/:id', async (req, res) => {
    const store = await readStore();
    const salle = store.salles.find((s) => s.id === req.params.id);
    if (!salle) return res.status(404).json({ error: 'Salle introuvable' });
    res.json({ salle: { ...salle, maintenance_summary: getRoomMaintenanceSummary(store, salle.id) } });
  });

  app.post('/api/v1/salles', async (req, res) => {
    const { id, code, nom, type, building, floor, capacity, max, exam, equipment, faculty, statut, entite_rattachement, unite_nom } = req.body || {};
    if (!code || !nom) return res.status(400).json({ error: 'code et nom sont obligatoires' });
    const store = await readStore();
    const salle = {
      id: id || crypto.randomUUID(),
      code,
      nom,
      statut: statut || 'DISPONIBLE',
      type: type || 'td',
      building: building || '',
      floor: floor ?? null,
      capacity: Number(capacity ?? 0),
      max: Number(max ?? Math.round(Number(capacity || 0) * 1.15)),
      exam: Number(exam ?? Math.round(Number(capacity || 0) * 0.5)),
      equipment: equipment || [],
      faculty: faculty || 'T',
      entite_rattachement: entite_rattachement || '',
      unite_nom: unite_nom || '',
    };
    if (store.salles.some((s) => s.code === code)) {
      return res.status(409).json({ error: 'Un local avec ce code existe déjà' });
    }
    store.salles.push(salle);
    await writeStore(store);
    res.status(201).json({ salle: { ...salle, maintenance_summary: getRoomMaintenanceSummary(store, salle.id) } });
  });

  app.patch('/api/v1/salles/:id', async (req, res) => {
    const store = await readStore();
    const salle = store.salles.find((s) => s.id === req.params.id);
    if (!salle) return res.status(404).json({ error: 'Salle introuvable' });
    const before = { ...salle };
    Object.assign(salle, req.body || {});
    salle.updated_at = getNowIso();
    logJournal(store, { action: 'SALLE_UPDATED', auteur: 'A3_GESTIONNAIRE', objet: `salle:${salle.id}`, avant: before, apres: salle, motif: req.body?.motif || 'Mise à jour fiche salle' });
    await writeStore(store);
    res.json({ salle: { ...salle, maintenance_summary: getRoomMaintenanceSummary(store, salle.id) } });
  });

  app.get('/api/v1/salles/:id/inventory', async (req, res) => {
    const store = await readStore();
    const items = (store.inventory || []).filter((i) => i.salle_id === req.params.id);
    res.json({ items });
  });

  app.post('/api/v1/inventory/move', async (req, res) => {
    const { id, salleId, localId } = req.body || {};
    const store = await readStore();
    const item = (store.inventory || []).find((i) => i.id === id);
    if (!item) return res.status(404).json({ error: 'Bien introuvable' });
    const salleBefore = store.salles.find((s) => s.id === item.salle_id);
    const salleAfter = store.salles.find((s) => s.id === localId);
    const avant = { local: salleBefore?.code || item.salle_id, statut: item.etat };
    item.salle_id = localId;
    item.updated_at = getNowIso();
    logJournal(store, { action: 'INVENTORY_MOVED', auteur: req.body?.auteur || 'N3_RECTORAT', objet: `inventory:${item.id}`, avant, apres: item, motif: req.body?.motif || 'Déplacement de bien' });
    await writeStore(store);
    res.json({ item, salleBefore: salleBefore?.code, salleAfter: salleAfter?.code });
  });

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

  app.post('/api/v1/calendar/broadcast', async (req, res) => {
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
  });

  app.get('/api/v1/calendar', async (req, res) => {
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
  });

  app.get('/api/v1/availability', async (req, res) => {
    const store = await readStore();
    const { salleId, start, end, usage, effectif, equipements } = req.query;
    if (!salleId || !start || !end) {
      return res.status(400).json({ error: 'salleId, start et end sont obligatoires' });
    }
    const salle = store.salles.find((s) => s.id === salleId);
    if (!salle) return res.status(404).json({ error: 'Salle introuvable' });
    const startMs = new Date(start).getTime();
    const endMs = new Date(end).getTime();
    const durationH = Math.max(0, (endMs - startMs) / 3600000);
    const inMaintenance = salle.statut === 'MAINTENANCE';

    const maintenance = (store.tickets || []).filter(
      (t) => t.salle_id === salleId && t.statut !== 'CLOS' && t.blocking && t.date_intervention && new Date(t.date_intervention).getTime() <= endMs && startMs <= new Date(t.date_intervention).getTime() + 24 * 3600000
    );
    const maintenanceBloquant = inMaintenance || maintenance.length > 0;

    const clashes = findConflictingReservation(store, { salleId, debut: start, fin: end });
    const capacity = usage === 'EXAMEN' ? Number(salle.exam ?? salle.capacity) : Number(salle.capacity ?? 0);
    const capacityOk = Number(effectif || 0) <= capacity;

    let rule = null;
    if (endMs <= startMs) rule = 'e_clash';
    else if (new Date(start).getUTCDay?.() >= 5) rule = 'e_open';
    else if (maintenanceBloquant) rule = 'e_maint';
    else if (clashes.length > 0) rule = 'e_clash';
    else if (!capacityOk) rule = 'e_cap';
    else if (equipements && equipements.length > (salle.equipment || []).length) rule = 'e_equip';

    res.json({
      salle: { ...salle, maintenance_summary: getRoomMaintenanceSummary(store, salle.id) },
      disponible: !rule,
      statut: rule ? 'INDISPONIBLE' : 'DISPONIBLE',
      reservation: clashes[0] || null,
      maintenance: maintenanceBloquant,
      duration_hours: Number(durationH.toFixed(2)),
      effectif,
      capacity,
      capacity_ok: capacityOk,
      equipements_ok: !equipements || !equipements.length || (salle.equipment || []).includes(equipements[0]),
      rule,
      message:
        rule === 'e_clash'
          ? 'Chevauchement avec une réservation existante (RG-06).'
          : rule === 'e_maint'
            ? 'Salle en maintenance bloquante (RG-06).'
            : rule === 'e_open'
              ? 'Bâtiment fermé le vendredi / samedi (RG-05).'
              : rule === 'e_cap'
                ? 'Effectif supérieur à la capacité (RG-06 / RG-07).'
                : rule === 'e_equip'
                  ? 'Équipement manquant (RG-06).'
                  : 'Créneau libre.',
    });
  });

  app.post('/api/v1/reservations', async (req, res) => {
    const store = await readStore();
    const b = { ...req.body };
    const salleId = b.salle_id || b.salleId;
    const debut = b.debut;
    const fin = b.fin;
    const effectif = Number(b.effectif ?? b.count ?? 20);
    const usage = b.type_usage || b.typeUsage || 'REUNIONS';
    const idempotencyKey = b.idempotencyKey || b.idem || null;

    if (idempotencyKey) {
      const existing = store.reservations.find((r) => r.idem_key === idempotencyKey);
      if (existing) return res.json({ reservation: existing, idempotent: true });
    }

    const salle = store.salles.find((s) => s.id === salleId);
    if (!salle) return res.status(404).json({ error: 'Salle introuvable' });
    if (!debut || !fin) return res.status(400).json({ error: 'debut et fin sont obligatoires' });
    const startMs = new Date(debut).getTime();
    const endMs = new Date(fin).getTime();
    if (endMs <= startMs) return res.status(400).json({ error: 'fin doit être postérieure à debut' });
    const dateStr = debut.slice(0, 10);
    if (dateStr < new Date().toISOString().slice(0, 10) || dateStr > new Date(Date.now() + 90 * 24 * 3600 * 1000).toISOString().slice(0, 10)) {
      return res.status(409).json({ error: 'DELAI', rule: 'e_delay', message: 'Réservation hors délais (RG-10).' });
    }

    const clashes = findConflictingReservation(store, { salleId, debut, fin });
    const inExam = Boolean(req.body.inExam);
    const newRank = 1;
    const clashRank = clashes.length > 0 ? 1 : 0;
    const blocked = clashes.length > 0;
    const capacity = usage === 'EXAMEN' ? Number(salle.exam ?? salle.capacity) : Number(salle.capacity ?? 0);
    const capacityOk = effectif <= capacity;
    const equipOk = !b.equipements?.length || (salle.equipment || []).includes(b.equipements[0]);

    if (blocked) {
      return res.status(409).json({
        error: 'CONFLIT',
        rule: 'e_clash',
        message: 'Chevauchement avec une réservation existante (RG-06).',
        reservation: clashes[0],
      });
    }
    if (!capacityOk) {
      return res.status(409).json({ error: 'CAPACITE', rule: 'e_cap', message: 'Effectif supérieur à la capacité (RG-06 / RG-07).' });
    }
    if (!equipOk) {
      return res.status(409).json({ error: 'EQUIPEMENT', rule: 'e_equip', message: 'Équipement manquant (RG-06).' });
    }

    const reservation = {
      id: crypto.randomUUID(),
      salle_id: salleId,
      demandeur_id: b.demandeur_id || req.body.demandeurId || null,
      debut,
      fin,
      motif: b.motif || 'Réunion',
      type_usage: usage,
      source: b.source || 'UI',
      appel_ouvert: false,
      utilisee: null,
      statut: b.statut || 'DEMANDEE',
      effectif,
      equipements: b.equipements || [],
      idempotencyKey,
      created_at: getNowIso(),
      updated_at: getNowIso(),
    };

    store.reservations.push(reservation);
    logJournal(store, { action: 'RESERVATION_CREATED', auteur: reservation.demandeur_id || 'USER', objet: `reservation:${reservation.id}`, apres: reservation, motif: 'Demande de réservation' });
    await writeStore(store);

    broadcastCalendarEvent('RESERVATION_CREATED', { reservation, timestamp: getNowIso() });

    res.status(201).json({ reservation, clash: blocked, clashRank, newRank, arbitration: false });
  });

  app.post('/api/v1/reservations/:id/usage', async (req, res) => {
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
  });

  app.post('/api/v1/reservations/:id/cancel', async (req, res) => {
    const { id } = req.params;
    const store = await readStore();
    const booking = store.reservations.find((r) => r.id === id);
    if (!booking) return res.status(404).json({ error: 'Réservation introuvable' });
    booking.statut = 'ANNULEE';
    booking.updated_at = getNowIso();
    logJournal(store, { action: 'RESERVATION_CANCELLED', auteur: booking.demandeur_id || 'USER', objet: `reservation:${booking.id}`, avant: booking, apres: booking, motif: req.body?.motif || 'Annulation par le demandeur' });
    await writeStore(store);
    res.json({ reservation: booking });
  });

  app.get('/api/v1/occupancy/stats', async (req, res) => {
    const store = await readStore();
    const { salleId } = req.query;

    const targetSalles = salleId ? store.salles.filter((s) => s.id === salleId) : store.salles;

    const stats = targetSalles.map((salle) => {
      const bookings = store.reservations.filter(
        (r) => r.salle_id === salle.id && r.statut === 'CONFIRMEE'
      );
      const totalReservations = bookings.length;
      const usedCount = bookings.filter((r) => r.source === 'R2' ? Boolean(r.appel_ouvert) : r.utilisee === true).length;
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
      const tauxReservePct = totalReservations > 0 ? Number(((usedCount / totalReservations) * 100).toFixed(1)) : 0;
      const tauxReelPct = bookedHours > 0 ? Number(((usedHours / bookedHours) * 100).toFixed(1)) : 0;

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
  });

  app.get('/api/v1/maintenance/tickets', async (req, res) => {
    const store = await readStore();
    const changed = evaluateEscalationsAndRecurrence(store);
    if (changed) await writeStore(store);
    const tickets = store.tickets.map((t) => {
      const salle = store.salles.find((s) => s.id === t.salle_id) || {};
      return { ...t, code_salle: salle.code || 'SALLE', nom_salle: salle.nom || 'Salle' };
    });
    res.json({ tickets });
  });

  app.post('/api/v1/maintenance/tickets', upload.array('photos', 5), async (req, res) => {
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

    const photos = (req.files || []).map((f) => `/uploads/${f.filename}`);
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
      titre: `Accusé de réception — Ticket ${ticket.numero}`,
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
        titre: `Alerte panne récurrente (N2) — ${roomSummary.historique[0]?.code_salle || salleId}`,
        contenu: `${roomSummary.tickets_30j} pannes enregistrées en 30 jours sur le local ${salleId}.`,
        meta: { salleId, tickets30j: roomSummary.tickets_30j },
      });
      logJournal(store, {
        action: 'RECURRENT_BREAKDOWN_ALERT',
        auteur: 'RESPONSABLE_MAINTENANCE',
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
  });

  app.patch('/api/v1/maintenance/tickets/:id', async (req, res) => {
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
  });

  app.get('/api/v1/users', async (req, res) => {
    const store = await readStore();
    const users = store.users || [];
    const list = users.map((u) => ({
      id: u.id,
      email: u.email,
      nom: u.nom,
      profil: u.profil,
      faculte: u.faculte,
      departement: u.departement,
    }));
    res.json({ users: list });
  });

  app.get('/api/v1/notifications', async (req, res) => {
    const store = await readStore();
    const changed = evaluateEscalationsAndRecurrence(store);
    if (changed) await writeStore(store);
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
  });

  app.get('/api/v1/journal', async (req, res) => {
    const store = await readStore();
    res.json({ journal: store.journal.slice(0, 100) });
  });

  app.get('/api/v1/assignations', async (req, res) => {
    const store = await readStore();
    res.json({ attributions: store.attributions || [] });
  });

  app.put('/api/v1/assignations', async (req, res) => {
    const store = await readStore();
    const { semestre, attrib } = req.body || {};
    if (!semestre) return res.status(400).json({ error: 'semestre est obligatoire' });
    const next = [];
    for (const a of attrib || []) {
      next.push({
        id: a.id || crypto.randomUUID(),
        salle_id: a.salle_id || a.roomId,
        semestre,
        departement: a.departement || a.dept || null,
        statut: a.statut || 'BROUILLON',
        attribue_par: a.attribue_par || 'N2_SG_FACULTE',
        publie: Boolean(a.publie),
        cree_le: a.cree_le || getNowIso(),
      });
    }
    store.attributions = next;
    await writeStore(store);
    res.json({ attributions: next });
  });

  return app;
}

module.exports = registerApi;

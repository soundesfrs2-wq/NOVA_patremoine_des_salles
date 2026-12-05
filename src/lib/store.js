const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const { supabase, USE_SUPABASE, STATE_KEY } = require('./supabase');

const dataDir = path.join(__dirname, '..', '..', 'data');
const storePath = path.join(dataDir, 'store.json');
const rootLegacyStorePath = path.join(__dirname, '..', 'store.json');
const uploadDir = path.join(__dirname, '..', '..', 'uploads');

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

let clockOffsetMs = 0;
function getNow() {
  return new Date(Date.now() + clockOffsetMs);
}
function getNowIso() {
  return getNow().toISOString();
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
    users: [
      { id: 'u-1', email: 'benali@r13.edu', password: 'demo', nom: 'Mme Benali', profil: 'teacher', faculte: 'T', departement: 'Informatique' },
      { id: 'u-2', email: 'haddad@r13.edu', password: 'demo', nom: 'M. Haddad', profil: 'teacher', faculte: 'T', departement: 'Informatique' },
      { id: 'u-3', email: 'amrani@r13.edu', password: 'demo', nom: 'M. Amrani', profil: 'head', faculte: 'T', departement: 'Informatique' },
      { id: 'u-4', email: 'kaci@r13.edu', password: 'demo', nom: 'Dr Kaci', profil: 'lab', faculte: 'S', departement: '' },
      { id: 'u-5', email: 'doyen@r13.edu', password: 'demo', nom: 'Pr Mansouri', profil: 'dean', faculte: 'T', departement: 'Informatique' },
      { id: 'u-6', email: 'salles@r13.edu', password: 'demo', nom: 'M. Belkacem', profil: 'rooms', faculte: 'T', departement: 'Informatique' },
      { id: 'u-7', email: 'maintenance@r13.edu', password: 'demo', nom: 'M. Yahia', profil: 'maint', faculte: 'T', departement: 'Informatique' },
      { id: 'u-8', email: 'agent@r13.edu', password: 'demo', nom: 'M. Rahmani', profil: 'agent', faculte: 'T', departement: 'Informatique' },
      { id: 'u-9', email: 'etudiant@r13.edu', password: 'demo', nom: 'Étudiant démo', profil: 'student', faculte: 'T', departement: '' },
      { id: 'u-10', email: 'rectorat@r13.edu', password: 'demo', nom: 'Rectorat', profil: 'rector', faculte: 'C', departement: '' },
    ],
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
    fs.writeFileSync(storePath, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8'));
  return {
    salles: parsed.salles || [],
    reservations: parsed.reservations || [],
    tickets: parsed.tickets || [],
    notifications: parsed.notifications || [],
    journal: parsed.journal || [],
    users: parsed.users || getInitialStore().users || [],
  };
}

function saveStoreToDisk(store) {
  fs.writeFileSync(storePath, JSON.stringify(store, null, 2), 'utf8');
}

async function initSupabaseIfNeeded() {
  if (!USE_SUPABASE) return;
  const { error } = await supabase
    .from('app_state')
    .upsert({ id: STATE_KEY, payload: getInitialStore(), updated_at: new Date().toISOString() }, { onConflict: 'id' });
  if (error) throw error;
}

async function readStore() {
  if (USE_SUPABASE) {
    try {
      const { data, error } = await supabase
        .from('app_state')
        .select('payload')
        .eq('id', STATE_KEY)
        .single();
      if (error) throw error;
      if (data && data.payload) {
        return {
          salles: data.payload.salles || [],
          reservations: data.payload.reservations || [],
          tickets: data.payload.tickets || [],
          notifications: data.payload.notifications || [],
          journal: data.payload.journal || [],
          users: data.payload.users || [],
        };
      }
    } catch (e) {
      console.warn('[STORE] Supabase indisponible, basculement sur le store local:', e && e.message);
    }
  }
  return loadStoreFromDisk();
}

async function writeStore(store) {
  if (USE_SUPABASE) {
    try {
      const { error } = await supabase
        .from('app_state')
        .upsert(
          { id: STATE_KEY, payload: store, updated_at: new Date().toISOString() },
          { onConflict: 'id' }
        );
      if (error) throw error;
      return;
    } catch (e) {
      console.warn('[STORE] Ecriture Supabase impossible, sauvegarde locale:', e && e.message);
    }
  }
  saveStoreToDisk(store);
}

const sseClients = new Set();

function broadcastCalendarEvent(eventType, payload) {
  const message = `event: ${eventType}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    client.write(message);
  }
}

function logJournal(store, entry) {
  store.journal.unshift({
    id: crypto.randomUUID(),
    action: entry.action,
    auteur: entry.auteur || 'SYSTEM',
    objet: entry.objet,
    avant: entry.avant || null,
    apres: entry.apres || null,
    motif: entry.motif || '',
    horodatage: getNowIso(),
  });
}

function addNotification(store, entry) {
  const notif = {
    id: crypto.randomUUID(),
    utilisateur_id: entry.userId || null,
    profil: entry.profil || null,
    type_notif: entry.typeNotif,
    titre: entry.titre,
    contenu: entry.contenu,
    meta: entry.meta || {},
    lu: false,
    created_at: getNowIso(),
  };
  store.notifications.unshift(notif);
  console.log(`[MOCK EMAIL] -> User ${entry.userId || entry.profil || 'ALL'} | ${notif.titre}: ${notif.contenu}`);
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
        auteur: 'N2_SG_FACULTE',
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
        auteur: 'RESPONSABLE_MAINTENANCE',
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

module.exports = {
  STATE_KEY,
  uploadDir,
  getNow,
  getNowIso,
  getInitialStore,
  loadStoreFromDisk,
  saveStoreToDisk,
  initSupabaseIfNeeded,
  readStore,
  writeStore,
  sseClients,
  broadcastCalendarEvent,
  logJournal,
  addNotification,
  evaluateEscalationsAndRecurrence,
  getRoomMaintenanceSummary,
  get clockOffsetMs() {
    return clockOffsetMs;
  },
  set clockOffsetMs(value) {
    clockOffsetMs = value;
  },
};

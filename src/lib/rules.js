const normalizeUrgency = (raw) => {
  const val = String(raw || 'NORMAL').toUpperCase();
  if (val === 'URGENT' || val === 'CRITIQUE') return 'URGENT';
  if (val === 'IMPORTANT' || val === 'ELEVEE') return 'IMPORTANT';
  return 'NORMAL';
};

const getDueHoursByUrgency = (urgency) => {
  const norm = normalizeUrgency(urgency);
  if (norm === 'URGENT') return 24;
  if (norm === 'IMPORTANT') return 72;
  return 24 * 7; // 168h = 7 jours
};

const USAGE_PRIORITY = {
  EXAM: 0,
  COURS_REGULIERS: 1,
  SOLENNE: 2,
  MANIFESTATION: 3,
  SOUTENANCE: 4,
  REUNION: 5,
};

function getUsageRank(usage, inExamPeriod = false) {
  const u = String(usage || 'REUNION');
  if (inExamPeriod && u === 'EXAMEN') return USAGE_PRIORITY.EXAM;
  if (inExamPeriod) return USAGE_PRIORITY.COURS_REGULIERS;
  switch (u) {
    case 'EXAMEN':
      return USAGE_PRIORITY.EXAM;
    case 'COURS_REGULIERS':
      return USAGE_PRIORITY.COURS_REGULIERS;
    case 'SOLENNE':
      return USAGE_PRIORITY.SOLENNE;
    case 'MANIFESTATION':
      return USAGE_PRIORITY.MANIFESTATION;
    case 'SOUTENANCE':
      return USAGE_PRIORITY.SOUTENANCE;
    default:
      return USAGE_PRIORITY.REUNION;
  }
}

function overlaps(debutA, finA, debutB, finB) {
  const a1 = new Date(debutA).getTime();
  const a2 = new Date(finA).getTime();
  const b1 = new Date(debutB).getTime();
  const b2 = new Date(finB).getTime();
  return a1 < b2 && b1 < a2;
}

function findConflictingReservation(store, { salleId, debut, fin, excludeId = null, source = null }) {
  const statutConf = source === 'R2' ? ['CONFIRMEE', 'DEMANDEE'] : ['CONFIRMEE', 'DEMANDEE'];
  return (store.reservations || []).filter(
    (r) =>
      r.salle_id === salleId &&
      r.id !== excludeId &&
      statutConf.includes(r.statut) &&
      overlaps(debut, fin, r.debut, r.fin)
  );
}

module.exports = {
  normalizeUrgency,
  getDueHoursByUrgency,
  USAGE_PRIORITY,
  getUsageRank,
  overlaps,
  findConflictingReservation,
};

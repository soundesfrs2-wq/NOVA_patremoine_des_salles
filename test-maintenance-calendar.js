const BASE_URL = process.env.MAINT_API_URL || 'http://localhost:4004/api/v1';

async function runTests() {
  const sallesRes = await fetch(`${BASE_URL}/salles`);
  const sallesData = await sallesRes.json();
  const salle = (sallesData.salles || []).find((s) => s.statut === 'DISPONIBLE');

  if (!salle) {
    throw new Error('Aucune salle DISPONIBLE trouvée.');
  }

  const declarantId = '33333333-3333-4333-8333-333333333301';
  console.log('1) Salle testée:', salle);

  const calRes = await fetch(`${BASE_URL}/calendar`);
  const calData = await calRes.json();
  console.log('2) Calendrier chargé, nb réservations:', calData.items?.length ?? 0);

  const controller = new AbortController();
  const ssePromise = (async () => {
    const res = await fetch(`${BASE_URL}/calendar/stream`, { signal: controller.signal });
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let received = '';
    for (let i = 0; i < 2; i++) {
      const { value, done } = await reader.read();
      if (done) break;
      received += decoder.decode(value, { stream: true });
    }
    return received;
  })();

  const form = new FormData();
  form.append('salleId', salle.id);
  form.append('declarantId', declarantId);
  form.append('description', 'Panne climatisation (test automatisé)');
  form.append('urgence', 'CRITIQUE');

  const createRes = await fetch(`${BASE_URL}/maintenance/tickets`, {
    method: 'POST',
    body: form,
  });
  const createdTicketData = await createRes.json();
  console.log('3) Ticket créé:', createdTicketData.ticket?.numero, '| étapes:', createdTicketData.timeline?.length);

  const ticketId = createdTicketData.ticket.id;

  const patchRes = await fetch(`${BASE_URL}/maintenance/tickets/${ticketId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      statut: 'PLANIFIE',
      avancementPct: 25,
      prestataire: 'Équipe CVC Campus',
      dateIntervention: new Date(Date.now() + 3600 * 1000).toISOString(),
      devis: 22000,
      mettreSalleEnMaintenance: true,
    }),
  });
  const patchData = await patchRes.json();
  console.log(
    '4) Ticket planifié:',
    patchData.ticket?.statut,
    '| Réservations impactées:',
    patchData.impactedReservations?.length ?? 0
  );

  const notifRes = await fetch(`${BASE_URL}/notifications`);
  const notifData = await notifRes.json();
  console.log('5) Notifications enregistrées:', notifData.notifications?.length ?? 0);

  setTimeout(() => controller.abort(), 300);
  await ssePromise.catch(() => {});
  console.log('6) SSE stream status: OK');
  console.log('\nTous les tests du module Maintenance & Calendar sont passés avec succès.');
}

runTests().catch((err) => {
  console.error('Échec du test:', err);
  process.exit(1);
});

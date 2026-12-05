export const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4005/api/v1";

export async function fetchSalles() {
  const res = await fetch(`${API_BASE}/salles`);
  if (!res.ok) throw new Error("Erreur chargement des salles");
  const data = await res.json();
  return data.salles || [];
}

export async function fetchCalendarItems(filters = {}) {
  const params = new URLSearchParams();
  if (filters.salleId) params.set("salleId", filters.salleId);
  if (filters.entite) params.set("entite", filters.entite);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${API_BASE}/calendar${qs}`);
  if (!res.ok) throw new Error("Erreur chargement du calendrier");
  const data = await res.json();
  return data.items || [];
}

export async function fetchTickets() {
  const res = await fetch(`${API_BASE}/maintenance/tickets`);
  if (!res.ok) throw new Error("Erreur chargement des tickets");
  const data = await res.json();
  return data.tickets || [];
}

export async function createTicket({ salleId, description, urgence = "MOYENNE", photos = [] }) {
  const formData = new FormData();
  formData.append("salleId", salleId);
  formData.append("description", description);
  formData.append("urgence", urgence);
  for (const file of photos) formData.append("photos", file);
  const res = await fetch(`${API_BASE}/maintenance/tickets`, { method: "POST", body: formData });
  if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.error || "Erreur création ticket"); }
  return res.json();
}

export async function updateTicket(ticketId, payload) {
  const res = await fetch(`${API_BASE}/maintenance/tickets/${ticketId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.error || "Erreur mise à jour ticket"); }
  return res.json();
}

export async function fetchNotifications(userId = "") {
  const qs = userId ? `?userId=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`${API_BASE}/notifications${qs}`);
  if (!res.ok) throw new Error("Erreur chargement notifications");
  const data = await res.json();
  return data.notifications || [];
}

export async function advanceClock(payload = { hours: 24 }) {
  const res = await fetch(`${API_BASE}/clock/advance`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  if (!res.ok) throw new Error("Erreur avancement horloge");
  return res.json();
}

export function subscribeCalendarStream(onEvent) {
  const es = new EventSource(`${API_BASE}/calendar/stream`);
  const events = ["connected", "TICKET_CREATED", "MAINTENANCE_UPDATED", "CALENDAR_UPDATED"];
  events.forEach((evName) => {
    es.addEventListener(evName, (e) => { try { const parsed = JSON.parse(e.data); onEvent(evName, parsed); } catch { onEvent(evName, e.data); } });
  });
  return () => es.close();
}

export async function createReservation(payload) {
  const res = await fetch(`${API_BASE}/reservations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { throw Object.assign(new Error(data.error || "Erreur creation reservation"), { status: res.status, data }); }
  return data;
}

export async function cancelReservation(id) {
  const res = await fetch(`${API_BASE}/reservations/${id}/cancel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { throw Object.assign(new Error(data.error || "Erreur annulation"), { status: res.status, data }); }
  return data;
}

export async function fetchUsers() {
  const res = await fetch(`${API_BASE}/users`);
  if (!res.ok) throw new Error("Erreur chargement des utilisateurs");
  const data = await res.json();
  return data;
}

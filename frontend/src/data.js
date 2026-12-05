export const today = "2026-12-06"; // dimanche : jour ouvré
export const EX = ["2026-12-14", "2026-12-18"];
export const HOL = { "2026-12-10": 1, "2026-12-17": 1 };
export const sessions = [
  { start: "08:00", end: "09:30" }, { start: "09:30", end: "11:00" }, { start: "11:00", end: "12:30" },
  { start: "13:00", end: "14:30" }, { start: "14:30", end: "16:00" }, { start: "16:00", end: "17:30" }
];
export const addDays = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export const wdOf = (d) => new Date(d + "T12:00:00").getDay();
export const isOpen = (d) => wdOf(d) < 5 && !HOL[d];
export const days = Array.from({ length: 21 }, (_, i) => addDays("2026-11-29", i));
export const fmt = (d) => d.split("-").reverse().join("/");
export const DEPTS = ["Informatique", "Télécommunications", "Électronique"];
export const EQ = ["VP", "TBI", "Clim", "PMR", "Réseau", "Visio"];
export const PER = 10;
export const rank = (k, d) => (d >= EX[0] && d <= EX[1] ? [1, 0, 2, 2, 2, 2] : [0, 1, 2, 3, 4, 0])[k];
export const USE_T = [["amphi", "td", "tp", "lab"], ["amphi", "td", "tp"], ["amphi", "meet", "visio"], ["meet", "td", "amphi", "lab"], ["meet", "visio", "td"], ["amphi", "td", "tp", "lab"]];

// faculté : T = Technologie, S = Sciences, C = Rectorat (salles centrales)
export const mk = (id, building, floor, type, cap, equipment, faculty) => ({ id, building, floor, type, capacity: cap, max: Math.round(cap * 1.15), exam: Math.round(cap * 0.5), equipment, faculty });
export const coreRooms = [
  mk("A-101", "A", 1, "td", 48, ["VP", "TBI", "Réseau", "Clim", "PMR"], "T"), mk("A-102", "A", 1, "amphi", 120, ["VP", "TBI", "Réseau", "Clim"], "T"),
  mk("A-203", "A", 2, "lab", 24, ["Réseau"], "T"), mk("B-012", "B", 0, "td", 36, ["VP", "TBI", "Réseau", "PMR"], "T"),
  mk("B-105", "B", 1, "meet", 18, ["Visio", "Clim", "Réseau"], "T"), mk("C-201", "C", 2, "lab", 20, ["VP", "Réseau"], "S"),
  mk("C-301", "C", 3, "visio", 16, ["Visio", "Clim", "Réseau"], "S"), mk("C-105", "C", 0, "td", 30, ["PMR", "TBI"], "S")
];
export const extra = Array.from({ length: 30 }, (_, i) => {
  const b = "ABC"[i % 3], type = i % 7 === 0 ? "amphi" : i % 5 === 0 ? "tp" : i % 6 === 0 ? "meet" : "td";
  return mk(`${b}-${110 + Math.floor(i / 3)}`, b, 1 + (i % 3), type, type === "amphi" ? 150 : 24 + (i % 5) * 10, ["VP", "TBI", "Réseau", ...(i % 2 ? ["PMR"] : ["Clim"])], b === "C" ? "S" : "T");
});
export const central = [mk("AUD-1", "C", 0, "amphi", 400, ["VP", "Visio", "Clim", "PMR", "Réseau"], "C"), mk("CONF-1", "C", 1, "meet", 60, ["VP", "Visio", "Clim", "Réseau"], "C")];
export const ROOMS = [...coreRooms, ...extra, ...central];
export const ROOM = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
export const openDays = days.filter(isOpen);

export const D_H = { urgent: 24, important: 72, normal: 168 };

export const NAV = [["dash", "LayoutDashboard"], ["rooms", "DoorOpen"], ["assign", "ClipboardList"], ["bookings", "CalendarCheck"], ["cal", "CalendarDays"], ["maint", "Wrench"]];

export const USERS = [
  { email: "benali@r13.edu", name: "Mme Benali", kind: "teacher", faculty: "T", dept: "Informatique" },
  { email: "haddad@r13.edu", name: "M. Haddad", kind: "teacher", faculty: "T", dept: "Informatique" },
  { email: "amrani@r13.edu", name: "M. Amrani", kind: "head", faculty: "T", dept: "Informatique" },
  { email: "saidi@r13.edu", name: "Mme Saïdi", kind: "head", faculty: "T", dept: "Électronique" },
  { email: "kaci@r13.edu", name: "Dr Kaci", kind: "lab", faculty: "S", dept: "" },
  { email: "doyen@r13.edu", name: "Pr Mansouri", kind: "dean", faculty: "T", dept: "Informatique" },
  { email: "salles@r13.edu", name: "M. Belkacem", kind: "rooms", faculty: "T", dept: "Informatique" },
  { email: "maintenance@r13.edu", name: "M. Yahia", kind: "maint", faculty: "T", dept: "Informatique" },
  { email: "agent@r13.edu", name: "M. Rahmani", kind: "agent", faculty: "T", dept: "Informatique" },
  { email: "etudiant@r13.edu", name: "Étudiant démo", kind: "student", faculty: "T", dept: "" },
  { email: "rectorat@r13.edu", name: "Rectorat", kind: "rector", faculty: "C", dept: "" },
];

export const tone = (s) => ({ ok: "teal", req: "amber", arb: "amber", no: "red", cancel: "gray" })[s];


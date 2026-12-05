import React, { useEffect, useMemo, useState } from "react";
import "./App.css";
import logo from "./badji-logo.png";
import {
  LayoutDashboard, DoorOpen, CalendarCheck, CalendarDays, Wrench, Bell, Search, Plus, X, Menu,
  LogOut, Sun, Moon, Globe, AlertTriangle, Check, GraduationCap, ClipboardList, ChevronLeft, ChevronRight, Camera, FileText, Download, Mail
} from "lucide-react";

/* ================= Traductions : [fr, en, ar] ================= */
const L = { fr: 0, en: 1, ar: 2 };
const D = {
  brand: ["R13 Université", "R13 University", "جامعة R13"],
  brandSub: ["Patrimoine et occupation des salles", "Spaces and room occupancy", "الفضاءات وشغل القاعات"],
  signin: ["Se connecter", "Sign in", "تسجيل الدخول"],
  loginTitle: ["Connexion", "Sign in", "تسجيل الدخول"],
  loginHint: ["Mot de passe de démonstration : demo", "Demo password: demo", "كلمة مرور العرض: demo"],
  email: ["Adresse e-mail", "E-mail address", "البريد الإلكتروني"],
  password: ["Mot de passe", "Password", "كلمة المرور"],
  demoAccounts: ["Comptes de démonstration", "Demo accounts", "حسابات تجريبية"],
  badLogin: ["Identifiants incorrects.", "Incorrect credentials.", "بيانات الدخول غير صحيحة."],
  logout: ["Se déconnecter", "Sign out", "تسجيل الخروج"], theme: ["Thème clair / sombre", "Light / dark theme", "المظهر فاتح / داكن"],
  r_teacher: ["Enseignant", "Teacher", "أستاذ"], r_head: ["Chef de département", "Head of department", "رئيس القسم"],
  r_lab: ["Directeur de laboratoire", "Lab director", "مدير مخبر"], r_dean: ["Doyen / secrétaire général", "Dean / general secretary", "العميد / الأمين العام"],
  r_rooms: ["Gestionnaire de salles", "Room manager", "مسؤول القاعات"], r_maint: ["Responsable maintenance", "Maintenance manager", "مسؤول الصيانة"],
  r_agent: ["Agent de maintenance", "Maintenance agent", "عون صيانة"], r_student: ["Étudiant", "Student", "طالب"], r_rector: ["Rectorat", "Rectorate", "رئاسة الجامعة"],
  nav_dash: ["Tableau de bord", "Dashboard", "لوحة القيادة"], nav_rooms: ["Salles et inventaire", "Rooms and inventory", "القاعات والجرد"],
  nav_assign: ["Attribution", "Assignment", "التخصيص"], nav_bookings: ["Réservations", "Bookings", "الحجوزات"],
  nav_cal: ["Calendrier d'occupation", "Occupancy calendar", "جدول الشغل"], nav_maint: ["Maintenance", "Maintenance", "الصيانة"],
  search: ["Rechercher…", "Search…", "بحث…"], all: ["Tous", "All", "الكل"],
  newBooking: ["Nouvelle réservation", "New booking", "حجز جديد"], cancel: ["Annuler", "Cancel", "إلغاء"], sendReq: ["Envoyer la demande", "Send request", "إرسال الطلب"],
  confirm: ["Confirmer", "Confirm", "تأكيد"], refuse: ["Refuser", "Refuse", "رفض"],
  room: ["Salle", "Room", "القاعة"], date: ["Date", "Date", "التاريخ"], session: ["Créneau", "Time slot", "الحصة"], usage: ["Usage", "Use", "الاستعمال"],
  title: ["Intitulé", "Title", "العنوان"], people: ["Effectif", "Headcount", "العدد"], status: ["Statut", "Status", "الحالة"], actions: ["Actions", "Actions", "إجراءات"],
  activity: ["Activité", "Activity", "النشاط"], equip: ["Équipements", "Equipment", "التجهيزات"],
  building: ["Bâtiment", "Building", "المبنى"], floor: ["Étage", "Floor", "الطابق"], type: ["Type", "Type", "النوع"],
  cap: ["Capacité (nom. / max. / examen)", "Capacity (nom. / max. / exam)", "السعة (اسمية / قصوى / امتحان)"], minCap: ["Capacité min.", "Min. capacity", "السعة الدنيا"],
  owner: ["Rattachement", "Attached to", "الانتماء"], dept: ["Département", "Department", "القسم"], history: ["Historique de maintenance", "Maintenance history", "سجل الصيانة"],
  results: ["résultats", "results", "نتيجة"], empty: ["Aucun résultat.", "No results.", "لا توجد نتائج."], available: ["Disponible", "Available", "متاحة"], unavailable: ["Indisponible", "Unavailable", "غير متاحة"],
  fT: ["Faculté de Technologie", "Faculty of Technology", "كلية التكنولوجيا"], fS: ["Faculté des Sciences", "Faculty of Science", "كلية العلوم"], fC: ["Rectorat", "Rectorate", "الرئاسة"],
  s_req: ["Demandée", "Requested", "مطلوب"], s_ok: ["Confirmée", "Confirmed", "مؤكد"], s_no: ["Refusée", "Refused", "مرفوض"], s_cancel: ["Annulée", "Cancelled", "ملغى"], s_arb: ["En arbitrage", "In arbitration", "قيد التحكيم"],
  u0: ["Cours régulier", "Regular class", "درس عادي"], u1: ["Examen", "Exam", "امتحان"], u2: ["Manifestation", "Event", "تظاهرة"],
  u3: ["Soutenance", "Defence", "مناقشة"], u4: ["Réunion", "Meeting", "اجتماع"], u5: ["Rattrapage", "Make-up class", "استدراك"],
  amphi: ["Amphithéâtre", "Lecture hall", "مدرج"], td: ["Salle de TD", "Tutorial room", "قاعة أعمال موجهة"], tp: ["Salle de TP", "Practical room", "قاعة أعمال تطبيقية"],
  lab: ["Laboratoire", "Laboratory", "مخبر"], meet: ["Salle de réunion", "Meeting room", "قاعة اجتماعات"], visio: ["Visioconférence", "Videoconference", "ندوة مرئية"],
  e_role: ["Les étudiants ne peuvent pas réserver (RG-09).", "Students cannot book rooms (RG-09).", "لا يمكن للطلبة حجز القاعات (RG-09)."],
  e_delay: ["RG-10 : réservation au moins 24 h et au plus 90 jours à l'avance.", "RG-10: book at least 24 h and at most 90 days ahead.", "RG-10: الحجز قبل 24 ساعة على الأقل و90 يومًا على الأكثر."],
  e_open: ["RG-05 : bâtiments ouverts du dimanche au jeudi, 07:30–18:30.", "RG-05: buildings open Sunday to Thursday, 07:30–18:30.", "RG-05: المباني مفتوحة من الأحد إلى الخميس، 07:30–18:30."],
  e_holiday: ["RG-04 : jour férié ou vacances, refusé sauf dérogation du doyen.", "RG-04: public holiday or break, refused unless the dean grants an exception.", "RG-04: عطلة رسمية، مرفوض إلا بترخيص من العميد."],
  e_maint: ["RG-06 : salle indisponible (maintenance bloquante).", "RG-06: room unavailable (blocking maintenance).", "RG-06: القاعة غير متاحة (صيانة معطِّلة)."],
  e_type: ["RG-06 : type de salle incompatible avec cet usage.", "RG-06: room type not compatible with this use.", "RG-06: نوع القاعة لا يناسب هذا الاستعمال."],
  e_cap: ["RG-06/07 : effectif supérieur à la capacité (capacité en examen pour un examen).", "RG-06/07: headcount exceeds capacity (exam capacity for exams).", "RG-06/07: العدد يتجاوز السعة (سعة الامتحان للامتحانات)."],
  e_equip: ["La salle n'a pas tous les équipements demandés.", "The room lacks some requested equipment.", "القاعة لا تتوفر على كل التجهيزات المطلوبة."],
  e_clash: ["RG-06 : chevauchement avec une réservation existante.", "RG-06: overlaps an existing booking.", "RG-06: تداخل مع حجز قائم."],
  alts: ["Alternatives compatibles (cliquer pour appliquer)", "Compatible alternatives (click to apply)", "بدائل مناسبة (انقر للتطبيق)"],
  arbNote: ["Créneau pris par un usage moins prioritaire : la demande passera en arbitrage (RG-08).", "Slot held by a lower-priority use: the request goes to arbitration (RG-08).", "الحصة محجوزة لاستعمال أقل أولوية: سيُحال الطلب إلى التحكيم (RG-08)."],
  t_sent: ["Demande envoyée au gestionnaire de la salle", "Request sent to the room manager", "أُرسل الطلب إلى مسؤول القاعة"], t_arb: ["Demande placée en arbitrage", "Request placed in arbitration", "وُضع الطلب قيد التحكيم"],
  t_done: ["Statut mis à jour", "Status updated", "تم تحديث الحالة"], t_ticket: ["Ticket créé", "Ticket created", "تم إنشاء التذكرة"], t_pub: ["Attribution publiée, chefs de département notifiés", "Assignment published, department heads notified", "نُشر التخصيص وأُشعر رؤساء الأقسام"],
  stRooms: ["Salles disponibles", "Available rooms", "القاعات المتاحة"], stToday: ["Réservations du jour", "Today's bookings", "حجوزات اليوم"], stPending: ["En attente", "Pending", "في الانتظار"], stTickets: ["Tickets ouverts", "Open tickets", "التذاكر المفتوحة"],
  occRes: ["Taux réservé (7 j)", "Reserved rate (7 d)", "نسبة الحجز (7 أيام)"], occReal: ["Taux réel utilisé", "Actual use rate", "نسبة الاستعمال الفعلي"], toValidate: ["À valider", "To validate", "بانتظار التأكيد"], lateFirst: ["Tickets, retards en tête", "Tickets, late first", "التذاكر، المتأخرة أولًا"],
  week: ["Réservations confirmées, 7 prochains jours ouverts", "Confirmed bookings, next 7 open days", "الحجوزات المؤكدة، الأيام السبعة القادمة"],
  maintenance: ["Maintenance", "Maintenance", "صيانة"], closedDay: ["Bâtiments fermés (RG-05)", "Buildings closed (RG-05)", "المباني مغلقة (RG-05)"], holiday: ["Jour férié (RG-04)", "Public holiday (RG-04)", "عطلة رسمية (RG-04)"], examPeriod: ["Période d'examens : les examens sont prioritaires (RG-08)", "Exam period: exams take priority (RG-08)", "فترة الامتحانات: الأولوية للامتحانات (RG-08)"],
  noSession: ["Aucune activité", "No activity", "لا يوجد نشاط"], blockedRoom: ["Indisponible (maintenance)", "Unavailable (maintenance)", "غير متاحة (صيانة)"],
  semester: ["Semestre 1, 2026/2027", "Semester 1, 2026/2027", "السداسي 1، 2026/2027"], copyPrev: ["Copier le semestre précédent", "Copy previous semester", "نسخ السداسي السابق"], publish: ["Valider et publier", "Validate and publish", "اعتماد ونشر"],
  draft: ["Brouillon", "Draft", "مسودة"], published: ["Publiée", "Published", "منشورة"], kept: ["Gardée par la faculté", "Kept by the faculty", "محتفظ بها من الكلية"], read: ["Lecture seule", "Read only", "للقراءة فقط"],
  declare: ["Déclarer une panne", "Report a fault", "التبليغ عن عطل"], desc: ["Description", "Description", "الوصف"], urgency: ["Urgence", "Urgency", "الاستعجال"],
  urgent: ["Urgent (24 h)", "Urgent (24 h)", "عاجل (24 ساعة)"], important: ["Important (72 h)", "Important (72 h)", "مهم (72 ساعة)"], normal: ["Normal (7 jours)", "Normal (7 days)", "عادي (7 أيام)"],
  blocking: ["Bloquante", "Blocking", "معطِّلة"], due: ["Délai restant", "Time left", "الأجل المتبقي"], late: ["En retard", "Overdue", "متأخر"], esc1: ["Escalade 1 : responsable", "Escalation 1: manager", "تصعيد 1: المسؤول"], esc2: ["Escalade 2 : secrétaire général", "Escalation 2: general secretary", "تصعيد 2: الأمين العام"],
  advanceClock: ["Avancer l'horloge de 24 h", "Advance clock by 24 h", "تقديم الساعة 24 ساعة"], clock: ["Horloge de démonstration", "Demo clock", "ساعة العرض"], step: ["Avancement +25 %", "Progress +25%", "تقدم +25%"],
  recur: ["Panne récurrente : 3 pannes en 30 jours sur ce local (RG-13).", "Recurring fault: 3 faults in 30 days on this room (RG-13).", "عطل متكرر: 3 أعطال في 30 يومًا بهذه القاعة (RG-13)."],
  notifs: ["Notifications", "Notifications", "الإشعارات"], noNotif: ["Aucune notification.", "No notifications.", "لا توجد إشعارات."], markRead: ["Tout marquer comme lu", "Mark all as read", "تعليم الكل كمقروء"],
  n_req: ["Réservation demandée", "Booking requested", "طلب حجز"], n_arb: ["Arbitrage requis", "Arbitration required", "تحكيم مطلوب"], n_ok: ["Réservation confirmée", "Booking confirmed", "تم تأكيد الحجز"], n_no: ["Réservation refusée", "Booking refused", "تم رفض الحجز"],
  n_ticket: ["Panne déclarée", "Fault reported", "تم التبليغ عن عطل"], n_block: ["Salle indisponible, réservations touchées", "Room unavailable, bookings affected", "قاعة غير متاحة، حجوزات متأثرة"],
  n_esc1: ["Délai dépassé (e-mail envoyé)", "Deadline exceeded (e-mail sent)", "تجاوز الأجل (أُرسل بريد)"], n_esc2: ["Délai doublé (e-mail envoyé)", "Deadline doubled (e-mail sent)", "تضاعف الأجل (أُرسل بريد)"],
  n_recur: ["Panne récurrente (e-mail envoyé)", "Recurring fault (e-mail sent)", "عطل متكرر (أُرسل بريد)"], n_pub: ["Attribution publiée", "Assignment published", "نُشر التخصيص"],
  faultsTitle: ["Pannes signalées par mois", "Fault reports per month", "الأعطال المبلغ عنها شهريًا"], faultsCount: ["pannes", "faults", "أعطال"], qrHint: ["Scanner pour réserver une salle", "Scan to book a room", "امسح الرمز لحجز قاعة"],
  reportBtn: ["Rapports", "Reports", "التقارير"], reportNote: ["Rapport mensuel des maintenances, par mois. Le fichier s'ouvre dans Word ou Google Docs et s'imprime depuis le navigateur. L'envoi par e-mail ouvre votre messagerie : joignez le fichier téléchargé.", "Monthly maintenance report by month. The file opens in Word or Google Docs and prints from the browser. Sending by e-mail opens your mail app: attach the downloaded file.", "تقرير الصيانة الشهري حسب الأشهر. يُفتح الملف في Word أو Google Docs ويُطبع من المتصفح. الإرسال بالبريد يفتح تطبيق البريد: أرفق الملف المنزل."],
  reportEmail: ["Adresse e-mail du destinataire", "Recipient e-mail", "بريد المستلم"], reportDownload: ["Télécharger", "Download", "تنزيل"], reportSend: ["Envoyer par e-mail", "Send by e-mail", "إرسال بالبريد"], t_report: ["Rapport téléchargé", "Report downloaded", "تم تنزيل التقرير"],
  photo: ["Photo de la panne", "Photo of the fault", "صورة العطل"], photoAdded: ["Photo jointe", "Photo attached", "صورة مرفقة"],
  hours: ["h", "h", "س"], prev: ["Précédent", "Previous", "السابق"], next: ["Suivant", "Next", "التالي"], page: ["Page", "Page", "صفحة"]
};

/* ================= Données de démonstration ================= */
const today = "2026-12-06"; // dimanche : jour ouvré
const EX = ["2026-12-14", "2026-12-18"];
const HOL = { "2026-12-10": 1, "2026-12-17": 1 };
const sessions = [
  { start: "08:00", end: "09:30" }, { start: "09:30", end: "11:00" }, { start: "11:00", end: "12:30" },
  { start: "13:00", end: "14:30" }, { start: "14:30", end: "16:00" }, { start: "16:00", end: "17:30" }
];
const addDays = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const wdOf = d => new Date(d + "T12:00:00").getDay();
const isOpen = d => wdOf(d) < 5 && !HOL[d];
const days = Array.from({ length: 21 }, (_, i) => addDays("2026-11-29", i));
const fmt = d => d.split("-").reverse().join("/");
const ini = n => n.replace(/^(Mme|M\.|Dr|Pr)\s/, "").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
const DEPTS = ["Informatique", "Télécommunications", "Électronique"];
const EQ = ["VP", "TBI", "Clim", "PMR", "Réseau", "Visio"];
const rank = (k, d) => (d >= EX[0] && d <= EX[1] ? [1, 0, 2, 2, 2, 2] : [0, 1, 2, 3, 4, 0])[k];
const USE_T = [["amphi", "td", "tp", "lab"], ["amphi", "td", "tp"], ["amphi", "meet", "visio"], ["meet", "td", "amphi", "lab"], ["meet", "visio", "td"], ["amphi", "td", "tp", "lab"]];
const PER = 10;

// faculté : T = Technologie, S = Sciences, C = Rectorat (salles centrales)
const mk = (id, building, floor, type, cap, equipment, faculty) => ({ id, building, floor, type, capacity: cap, max: Math.round(cap * 1.15), exam: Math.round(cap * 0.5), equipment, faculty });
const coreRooms = [
  mk("A-101", "A", 1, "td", 48, ["VP", "TBI", "Réseau", "Clim", "PMR"], "T"), mk("A-102", "A", 1, "amphi", 120, ["VP", "TBI", "Réseau", "Clim"], "T"),
  mk("A-203", "A", 2, "lab", 24, ["Réseau"], "T"), mk("B-012", "B", 0, "td", 36, ["VP", "TBI", "Réseau", "PMR"], "T"),
  mk("B-105", "B", 1, "meet", 18, ["Visio", "Clim", "Réseau"], "T"), mk("C-201", "C", 2, "lab", 20, ["VP", "Réseau"], "S"),
  mk("C-301", "C", 3, "visio", 16, ["Visio", "Clim", "Réseau"], "S"), mk("C-105", "C", 0, "td", 30, ["PMR", "TBI"], "S")
];
const extra = Array.from({ length: 30 }, (_, i) => {
  const b = "ABC"[i % 3], type = i % 7 === 0 ? "amphi" : i % 5 === 0 ? "tp" : i % 6 === 0 ? "meet" : "td";
  return mk(`${b}-${110 + Math.floor(i / 3)}`, b, 1 + (i % 3), type, type === "amphi" ? 150 : 24 + (i % 5) * 10, ["VP", "TBI", "Réseau", ...(i % 2 ? ["PMR"] : ["Clim"])], b === "C" ? "S" : "T");
});
const central = [mk("AUD-1", "C", 0, "amphi", 400, ["VP", "Visio", "Clim", "PMR", "Réseau"], "C"), mk("CONF-1", "C", 1, "meet", 60, ["VP", "Visio", "Clim", "Réseau"], "C")];
const ROOMS = [...coreRooms, ...extra, ...central];
const ROOM = Object.fromEntries(ROOMS.map(r => [r.id, r]));
const openDays = days.filter(isOpen);
const seen = new Set();
const demoBookings = [
  { id: 1, room: "A-101", date: "2026-12-06", sIdx: 0, kind: 0, status: "ok", person: "Mme Benali", count: 42, title: "Analyse" },
  { id: 2, room: "A-102", date: "2026-12-06", sIdx: 1, kind: 1, status: "ok", person: "M. Haddad", count: 60, title: "Examen Réseaux" },
  { id: 3, room: "B-105", date: "2026-12-06", sIdx: 2, kind: 4, status: "req", person: "M. Amrani", count: 12, title: "Réunion de département" },
  { id: 4, room: "B-012", date: "2026-12-06", sIdx: 4, kind: 5, status: "ok", person: "Étudiant démo", count: 8, title: "Rattrapage Probabilités" },
  { id: 5, room: "C-301", date: "2026-12-07", sIdx: 3, kind: 3, status: "ok", person: "Dr Kaci", count: 14, title: "Soutenance de thèse" }
].map(b => ({ ...b, start: sessions[b.sIdx].start, end: sessions[b.sIdx].end }));
for (let i = 0; demoBookings.length < 150 && i < 900; i++) {
  const date = openDays[i % openDays.length], sIdx = Math.floor(i / openDays.length) % 6, r = extra[(i * 5) % extra.length];
  const key = date + sIdx + r.id, kind = [0, 0, 0, 1, 4, 2, 5][i % 7];
  if (seen.has(key) || !USE_T[kind].includes(r.type)) continue;
  seen.add(key);
  demoBookings.push({ id: 1000 + i, room: r.id, date, sIdx, kind, start: sessions[sIdx].start, end: sessions[sIdx].end, status: i % 6 === 0 ? "req" : "ok", person: i % 2 ? "Enseignant démo" : "Chef de département", count: Math.min(r.exam, 16 + (i % 20)), title: `${D["u" + kind][0]} ${r.id}`, used: date < today ? i % 5 !== 0 : null });
}

const D_H = { urgent: 24, important: 72, normal: 168 };
const seedTickets = [
  { id: "R13-010", room: "A-203", title: "Climatisation en panne", urgency: "urgent", created: -30, progress: 45, blocking: true, reporter: "Étudiant démo", cost: 0 },
  { id: "R13-009", room: "C-201", title: "Ordinateur ne démarre pas", urgency: "important", created: -20, progress: 70, blocking: true, reporter: "Mme Benali", cost: 0 },
  { id: "R13-008", room: "B-012", title: "Éclairage défectueux", urgency: "normal", created: -50, progress: 0, blocking: false, reporter: "Étudiant démo", cost: 0 },
  { id: "R13-007", room: "A-203", title: "Prise électrique", urgency: "normal", created: -200, progress: 100, blocking: false, reporter: "M. Haddad", cost: 4500 },
  { id: "R13-006", room: "A-203", title: "Projecteur HS", urgency: "important", created: -400, progress: 100, blocking: false, reporter: "Dr Kaci", cost: 12000 }
];

/* ================= Comptes, faculté et droits ================= */
// [email, nom, profil, faculté, département]  faculté "C" = rectorat : voit tout
const USERS = [
  ["benali@r13.edu", "Mme Benali", "teacher", "T"], ["haddad@r13.edu", "M. Haddad", "teacher", "T"],
  ["amrani@r13.edu", "M. Amrani", "head", "T", "Informatique"], ["saidi@r13.edu", "Mme Saïdi", "head", "T", "Électronique"],
  ["kaci@r13.edu", "Dr Kaci", "lab", "S"], ["doyen@r13.edu", "Pr Mansouri", "dean", "T"], ["salles@r13.edu", "M. Belkacem", "rooms", "T"],
  ["maintenance@r13.edu", "M. Yahia", "maint", "T"], ["agent@r13.edu", "M. Rahmani", "agent", "T"],
  ["etudiant@r13.edu", "Étudiant démo", "student", "T"], ["rectorat@r13.edu", "Rectorat", "rector", "C"]
].map(([email, name, kind, faculty, dept]) => ({ email, name, kind, faculty, dept }));
const KEYS = ["ref", "attr", "res", "val", "cal", "decl", "gest", "tb"];
// 0 aucun, 1 lecture ou partiel, 2 complet (matrice RBAC du CDC)
const P = {
  student: [1, 0, 0, 0, 1, 2, 0, 0], teacher: [1, 0, 2, 0, 1, 2, 0, 0], lab: [1, 0, 2, 0, 1, 2, 0, 0], head: [1, 1, 2, 2, 2, 2, 1, 2],
  dean: [2, 2, 2, 2, 2, 2, 2, 2], rector: [2, 2, 2, 2, 2, 2, 2, 2], rooms: [2, 1, 2, 2, 2, 2, 2, 1], maint: [1, 0, 0, 0, 1, 2, 2, 1], agent: [1, 0, 0, 0, 1, 2, 1, 0]
};
const NAV = [["dash", LayoutDashboard, "tb"], ["rooms", DoorOpen, "ref"], ["assign", ClipboardList, "attr"], ["bookings", CalendarCheck, "res"], ["cal", CalendarDays, "cal"], ["maint", Wrench, "decl"]];

// Ton : teal (principal), amber (en attente), red (refusé / alerte), gray (neutre)
const tone = s => ({ ok: "teal", req: "amber", arb: "amber", no: "red", cancel: "gray" })[s];
function Badge({ tone = "gray", children }) { return <span className={`badge ${tone}`}>{children}</span>; }
function Modal({ title, close, children }) {
  useEffect(() => { const h = e => e.key === "Escape" && close(); window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [close]);
  return <div className="overlay" onMouseDown={e => e.target === e.currentTarget && close()}><div className="modal" role="dialog" aria-label={title}><div className="modal-head"><h2>{title}</h2><button className="icon-btn" aria-label="Close" onClick={close}><X size={18} /></button></div>{children}</div></div>;
}
function Prefs({ lang, setLang, theme, setTheme, t }) {
  return <div className="prefs">
    <label className="select-inline"><Globe size={15} /><select aria-label="Language" value={lang} onChange={e => setLang(e.target.value)}><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option></select></label>
    <button className="icon-btn" aria-label={t("theme")} title={t("theme")} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button>
  </div>;
}

/* ================= Connexion ================= */
function Login({ onLogin, t, ...prefs }) {
  const [email, setEmail] = useState(""), [pwd, setPwd] = useState(""), [err, setErr] = useState(false);
  const submit = e => { e.preventDefault(); const u = USERS.find(x => x.email === email.trim().toLowerCase()); if (u && pwd === "demo") onLogin(u); else setErr(true); };
  return <div className="login">
    <div className="login-top"><div className="brand-line"><GraduationCap size={22} /><span>{t("brand")}</span></div><Prefs t={t} {...prefs} /></div>
    <div className="login-card">
      <h1>{t("loginTitle")}</h1><p className="muted">{t("brandSub")}</p>
      <form onSubmit={submit}>
        <label>{t("email")}<input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" required /></label>
        <label>{t("password")}<input type="password" value={pwd} onChange={e => setPwd(e.target.value)} autoComplete="current-password" required /></label>
        {err && <p className="form-error" role="alert"><AlertTriangle size={15} /> {t("badLogin")}</p>}
        <button className="primary-btn wide">{t("signin")}</button>
        <p className="hint">{t("loginHint")}</p>
      </form>
    </div>
    <div className="demo-list"><h2>{t("demoAccounts")}</h2>
      {USERS.map(u => <button type="button" key={u.email} onClick={() => { setEmail(u.email); setPwd("demo"); setErr(false); }}><span><b>{u.name}</b><small>{t("r_" + u.kind)}</small></span><span className="fac">{u.faculty === "C" ? t("fC") : u.faculty === "T" ? t("fT") : t("fS")}</span></button>)}
    </div>
  </div>;
}

/* ================= Portail ================= */
function Portal({ user, onLogout, t, lang, ...prefs }) {
  const perm = Object.fromEntries(KEYS.map((k, i) => [k, P[user.kind][i]]));
  const pages = NAV.filter(([, , k]) => perm[k] > 0);
  const [page, setPage] = useState(pages[0][0]);
  const [bookings, setBookings] = useState(demoBookings);
  const [tickets, setTickets] = useState(seedTickets);
  const [clock, setClock] = useState(0);
  const [notifs, setNotifs] = useState([{ id: 1, to: ["rooms", "head"], k: "n_req", room: "B-105", read: false }]);
  const [assign, setAssign] = useState(() => Object.fromEntries(ROOMS.filter(r => r.faculty !== "C").map((r, i) => [r.id, i % 9 === 8 ? "" : DEPTS[i % 3]])));
  const [pubd, setPubd] = useState(false);
  const [q, setQ] = useState(""), [menu, setMenu] = useState(false), [bell, setBell] = useState(false), [toast, setToast] = useState("");
  const [modal, setModal] = useState(null), [selRoom, setSelRoom] = useState(null);
  const [fl, setFl] = useState({ b: "", type: "", cap: "", eq: "", st: "" }), [bf, setBf] = useState("all"), [day, setDay] = useState(today);
  const [pg, setPg] = useState({ rooms: 0, assign: 0, bookings: 0, maint: 0 });
  const [fy, setFy] = useState(2026), [fm, setFm] = useState(11);
  const [rEmail, setREmail] = useState("");

  // Périmètre : rectorat = tout ; chef de département = salles de son département ; autres = salles de leur faculté
  const canSee = r => user.kind === "rector" || (r.faculty === user.faculty && (user.kind !== "head" || assign[r.id] === user.dept));
  const vis = ROOMS.filter(canSee);
  const visIds = useMemo(() => new Set(vis.map(r => r.id)), [assign, user]);

  const [form, setForm] = useState({ room: vis[0]?.id || "", date: addDays(today, 1), sIdx: 0, kind: 0, count: 20, title: "", equip: [] });
  const [err, setErr] = useState(null), [alt, setAlt] = useState([]);
  const [tf, setTf] = useState({ room: vis[0]?.id || "", urgency: "normal", title: "", photo: "" }), [recur, setRecur] = useState("");

  useEffect(() => { if (toast) { const x = setTimeout(() => setToast(""), 3200); return () => clearTimeout(x); } }, [toast]);
  useEffect(() => setPg({ rooms: 0, assign: 0, bookings: 0, maint: 0 }), [q, fl, bf, page]);
  // Arrivée par QR code (?reserve=1) : ouvre directement le formulaire de réservation pour demain
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("reserve") && perm.res > 0) {
      openBooking();
      setForm(f => ({ ...f, date: addDays(today, 1) }));
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const blocked = useMemo(() => new Set(tickets.filter(x => x.blocking && x.progress < 100).map(x => x.room)), [tickets]);
  const myB = bookings.filter(b => visIds.has(b.room));
  const myT = tickets.filter(x => visIds.has(x.room));
  const push = (to, k, room = "") => setNotifs(n => [{ id: Date.now() + Math.random(), to, k, room, read: false }, ...n]);
  const mine = notifs.filter(n => n.to.includes(user.kind));
  const unread = mine.filter(n => !n.read).length;
  const lv = (x, c) => x.progress >= 100 ? 0 : c - x.created > 2 * D_H[x.urgency] ? 2 : c - x.created > D_H[x.urgency] ? 1 : 0;
  const level = x => lv(x, clock);
  const go = p => { setPage(p); setMenu(false); setBell(false); };
  const ql = q.toLowerCase();

  /* Contrôles bloquants (RG-04 à RG-10) */
  const check = (d, bk) => {
    const r = ROOM[d.room], s = sessions[d.sIdx];
    if (d.date <= today || d.date > addDays(today, 90)) return { rule: "e_delay" };
    if (wdOf(d.date) >= 5) return { rule: "e_open" };
    if (HOL[d.date]) return { rule: "e_holiday" };
    if (blocked.has(d.room)) return { rule: "e_maint" };
    if (!USE_T[d.kind].includes(r.type)) return { rule: "e_type" };
    if (d.count > (d.kind === 1 ? r.exam : r.capacity)) return { rule: "e_cap" };
    if (d.equip.some(e => !r.equipment.includes(e))) return { rule: "e_equip" };
    const c = bk.find(b => b.room === d.room && b.date === d.date && b.start < s.end && s.start < b.end && !["no", "cancel"].includes(b.status));
    if (c) return rank(d.kind, d.date) < rank(c.kind, d.date) ? { arb: c } : { rule: "e_clash" };
    return {};
  };
  const alternatives = d => {
    const out = [], ok = x => { const c = check(x, bookings); return !c.rule && !c.arb; };
    sessions.forEach((_, i) => { if (i !== d.sIdx && out.length < 3 && ok({ ...d, sIdx: i })) out.push({ room: d.room, sIdx: i }); });
    vis.forEach(r => { if (out.length < 3 && r.id !== d.room && ok({ ...d, room: r.id })) out.push({ room: r.id, sIdx: d.sIdx }); });
    return out;
  };
  const dForm = { ...form, count: +form.count, kind: +form.kind, sIdx: +form.sIdx };
  const preview = modal === "book" ? check(dForm, bookings) : {};
  const submit = e => {
    e.preventDefault(); setAlt([]);
    if (!perm.res) return setErr("e_role");
    const r = check(dForm, bookings);
    if (r.rule) { setErr(r.rule); if (["e_clash", "e_cap", "e_type", "e_maint", "e_equip"].includes(r.rule)) setAlt(alternatives(dForm)); return; }
    const s = sessions[dForm.sIdx];
    setBookings(l => [{ id: Date.now(), room: dForm.room, date: dForm.date, sIdx: dForm.sIdx, kind: dForm.kind, start: s.start, end: s.end, status: r.arb ? "arb" : "req", person: user.name, count: dForm.count, title: form.title.trim() || t("u" + dForm.kind) }, ...l]);
    if (r.arb) push(["rooms", "dean", "head"], "n_arb", dForm.room); else push(["rooms", "head"], "n_req", dForm.room);
    setModal(null); setErr(null); setToast(t(r.arb ? "t_arb" : "t_sent"));
  };
  const setSt = (b, st) => { setBookings(l => l.map(x => x.id === b.id ? { ...x, status: st } : x)); if (st !== "cancel") push(["teacher", "head", "lab"], st === "ok" ? "n_ok" : "n_no", b.room); setToast(t("t_done")); };
  const openBooking = room => { setErr(null); setAlt([]); setForm(f => ({ ...f, room: room || vis[0]?.id || f.room })); setModal("book"); };

  /* Maintenance (RG-12 à RG-14) */
  const declare = e => {
    e.preventDefault();
    const n = tickets.filter(x => x.room === tf.room && x.created > clock - 720).length + 1;
    setTickets(l => [{ id: `R13-${100 + l.length + 1}`, room: tf.room, title: tf.title, urgency: tf.urgency, created: clock, progress: 0, blocking: false, reporter: user.name, cost: 0, photo: tf.photo || "" }, ...l]);
    push(["maint"], "n_ticket", tf.room);
    if (n >= 3) { push(["maint", "dean"], "n_recur", tf.room); setRecur(tf.room); }
    setModal(null); setToast(t("t_ticket")); setTf({ ...tf, title: "", photo: "" });
  };
  const toggleBlock = x => {
    const touched = bookings.filter(b => b.room === x.room && b.date >= today && b.status === "ok").length;
    setTickets(l => l.map(y => y.id === x.id ? { ...y, blocking: !y.blocking } : y));
    if (!x.blocking && touched) push(["teacher", "head", "lab"], "n_block", x.room);
  };
  const step = x => setTickets(l => l.map(y => y.id === x.id ? { ...y, progress: Math.min(100, y.progress + 25) } : y));
  const advance = () => {
    const nc = clock + 24;
    tickets.forEach(x => { if (lv(x, nc) > lv(x, clock)) push(lv(x, nc) === 2 ? ["dean"] : ["maint"], lv(x, nc) === 2 ? "n_esc2" : "n_esc1", x.room); });
    setClock(nc);
  };
  const remaining = x => { const h = x.created + D_H[x.urgency] - clock; return h >= 0 ? `${h} ${t("hours")}` : `${t("late")} ${-h} ${t("hours")}`; };

  /* Listes filtrées et pagination (10 par page) */
  const fRooms = vis.filter(r => `${r.id} ${t(r.type)}`.toLowerCase().includes(ql) && (!fl.b || r.building === fl.b) && (!fl.type || r.type === fl.type) && (!fl.cap || r.capacity >= +fl.cap) && (!fl.eq || r.equipment.includes(fl.eq)) && (!fl.st || (fl.st === "ok") === !blocked.has(r.id)));
  const fAssign = vis.filter(r => r.faculty !== "C" && r.id.toLowerCase().includes(ql));
  const fBook = myB.filter(b => `${b.title} ${b.room} ${b.person}`.toLowerCase().includes(ql) && (bf === "all" || b.status === bf)).sort((a, b) => a.date.localeCompare(b.date) || a.sIdx - b.sIdx);
  const fMaint = [...myT].filter(x => `${x.title} ${x.room} ${x.id}`.toLowerCase().includes(ql)).sort((a, b) => level(b) - level(a));
  const pgOf = (k, list) => { const cur = Math.min(pg[k], Math.max(0, Math.ceil(list.length / PER) - 1)); return list.slice(cur * PER, cur * PER + PER); };
  const pgNav = (k, n) => {
    const pages_ = Math.ceil(n / PER); if (pages_ <= 1) return null;
    const cur = Math.min(pg[k], pages_ - 1);
    return <nav className="pager"><button className="pg-btn" disabled={cur === 0} onClick={() => setPg({ ...pg, [k]: cur - 1 })}><ChevronLeft size={16} />{t("prev")}</button><span>{t("page")} {cur + 1} / {pages_}</span><button className="pg-btn" disabled={cur >= pages_ - 1} onClick={() => setPg({ ...pg, [k]: cur + 1 })}>{t("next")}<ChevronRight size={16} /></button></nav>;
  };

  /* Tableau de bord */
  const todays = myB.filter(b => b.date === today);
  const pending = myB.filter(b => b.status === "req" || b.status === "arb");
  const past = myB.filter(b => b.date < today && b.status === "ok");
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const resRate = pct(myB.filter(b => b.status === "ok" && b.date >= today && b.date <= addDays(today, 6)).length, Math.max(1, vis.length * 6 * 5));
  const realRate = pct(past.filter(b => b.used).length, past.length);
  const week = openDays.filter(d => d >= today).slice(0, 7);
  const wc = week.map(d => myB.filter(b => b.date === d && b.status === "ok").length);
  const maxW = Math.max(1, ...wc);
  // Pannes par mois : tickets réels du périmètre + historique de démonstration pour les mois passés
  const monthName = (y, m) => new Intl.DateTimeFormat(lang === "ar" ? "ar" : lang === "en" ? "en-GB" : "fr", { month: "short" }).format(new Date(y, m, 1));
  const ticketMonth = x => addDays(today, x.created).slice(0, 7);
  const faultCount = (y, m) => {
    const key = `${y}-${String(m + 1).padStart(2, "0")}`;
    const real = myT.filter(x => ticketMonth(x) === key).length;
    const base = key < "2026-12" ? 1 + ((y * 12 + m) * 7) % 4 : 0;
    return real + base;
  };
  const yearMax = Math.max(1, ...Array.from({ length: 12 }, (_, m) => faultCount(fy, m)));
  const fKey = `${fy}-${String(fm + 1).padStart(2, "0")}`;
  const fList = myT.filter(x => ticketMonth(x) === fKey);
  const reportHtml = () => {
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const groups = {};
    myT.forEach(x => { (groups[ticketMonth(x)] ||= []).push(x); });
    const body = Object.keys(groups).sort().reverse().map(k => {
      const [y, m] = k.split("-").map(Number), list = groups[k], cost = list.reduce((s, x) => s + (x.cost || 0), 0);
      return `<h2>${esc(monthName(y, m - 1))} ${y}</h2><p>${list.length} ${esc(t("faultsCount"))} · ${cost} DA</p><table><tr><th>N°</th><th>${esc(t("room"))}</th><th>${esc(t("desc"))}</th><th>${esc(t("urgency"))}</th><th>${esc(t("status"))}</th><th>%</th><th>DA</th></tr>` +
        list.map(x => `<tr><td>${esc(x.id)}</td><td>${esc(x.room)}</td><td>${esc(x.title)}</td><td>${esc(x.urgency)}</td><td>${x.progress >= 100 ? "Clôturée" : "Ouverte"}</td><td>${x.progress}</td><td>${x.cost || 0}</td></tr>`).join("") + "</table>";
    }).join("");
    return `<html><head><meta charset="utf-8"><title>Rapport de maintenance</title><style>body{font-family:Arial;font-size:11pt}h1{color:#115566}h2{color:#115566;margin-top:18pt;border-bottom:1px solid #ccc}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px;font-size:9.5pt}th{background:#eef4f4}</style></head><body><h1>Rapport mensuel de maintenance</h1><p>Université Badji Mokhtar Annaba · ${esc(fmt(today))} · ${esc(user.name)}</p>${body || "<p>—</p>"}</body></html>`;
  };
  const download = () => {
    const blob = new Blob(["\ufeff", reportHtml()], { type: "application/msword" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `rapport-maintenance-${today.slice(0, 7)}.doc`; a.click();
    setToast(t("t_report"));
  };
  const sendMail = () => {
    download();
    const body = `${myT.length} pannes. Le rapport téléchargé est à joindre à ce message.`;
    window.location.href = `mailto:${rEmail}?subject=${encodeURIComponent("Rapport de maintenance R13")}&body=${encodeURIComponent(body)}`;
  };
  const canReport = user.kind === "maint" || user.kind === "rector";
  const Th = ({ k }) => <th>{t(k)}</th>;

  // Calendrier : activités du jour, regroupées par créneau
  const dayB = myB.filter(b => b.date === day && !["no", "cancel"].includes(b.status));

  return <div className="app-shell">
    <div className={`scrim ${menu ? "show" : ""}`} onClick={() => setMenu(false)} />
    <aside className={`sidebar ${menu ? "open" : ""}`}>
      <div className="brand"><img className="brand-logo" src={logo} alt="Université Badji Mokhtar Annaba" /><div><strong>{t("brand")}</strong><small>{t("fT") && (user.faculty === "C" ? t("fC") : user.faculty === "T" ? t("fT") : t("fS"))}</small></div></div>
      <nav>{pages.map(([id, Icon]) => <button key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => go(id)}><Icon size={17} /><span>{t("nav_" + id)}</span>{id === "bookings" && perm.val > 0 && pending.length > 0 && <em>{pending.length}</em>}</button>)}</nav>
      <div className="qr"><img alt="QR" src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(window.location.origin + window.location.pathname + "?reserve=1")}`} /><small>{t("qrHint")}</small></div>
      <div className="sidebar-foot"><b>{user.name}</b><span>{t("r_" + user.kind)}</span><button onClick={onLogout}><LogOut size={14} /> {t("logout")}</button></div>
    </aside>

    <main className="main-content">
      <header className="topbar">
        <button className="icon-btn menu-btn" aria-label="Menu" onClick={() => setMenu(true)}><Menu size={21} /></button>
        <h1>{t("nav_" + page)}</h1>
        <div className="top-actions">
          <label className="search-box"><Search size={15} /><input aria-label={t("search")} placeholder={t("search")} value={q} onChange={e => setQ(e.target.value)} /></label>
          <Prefs t={t} lang={lang} {...prefs} />
          <div className="notif-wrap">
            <button className="icon-btn" aria-label={t("notifs")} onClick={() => setBell(o => !o)}><Bell size={18} />{unread > 0 && <i>{unread}</i>}</button>
            {bell && <div className="notif-pop"><h3>{t("notifs")}</h3>{mine.slice(0, 8).map(n => <div key={n.id} className={n.read ? "" : "unread"}><b>{t(n.k)}</b><small>{n.room}</small></div>)}{mine.length === 0 && <p className="muted">{t("noNotif")}</p>}{unread > 0 && <button className="text-btn" onClick={() => setNotifs(l => l.map(n => n.to.includes(user.kind) ? { ...n, read: true } : n))}>{t("markRead")}</button>}</div>}
          </div>
        </div>
      </header>

      <div className="page">
        {page === "dash" && <>
          <section className="stats">
            {[["stRooms", vis.filter(r => !blocked.has(r.id)).length], ["stToday", todays.length], ["stPending", pending.length], ["stTickets", myT.filter(x => x.progress < 100).length]].map(([k, v]) => <button className="stat" key={k} onClick={() => { const p = k === "stRooms" ? "rooms" : k === "stToday" ? "cal" : k === "stPending" ? "bookings" : "maint"; if (pages.some(x => x[0] === p)) go(p); }}><span>{t(k)}</span><strong>{v}</strong></button>)}
          </section>
          <section className="panel">
            <div className="panel-head"><h2>{t("faultsTitle")}</h2><div className="yr"><button className="icon-btn" aria-label="‹" onClick={() => setFy(y => Math.max(2025, y - 1))} disabled={fy <= 2025}><ChevronLeft size={16} /></button><b>{fy}</b><button className="icon-btn" aria-label="›" onClick={() => setFy(y => Math.min(2026, y + 1))} disabled={fy >= 2026}><ChevronRight size={16} /></button></div></div>
            <div className="fchart">{Array.from({ length: 12 }, (_, m) => { const c = faultCount(fy, m); return <button key={m} className={`fcol ${fm === m ? "on" : ""}`} onClick={() => setFm(m)}><b>{c}</b><span style={{ height: `${Math.max(4, Math.round((c / yearMax) * 140))}px` }} /><small>{monthName(fy, m)}</small></button>; })}</div>
            <h3>{monthName(fy, fm)} {fy} · {faultCount(fy, fm)} {t("faultsCount")}</h3>
            {fList.map(x => <div className="row" key={x.id}><div><b>{x.title}</b><small>{x.id} · {x.room} · {x.reporter}</small></div><Badge tone={x.urgency === "urgent" ? "red" : x.urgency === "important" ? "amber" : "gray"}>{t(x.urgency).split(" ")[0]}</Badge></div>)}
            {!fList.length && <p className="muted">{t("empty")}</p>}
          </section>
          <section className="grid2">
            <div className="panel"><h2>{t("occRes")} · {t("occReal")}</h2>
              <div className="meter"><label>{t("occRes")}<b>{resRate}%</b></label><div><span style={{ width: `${resRate}%` }} /></div></div>
              <div className="meter"><label>{t("occReal")}<b>{realRate}%</b></label><div><span className="alt" style={{ width: `${realRate}%` }} /></div></div>
              {perm.val > 0 && <><h3>{t("toValidate")}</h3>{pending.slice(0, 5).map(b => <div className="row" key={b.id}><div><b>{b.title}</b><small>{b.room} · {fmt(b.date)} · {b.start}</small></div><Badge tone={tone(b.status)}>{t("s_" + b.status)}</Badge></div>)}{!pending.length && <p className="muted">{t("empty")}</p>}</>}
            </div>
            <div className="panel"><h2>{t("lateFirst")}</h2>
              {[...myT].filter(x => x.progress < 100).sort((a, b) => level(b) - level(a)).map(x => <div className="row" key={x.id}><div><b>{x.title}</b><small>{x.id} · {x.room} · {remaining(x)}</small></div><Badge tone={level(x) ? "red" : "gray"}>{level(x) ? t("late") : t(x.urgency).split(" ")[0]}</Badge></div>)}
            </div>
          </section>
        </>}

        {page === "rooms" && <section className="panel">
          <div className="filter-row">
            <select aria-label={t("building")} value={fl.b} onChange={e => setFl({ ...fl, b: e.target.value })}><option value="">{t("building")}: {t("all")}</option>{["A", "B", "C"].map(b => <option key={b} value={b}>{t("building")} {b}</option>)}</select>
            <select aria-label={t("type")} value={fl.type} onChange={e => setFl({ ...fl, type: e.target.value })}><option value="">{t("type")}: {t("all")}</option>{["amphi", "td", "tp", "lab", "meet", "visio"].map(x => <option key={x} value={x}>{t(x)}</option>)}</select>
            <input type="number" min="0" placeholder={t("minCap")} value={fl.cap} onChange={e => setFl({ ...fl, cap: e.target.value })} />
            <select aria-label={t("equip")} value={fl.eq} onChange={e => setFl({ ...fl, eq: e.target.value })}><option value="">{t("equip")}: {t("all")}</option>{EQ.map(x => <option key={x}>{x}</option>)}</select>
            <select aria-label={t("status")} value={fl.st} onChange={e => setFl({ ...fl, st: e.target.value })}><option value="">{t("status")}: {t("all")}</option><option value="ok">{t("available")}</option><option value="no">{t("unavailable")}</option></select>
            <span className="muted">{fRooms.length} {t("results")}</span>
            {perm.res > 0 && <button className="primary-btn push" onClick={() => openBooking()}><Plus size={15} /> {t("newBooking")}</button>}
          </div>
          <div className="table-wrap"><table><thead><tr><Th k="room" /><Th k="building" /><Th k="floor" /><Th k="type" /><Th k="cap" /><Th k="owner" /><Th k="status" /></tr></thead>
            <tbody>{pgOf("rooms", fRooms).map(r => <tr key={r.id} className="click" tabIndex={0} onClick={() => setSelRoom(r)} onKeyDown={e => e.key === "Enter" && setSelRoom(r)}><td><b>{r.id}</b></td><td>{r.building}</td><td>{r.floor}</td><td>{t(r.type)}</td><td>{r.capacity} / {r.max} / {r.exam}</td><td>{t("f" + r.faculty)}</td><td><Badge tone={blocked.has(r.id) ? "red" : "teal"}>{blocked.has(r.id) ? t("unavailable") : t("available")}</Badge></td></tr>)}</tbody></table></div>
          {!fRooms.length && <p className="empty">{t("empty")}</p>}
          {pgNav("rooms", fRooms.length)}
        </section>}

        {page === "assign" && <section className="panel">
          <div className="filter-row"><b>{t("semester")}</b><Badge tone={pubd ? "teal" : "amber"}>{pubd ? t("published") : t("draft")}</Badge>
            {perm.attr === 2 && <><button className="secondary-btn push" onClick={() => setPubd(false)}>{t("copyPrev")}</button><button className="primary-btn" onClick={() => { setPubd(true); push(["head"], "n_pub"); setToast(t("t_pub")); }}>{t("publish")}</button></>}
            {perm.attr === 1 && <span className="muted push">{t("read")}</span>}</div>
          <div className="table-wrap"><table><thead><tr><Th k="room" /><Th k="type" /><Th k="cap" /><Th k="dept" /></tr></thead>
            <tbody>{pgOf("assign", fAssign).map(r => <tr key={r.id}><td><b>{r.id}</b></td><td>{t(r.type)}</td><td>{r.capacity} / {r.max} / {r.exam}</td>
              <td>{perm.attr === 2 ? <select value={assign[r.id]} onChange={e => { setAssign({ ...assign, [r.id]: e.target.value }); setPubd(false); }}><option value="">{t("kept")}</option>{DEPTS.map(d => <option key={d}>{d}</option>)}</select> : assign[r.id] || t("kept")}</td></tr>)}</tbody></table></div>
          {pgNav("assign", fAssign.length)}
        </section>}

        {page === "bookings" && <section className="panel">
          <div className="tabs">{["all", "req", "arb", "ok", "no", "cancel"].map(s => <button key={s} className={`tab ${bf === s ? "on" : ""}`} onClick={() => setBf(s)}>{s === "all" ? t("all") : t("s_" + s)}<em>{s === "all" ? myB.length : myB.filter(b => b.status === s).length}</em></button>)}</div>
          <div className="filter-row"><span className="muted">{fBook.length} {t("results")}</span>{perm.res > 0 && <button className="primary-btn push" onClick={() => openBooking()}><Plus size={15} /> {t("newBooking")}</button>}</div>
          <div className="table-wrap"><table><thead><tr><Th k="activity" /><Th k="room" /><Th k="date" /><Th k="session" /><Th k="status" /><Th k="actions" /></tr></thead>
            <tbody>{pgOf("bookings", fBook).map(b => <tr key={b.id}><td><b>{b.title}</b><small>{b.person} · {t("u" + b.kind)}</small></td><td>{b.room}</td><td>{fmt(b.date)}</td><td>{b.start} – {b.end}</td><td><Badge tone={tone(b.status)}>{t("s_" + b.status)}</Badge></td>
              <td className="acts">{perm.val > 0 && (b.status === "req" || b.status === "arb") && <><button className="mini ok" onClick={() => setSt(b, "ok")}>{t("confirm")}</button><button className="mini no" onClick={() => setSt(b, "no")}>{t("refuse")}</button></>}{b.person === user.name && !["no", "cancel"].includes(b.status) && <button className="mini" onClick={() => setSt(b, "cancel")}>{t("cancel")}</button>}</td></tr>)}</tbody></table></div>
          {pgNav("bookings", fBook.length)}
        </section>}

        {page === "cal" && <section className="panel">
          <div className="day-strip">{days.map(d => <button key={d} className={`day ${day === d ? "on" : ""} ${isOpen(d) ? "" : "off"}`} onClick={() => setDay(d)}><span>{["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"][wdOf(d)]}</span><strong>{+d.slice(8)}</strong></button>)}</div>
          <p className="day-title">{fmt(day)}</p>
          {!isOpen(day) && <p className="note">{HOL[day] ? t("holiday") : t("closedDay")}</p>}
          {day >= EX[0] && day <= EX[1] && <p className="note">{t("examPeriod")}</p>}
          <div className="slots">
            {sessions.map((s, i) => { const items = dayB.filter(b => b.sIdx === i); return <div className="slot" key={i}>
              <div className="slot-time">{s.start}<small>{s.end}</small></div>
              <div className="slot-body">{items.length ? items.map(b => <div className="slot-row" key={b.id}><b>{b.room}</b><span>{b.title}<small>{b.person}</small></span><Badge tone={tone(b.status)}>{t("s_" + b.status)}</Badge></div>) : <p className="muted">{t("noSession")}</p>}
                {[...blocked].filter(r => visIds.has(r)).map(r => <div className="slot-row blocked" key={r}><b>{r}</b><span>{t("blockedRoom")}</span><Badge tone="red">{t("unavailable")}</Badge></div>)}
              </div></div>; })}
          </div>
        </section>}

        {page === "maint" && <section className="panel">
          <div className="filter-row"><button className="primary-btn" onClick={() => setModal("ticket")}><Plus size={15} /> {t("declare")}</button>
            {canReport && <button className="secondary-btn" onClick={() => setModal("report")}><FileText size={15} /> {t("reportBtn")}</button>}
            {perm.gest === 2 && <button className="secondary-btn" onClick={advance}>{t("advanceClock")}</button>}<span className="muted push">{t("clock")} : +{clock} {t("hours")}</span></div>
          {recur && <p className="form-error"><AlertTriangle size={15} /> {recur} · {t("recur")}</p>}
          <div className="table-wrap"><table><thead><tr><th>#</th><Th k="room" /><Th k="title" /><Th k="urgency" /><Th k="due" /><Th k="status" /><Th k="actions" /></tr></thead>
            <tbody>{pgOf("maint", fMaint).map(x => <tr key={x.id}><td>{x.id}</td><td>{x.room}</td><td><b>{x.title}</b><small>{x.reporter}</small>{x.photo && <a className="photo-link" href={x.photo} target="_blank" rel="noreferrer"><Camera size={13} /> {t("photoAdded")}</a>}</td><td><Badge tone={x.urgency === "urgent" ? "red" : x.urgency === "important" ? "amber" : "gray"}>{t(x.urgency).split(" ")[0]}</Badge></td>
              <td>{x.progress >= 100 ? "—" : remaining(x)}{level(x) > 0 && <><br /><Badge tone="red">{t(level(x) === 2 ? "esc2" : "esc1")}</Badge></>}</td>
              <td><div className="bar"><span style={{ width: `${x.progress}%` }} /></div><small>{x.progress}%{x.blocking && x.progress < 100 ? ` · ${t("blocking")}` : ""}</small></td>
              <td className="acts">{perm.gest === 2 && x.progress < 100 && <button className="mini" onClick={() => toggleBlock(x)}>{t("blocking")}</button>}{perm.gest > 0 && x.progress < 100 && <button className="mini ok" onClick={() => step(x)}>{t("step")}</button>}</td></tr>)}</tbody></table></div>
          {pgNav("maint", fMaint.length)}
        </section>}
      </div>
    </main>

    {selRoom && <Modal title={`${t(selRoom.type)} ${selRoom.id}`} close={() => setSelRoom(null)}>
      <dl className="detail"><dt>{t("building")}</dt><dd>{selRoom.building} · {t("floor")} {selRoom.floor}</dd><dt>{t("cap")}</dt><dd>{selRoom.capacity} / {selRoom.max} / {selRoom.exam}</dd><dt>{t("owner")}</dt><dd>{t("f" + selRoom.faculty)}{assign[selRoom.id] ? ` · ${assign[selRoom.id]}` : ""}</dd><dt>{t("equip")}</dt><dd>{selRoom.equipment.join(", ")}</dd></dl>
      <h3>{t("history")}</h3>{tickets.filter(x => x.room === selRoom.id).map(x => <div className="row" key={x.id}><div><b>{x.title}</b><small>{x.id} · {x.progress}%</small></div><span>{x.cost ? `${x.cost} DA` : ""}</span></div>)}
      {perm.res > 0 && !blocked.has(selRoom.id) && <div className="modal-foot"><button className="primary-btn" onClick={() => { const id = selRoom.id; setSelRoom(null); openBooking(id); }}>{t("newBooking")}</button></div>}
    </Modal>}

    {modal === "book" && <Modal title={t("newBooking")} close={() => setModal(null)}>
      <form className="form-grid" onSubmit={submit}>
        <label>{t("room")}<select value={form.room} onChange={e => setForm({ ...form, room: e.target.value })}>{vis.map(r => <option key={r.id} value={r.id}>{r.id} · {t(r.type)} · {r.capacity}</option>)}</select></label>
        <label>{t("date")}<input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
        <label>{t("session")}<select value={form.sIdx} onChange={e => setForm({ ...form, sIdx: e.target.value })}>{sessions.map((s, i) => <option key={i} value={i}>{s.start} – {s.end}</option>)}</select></label>
        <label>{t("usage")}<select value={form.kind} onChange={e => setForm({ ...form, kind: e.target.value })}>{[0, 1, 2, 3, 4, 5].map(k => <option key={k} value={k}>{t("u" + k)}</option>)}</select></label>
        <label className="full">{t("title")}<input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
        <label>{t("people")}<input type="number" min="1" value={form.count} onChange={e => setForm({ ...form, count: e.target.value })} /></label>
        <fieldset><legend>{t("equip")}</legend>{EQ.map(x => <label key={x} className="check"><input type="checkbox" checked={form.equip.includes(x)} onChange={e => setForm({ ...form, equip: e.target.checked ? [...form.equip, x] : form.equip.filter(y => y !== x) })} />{x}</label>)}</fieldset>
        {preview.arb && !err && <p className="note full">{t("arbNote")}</p>}
        {err && <p className="form-error full" role="alert"><AlertTriangle size={15} /> {t(err)}</p>}
        {alt.length > 0 && <div className="full"><b>{t("alts")}</b><div className="alts">{alt.map((a, i) => <button type="button" key={i} onClick={() => { setForm({ ...form, room: a.room, sIdx: a.sIdx }); setErr(null); setAlt([]); }}>{a.room} · {sessions[a.sIdx].start}–{sessions[a.sIdx].end}</button>)}</div></div>}
        <div className="modal-foot full"><button type="button" className="secondary-btn" onClick={() => setModal(null)}>{t("cancel")}</button><button className="primary-btn">{t("sendReq")}</button></div>
      </form>
    </Modal>}

    {modal === "ticket" && <Modal title={t("declare")} close={() => setModal(null)}>
      <form className="form-grid" onSubmit={declare}>
        <label>{t("room")}<select value={tf.room} onChange={e => setTf({ ...tf, room: e.target.value })}>{vis.map(r => <option key={r.id}>{r.id}</option>)}</select></label>
        <label>{t("urgency")}<select value={tf.urgency} onChange={e => setTf({ ...tf, urgency: e.target.value })}>{["urgent", "important", "normal"].map(u => <option key={u} value={u}>{t(u)}</option>)}</select></label>
        <label className="full">{t("desc")}<input required value={tf.title} onChange={e => setTf({ ...tf, title: e.target.value })} /></label>
        <label className="full">{t("photo")}<input type="file" accept="image/*" capture="environment" onChange={e => { const f = e.target.files?.[0]; if (f) setTf(x => ({ ...x, photo: URL.createObjectURL(f) })); }} /></label>
        {tf.photo && <img className="photo-preview full" src={tf.photo} alt="" />}
        <div className="modal-foot full"><button type="button" className="secondary-btn" onClick={() => setModal(null)}>{t("cancel")}</button><button className="primary-btn">{t("declare")}</button></div>
      </form>
    </Modal>}
    {modal === "report" && <Modal title={t("reportBtn")} close={() => setModal(null)}>
      <div className="form-grid">
        <p className="muted full">{t("reportNote")}</p>
        <label className="full">{t("reportEmail")}<input type="email" value={rEmail} onChange={e => setREmail(e.target.value)} placeholder="maintenance@univ.dz" /></label>
        <div className="modal-foot full"><button className="secondary-btn" onClick={download}><Download size={15} /> {t("reportDownload")}</button><button className="primary-btn" disabled={!rEmail} onClick={sendMail}><Mail size={15} /> {t("reportSend")}</button></div>
      </div>
    </Modal>}
    {toast && <div className="toast" role="status"><Check size={16} /> {toast}</div>}
  </div>;
}

/* ================= Racine : langue, thème, session ================= */
export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem("lang") || "fr");
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  const [user, setUser] = useState(null);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"; localStorage.setItem("lang", lang); }, [lang]);
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem("theme", theme); }, [theme]);
  const t = k => (D[k] ? D[k][L[lang]] : k);
  const prefs = { lang, setLang, theme, setTheme };
  return user ? <Portal key={user.email} user={user} onLogout={() => setUser(null)} t={t} {...prefs} /> : <Login onLogin={setUser} t={t} {...prefs} />;
}

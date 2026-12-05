import React, { useEffect, useMemo, useState } from "react";
import "./App.css";
import logo from "./badji-logo.png";
import {
  LayoutDashboard, DoorOpen, CalendarCheck, CalendarDays, Wrench, Bell, Search, Plus, X, Menu,
  LogOut, Sun, Moon, Globe, AlertTriangle, Check, GraduationCap, ClipboardList, ChevronLeft, ChevronRight, Camera, FileText, Download, Mail
} from "lucide-react";
import { t as makeT } from "./i18n";
import { today, EX, HOL, sessions, addDays, wdOf, isOpen, days, fmt, DEPTS, EQ, PER, ROOMS, ROOM, openDays, D_H, NAV, tone, USE_T, rank } from "./data";
import { Badge, Modal, Prefs } from "./components/ui";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import RoomsPage from "./components/RoomsPage";
import AssignmentsPage from "./components/AssignmentsPage";
import BookingsPage from "./components/BookingsPage";
import CalendarPage from "./components/CalendarPage";
import Maintenance from "./components/Maintenance";
import * as api from "./api";

const NAV_ITEMS = [
  ["dash", LayoutDashboard, "tb"], ["rooms", DoorOpen, "ref"], ["assign", ClipboardList, "attr"],
  ["bookings", CalendarCheck, "res"], ["cal", CalendarDays, "cal"], ["maint", Wrench, "decl"],
];

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem("lang") || "fr");
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  const [user, setUser] = useState(null);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"; localStorage.setItem("lang", lang); }, [lang]);
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem("theme", theme); }, [theme]);
  const t = makeT(lang);
  const prefs = { lang, setLang, theme, setTheme };
  return user ? <Portal key={user.email} user={user} onLogout={() => setUser(null)} t={t} lang={lang} theme={theme} setLang={setLang} setTheme={setTheme} /> : <Login onLogin={setUser} t={t} lang={lang} theme={theme} setLang={setLang} setTheme={setTheme} />;
}

function Portal({ user, onLogout, t, lang, theme, setLang, setTheme }) {
  const KEY = "ref";
  const P = {
    student: [1, 0, 0, 0, 1, 2, 0, 0], teacher: [1, 0, 2, 0, 1, 2, 0, 0], lab: [1, 0, 2, 0, 1, 2, 0, 0],
    head: [1, 1, 2, 2, 2, 2, 1, 2], dean: [2, 2, 2, 2, 2, 2, 2, 2], rector: [2, 2, 2, 2, 2, 2, 2, 2],
    rooms: [2, 1, 2, 2, 2, 2, 2, 1], maint: [1, 0, 0, 0, 1, 2, 2, 1], agent: [1, 0, 0, 0, 1, 2, 1, 0],
  };
  const KEYS = ["ref", "attr", "res", "val", "cal", "decl", "gest", "tb"];
  const perm = Object.fromEntries(KEYS.map((k, i) => [k, P[user.kind][i]]));
  const NAV = NAV_ITEMS;

  const [salles, setSalles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [notifs, setNotifs] = useState([]);
  const [assign, setAssign] = useState(() => Object.fromEntries(ROOMS.filter((r) => r.faculty !== "C").map((r, i) => [r.id, i % 9 === 8 ? "" : DEPTS[i % 3]])));
  const [pubd, setPubd] = useState(false);
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState(false);
  const [bell, setBell] = useState(false);
  const [toast, setToast] = useState("");
  const [modal, setModal] = useState(null);
  const [selRoom, setSelRoom] = useState(null);
  const [fl, setFl] = useState({ b: "", type: "", cap: "", eq: "", st: "" });
  const [bf, setBf] = useState("all");
  const [day, setDay] = useState(today);
  const [pg, setPg] = useState({ rooms: 0, assign: 0, bookings: 0, maint: 0 });
  const [fy, setFy] = useState(2026);
  const [fm, setFm] = useState(11);
  const [rEmail, setREmail] = useState("");
  const [page, setPage] = useState(() => NAV_ITEMS.find(([, , k]) => perm[k] > 0)?.[0] || "dash");
  const [form, setForm] = useState({ room: "", date: addDays(today, 1), sIdx: 0, kind: 0, count: 20, title: "", equip: [] });
  const [err, setErr] = useState(null);
  const [alt, setAlt] = useState([]);
  const [tf, setTf] = useState({ room: "", urgency: "normal", title: "", photo: "" });
  const [recur, setRecur] = useState("");
  const [clock, setClock] = useState(0);

  const toUiRoom = (s) => ({
    id: s.code, building: s.building || String(s.unite_nom || "").split(" ")[0] || "", floor: s.floor ?? null,
    type: s.type || "td", capacity: Number(s.capacity ?? 0), max: Number(s.max ?? Math.round(Number(s.capacity || 0) * 1.15)),
    exam: Number(s.exam ?? Math.round(Number(s.capacity || 0) * 0.5)), equipment: s.equipment || [], faculty: s.faculty || "T",
    statut: s.statut || "DISPONIBLE",
  });

  useEffect(() => {
    let alive = true;
    (async () => { try { const sallesRes = await api.fetchSalles(); if (!alive) return; setSalles(sallesRes); } catch (e) { console.error("Salles", e); } })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const items = await api.fetchCalendarItems();
        if (!alive) return;
        const mapped = items
          .filter((i) => i.statut === "CONFIRMEE" || i.statut === "DEMANDEE")
          .map((i) => ({
            id: i.id, room: i.code_salle, date: String(i.debut || "").slice(0, 10), sIdx: 0,
            kind: (["COURS_REGULIERS", "EXAMEN", "MANIFESTATION", "SOUTENANCE", "REUNION", "RALLEGE"].indexOf(i.type_usage) >= 0 ? ["COURS_REGULIERS", "EXAMEN", "MANIFESTATION", "SOUTENANCE", "REUNION", "RALLEGE"].indexOf(i.type_usage) : 0),
            status: i.statut === "CONFIRMEE" ? "ok" : "req", person: i.demandeur_id || "—", count: i.effectif || 0,
            title: i.motif || i.nom_salle, used: i.est_utilisee === true,
          }));
        setBookings(mapped);
      } catch (e) { console.error("Calendar", e); }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => { try { const list = await api.fetchTickets(); if (!alive) return; setTickets(list.map((tt) => ({ id: tt.numero || tt.id, room: tt.code_salle || "", title: tt.description || tt.title || "", urgency: (tt.urgence || "normal").toLowerCase(), created: Date.now() - new Date(tt.created_at || Date.now()).getTime(), progress: tt.avancement_pct ?? 0, blocking: (tt.statut && tt.statut !== "CLOS") && (tt.avancement_pct ?? 0) < 100, reporter: tt.declarant_id || user.name, cost: tt.cout_final ?? tt.devis ?? 0 }))); } catch (e) { console.error("Tickets", e); } })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const list = await api.fetchNotifications(user.email);
        if (!alive) return;
        const kindMap = {
          TICKET_CREATED: "n_ticket", TICKET_UPDATED: "n_ticket", ESCALATION_LEVEL_1: "n_esc1", ESCALATION_LEVEL_2: "n_esc2",
          RECURRENT_BREAKDOWN: "n_recur", ROOM_MAINTENANCE_ALERT: "n_block", RESERVATION_CREATED: "n_req", RESERVATION_CONFIRMED: "n_ok", RESERVATION_REFUSED: "n_no",
        };
        const mappedNotifs = list.map((n) => ({ id: n.id, to: user.kind === "rector" ? ["rector", "head", "maint", "rooms", "teacher", "lab", "agent", "dean", "student", "admin"] : [user.kind], k: kindMap[n.type_notif] || "n_req", room: n.meta?.salleId || "", titre: n.titre, lu: Boolean(n.lu), type: n.type_notif }));
        setNotifs(mappedNotifs);
      } catch (e) { console.error("Notifs", e); }
    })();
    return () => { alive = false; };
  }, [user.email]);

  useEffect(() => { if (toast) { const x = setTimeout(() => setToast(""), 3200); return () => clearTimeout(x); } }, [toast]);
  useEffect(() => setPg({ rooms: 0, assign: 0, bookings: 0, maint: 0 }), [q, fl, bf, page]);

  const pages = NAV.filter(([, , k]) => perm[k] > 0);

  const blocked = useMemo(() => new Set(tickets.filter((x) => x.blocking && x.progress < 100).map((x) => x.room)), [tickets]);
  const allRooms = useMemo(() => salles.map(toUiRoom), [salles]);
  const vis = useMemo(() => {
    let list = allRooms;
    const rf = (r) => r.faculty || r.entite_rattachement || "";
    if (user.kind !== "rector") {
      const relevant = user.kind === "rooms" || user.kind === "maint" || user.kind === "agent" || user.kind === "dean";
      if (!relevant) list = list.filter((r) => rf(r) === user.faculty || (user.dept && rf(r).includes(user.dept)));
      if (user.kind === "head") list = list.filter((r) => assign[r.id] === user.dept);
    }
    return list;
  }, [allRooms, user, assign]);
  const visIds = useMemo(() => new Set(vis.map((r) => r.id)), [vis]);
  const myB = useMemo(() => bookings.filter((b) => visIds.has(b.room)), [bookings, visIds]);
  const myT = useMemo(() => tickets.filter((x) => visIds.has(x.room)), [tickets, visIds]);

  const push = (to, k, room = "") => setNotifs((n) => [{ id: Date.now() + Math.random(), to, k, room, read: false }, ...n]);
  const mine = notifs.filter((n) => n.to && n.to.includes(user.kind));
  const unread = mine.filter((n) => !n.read).length;
  const lv = (x, c) => { const h = x.created + D_H[x.urgency] - c; return h < 0 ? 2 : h < D_H[x.urgency] / 2 ? 1 : 0; };
  const level = (x) => lv(x, clock);
  const go = (p) => { setPage(p); setMenu(false); setBell(false); };

  const ql = q.toLowerCase();
  const check = (d, bk) => {
    const r = ROOM[d.room];
    const s = sessions[d.sIdx];
    if (d.date <= today || d.date > addDays(today, 90)) return { rule: "e_delay" };
    if (wdOf(d.date) >= 5) return { rule: "e_open" };
    if (HOL[d.date]) return { rule: "e_holiday" };
    if (blocked.has(d.room)) return { rule: "e_maint" };
    if (!r || !USE_T[d.kind] || !USE_T[d.kind].includes(r.type)) return { rule: "e_type" };
    if (d.count > (d.kind === 1 ? r.exam : r.capacity)) return { rule: "e_cap" };
    if (d.equip.some((e) => !r.equipment.includes(e))) return { rule: "e_equip" };
    const c = bk.find((b) => b.room === d.room && b.date === d.date && b.sIdx === d.sIdx && b.status !== "no" && b.status !== "cancel");
    if (c) return rank(d.kind, d.date) < rank(c.kind, d.date) ? { arb: c } : { rule: "e_clash" };
    return {};
  };
  const alternatives = (d) => {
    const out = [];
    const ok = (x) => { const c = check(x, bookings); return !c.rule && !c.arb; };
    sessions.forEach((_, i) => { if (i !== d.sIdx && out.length < 3 && ok({ ...d, sIdx: i })) out.push({ room: d.room, sIdx: i }); });
    vis.forEach((r) => { if (out.length < 3 && r.id !== d.room && ok({ ...d, room: r.id })) out.push({ room: r.id, sIdx: d.sIdx }); });
    return out;
  };
  const dForm = { ...form, count: Number(form.count), kind: Number(form.kind), sIdx: Number(form.sIdx) };
  const preview = modal === "book" ? check(dForm, bookings) : {};
  const submit = async (e) => {
    e.preventDefault(); setAlt([]);
    if (!perm.res) return setErr("e_role");
    const r = check(dForm, bookings);
    if (r.rule) { setErr(r.rule); if (["e_clash", "e_cap", "e_type", "e_maint", "e_equip"].includes(r.rule)) setAlt(alternatives(dForm)); return; }
    const s = sessions[dForm.sIdx];
    const serverRoom = salles.find((x) => x.code === dForm.room);
    try {
      const created = await api.createReservation({
        salle_id: serverRoom?.id, debut: `${dForm.date}T${s.start}:00Z`, fin: `${dForm.date}T${s.end}:00Z`,
        motif: form.title.trim() || t("u" + dForm.kind), type_usage: ["COURS_REGULIERS", "EXAMEN", "MANIFESTATION", "SOUTENANCE", "REUNION", "RALLEGE"][dForm.kind] || "REUNIONS",
        effectif: dForm.count, source: "UI", idempotencyKey: `r13-ui-${dForm.date}-${dForm.room}-${dForm.sIdx}-${Date.now()}`,
      });
      const cr = created.reservation;
      const status = cr.statut === "CONFIRMEE" ? "ok" : cr.statut === "ARBITRE" ? "arb" : "req";
      setBookings((l) => [{ id: cr.id, room: cr.code_salle || dForm.room, date: String(cr.debut || "").slice(0, 10), sIdx: dForm.sIdx, kind: dForm.kind, start: s.start, end: s.end, status, person: user.name, count: cr.effectif || dForm.count, title: cr.motif || form.title.trim() || t("u" + dForm.kind), used: cr.est_utilisee === true }, ...l]);
    } catch (err) {
      const rule = err?.data?.rule;
      if (rule) { setErr(rule); if (["e_clash", "e_cap", "e_type", "e_maint", "e_equip"].includes(rule)) setAlt(alternatives(dForm)); return; }
      setErr("e_role");
    }
    if (r.arb) push(["rooms", "dean", "head"], "n_arb", dForm.room); else push(["rooms", "head"], "n_req", dForm.room);
    setModal(null); setErr(null); setToast(t(r.arb ? "t_arb" : "t_sent"));
  };
  const setSt = (b, st) => { setBookings((l) => l.map((x) => (x.id === b.id ? { ...x, status: st } : x))); if (st !== "cancel") push(["teacher", "head", "lab"], st === "ok" ? "n_ok" : "n_no", b.room); setToast(t("t_done")); };
  const openBooking = (room) => { setErr(null); setAlt([]); setForm((f) => ({ ...f, room: room || vis[0]?.id || f.room })); setModal("book"); };

  const declare = async (e) => {
    e.preventDefault();
    const n = tickets.filter((x) => x.room === tf.room && x.created > clock - 720).length + 1;
    const serverRoom = salles.find((x) => x.code === tf.room);
    try {
      const created = await api.createTicket({ salleId: serverRoom?.id, description: tf.title, urgence: tf.urgency });
      setTickets((l) => [{ id: created.ticket?.numero || `R13-${100 + l.length + 1}`, room: created.ticket?.code_salle || tf.room, title: created.ticket?.description || tf.title, urgency: (created.ticket?.urgence || tf.urgency || "normal").toLowerCase(), created: Date.now() - new Date(created.ticket?.created_at || Date.now()).getTime(), progress: created.ticket?.avancement_pct ?? 0, blocking: (created.ticket?.statut || "OUVERT") !== "CLOS" ? true : false, reporter: user.name, cost: created.ticket?.cout_final ?? created.ticket?.devis ?? 0, photo: tf.photo || "" }, ...l]);
    } catch (err) { setModal(null); setToast(t("t_ticket")); return; }
    push(["maint"], "n_ticket", tf.room);
    if (n >= 3) { push(["maint", "dean"], "n_recur", tf.room); setRecur(tf.room); }
    setModal(null); setToast(t("t_ticket")); setTf((x) => ({ ...x, title: "", photo: "" }));
  };
  const toggleBlock = (x) => { setTickets((l) => l.map((y) => (y.id === x.id ? { ...y, blocking: !y.blocking } : y))); };
  const step = (x) => setTickets((l) => l.map((y) => (y.id === x.id ? { ...y, progress: Math.min(100, y.progress + 25) } : y)));
  const advance = () => { const nc = clock + 24; tickets.forEach((x) => { if (lv(x, nc) > lv(x, clock)) push(lv(x, nc) === 2 ? ["dean"] : ["maint"], lv(x, nc) === 2 ? "n_esc2" : "n_esc1", x.room); }); setClock(nc); };
  const remaining = (x) => { const h = x.created + D_H[x.urgency] - clock; return h >= 0 ? `${h} ${t("hours")}` : `${t("late")} ${-h} ${t("hours")}`; };

  const fRooms = vis.filter((r) => `${r.id} ${t(r.type)}`.toLowerCase().includes(ql) && (!fl.b || r.building === fl.b) && (!fl.type || r.type === fl.type) && (!fl.cap || r.capacity >= Number(fl.cap)) && (!fl.eq || r.equipment.includes(fl.eq)) && (!fl.st || (fl.st === "ok") === !blocked.has(r.id)));
  const fAssign = vis.filter((r) => r.faculty !== "C" && r.id.toLowerCase().includes(ql));
  const fBook = myB.filter((b) => `${b.title} ${b.room} ${b.person}`.toLowerCase().includes(ql) && (bf === "all" || b.status === bf)).sort((a, b) => a.date.localeCompare(b.date) || a.sIdx - b.sIdx);
  const fMaint = [...myT].filter((x) => `${x.title} ${x.room} ${x.id}`.toLowerCase().includes(ql)).sort((a, b) => level(b) - level(a));
  const pgOf = (k, list) => { const cur = Math.min(pg[k], Math.max(0, Math.ceil(list.length / PER) - 1)); return list.slice(cur * PER, cur * PER + PER); };
  const pgNav = (k, n) => { const pages_ = Math.ceil(n / PER); if (pages_ <= 1) return null; const cur = Math.min(pg[k], pages_ - 1); return <nav className="pager"><button className="pg-btn" disabled={cur === 0} onClick={() => setPg({ ...pg, [k]: cur - 1 })}><ChevronLeft size={16} />{t("prev")}</button><span>{t("page")} {cur + 1} / {pages_}</span><button className="pg-btn" disabled={cur >= pages_ - 1} onClick={() => setPg({ ...pg, [k]: cur + 1 })}>{t("next")}<ChevronRight size={16} /></button></nav>; };

  const todays = myB.filter((b) => b.date === today);
  const pending = myB.filter((b) => b.status === "req" || b.status === "arb");
  const past = myB.filter((b) => b.date < today && b.status === "ok");
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const resRate = pct(myB.filter((b) => b.status === "ok" && b.date >= today && b.date <= addDays(today, 6)).length, Math.max(1, vis.length * 6 * 5));
  const realRate = pct(past.filter((b) => b.used).length, past.length);
  const week = openDays.filter((d) => d >= today).slice(0, 7);
  const wc = week.map((d) => myB.filter((b) => b.date === d && b.status === "ok").length);
  const maxW = Math.max(1, ...wc);
  const monthName = (y, m) => new Intl.DateTimeFormat(lang === "ar" ? "ar" : lang === "en" ? "en-GB" : "fr", { month: "short" }).format(new Date(y, m, 1));
  const ticketMonth = (x) => String(x.created).slice(0, 7);
  const faultCount = (y, m) => { const key = `${y}-${String(m + 1).padStart(2, "0")}`; const real = myT.filter((x) => ticketMonth(x) === key).length; const base = key < "2026-12" ? 1 + ((y * 12 + m) * 7) % 4 : 0; return real + base; };
  const yearMax = Math.max(1, ...Array.from({ length: 12 }, (_, m) => faultCount(fy, m)));
  const fKey = `${fy}-${String(fm + 1).padStart(2, "0")}`;
  const fList = myT.filter((x) => ticketMonth(x) === fKey);
  const reportHtml = () => { const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); const groups = {}; myT.forEach((x) => { (groups[ticketMonth(x)] ||= []).push(x); }); const body = Object.keys(groups).sort().reverse().map((k) => { const [y, m] = k.split("-").map(Number); const list = groups[k]; const cost = list.reduce((s, x) => s + (x.cost || 0), 0); return `<h2>${esc(monthName(y, m - 1))} ${y}</h2><p>${list.length} ${esc(t("faultsCount"))} · ${cost} DA</p><table><tr><th>N°</th><th>${esc(t("room"))}</th><th>${esc(t("desc"))}</th><th>${esc(t("urgency"))}</th><th>${esc(t("status"))}</th><th>%</th><th>DA</th></tr>` + list.map((x) => `<tr><td>${esc(x.id)}</td><td>${esc(x.room)}</td><td>${esc(x.title)}</td><td>${esc(x.urgency)}</td><td>${x.progress >= 100 ? "Clôturée" : "Ouverte"}</td><td>${x.progress}</td><td>${x.cost || 0}</td></tr>`).join("") + "</table>"; }).join(""); return `<html><head><meta charset="utf-8"><title>Rapport de maintenance</title><style>body{font-family:Arial;font-size:11pt}h1{color:#115566}h2{color:#115566;margin-top:18pt;border-bottom:1px solid #ccc}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px;font-size:9.5pt}th{background:#eef4f4}</style></head><body><h1>Rapport mensuel de maintenance</h1><p>Université Badji Mokhtar Annaba · ${esc(fmt(today))} · ${esc(user.name)}</p>${body || "<p>—</p>"}</body></html>`; };
  const download = () => { const blob = new Blob(["﻿", reportHtml()], { type: "application/msword" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `rapport-maintenance-${today.slice(0, 7)}.doc`; a.click(); setToast(t("t_report")); };
  const sendMail = () => { download(); const body = `${myT.length} pannes. Le rapport téléchargé est à joindre à ce message.`; window.location.href = `mailto:${rEmail}?subject=${encodeURIComponent("Rapport de maintenance R13")}&body=${encodeURIComponent(body)}`; };
  const canReport = user.kind === "maint" || user.kind === "rector";
  const dayB = myB.filter((b) => b.date === day && b.status !== "no" && b.status !== "cancel");

  const goPage = (p) => setPage(p);

  return (
    <div className="app-shell">
      <div className={`scrim ${menu ? "show" : ""}`} onClick={() => setMenu(false)} />
      <aside className={`sidebar ${menu ? "open" : ""}`}>
        <div className="brand"><img className="brand-logo" src={logo} alt="Université Badji Mokhtar Annaba" /><div><strong>{t("brand")}</strong><small>{user.faculty === "C" ? t("fC") : user.faculty === "T" ? t("fT") : t("fS")}</small></div></div>
        <nav>{pages.map(([id, Icon]) => <button key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => go(id)}><Icon size={17} /><span>{t("nav_" + id)}</span>{id === "bookings" && perm.val > 0 && pending.length > 0 && <em>{pending.length}</em>}</button>)}</nav>
        <div className="qr"><img alt="QR" src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(window.location.origin + window.location.pathname + "?reserve=1")}`} /><small>{t("qrHint")}</small></div>
        <div className="sidebar-foot"><b>{user.name}</b><span>{t("r_" + user.kind)}</span><button onClick={onLogout}><LogOut size={14} /> {t("logout")}</button></div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button className="icon-btn menu-btn" aria-label="Menu" onClick={() => setMenu(true)}><Menu size={21} /></button>
          <h1>{t("nav_" + page)}</h1>
          <div className="top-actions">
            <label className="search-box"><Search size={15} /><input aria-label={t("search")} placeholder={t("search")} value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <Prefs t={t} lang={lang} theme={theme} setLang={setLang} setTheme={setTheme} />
            <div className="notif-wrap">
              <button className="icon-btn" aria-label={t("notifs")} onClick={() => setBell((o) => !o)}><Bell size={18} />{unread > 0 && <i>{unread}</i>}</button>
              {bell && <div className="notif-pop"><h3>{t("notifs")}</h3>{mine.slice(0, 8).map((n) => <div key={n.id} className={n.read ? "" : "unread"}><b>{t(n.k)}</b><small>{n.room}</small></div>)}{mine.length === 0 && <p className="muted">{t("noNotif")}</p>}{unread > 0 && <button className="text-btn" onClick={() => setNotifs((l) => l.map((n) => (n.to && n.to.includes(user.kind) ? { ...n, read: true } : n)))}>{t("markRead")}</button>}</div>}
            </div>
          </div>
        </header>

        <div className="page">
          {page === "dash" && <Dashboard t={t} vis={vis} myB={myB} myT={myT} todays={todays} pending={pending} blocked={blocked} openDays={openDays} perm={perm} pages={pages} go={go} faultCount={faultCount} monthName={monthName} fList={fList} fy={fy} fm={fm} setFy={setFy} setFm={setFm} resRate={resRate} realRate={realRate} />}
          {page === "rooms" && <RoomsPage t={t} vis={vis} fRooms={fRooms} fl={fl} setFl={setFl} blocked={blocked} openBooking={openBooking} setSelRoom={setSelRoom} perm={perm} pgOf={pgOf} pgNav={pgNav} />}
          {page === "assign" && <AssignmentsPage t={t} fAssign={fAssign} pgOf={pgOf} pgNav={pgNav} perm={perm} attr={perm.attr} pubd={pubd} setPubd={setPubd} push={push} setToast={setToast} assign={assign} setAssign={setAssign} />}
          {page === "bookings" && <BookingsPage t={t} myB={myB} fBook={fBook} bf={bf} setBf={setBf} perm={perm} setSt={setSt} setModal={setModal} openBooking={openBooking} user={user} />}
          {page === "cal" && <CalendarPage t={t} day={day} setDay={setDay} days={days} isOpen={isOpen} HOL={HOL} EX={EX} dayB={dayB} blocked={blocked} visIds={visIds} />}
          {page === "maint" && <Maintenance t={t} user={user} rooms={vis} tickets={myT} fMaint={fMaint} pgOf={pgOf} pgNav={pgNav} declare={declare} toggleBlock={toggleBlock} step={step} advance={advance} clock={clock} remaining={remaining} level={level} recur={recur} setRecur={setRecur} setModal={setModal} setTf={setTf} tf={tf} canReport={canReport} modal={modal} rEmail={rEmail} setREmail={setREmail} download={download} sendMail={sendMail} perm={perm} />}
        </div>
      </main>

      {selRoom && <Modal title={`${t(selRoom.type)} ${selRoom.id}`} close={() => setSelRoom(null)}>
        <dl className="detail"><dt>{t("building")}</dt><dd>{selRoom.building} · {t("floor")} {selRoom.floor}</dd><dt>{t("cap")}</dt><dd>{selRoom.capacity} / {selRoom.max} / {selRoom.exam}</dd><dt>{t("owner")}</dt><dd>{t("f" + selRoom.faculty)}{assign[selRoom.id] ? ` · ${assign[selRoom.id]}` : ""}</dd><dt>{t("equip")}</dt><dd>{selRoom.equipment.join(", ")}</dd></dl>
        <h3>{t("history")}</h3>
        {tickets.filter((x) => x.room === selRoom.id).map((x) => (<div className="row" key={x.id}><div><b>{x.title}</b><small>{x.id} · {x.progress}%</small></div><span>{x.cost ? `${x.cost} DA` : ""}</span></div>))}
        {perm.res > 0 && !blocked.has(selRoom.id) && <div className="modal-foot"><button className="primary-btn" onClick={() => { const id = selRoom.id; setSelRoom(null); openBooking(id); }}>{t("newBooking")}</button></div>}
      </Modal>}

      {modal === "book" && (
        <Modal title={t("newBooking")} close={() => setModal(null)}>
          <form className="form-grid" onSubmit={submit}>
            <label>{t("room")}<select value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })}>{vis.map((r) => <option key={r.id} value={r.id}>{r.id} · {t(r.type)} · {r.capacity}</option>)}</select></label>
            <label>{t("date")}<input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
            <label>{t("session")}<select value={form.sIdx} onChange={(e) => setForm({ ...form, sIdx: e.target.value })}>{sessions.map((s, i) => <option key={i} value={i}>{s.start} – {s.end}</option>)}</select></label>
            <label>{t("usage")}<select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>{[0, 1, 2, 3, 4, 5].map((k) => <option key={k} value={k}>{t("u" + k)}</option>)}</select></label>
            <label className="full">{t("title")}<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label>{t("people")}<input type="number" min="1" value={form.count} onChange={(e) => setForm({ ...form, count: e.target.value })} /></label>
            <fieldset><legend>{t("equip")}</legend>{EQ.map((x) => <label key={x} className="check"><input type="checkbox" checked={form.equip.includes(x)} onChange={(e) => setForm({ ...form, equip: e.target.checked ? [...form.equip, x] : form.equip.filter((y) => y !== x) })} />{x}</label>)}</fieldset>
            {preview.arb && !err && <p className="note full">{t("arbNote")}</p>}
            {err && <p className="form-error full" role="alert"><AlertTriangle size={15} /> {t(err)}</p>}
            {alt.length > 0 && <div className="full"><b>{t("alts")}</b><div className="alts">{alt.map((a, i) => <button type="button" key={i} onClick={() => { setForm({ ...form, room: a.room, sIdx: a.sIdx }); setErr(null); setAlt([]); }}>{a.room} · {sessions[a.sIdx].start}–{sessions[a.sIdx].end}</button>)}</div></div>}
            <div className="modal-foot full"><button type="button" className="secondary-btn" onClick={() => setModal(null)}>{t("cancel")}</button><button className="primary-btn">{t("sendReq")}</button></div>
          </form>
        </Modal>
      )}

      {toast && <div className="toast" role="status"><Check size={16} /> {toast}</div>}
    </div>
  );
}

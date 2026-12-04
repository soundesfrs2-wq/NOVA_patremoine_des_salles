import React from 'react';
import { useEffect, useMemo, useState } from "react";
import {
  fetchSalles,
  fetchCalendarItems,
  fetchTickets,
  createTicket,
  updateTicket,
  fetchNotifications,
  subscribeCalendarStream,
} from "./api";

import {
  LayoutDashboard, University, Building2, DoorOpen, CalendarDays,
  Wrench, Bell, Search, Plus, ChevronRight, ChevronDown, Users,
  MapPin, Clock3, CheckCircle2, AlertTriangle, X, Menu, Filter,
  Monitor, Snowflake, Accessibility, Wifi, Projector, ClipboardList,
  CalendarCheck, Settings, LogOut, MoreHorizontal, ArrowUpRight,
  ShieldCheck, GraduationCap, BookOpen, CircleHelp
} from "lucide-react";

const initialRooms = [
  { id:"A-101", name:"Salle A-101", building:"Bâtiment A", floor:"1er étage", department:"Informatique", type:"TD/TP", capacity:48, max:55, status:"Disponible", equipment:["Vidéoprojecteur","Tableau","Wi-Fi","Climatisation","Accès PMR"] },
  { id:"A-102", name:"Amphi A-102", building:"Bâtiment A", floor:"1er étage", department:"Informatique", type:"Amphithéâtre", capacity:120, max:140, status:"Disponible", equipment:["Vidéoprojecteur","Tableau","Wi-Fi","Climatisation"] },
  { id:"A-203", name:"Labo A-203", building:"Bâtiment A", floor:"2e étage", department:"Télécommunications", type:"Laboratoire pédagogique", capacity:24, max:28, status:"Maintenance", equipment:["Ordinateurs","Wi-Fi","Électricité"] },
  { id:"B-012", name:"Salle B-012", building:"Bâtiment B", floor:"Rez-de-chaussée", department:"Électronique", type:"TD/TP", capacity:36, max:40, status:"Disponible", equipment:["Vidéoprojecteur","Tableau","Wi-Fi","Accès PMR"] },
  { id:"B-105", name:"Salle B-105", building:"Bâtiment B", floor:"1er étage", department:"Télécommunications", type:"Réunion", capacity:18, max:20, status:"Disponible", equipment:["Écran","Wi-Fi","Climatisation"] },
  { id:"C-201", name:"Labo C-201", building:"Bâtiment C", floor:"2e étage", department:"Électronique", type:"Laboratoire pédagogique", capacity:20, max:24, status:"Maintenance", equipment:["Ordinateurs","Vidéoprojecteur","Wi-Fi"] },
  { id:"C-301", name:"Salle C-301", building:"Bâtiment C", floor:"3e étage", department:"Informatique", type:"Visioconférence", capacity:16, max:18, status:"Disponible", equipment:["Caméra","Écran","Wi-Fi","Climatisation"] },
  { id:"C-105", name:"Espace sportif C-105", building:"Bâtiment C", floor:"Rez-de-chaussée", department:"Électronique", type:"Espace sportif", capacity:30, max:35, status:"Disponible", equipment:["Accès PMR"] }
];

const seedBookings = [
  {id:1,room:"A-101",title:"Cours régulier — Analyse",date:"2026-12-04",start:"08:00",end:"10:00",kind:"Cours régulier",status:"Confirmée",person:"Mme. Benali",count:42},
  {id:2,room:"A-102",title:"Examen — Réseaux",date:"2026-12-04",start:"10:00",end:"12:00",kind:"Examen",status:"Confirmée",person:"M. Haddad",count:110},
  {id:3,room:"B-105",title:"Réunion département",date:"2026-12-04",start:"11:00",end:"12:00",kind:"Réunion",status:"Demandée",person:"M. Amrani",count:12},
  {id:4,room:"B-012",title:"Travail de groupe",date:"2026-12-04",start:"14:00",end:"16:00",kind:"Réunion",status:"Confirmée",person:"Étudiant démo",count:8},
  {id:5,room:"A-101",title:"TD — Probabilités",date:"2026-12-05",start:"09:00",end:"11:00",kind:"Cours régulier",status:"Confirmée",person:"Mme. Benali",count:40},
  {id:6,room:"C-301",title:"Soutenance",date:"2026-12-05",start:"13:00",end:"15:00",kind:"Événement",status:"Confirmée",person:"M. Saïdi",count:14}
];

const seedTickets = [
  {id:"R13-010",room:"A-203",title:"Climatisation en panne",urgency:"Élevée",status:"Planifiée",progress:45,reporter:"Étudiant démo",date:"03/12/2026"},
  {id:"R13-009",room:"C-201",title:"Ordinateur ne démarre pas",urgency:"Moyenne",status:"En cours",progress:70,reporter:"Mme. Benali",date:"02/12/2026"},
  {id:"R13-008",room:"B-012",title:"Éclairage défectueux",urgency:"Faible",status:"Nouveau",progress:0,reporter:"Étudiant démo",date:"02/12/2026"}
];

const nav = [
  ["Vue d'ensemble","dashboard",LayoutDashboard],
  ["Facultés & départements","faculties",University],
  ["Salles","rooms",DoorOpen],
  ["Réservations","bookings",CalendarCheck],
  ["Calendrier","calendar",CalendarDays],
  ["Maintenance","maintenance",Wrench]
];
const facultyData = [
  {name:"Faculté de Technologie",departments:["Génie civil","Génie mécanique","Électronique","Électrotechnique","Génie des procédés","Métallurgie","Informatique","Hydraulique"]},
  {name:"Faculté des Sciences",departments:["Mathématiques","Physique","Chimie","Biologie","Sciences de la mer","Biochimie"]},
  {name:"Faculté des Sciences de la Terre",departments:["Géologie","Mines","Aménagement du territoire (urbain et régional)","Architecture"]},
  {name:"Faculté de Médecine",departments:["Médecine","Pharmacie","Chirurgie dentaire"]},
  {name:"Faculté de Droit et des Sciences politiques",departments:["Droit public","Droit privé","Sciences politiques"]},
  {name:"Faculté des Sciences économiques, commerciales et des Sciences de gestion",departments:["Sciences économiques","Sciences de gestion","Sciences commerciales","Finance et comptabilité"]},
  {name:"Faculté des Lettres et des Langues",departments:["Langue et littérature arabes","Langue et littérature françaises","Langue et littérature anglaises","Langue et littérature italiennes","Traduction"]},
  {name:"Faculté des Sciences humaines et sociales",departments:["Psychologie","Sociologie","Histoire","Philosophie","Sciences de l'information et de la communication","Bibliothéconomie","Sciences et techniques des activités physiques et sportives (STAPS)"]}
];
const sessions = [
  {name:"Session 1",start:"08:00",end:"10:00"},
  {name:"Session 2",start:"10:00",end:"12:00"},
  {name:"Session 3",start:"13:00",end:"15:00"},
  {name:"Session 4",start:"15:00",end:"17:00"},
  {name:"Session 5",start:"17:00",end:"19:00"},
  {name:"Session 6",start:"19:00",end:"21:00"}
];
const sessionForBooking = b => sessions.find(s=>s.start===b.start&&s.end===b.end)?.name || `${b.start} – ${b.end}`;
const usagePriority = ["Cours régulier","Examen","Événement","Réunion"];
const today = "2026-12-04";

function Badge({children, tone="gray"}) { return <span className={`badge ${tone}`}>{children}</span>; }
function Stat({label,value,detail,icon:Icon,tone}) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div><p>{label}</p><strong>{value}</strong><small>{detail}</small></div></div>;
}
function Modal({title,close,children}) {
  return <div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&close()}><div className="modal"><div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={close}><X size={19}/></button></div>{children}</div></div>;
}

export default function App() {
  const [page,setPage] = useState("dashboard");
  const [rooms,setRooms] = useState(initialRooms);
  const [bookings,setBookings] = useState(seedBookings);
  const [tickets,setTickets] = useState(seedTickets);
  const [role,setRole] = useState("Enseignant");
  const [query,setQuery] = useState("");
  const [typeFilter,setTypeFilter] = useState("Tous les types");
  const [buildingFilter,setBuildingFilter] = useState("Tous les bâtiments");
  const [departmentFilter,setDepartmentFilter] = useState("Tous les départements");
  const [modal,setModal] = useState("");
  const [selectedRoom,setSelectedRoom] = useState(null);
  const [notice,setNotice] = useState("");
  const [calendarMode,setCalendarMode] = useState("Semaine");
  const [selectedDate,setSelectedDate] = useState(today);
  const [bookingForm,setBookingForm] = useState({room:"A-101",date:today,session:"Session 4",title:"",kind:"Cours régulier",count:10,equipment:[]});
  const [ticketForm,setTicketForm] = useState({room:"A-203",title:"",urgency:"Moyenne",description:""});
  const [mobileOpen,setMobileOpen] = useState(false);
    const [backendSalles, setBackendSalles] = useState([]);
  const [backendCalendar, setBackendCalendar] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [ticketPhotos, setTicketPhotos] = useState([]);

  async function syncBackendData() {
    try {
      const [sallesData, calData, ticketsData, notifsData] = await Promise.all([
        fetchSalles(),
        fetchCalendarItems(),
        fetchTickets(),
        fetchNotifications(),
      ]);

      setBackendSalles(sallesData);
      setBackendCalendar(calData);
      setNotifications(notifsData);

      if (Array.isArray(ticketsData) && ticketsData.length > 0) {
        const urgencyMap = { FAIBLE: "Faible", MOYENNE: "Moyenne", ELEVEE: "Élevée" };
        const statusMap = {
          OUVERT: "Nouveau",
          PLANIFIE: "Planifiée",
          EN_COURS: "En cours",
          RECEPTIONNE: "Clôturé",
          CLOS: "Clôturé",
        };

        setTickets(
          ticketsData.map((t) => ({
            id: t.id,
            code: t.numero || t.id,
            room: t.code_salle || t.nom_salle || t.salle_id,
            title: t.description,
            urgency: urgencyMap[String(t.urgence || "").toUpperCase()] || t.urgence || "Moyenne",
            status: statusMap[String(t.statut || "").toUpperCase()] || t.statut || "Nouveau",
            progress: typeof t.avancement_pct === "number" ? t.avancement_pct : 0,
            reporter: t.declarant_id || role,
            date: t.created_at ? new Date(t.created_at).toLocaleDateString("fr-FR") : today,
          }))
        );
      }
    } catch (err) {
      console.error("Sync backend error:", err);
    }
  }

  useEffect(() => {
    syncBackendData();
    const unsubscribe = subscribeCalendarStream((eventName) => {
      if (eventName !== "connected") {
        syncBackendData();
      }
    });
    return unsubscribe;
  }, []);

  function resolveBackendSalleId(uiRoomCode) {
    if (!backendSalles.length) return "11111111-1111-4111-8111-111111111101";
    const exact = backendSalles.find(
      (s) => s.id === uiRoomCode || s.code === uiRoomCode
    );
    if (exact) return exact.id;
    if (String(uiRoomCode).includes("203") || String(uiRoomCode).includes("201")) {
      return backendSalles[1]?.id || backendSalles[0].id;
    }
    return backendSalles[0].id;
  }


  const filteredRooms = useMemo(()=>rooms.filter(r=>
    `${r.id} ${r.name} ${r.department} ${r.building}`.toLowerCase().includes(query.toLowerCase()) &&
    (typeFilter==="Tous les types"||r.type===typeFilter) &&
    (buildingFilter==="Tous les bâtiments"||r.building===buildingFilter) &&
    (departmentFilter==="Tous les départements"||r.department===departmentFilter)
  ),[rooms,query,typeFilter,buildingFilter,departmentFilter]);

  const showNotice = msg => { setNotice(msg); window.setTimeout(()=>setNotice(""),3500); };
  const canManage = ["Personnel ATS","Chef de département","Faculté","Rectorat"].includes(role);
  const canReserve = ["Chef de département","Faculté","Rectorat"].includes(role);

  function submitBooking(e) {
    e.preventDefault();
    if (!canReserve) { showNotice("Votre rôle ne permet pas de réserver une salle."); return; }
    const selectedSession=sessions.find(s=>s.name===bookingForm.session);
    if (!selectedSession) return;
    const bookingTimes={start:selectedSession.start,end:selectedSession.end};
    const room=rooms.find(r=>r.id===bookingForm.room);
    if (!room) return;
    if (Number(bookingForm.count)>room.max) { showNotice(`Refus : capacité maximale de ${room.max} places.`); return; }
    if (room.status==="Maintenance") { showNotice("Cette salle est en maintenance. Choisissez une autre salle."); return; }
    const conflict=bookings.some(b=>b.room===room.id&&b.date===bookingForm.date&&b.status!=="Refusée"&&b.status!=="Annulée"&&bookingTimes.start<b.end&&bookingTimes.end>b.start);
    if (conflict) {
      const alternatives=rooms.filter(r=>r.id!==room.id&&r.status==="Disponible"&&r.max>=Number(bookingForm.count)&&!bookings.some(b=>b.room===r.id&&b.date===bookingForm.date&&bookingTimes.start<b.end&&bookingTimes.end>b.start)).slice(0,3);
      showNotice(alternatives.length?`Conflit détecté. Alternatives : ${alternatives.map(r=>r.id).join(", ")}`:"Conflit détecté. Aucun créneau alternatif disponible.");
      return;
    }
    const priority=usagePriority.indexOf(bookingForm.kind);
    const status=priority===0||role==="Personnel ATS"?"Confirmée":"Demandée";
    setBookings(prev=>[{...bookingForm,...bookingTimes,id:Date.now(),title:bookingForm.title||bookingForm.kind,person:role,status,count:Number(bookingForm.count)},...prev]);
    setModal(""); showNotice(`Demande enregistrée : ${status.toLowerCase()}. Le calendrier est actualisé.`);
  }

   async function submitTicket(e) {
    e.preventDefault();
    const urgencyApiMap = { Faible: "FAIBLE", Moyenne: "MOYENNE", Élevée: "ELEVEE" };
    const fullDesc = ticketForm.description
      ? `${ticketForm.title} — ${ticketForm.description}`
      : ticketForm.title;

    try {
      const salleId = resolveBackendSalleId(ticketForm.room);
      const created = await createTicket({
        salleId,
        description: fullDesc,
        urgence: urgencyApiMap[ticketForm.urgency] || "MOYENNE",
        photos: ticketPhotos,
      });
      setTicketPhotos([]);
      setModal("");
      await syncBackendData();
      showNotice(`Ticket ${created.ticket?.numero || ""} créé et synchronisé.`);
    } catch (err) {
      showNotice(err.message || "Erreur lors de la création du ticket.");
    }
  }

  async function changeTicket(ticketId, status) {
    const statusApiMap = {
      Nouveau: "OUVERT",
      Planifiée: "PLANIFIE",
      "En cours": "EN_COURS",
      Clôturé: "CLOS",
    };
    const progressMap = {
      Nouveau: 0,
      Planifiée: 25,
      "En cours": 60,
      Clôturé: 100,
    };

    try {
      await updateTicket(ticketId, {
        statut: statusApiMap[status] || status,
        avancementPct: progressMap[status],
        mettreSalleEnMaintenance: status === "Planifiée" || status === "En cours",
      });
      await syncBackendData();
      showNotice(`Ticket mis à jour (${status}).`);
    } catch (err) {
      showNotice(err.message || "Erreur lors de la mise à jour.");
    }
  }

  

  const pageTitle=nav.find(n=>n[1]===page)?.[0]||"Vue d'ensemble";

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen?"open":""}`}>
      <div className="brand"><div className="brand-mark"><University size={21}/></div><div><b>R13 <span>SPACE</span></b><small>Gestion universitaire</small></div><button className="mobile-close icon-btn" onClick={()=>setMobileOpen(false)}><X/></button></div>
      <div className="workspace-label">ESPACE DE TRAVAIL</div>
      <div className="campus-select"><div className="campus-avatar">U</div><div><b>Université démo</b><small>Campus principal</small></div><ChevronDown size={16}/></div>
      <nav>{nav.map(([label,id,Icon])=><button key={id} className={`nav-item ${page===id?"active":""}`} onClick={()=>{setPage(id);setMobileOpen(false)}}><Icon size={18}/><span>{label}</span>{id==="maintenance"&&<i>{tickets.filter(t=>t.status!=="Clôturé").length}</i>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><CircleHelp size={18}/><div><b>Besoin d'aide ?</b><small>Consulter le guide R13</small></div><ChevronRight size={15}/></div><div className="profile"><div className="avatar">DB</div><div><b>Démo utilisateur</b><small>{role}</small></div><MoreHorizontal size={18}/></div></div>
    </aside>

    <main className="main">
      <header className="topbar"><button className="mobile-menu icon-btn" onClick={()=>setMobileOpen(true)}><Menu/></button><div className="crumb">Université <ChevronRight size={14}/> <b>{pageTitle}</b></div><div className="top-actions"><label className="role-picker"><ShieldCheck size={15}/><select value={role} onChange={e=>setRole(e.target.value)}><option>Étudiant</option><option>Enseignant</option><option>Personnel ATS</option><option>Chef de département</option><option>Faculté</option><option>Rectorat</option><option>Directeur de laboratoire</option></select></label><button className="icon-btn notification-btn" onClick={()=>showNotice("Vous êtes à jour. Aucune nouvelle notification.")}><Bell size={19}/><i/></button><div className="avatar top-avatar">DB</div></div></header>

      <div className="content">
        {page==="dashboard"&&<><div className="page-heading"><div><div className="eyebrow">VENDREDI 04 DÉCEMBRE 2026</div><h1>Bonjour, bienvenue 👋</h1><p>Voici ce qui se passe sur votre campus aujourd'hui.</p></div>{canReserve?<button className="primary-btn" onClick={()=>setModal("booking")}><Plus size={17}/> Nouvelle réservation</button>:<span className="permission-note">Réservation réservée aux responsables autorisés</span>}</div>
          <div className="stats-grid"><Stat label="Salles référencées" value={rooms.length} detail="Dans 3 bâtiments" icon={DoorOpen} tone="blue"/><Stat label="Réservations aujourd'hui" value={bookings.filter(b=>b.date===today).length} detail="Sur l'ensemble du campus" icon={CalendarCheck} tone="purple"/><Stat label="Salles disponibles" value={rooms.filter(r=>r.status==="Disponible").length} detail="Prêtes à être réservées" icon={CheckCircle2} tone="green"/><Stat label="Tickets ouverts" value={tickets.filter(t=>t.status!=="Clôturé").length} detail="Interventions à suivre" icon={Wrench} tone="orange"/></div>
          <div className="dashboard-grid"><section className="panel"><div className="panel-heading"><div><h2>Occupation aujourd'hui</h2><p>Vue rapide des réservations du campus</p></div><button className="text-btn" onClick={()=>setPage("calendar")}>Voir calendrier <ArrowUpRight size={15}/></button></div><div className="occupancy"><div className="occupancy-number"><strong>{Math.round(bookings.filter(b=>b.date===today).length/Math.max(rooms.length,1)*100)}%</strong><span>Taux d'occupation indicatif</span></div><div className="progress-track"><span style={{width:`${Math.min(100,bookings.filter(b=>b.date===today).length/rooms.length*100)}%`}}/></div><div className="legend"><span><i className="dot blue-dot"/>Réservées</span><span><i className="dot green-dot"/>Disponibles</span><span><i className="dot orange-dot"/>Maintenance</span></div></div><div className="mini-list">{bookings.filter(b=>b.date===today).slice(0,4).map(b=><div className="mini-row" key={b.id}><div className="time-pill">{b.start}</div><div className="mini-info"><b>{b.title}</b><small>{b.room} · {b.person}</small></div><Badge tone={b.status==="Confirmée"?"green":"yellow"}>{b.status}</Badge></div>)}</div></section>
          <section className="panel"><div className="panel-heading"><div><h2>État des salles</h2><p>Disponibilité en temps réel (démo)</p></div><button className="icon-btn" onClick={()=>setPage("rooms")}><ArrowUpRight size={17}/></button></div><div className="room-status-list"><div><span className="status-bullet available"/>Disponibles <b>{rooms.filter(r=>r.status==="Disponible").length}</b></div><div><span className="status-bullet maintenance"/>En maintenance <b>{rooms.filter(r=>r.status==="Maintenance").length}</b></div><div><span className="status-bullet reserved"/>Réservées aujourd'hui <b>{bookings.filter(b=>b.date===today).length}</b></div></div><div className="maintenance-callout"><div className="callout-icon"><Wrench size={18}/></div><div><b>{tickets.filter(t=>t.status!=="Clôturé").length} interventions à suivre</b><small>Consultez les tickets de maintenance.</small></div><button className="icon-btn" onClick={()=>setPage("maintenance")}><ChevronRight/></button></div></section></div>
          <section className="panel"><div className="panel-heading"><div><h2>Accès rapide aux espaces</h2><p>Retrouvez rapidement les salles de votre campus</p></div><button className="text-btn" onClick={()=>setPage("rooms")}>Toutes les salles <ArrowUpRight size={15}/></button></div><div className="quick-rooms">{rooms.slice(0,4).map(r=><button className="quick-room" key={r.id} onClick={()=>{setSelectedRoom(r);setModal("room")}}><div className="room-symbol"><DoorOpen size={19}/></div><div><b>{r.name}</b><small>{r.building} · {r.capacity} places</small></div><Badge tone={r.status==="Disponible"?"green":"orange"}>{r.status}</Badge></button>)}</div></section>
        </>}

        {page==="faculties"&&<><div className="page-heading"><div><div className="eyebrow">STRUCTURE DU CAMPUS</div><h1>Facultés & départements</h1><p>Explorez l'organisation de l'université et les espaces rattachés.</p></div></div><div className="faculty-hero"><div className="faculty-emblem"><University size={30}/></div><div><Badge tone="green">Université</Badge><h2>Université</h2><p>Structure académique · 8 facultés</p></div><div className="faculty-metrics"><div><b>8</b><small>Facultés</small></div><div><b>{facultyData.reduce((n,f)=>n+f.departments.length,0)}</b><small>Départements</small></div><div><b>{rooms.length}</b><small>Salles dans l'aperçu</small></div></div></div><div className="section-title"><h2>Facultés</h2><span>8 résultats</span></div><div className="faculty-list">{facultyData.map((faculty,i)=><div className="faculty-card" key={faculty.name}><div className="faculty-card-top"><div className="faculty-icon"><GraduationCap size={23}/></div><div className="faculty-title"><h3>{faculty.name}</h3><p>Faculté {String(i+1).padStart(2,"0")} · Université</p></div><Badge tone="green">Active</Badge></div><div className="department-grid">{faculty.departments.map(d=><div className="department-card" key={d}><div className="department-head"><div className="department-icon"><BookOpen size={18}/></div></div><h4>{d}</h4></div>)}</div></div>)}</div></>}

        {page==="rooms"&&<><div className="page-heading"><div><div className="eyebrow">RÉFÉRENTIEL DES ESPACES</div><h1>Gestion des salles</h1><p>Recherchez et consultez les espaces de votre université.</p></div><button className="primary-btn" onClick={()=>showNotice(canManage?"Formulaire de création de salle à connecter au backend.":"Vous n'avez pas les droits pour créer une salle.")}><Plus size={17}/> Ajouter une salle</button></div><div className="filter-bar"><div className="search-box"><Search size={17}/><input placeholder="Rechercher une salle, un code..." value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}><option>Tous les types</option>{[...new Set(rooms.map(r=>r.type))].map(t=><option key={t}>{t}</option>)}</select><select value={buildingFilter} onChange={e=>setBuildingFilter(e.target.value)}><option>Tous les bâtiments</option>{["Bâtiment A","Bâtiment B","Bâtiment C"].map(b=><option key={b}>{b}</option>)}</select><select value={departmentFilter} onChange={e=>setDepartmentFilter(e.target.value)}><option>Tous les départements</option>{["Informatique","Télécommunications","Électronique"].map(d=><option key={d}>{d}</option>)}</select></div><div className="results-line"><span>{filteredRooms.length} salle(s) trouvée(s)</span><span><Filter size={14}/> Filtres combinables</span></div><div className="rooms-grid">{filteredRooms.map(r=><button className="room-card" key={r.id} onClick={()=>{setSelectedRoom(r);setModal("room")}}><div className="room-card-top"><div className="room-symbol"><DoorOpen size={20}/></div><Badge tone={r.status==="Disponible"?"green":"orange"}>{r.status}</Badge></div><h3>{r.name}</h3><p className="room-code">{r.id} · {r.type}</p><div className="room-meta"><span><MapPin size={14}/>{r.building}, {r.floor}</span><span><Users size={14}/>{r.capacity} places</span></div><div className="equipment-tags">{r.equipment.slice(0,3).map(e=><span key={e}>{e}</span>)}{r.equipment.length>3&&<span>+{r.equipment.length-3}</span>}</div><div className="room-card-footer"><span>Dépt. {r.department}</span><ChevronRight size={17}/></div></button>)}</div></>}

        {page==="bookings"&&<><div className="page-heading"><div><div className="eyebrow">GESTION DES DEMANDES</div><h1>Réservations</h1><p>Créez une demande et suivez son statut.</p></div>{canReserve?<button className="primary-btn" onClick={()=>setModal("booking")}><Plus size={17}/> Nouvelle réservation</button>:<span className="permission-note">Réservation réservée aux responsables autorisés</span>}</div><div className="panel"><div className="panel-heading"><div><h2>Toutes les demandes</h2><p>Les conflits de salle et de créneau sont vérifiés automatiquement.</p></div><Badge tone="blue">{bookings.length} demandes</Badge></div><div className="table-wrap"><table><thead><tr><th>Réservation</th><th>Salle</th><th>Date & horaire</th><th>Demandeur</th><th>Priorité</th><th>Statut</th><th>Action</th></tr></thead><tbody>{bookings.map(b=><tr key={b.id}><td><b>{b.title}</b><small>#{b.id}</small></td><td>{b.room}</td><td>{b.date}<small>{sessionForBooking(b)}</small></td><td>{b.person}</td><td>{b.kind}</td><td><Badge tone={b.status==="Confirmée"?"green":b.status==="Demandée"?"yellow":b.status==="Refusée"?"red":"gray"}>{b.status}</Badge></td><td>{canManage&&b.status==="Demandée"?<div className="action-pair"><button onClick={()=>{setBookings(p=>p.map(x=>x.id===b.id?{...x,status:"Confirmée"}:x));showNotice("Réservation confirmée.")}}>Valider</button><button onClick={()=>{setBookings(p=>p.map(x=>x.id===b.id?{...x,status:"Refusée"}:x));showNotice("Réservation refusée.")}}>Refuser</button></div>:<span className="muted">—</span>}</td></tr>)}</tbody></table></div></div><div className="priority-note"><ShieldCheck size={18}/><div><b>Règles de priorité</b><p>Cours réguliers → Examens → Événements → Réunions. Les demandes moins prioritaires peuvent être soumises à arbitrage.</p></div></div></>}

        {page==="calendar"&&<><div className="page-heading"><div><div className="eyebrow">PLANIFICATION DU CAMPUS</div><h1>Calendrier d'occupation</h1><p>Visualisez les réservations par jour, semaine ou mois.</p></div>{canReserve?<button className="primary-btn" onClick={()=>setModal("booking")}><Plus size={17}/> Réserver une salle</button>:<span className="permission-note">Réservation réservée aux responsables autorisés</span>}</div><div className="panel calendar-panel"><div className="calendar-toolbar"><div><h2>Décembre 2026</h2><p>Campus principal</p></div><div className="segmented">{["Jour","Semaine","Mois"].map(m=><button className={calendarMode===m?"selected":""} onClick={()=>setCalendarMode(m)} key={m}>{m}</button>)}</div></div><div className="calendar-filters"><select><option>Toutes les salles</option>{rooms.map(r=><option key={r.id}>{r.id}</option>)}</select><select><option>Tous les bâtiments</option><option>Bâtiment A</option><option>Bâtiment B</option><option>Bâtiment C</option></select><span className="calendar-date"><CalendarDays size={15}/> {selectedDate}</span></div><div className="calendar-legend"><span><i className="dot blue-dot"/>Cours régulier</span><span><i className="dot purple-dot"/>Examen</span><span><i className="dot orange-dot"/>Événement / réunion</span></div><div className="calendar-grid"><div className="calendar-time-head">Horaire</div>{["Lun 30","Mar 01","Mer 02","Jeu 03","Ven 04","Sam 05","Dim 06"].map(d=><div className="calendar-day-head" key={d}>{d}</div>)}{["08:00","09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00"].map((time,i)=><React.Fragment key={time}><div className="calendar-time">{time}</div>{Array.from({length:7},(_,day)=><div className="calendar-cell" key={`${time}-${day}`}>{i===0&&day===4&&<div className="event-chip blue-event">Cours Analyse <small>A-101</small></div>}{i===2&&day===4&&<div className="event-chip purple-event">Examen Réseaux <small>A-102</small></div>}{i===3&&day===4&&<div className="event-chip orange-event">Réunion <small>B-105</small></div>}{i===6&&day===4&&<div className="event-chip green-event">Travail groupe <small>B-012</small></div>}{i===1&&day===5&&<div className="event-chip blue-event">TD Probabilités <small>A-101</small></div>}{i===5&&day===5&&<div className="event-chip orange-event">Soutenance <small>C-301</small></div>}</div>)}</React.Fragment>)}</div></div></>}

        {page==="maintenance"&&<><div className="page-heading"><div><div className="eyebrow">SUIVI DES INTERVENTIONS</div><h1>Maintenance</h1><p>Signalez une panne et suivez son traitement jusqu'à la clôture.</p></div><button className="primary-btn" onClick={()=>setModal("ticket")}><Plus size={17}/> Signaler une panne</button></div><div className="stats-grid maintenance-stats"><Stat label="Tickets ouverts" value={tickets.filter(t=>t.status!=="Clôturé").length} detail="À traiter" icon={ClipboardList} tone="orange"/><Stat label="En cours" value={tickets.filter(t=>t.status==="En cours"||t.status==="Planifiée").length} detail="Interventions planifiées" icon={Wrench} tone="blue"/><Stat label="Clôturés" value={tickets.filter(t=>t.status==="Clôturé").length} detail="Travaux réceptionnés" icon={CheckCircle2} tone="green"/></div><div className="ticket-list">{tickets.map(t=><div className="ticket-card" key={t.id}><div className="ticket-icon"><Wrench size={19}/></div><div className="ticket-main"><div className="ticket-title-line"><b>{t.title}</b><Badge tone={t.urgency==="Élevée"?"red":t.urgency==="Moyenne"?"yellow":"gray"}>{t.urgency}</Badge><Badge tone={t.status==="Clôturé"?"green":t.status==="Nouveau"?"yellow":"blue"}>{t.status}</Badge></div><p>{t.id} · {t.room} · Signalé par {t.reporter} · {t.date}</p><div className="ticket-progress"><div className="progress-track"><span style={{width:`${t.progress}%`}}/></div><small>{t.progress}% terminé</small></div><div className="timeline"><span className={t.progress>0?"done":""}>Signalé</span><span className={t.progress>=25?"done":""}>Planifié</span><span className={t.progress>=60?"done":""}>En cours</span><span className={t.progress===100?"done":""}>Réceptionné</span></div></div>{canManage&&<select className="ticket-action" value={t.status} onChange={e=>changeTicket(t.id,e.target.value)}><option>Nouveau</option><option>Planifiée</option><option>En cours</option><option>Clôturé</option></select>}</div>)}</div></>}
      </div>
      <footer className="footer"><span>© 2026 R13 Space · Université démo</span><span>Module de gestion du patrimoine et de l'occupation des salles</span></footer>
    </main>

    {notice&&<div className="toast"><CheckCircle2 size={18}/>{notice}<button onClick={()=>setNotice("")}><X size={15}/></button></div>}

    {modal==="booking"&&canReserve&&<Modal title="Nouvelle réservation" close={()=>setModal("")}><form className="form-grid" onSubmit={submitBooking}><label className="full">Salle<select value={bookingForm.room} onChange={e=>setBookingForm({...bookingForm,room:e.target.value})}>{rooms.map(r=><option key={r.id} value={r.id}>{r.name} · {r.capacity} places · {r.status}</option>)}</select></label><label>Date<input type="date" value={bookingForm.date} onChange={e=>setBookingForm({...bookingForm,date:e.target.value})} required/></label><label>Effectif<input type="number" min="1" value={bookingForm.count} onChange={e=>setBookingForm({...bookingForm,count:e.target.value})} required/></label><label className="full">Séance<select value={bookingForm.session} onChange={e=>setBookingForm({...bookingForm,session:e.target.value})} required>{sessions.map(s=><option key={s.name} value={s.name}>{s.name} · {s.start}–{s.end}</option>)}</select></label><label className="full">Motif / titre<input value={bookingForm.title} onChange={e=>setBookingForm({...bookingForm,title:e.target.value})} placeholder="Ex. Soutenance, travail de groupe..."/></label><label className="full">Type d'utilisation<select value={bookingForm.kind} onChange={e=>setBookingForm({...bookingForm,kind:e.target.value})}>{usagePriority.map(k=><option key={k}>{k}</option>)}</select></label><div className="full form-hint"><ShieldCheck size={16}/> La capacité, la maintenance et les chevauchements sont vérifiés avant l'enregistrement.</div><div className="form-actions full"><button type="button" className="secondary-btn" onClick={()=>setModal("")}>Annuler</button><button className="primary-btn" type="submit">Vérifier et envoyer <ChevronRight size={16}/></button></div></form></Modal>}

    {modal==="ticket"&&<Modal title="Signaler une panne" close={()=>setModal("")}><form className="form-grid" onSubmit={submitTicket}><label className="full">Salle concernée<select value={ticketForm.room} onChange={e=>setTicketForm({...ticketForm,room:e.target.value})}>{rooms.map(r=><option key={r.id}>{r.id}</option>)}</select></label><label className="full">Description courte<input required value={ticketForm.title} onChange={e=>setTicketForm({...ticketForm,title:e.target.value})} placeholder="Ex. Climatisation en panne"/></label><label className="full">Description détaillée<textarea rows="3" value={ticketForm.description} onChange={e=>setTicketForm({...ticketForm,description:e.target.value})} placeholder="Décrivez le problème..."/></label><label className="full">Niveau d'urgence<select value={ticketForm.urgency} onChange={e=>setTicketForm({...ticketForm,urgency:e.target.value})}><option>Faible</option><option>Moyenne</option><option>Élevée</option></select></label><label className="full upload-box"><input type="file" accept="image/*" capture="environment"/>Ajouter une photo (optionnel)</label><div className="form-actions full"><button type="button" className="secondary-btn" onClick={()=>setModal("")}>Annuler</button><button className="primary-btn" type="submit">Créer le ticket <ChevronRight size={16}/></button></div></form></Modal>}

    {modal==="room"&&selectedRoom&&<Modal title={selectedRoom.name} close={()=>setModal("")}><div className="room-detail"><div className="detail-banner"><div className="room-symbol large"><DoorOpen size={25}/></div><div><Badge tone={selectedRoom.status==="Disponible"?"green":"orange"}>{selectedRoom.status}</Badge><p>{selectedRoom.id} · {selectedRoom.type}</p></div></div><div className="detail-grid"><div><small>Capacité nominale</small><b>{selectedRoom.capacity} places</b></div><div><small>Capacité maximale</small><b>{selectedRoom.max} places</b></div><div><small>Bâtiment</small><b>{selectedRoom.building}</b></div><div><small>Niveau</small><b>{selectedRoom.floor}</b></div><div><small>Département</small><b>{selectedRoom.department}</b></div><div><small>Responsable</small><b>Gestionnaire démo</b></div></div><h3>Équipements disponibles</h3><div className="equipment-list">{selectedRoom.equipment.map(e=><span key={e}><CheckCircle2 size={14}/>{e}</span>)}</div><div className="form-actions"><button className="secondary-btn" onClick={()=>setModal("")}>Fermer</button>{canReserve&&<button className="primary-btn" disabled={selectedRoom.status==="Maintenance"} onClick={()=>{setBookingForm({...bookingForm,room:selectedRoom.id});setModal("booking")}}>Réserver cette salle <ChevronRight size={16}/></button>}</div></div></Modal>}
  </div>;
}

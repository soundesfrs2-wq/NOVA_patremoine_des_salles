import React, { useEffect, useMemo, useState } from "react";
import "./App.css";
import {
  LayoutDashboard, University, DoorOpen, CalendarDays,
  Wrench, Bell, Search, Plus, ChevronRight, ChevronDown, Users,
  MapPin, CheckCircle2, X, Menu, Filter,
  CalendarCheck, LogOut, MoreHorizontal, ArrowUpRight,
  ShieldCheck, GraduationCap, BookOpen, CircleHelp, Sun, Moon,
  Clock, Package, ClipboardList, FileText, BarChart3, Layers
} from "lucide-react";

const initialRooms = [
  { id:"A-101", name:"Salle A-101", building:"Bâtiment A", floor:"1er étage", department:"Informatique", type:"TD/TP", capacity:48, max:55, examCapacity:24, status:"Disponible", equipment:["Vidéoprojecteur","Tableau","Wi-Fi","Climatisation","Accès PMR"] },
  { id:"A-102", name:"Amphi A-102", building:"Bâtiment A", floor:"1er étage", department:"Informatique", type:"Amphithéâtre", capacity:120, max:140, examCapacity:60, status:"Disponible", equipment:["Vidéoprojecteur","Tableau","Wi-Fi","Climatisation"] },
  { id:"A-203", name:"Labo A-203", building:"Bâtiment A", floor:"2e étage", department:"Télécommunications", type:"Laboratoire pédagogique", capacity:24, max:28, examCapacity:12, status:"Maintenance", equipment:["Ordinateurs","Wi-Fi","Électricité"] },
  { id:"B-012", name:"Salle B-012", building:"Bâtiment B", floor:"Rez-de-chaussée", department:"Électronique", type:"TD/TP", capacity:36, max:40, examCapacity:18, status:"Disponible", equipment:["Vidéoprojecteur","Tableau","Wi-Fi","Accès PMR"] },
  { id:"B-105", name:"Salle B-105", building:"Bâtiment B", floor:"1er étage", department:"Télécommunications", type:"Réunion", capacity:18, max:20, examCapacity:9, status:"Disponible", equipment:["Écran","Wi-Fi","Climatisation"] },
  { id:"C-201", name:"Labo C-201", building:"Bâtiment C", floor:"2e étage", department:"Électronique", type:"Laboratoire pédagogique", capacity:20, max:24, examCapacity:10, status:"Maintenance", equipment:["Ordinateurs","Vidéoprojecteur","Wi-Fi"] },
  { id:"C-301", name:"Salle C-301", building:"Bâtiment C", floor:"3e étage", department:"Informatique", type:"Visioconférence", capacity:16, max:18, examCapacity:8, status:"Disponible", equipment:["Caméra","Écran","Wi-Fi","Climatisation"] },
  { id:"C-105", name:"Espace sportif C-105", building:"Bâtiment C", floor:"Rez-de-chaussée", department:"Électronique", type:"Espace sportif", capacity:30, max:35, examCapacity:15, status:"Disponible", equipment:["Accès PMR"] }
];

const sessions = [
  { name:"Session 1", start:"08:00", end:"09:30" },
  { name:"Session 2", start:"09:30", end:"11:00" },
  { name:"Session 3", start:"11:00", end:"12:30" },
  { name:"Session 4", start:"13:00", end:"14:30" },
  { name:"Session 5", start:"14:30", end:"16:00" },
  { name:"Session 6", start:"16:00", end:"17:30" }
];
const sessionForBooking = b => sessions.find(s=>s.start===b.start&&s.end===b.end)?.name || `${b.start} – ${b.end}`;

// Hors examens: cours réguliers > examens > manifestations > soutenances > réunions > usage libre
const usagePriority = ["Cours régulier","Examen","Manifestation","Soutenance","Réunion","Usage libre"];
const defaultSimDate = "2026-12-07"; // Lundi 07/12/2026 (jour ouvrable RG-05)
const closedDates = new Set(["2026-12-11","2026-12-12","2026-12-18","2026-12-19"]); // Vendredi / Samedi + jours fériés/vacances
const holidayDates = new Set(["2026-12-10","2026-12-25"]);

const extraRooms = Array.from({length:32},(_,i)=>{
  const buildingIndex=i%3;
  const building=["Bâtiment A","Bâtiment B","Bâtiment C"][buildingIndex];
  const code=String(110+Math.floor(i/3)).padStart(3,"0");
  const id=`${["A","B","C"][buildingIndex]}-${code}`;
  const department=["Informatique","Télécommunications","Électronique"][i%3];
  const capacity=24+(i%5)*12;
  return {
    id, name:`Salle ${id}`, building, floor:`${1+(i%3)}e étage`, department,
    type:i%5===0?"Laboratoire pédagogique":i%4===0?"Amphithéâtre":"TD/TP",
    capacity, max:capacity+6, examCapacity:Math.max(10,Math.floor(capacity*0.5)),
    status:"Disponible",
    equipment:["Vidéoprojecteur","Tableau","Wi-Fi",...(i%2?["Accès PMR"]:["Climatisation"])]
  };
});
const demoRooms = [...initialRooms, ...extraRooms];

const seedBookings = [
  {id:1,room:"A-101",title:"Cours régulier — Analyse",date:"2026-12-07",start:"08:00",end:"09:30",kind:"Cours régulier",status:"Confirmée",person:"Mme. Benali",count:42,used:"oui",source:"R2",history:[{step:"Demande reçue",at:"2026-12-01 09:00"},{step:"Confirmée",at:"2026-12-01 09:05"}]},
  {id:2,room:"A-102",title:"Examen — Réseaux",date:"2026-12-07",start:"09:30",end:"11:00",kind:"Examen",status:"Confirmée",person:"M. Haddad",count:55,used:"oui",source:"R2",history:[{step:"Demande reçue",at:"2026-12-01 10:00"},{step:"Confirmée",at:"2026-12-01 10:15"}]},
  {id:3,room:"B-105",title:"Réunion département",date:"2026-12-07",start:"11:00",end:"12:30",kind:"Réunion",status:"Demandée",person:"M. Amrani",count:12,used:"inconnu",source:"UI",history:[{step:"Demande reçue",at:"2026-12-05 14:00"},{step:"En attente validation",at:"2026-12-05 14:00"}]},
  {id:4,room:"B-012",title:"Soutenance — Master",date:"2026-12-07",start:"13:00",end:"14:30",kind:"Soutenance",status:"Confirmée",person:"Enseignant démo",count:14,used:"inconnu",source:"UI",history:[{step:"Demande reçue",at:"2026-12-03 11:20"},{step:"Confirmée",at:"2026-12-03 12:00"}]},
  {id:5,room:"A-101",title:"TD — Probabilités",date:"2026-12-08",start:"09:30",end:"11:00",kind:"Cours régulier",status:"Confirmée",person:"Mme. Benali",count:40,used:"non",source:"R2",history:[{step:"Demande reçue",at:"2026-12-02 08:30"},{step:"Confirmée",at:"2026-12-02 08:35"}]},
  {id:6,room:"C-301",title:"Manifestation — IA",date:"2026-12-09",start:"13:00",end:"14:30",kind:"Manifestation",status:"Confirmée",person:"M. Saïdi",count:14,used:"oui",source:"R6",history:[{step:"Demande reçue",at:"2026-12-02 15:00"},{step:"Confirmée",at:"2026-12-02 15:30"}]}
];

const demoBookings = [
  ...seedBookings,
  ...Array.from({length:144},(_,i)=>{
    const day=7+(i%7);
    const room=extraRooms[i%extraRooms.length];
    const session=sessions[i%6];
    const date=`2026-12-${String(day).padStart(2,"0")}`;
    const kind=usagePriority[i%usagePriority.length];
    const usedCycle=["oui","non","inconnu"][i%3];
    return {
      id:1000+i, room:room.id, title:`${kind} — réservation ${i+1}`,
      date, start:session.start, end:session.end, kind,
      status:i%4===0?"Demandée":"Confirmée",
      person:i%2?"Enseignant démo":"Chef de département démo",
      count:Math.min(room.max,12+(i%20)),
      used:usedCycle, source:i%3===0?"R2":i%5===0?"R6":"UI",
      history:[{step:"Demande reçue",at:`${date} 07:30`},{step:i%4===0?"En attente":"Confirmée",at:`${date} 07:45`}]
    };
  })
];

const urgencyHours = { Urgent:24, Important:72, Normal:168 };

const seedTickets = [
  {id:"R13-010",room:"A-203",item:"INV-104",title:"Climatisation en panne",urgency:"Urgent",deadlineHours:24,elapsedHours:30,blocking:true,provider:"ClimTech",quote:850,status:"En cours",progress:45,reporter:"Étudiant démo",date:"06/12/2026",photo:"",history:[{step:"Déclarée",at:"06/12/2026 08:00"},{step:"Planifiée",at:"06/12/2026 09:00"},{step:"En cours",at:"06/12/2026 10:00"}]},
  {id:"R13-009",room:"C-201",item:"INV-212",title:"Ordinateur ne démarre pas",urgency:"Important",deadlineHours:72,elapsedHours:20,blocking:false,provider:"InfoService",quote:320,status:"Planifiée",progress:25,reporter:"Mme. Benali",date:"06/12/2026",photo:"",history:[{step:"Déclarée",at:"06/12/2026 11:00"},{step:"Planifiée",at:"06/12/2026 14:00"}]},
  {id:"R13-008",room:"B-012",item:"INV-088",title:"Éclairage défectueux",urgency:"Normal",deadlineHours:168,elapsedHours:10,blocking:false,provider:"ÉlecSud",quote:190,status:"Nouveau",progress:0,reporter:"Étudiant démo",date:"07/12/2026",photo:"",history:[{step:"Déclarée",at:"07/12/2026 08:00"}]}
];

const initialInventory = [
  { inv:"INV-001", label:"Vidéoprojecteur Epson", room:"A-101", condition:"Bon", entryDate:"2024-09-10", history:["Entrée en A-101 (2024-09-10)"] },
  { inv:"INV-002", label:"Tableau interactif TBI", room:"A-101", condition:"Bon", entryDate:"2024-09-10", history:["Entrée en A-101 (2024-09-10)"] },
  { inv:"INV-104", label:"Climatiseur split 24k", room:"A-203", condition:"À réparer", entryDate:"2023-05-15", history:["Entrée en A-203 (2023-05-15)"] },
  { inv:"INV-212", label:"Station PC Labo", room:"C-201", condition:"À réparer", entryDate:"2025-01-20", history:["Entrée en C-201 (2025-01-20)"] },
  { inv:"INV-088", label:"Rampe LED", room:"B-012", condition:"Bon", entryDate:"2024-03-01", history:["Entrée en B-012 (2024-03-01)"] },
  { inv:"INV-305", label:"Caméra visioconférence", room:"C-301", condition:"Bon", entryDate:"2025-02-12", history:["Entrée en C-301 (2025-02-12)"] }
];

const initialAttributions = [
  { room:"A-101", semester:"S1 2026-2027", department:"Informatique", sharedSlots:[], status:"Publiée" },
  { room:"A-102", semester:"S1 2026-2027", department:"Partagé (Informatique / Télécommunications)", sharedSlots:["Lun 08:00–09:30 → Informatique","Mar 09:30–11:00 → Télécommunications"], status:"Publiée" },
  { room:"B-012", semester:"S1 2026-2027", department:"Électronique", sharedSlots:[], status:"Publiée" },
  { room:"B-105", semester:"S1 2026-2027", department:"Faculté (non attribuée)", sharedSlots:[], status:"Brouillon" }
];

const nav = [
  ["Vue d'ensemble","dashboard",LayoutDashboard],
  ["Facultés & départements","faculties",University],
  ["Attribution salles","attribution",Layers],
  ["Salles","rooms",DoorOpen],
  ["Inventaire","inventory",Package],
  ["Réservations","bookings",CalendarCheck],
  ["Calendrier","calendar",CalendarDays],
  ["Maintenance","maintenance",Wrench],
  ["Éditions & rapports","editions",FileText]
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

function Badge({children, tone="gray"}) { return <span className={`badge ${tone}`}>{children}</span>; }
function Stat({label,value,detail,icon:Icon,tone}) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div><p>{label}</p><strong>{value}</strong><small>{detail}</small></div></div>;
}
function Modal({title,close,children}) {
  return <div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&close()}><div className="modal"><div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={close}><X size={19}/></button></div>{children}</div></div>;
}
function Timeline({steps}) {
  return <div className="timeline">{steps.map((s,idx)=><span key={idx} className={s.done?"done":""}>{s.label}{s.at?` (${s.at})`:""}</span>)}</div>;
}

function getWeekDays(dateStr) {
  const base = new Date(`${dateStr}T00:00:00`);
  const day = base.getDay();
  const monday = new Date(base);
  monday.setDate(base.getDate() - ((day + 6) % 7));
  return Array.from({length:7},(_,i)=>{
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d.toISOString().slice(0,10);
  });
}

function eventColorClass(b) {
  if (b.status==="Demandée" || b.status==="Arbitrage") return "orange-event";
  if (b.kind==="Examen") return "purple-event";
  if (b.kind==="Cours régulier") return "blue-event";
  return "green-event";
}

export default function App() {
  const [page,setPage] = useState("dashboard");
  const [theme,setTheme] = useState(()=>{ try { return localStorage.getItem("r13-theme") || "light"; } catch { return "light"; } });
  const [simDate,setSimDate] = useState(defaultSimDate);
  const [rooms,setRooms] = useState(demoRooms);
  const [bookings,setBookings] = useState(demoBookings);
  const [inventory,setInventory] = useState(initialInventory);
  const [attributions,setAttributions] = useState(initialAttributions);
  const [tickets,setTickets] = useState([
    ...seedTickets,
    ...Array.from({length:7},(_,i)=>({
      id:`R13-${String(7+i).padStart(3,"0")}`,
      room:initialRooms[i%initialRooms.length].id,
      item:initialInventory[i%initialInventory.length].inv,
      title:["Vérification du vidéoprojecteur","Prise électrique à contrôler","Porte à réparer","Connexion Wi-Fi instable","Éclairage à vérifier","Tableau à remplacer","Ventilation à contrôler"][i],
      urgency:i%3===0?"Urgent":"Normal",
      deadlineHours:i%3===0?24:168,
      elapsedHours:i===1?180:5,
      blocking:false,
      provider:"Maintenance Campus",
      quote:150+i*40,
      status:i%2?"Nouveau":"Planifiée",
      progress:i%2?0:25,
      reporter:"Personnel ATS démo",
      date:"06/12/2026",
      photo:"",
      history:[{step:i%2?"Déclarée":"Planifiée",at:"06/12/2026 09:00"}]
    }))
  ]);

  const [role,setRole] = useState("Enseignant");
  const [user,setUser] = useState(null);
  const [loginForm,setLoginForm] = useState({username:"",password:""});
  const [loginError,setLoginError] = useState("");
  const [alternatives,setAlternatives] = useState([]);
  const [notifications,setNotifications] = useState([]);

  // Room search filters (SA-04)
  const [query,setQuery] = useState("");
  const [typeFilter,setTypeFilter] = useState("Tous les types");
  const [buildingFilter,setBuildingFilter] = useState("Tous les bâtiments");
  const [departmentFilter,setDepartmentFilter] = useState("Tous les départements");
  const [minCapacity,setMinCapacity] = useState(0);
  const [capMode,setCapMode] = useState("nominal"); // nominal | exam
  const [reqEquipFilter,setReqEquipFilter] = useState([]);
  const [freeSlotFilter,setFreeSlotFilter] = useState("Toutes séances");

  const [modal,setModal] = useState("");
  const [selectedRoom,setSelectedRoom] = useState(null);
  const [notice,setNotice] = useState("");
  const [calendarMode,setCalendarMode] = useState("Semaine");
  const [selectedDate,setSelectedDate] = useState(defaultSimDate);
  const [calendarRoomFilter,setCalendarRoomFilter] = useState("Toutes les salles");
  const [calendarBuildingFilter,setCalendarBuildingFilter] = useState("Tous les bâtiments");

  const [roomForm,setRoomForm] = useState({id:"",name:"",building:"Bâtiment A",floor:"Rez-de-chaussée",department:"Informatique",type:"TD/TP",capacity:30,max:35,examCapacity:15,equipment:"Vidéoprojecteur, Wi-Fi"});
  const [bookingForm,setBookingForm] = useState({room:"A-101",date:defaultSimDate,session:"Session 1",title:"",kind:"Cours régulier",count:10,equipment:[]});
  const [ticketForm,setTicketForm] = useState({room:"A-203",item:"INV-104",title:"",urgency:"Normal",blocking:true,provider:"Maintenance Campus",quote:400,description:"",photo:""});
  const [planForm,setPlanForm] = useState({ticketId:"",date:"2026-12-08",provider:"Prestataire agréé",quote:500,blocking:true});
  const [moveForm,setMoveForm] = useState({inv:"INV-001",targetRoom:"B-012"});
  const [attrForm,setAttrForm] = useState({room:"B-105",department:"Informatique",sharedSlot:""});
  const [mobileOpen,setMobileOpen] = useState(false);

  useEffect(()=>{
    try { localStorage.setItem("r13-theme",theme); } catch {}
  },[theme]);

  const showNotice = msg => {
    setNotice(msg);
    setNotifications(prev=>[{id:Date.now()+Math.random(),message:msg,time:new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})},...prev].slice(0,30));
    window.setTimeout(()=>setNotice(""),4000);
  };

  // RBAC per CDC V2.0: Étudiants (A1) ne réservent pas (RG-09)
  const canReserve = ["Enseignant","Chef de département","Directeur de laboratoire","Faculté","Rectorat"].includes(role);
  const canManageRooms = ["Personnel ATS","Chef de département","Faculté","Rectorat"].includes(role);
  const canAttribute = ["Faculté","Rectorat"].includes(role);
  const canManageMaintenance = ["Personnel ATS","Faculté","Rectorat"].includes(role);
  const canAutoApprove = ["Chef de département","Faculté","Rectorat"].includes(role);

  function handleLogin(e) {
    e.preventDefault();
    const accounts = {
      etudiant:{role:"Étudiant",name:"Étudiant démo"},
      enseignant:{role:"Enseignant",name:"Enseignant démo"},
      ats:{role:"Personnel ATS",name:"Gestionnaire / ATS démo"},
      chef:{role:"Chef de département",name:"Chef de département démo"},
      labo:{role:"Directeur de laboratoire",name:"Directeur de labo démo"},
      faculte:{role:"Faculté",name:"Doyen / SG Faculté"},
      rectorat:{role:"Rectorat",name:"Rectorat central"}
    };
    const account = accounts[loginForm.username.trim().toLowerCase()];
    if (!account || loginForm.password!=="r13demo") {
      setLoginError("Identifiants incorrects. Utilisez un compte démo avec mot de passe r13demo.");
      return;
    }
    setRole(account.role);
    setUser(account);
    setLoginError("");
  }

  useEffect(()=>{
    if (!user || typeof BroadcastChannel==="undefined") return;
    const channel = new BroadcastChannel("r13-space-sync");
    channel.onmessage = event => {
      if (event.data?.type==="booking") setBookings(prev=>prev.some(b=>b.id===event.data.booking.id)?prev:[event.data.booking,...prev]);
      if (event.data?.type==="ticket") setTickets(prev=>prev.some(t=>t.id===event.data.ticket.id)?prev:[event.data.ticket,...prev]);
    };
    return ()=>channel.close();
  },[user]);

  function broadcast(type,payload) {
    if (typeof BroadcastChannel==="undefined") return;
    const channel = new BroadcastChannel("r13-space-sync");
    channel.postMessage({type,[type]:payload});
    channel.close();
  }

  function advanceClock() {
    const d = new Date(`${simDate}T00:00:00`);
    d.setDate(d.getDate() + 1);
    const nextDate = d.toISOString().slice(0,10);
    setSimDate(nextDate);
    setSelectedDate(nextDate);

    setTickets(prev=>prev.map(t=>{
      if (t.status==="Clôturé") return t;
      const nextElapsed = (t.elapsedHours || 0) + 24;
      const limit = t.deadlineHours || 72;
      if (nextElapsed >= limit * 2) {
        showNotice(`Escalade 2 (délai doublé) sur ${t.id} (${t.room}) → SG de faculté notifié.`);
        return {...t, elapsedHours:nextElapsed, escalation:"Niveau 2 (SG Faculté)", history:[...(t.history||[]),{step:"Escalade SG Faculté",at:nextDate}]};
      }
      if (nextElapsed >= limit) {
        showNotice(`Escalade 1 (délai dépassé) sur ${t.id} (${t.room}) → Responsable maintenance notifié.`);
        return {...t, elapsedHours:nextElapsed, escalation:"Niveau 1 (Resp. Maintenance)", history:[...(t.history||[]),{step:"Escalade Resp. Maintenance",at:nextDate}]};
      }
      return {...t, elapsedHours:nextElapsed};
    }));
  }

  const filteredRooms = useMemo(()=>rooms.filter(r=>{
    const matchesQuery = `${r.id} ${r.name} ${r.department} ${r.building}`.toLowerCase().includes(query.toLowerCase());
    const matchesType = typeFilter==="Tous les types" || r.type===typeFilter;
    const matchesBuilding = buildingFilter==="Tous les bâtiments" || r.building===buildingFilter;
    const matchesDept = departmentFilter==="Tous les départements" || r.department===departmentFilter;
    const effectiveCap = capMode==="exam" ? (r.examCapacity ?? Math.floor(r.capacity*0.5)) : r.capacity;
    const matchesCap = effectiveCap >= Number(minCapacity || 0);
    const matchesEquip = reqEquipFilter.every(eq=>r.equipment.some(item=>item.toLowerCase().includes(eq.toLowerCase())));
    let matchesSlot = true;
    if (freeSlotFilter!=="Toutes séances") {
      const slot = sessions.find(s=>s.name===freeSlotFilter);
      if (slot) {
        const busy = bookings.some(b=>b.room===r.id && b.date===selectedDate && b.status!=="Refusée" && b.status!=="Annulée" && slot.start<b.end && slot.end>b.start);
        matchesSlot = r.status==="Disponible" && !busy;
      }
    }
    return matchesQuery && matchesType && matchesBuilding && matchesDept && matchesCap && matchesEquip && matchesSlot;
  }),[rooms,query,typeFilter,buildingFilter,departmentFilter,minCapacity,capMode,reqEquipFilter,freeSlotFilter,bookings,selectedDate]);

  function submitBooking(e) {
    e.preventDefault();
    if (!canReserve) {
      showNotice("Refus (RG-09) : les étudiants ne peuvent pas réserver de salle.");
      return;
    }
    if (closedDates.has(bookingForm.date) || holidayDates.has(bookingForm.date)) {
      showNotice("Refus (RG-04 / RG-05) : fermeture (vendredi/samedi) ou jour férié / vacances.");
      return;
    }
    const dayDiff = Math.round((new Date(`${bookingForm.date}T00:00:00`) - new Date(`${simDate}T00:00:00`)) / 86400000);
    if (dayDiff < 0 || dayDiff > 90) {
      showNotice("Refus (RG-10) : réservation autorisée jusqu'à 90 jours à l'avance.");
      return;
    }
    const selectedSession = sessions.find(s=>s.name===bookingForm.session);
    const room = rooms.find(r=>r.id===bookingForm.room);
    if (!selectedSession || !room) return;

    const count = Number(bookingForm.count);
    const allowedCap = bookingForm.kind==="Examen" ? (room.examCapacity ?? Math.floor(room.capacity*0.5)) : room.max;
    if (count > allowedCap) {
      showNotice(`Refus (${bookingForm.kind==="Examen"?"RG-07 capacité examen":"RG-06 capacité"}) : maximum ${allowedCap} places.`);
      return;
    }
    if (room.status==="Maintenance") {
      showNotice("Refus (RG-06) : cette salle est indisponible pour maintenance.");
      return;
    }

    const activeBookings = bookings.filter(b=>b.date===bookingForm.date && b.status!=="Refusée" && b.status!=="Annulée");
    const conflicts = activeBookings.filter(b=>b.room===room.id && selectedSession.start<b.end && selectedSession.end>b.start);
    const requiredEquipment = bookingForm.equipment || [];
    const hasEquipment = r => requiredEquipment.every(item=>r.equipment.some(eq=>eq.toLowerCase().includes(item.toLowerCase())));

    if (!hasEquipment(room)) {
      showNotice("Refus (RG-06) : équipement requis manquant dans cette salle.");
      return;
    }

    const alternativeOptions = rooms
      .flatMap(r=>sessions.map(session=>({...r, optionKey:`${r.id}-${session.name}`, alternativeSession:session})))
      .filter(option=>{
        if (option.status!=="Disponible" || !hasEquipment(option)) return false;
        const optCap = bookingForm.kind==="Examen" ? (option.examCapacity ?? Math.floor(option.capacity*0.5)) : option.max;
        if (optCap < count) return false;
        if (option.id===room.id && option.alternativeSession.name===bookingForm.session) return false;
        return !activeBookings.some(b=>b.room===option.id && option.alternativeSession.start<b.end && option.alternativeSession.end>b.start);
      })
      .slice(0,3);

    if (conflicts.length) {
      const incomingPriority = usagePriority.indexOf(bookingForm.kind);
      const lowerConflicts = conflicts.filter(b=>incomingPriority>=0 && incomingPriority<usagePriority.indexOf(b.kind));
      const blockingConflicts = conflicts.filter(b=>!lowerConflicts.some(lower=>lower.id===b.id));
      if (blockingConflicts.length) {
        setAlternatives(alternativeOptions);
        setModal("alternatives");
        showNotice("Conflit (RG-06) : créneau déjà occupé. 3 alternatives proposées.");
        return;
      }
      setBookings(prev=>prev.map(b=>lowerConflicts.some(c=>c.id===b.id)?{...b,status:"Arbitrage",previousStatus:b.status,history:[...(b.history||[]),{step:"Arbitrage déclenché",at:simDate}]}:b));
      lowerConflicts.forEach(b=>showNotice(`Arbitrage (RG-08) : réservation #${b.id} (${b.title}) déplacée au profit d'un usage prioritaire.`));
    }

    const status = canAutoApprove ? "Confirmée" : "Demandée";
    const newBooking = {
      ...bookingForm,
      start:selectedSession.start,
      end:selectedSession.end,
      id:Date.now(),
      title:bookingForm.title || bookingForm.kind,
      person:user?.name || role,
      status,
      count,
      used:"inconnu",
      source:"UI",
      history:[{step:"Demande créée",at:simDate},{step:status,at:simDate}]
    };
    setBookings(prev=>[newBooking,...prev]);
    broadcast("booking",newBooking);
    setModal("");
    showNotice(`Réservation enregistrée (${status}).`);
  }

  function chooseAlternative(roomId,sessionName) {
    setBookingForm(prev=>({...prev,room:roomId,session:sessionName}));
    setModal("booking");
    setAlternatives([]);
    showNotice(`Alternative appliquée : ${roomId} (${sessionName}).`);
  }

  function decideBooking(bookingId,status) {
    setBookings(prev=>prev.map(b=>b.id===bookingId?{...b,status,history:[...(b.history||[]),{step:status,at:simDate}]}:b));
    showNotice(status==="Confirmée"?"Réservation confirmée et demandeur notifié.":"Réservation refusée.");
  }

  function toggleUsageDeclared(bookingId,usedVal) {
    setBookings(prev=>prev.map(b=>b.id===bookingId?{...b,used:usedVal}:b));
    showNotice(`Occupation réelle mise à jour : ${usedVal}.`);
  }

  function addRoom(e) {
    e.preventDefault();
    if (!canManageRooms) return;
    if (!roomForm.id.trim() || rooms.some(r=>r.id===roomForm.id.trim())) {
      showNotice("Code de salle manquant ou déjà existant.");
      return;
    }
    const created = {
      ...roomForm,
      id:roomForm.id.trim(),
      capacity:Number(roomForm.capacity),
      max:Number(roomForm.max),
      examCapacity:Number(roomForm.examCapacity || Math.floor(Number(roomForm.capacity)*0.5)),
      status:"Disponible",
      equipment:roomForm.equipment.split(",").map(x=>x.trim()).filter(Boolean)
    };
    setRooms(prev=>[...prev,created]);
    setModal("");
    setRoomForm({id:"",name:"",building:"Bâtiment A",floor:"Rez-de-chaussée",department:"Informatique",type:"TD/TP",capacity:30,max:35,examCapacity:15,equipment:"Vidéoprojecteur, Wi-Fi"});
    showNotice("Salle ajoutée au référentiel.");
  }

  function submitTicket(e) {
    e.preventDefault();
    const id = `R13-${String(11+tickets.length).padStart(3,"0")}`;
    const roomTicketsLast30 = tickets.filter(t=>t.room===ticketForm.room).length + 1;
    const isRecurrent = roomTicketsLast30 >= 3;
    const ticket = {
      id,
      room:ticketForm.room,
      item:ticketForm.item,
      title:ticketForm.title,
      urgency:ticketForm.urgency,
      deadlineHours:urgencyHours[ticketForm.urgency] || 72,
      elapsedHours:0,
      blocking:Boolean(ticketForm.blocking),
      provider:ticketForm.provider || "À affecter",
      quote:Number(ticketForm.quote || 0),
      status:"Nouveau",
      progress:0,
      reporter:user?.name || role,
      date:simDate,
      description:ticketForm.description,
      photo:ticketForm.photo || "",
      history:[{step:"Déclarée",at:simDate}]
    };
    setTickets(prev=>[ticket,...prev]);
    broadcast("ticket",ticket);

    if (ticket.blocking) {
      setRooms(prev=>prev.map(r=>r.id===ticket.room?{...r,status:"Maintenance"}:r));
      const impacted = bookings.filter(b=>b.room===ticket.room && b.date>=simDate && b.status!=="Refusée" && b.status!=="Annulée");
      if (impacted.length) {
        showNotice(`Ticket ${id} créé : ${ticket.room} en maintenance, ${impacted.length} réservation(s) impactée(s) signalée(s).`);
      } else {
        showNotice(`Ticket ${id} créé : ${ticket.room} marquée en maintenance.`);
      }
    } else {
      showNotice(`Ticket ${id} créé (échéance ${ticket.deadlineHours}h).`);
    }

    if (isRecurrent) {
      showNotice(`Alerte « Panne récurrente » : 3e panne enregistrée sur le local ${ticket.room}.`);
    }
    setModal("");
    setTicketForm({room:"A-203",item:"INV-104",title:"",urgency:"Normal",blocking:true,provider:"Maintenance Campus",quote:400,description:"",photo:""});
  }

  function openPlanModal(t) {
    setPlanForm({
      ticketId:t.id,
      date:simDate,
      provider:t.provider || "Prestataire interne",
      quote:t.quote || 350,
      blocking:Boolean(t.blocking)
    });
    setModal("planTicket");
  }

  function savePlanTicket(e) {
    e.preventDefault();
    setTickets(prev=>prev.map(t=>t.id===planForm.ticketId?{
      ...t,
      status:"Planifiée",
      progress:Math.max(t.progress,25),
      provider:planForm.provider,
      quote:Number(planForm.quote),
      blocking:Boolean(planForm.blocking),
      plannedDate:planForm.date,
      history:[...(t.history||[]),{step:`Planifiée (${planForm.provider})`,at:simDate}]
    }:t));
    if (planForm.blocking) {
      const target = tickets.find(x=>x.id===planForm.ticketId);
      if (target) setRooms(prev=>prev.map(r=>r.id===target.room?{...r,status:"Maintenance"}:r));
    }
    setModal("");
    showNotice(`Intervention ${planForm.ticketId} planifiée et déclarant notifié.`);
  }

  function changeTicket(ticketId,status) {
    const changed = tickets.find(t=>t.id===ticketId);
    setTickets(prev=>prev.map(t=>t.id===ticketId?{
      ...t,
      status,
      progress:status==="Clôturé"?100:status==="En cours"?65:t.progress,
      history:[...(t.history||[]),{step:status,at:simDate}]
    }:t));
    if (status==="Clôturé" && changed) {
      setRooms(prev=>prev.map(r=>r.id===changed.room?{...r,status:"Disponible"}:r));
      showNotice(`Ticket ${ticketId} clôturé : ${changed.room} disponible et historique mis à jour.`);
    } else {
      showNotice(`Ticket ${ticketId} passé en « ${status} ».`);
    }
  }

  function moveInventoryItem(e) {
    e.preventDefault();
    setInventory(prev=>prev.map(item=>item.inv===moveForm.inv?{
      ...item,
      room:moveForm.targetRoom,
      history:[...(item.history||[]),`Déplacé vers ${moveForm.targetRoom} (${simDate})`]
    }:item));
    showNotice(`Bien ${moveForm.inv} déplacé vers ${moveForm.targetRoom}.`);
  }

  function saveAttribution(e) {
    e.preventDefault();
    if (!canAttribute) {
      showNotice("Réservé au profil Faculté (N2) ou Rectorat (N3).");
      return;
    }
    setAttributions(prev=>{
      const exists = prev.find(a=>a.room===attrForm.room);
      if (exists) {
        return prev.map(a=>a.room===attrForm.room?{
          ...a,
          department:attrForm.department,
          sharedSlots:attrForm.sharedSlot?[...a.sharedSlots,attrForm.sharedSlot]:a.sharedSlots,
          status:"Publiée"
        }:a);
      }
      return [{
        room:attrForm.room,
        semester:"S1 2026-2027",
        department:attrForm.department,
        sharedSlots:attrForm.sharedSlot?[attrForm.sharedSlot]:[],
        status:"Publiée"
      },...prev];
    });
    setRooms(prev=>prev.map(r=>r.id===attrForm.room?{...r,department:attrForm.department}:r));
    showNotice(`Attribution de ${attrForm.room} publiée et départements notifiés.`);
  }

  function copyPreviousSemester() {
    if (!canAttribute) {
      showNotice("Réservé au profil Faculté (N2) ou Rectorat (N3).");
      return;
    }
    setAttributions(prev=>prev.map(a=>({...a,semester:"S1 2026-2027",status:"Brouillon"})));
    showNotice("Attribution du semestre précédent copiée en brouillon.");
  }

  function exportCsv(filename, rows) {
    const escapeCell = v => `"${String(v ?? "").replace(/"/g,'""')}"`;
    const csv = rows.map(r=>r.map(escapeCell).join(";")).join("\n");
    const blob = new Blob([csv], {type:"text/csv;charset=utf-8;"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showNotice(`Export ${filename} téléchargé.`);
  }

  const pageTitle = nav.find(n=>n[1]===page)?.[0] || "Vue d'ensemble";
  const weekDays = useMemo(()=>getWeekDays(selectedDate),[selectedDate]);

  const filteredBookings = useMemo(()=>bookings.filter(b=>{
    const roomObj = rooms.find(r=>r.id===b.room);
    const matchesRoom = calendarRoomFilter==="Toutes les salles" || b.room===calendarRoomFilter;
    const matchesBuilding = calendarBuildingFilter==="Tous les bâtiments" || roomObj?.building===calendarBuildingFilter;
    if (!matchesRoom || !matchesBuilding) return false;
    if (calendarMode==="Jour") return b.date===selectedDate;
    if (calendarMode==="Semaine") return weekDays.includes(b.date);
    return b.date.startsWith(selectedDate.slice(0,7));
  }),[bookings,rooms,calendarRoomFilter,calendarBuildingFilter,calendarMode,selectedDate,weekDays]);

  if (!user) {
    return (
      <div className="login-screen" data-theme={theme}>
        <button type="button" className="login-theme-toggle" onClick={()=>setTheme(current=>current==="light"?"dark":"light")} aria-label={theme==="light"?"Activer le mode sombre":"Activer le mode clair"} title={theme==="light"?"Mode sombre":"Mode clair"}>
          {theme==="light"?<Moon size={19}/>:<Sun size={19}/>}
        </button>
        <form className="login-card" onSubmit={handleLogin}>
          <div className="brand-mark login-mark"><University size={25}/></div>
          <p className="eyebrow">PORTAIL UNIVERSITAIRE · R13 V2.0</p>
          <h1>Bienvenue sur R13 Space</h1>
          <p className="login-subtitle">Patrimoine, attribution, réservations et maintenance du campus.</p>
          <label>Nom d'utilisateur
            <input autoComplete="username" value={loginForm.username} onChange={e=>setLoginForm({...loginForm,username:e.target.value})} placeholder="Ex. enseignant, ats, chef, faculte, rectorat" required/>
          </label>
          <label>Mot de passe
            <input type="password" autoComplete="current-password" value={loginForm.password} onChange={e=>setLoginForm({...loginForm,password:e.target.value})} placeholder="r13demo" required/>
          </label>
          {loginError && <p className="login-error">{loginError}</p>}
          <button className="primary-btn login-submit" type="submit">Se connecter <ChevronRight size={16}/></button>
          <div className="demo-accounts">
            <b>Comptes de démonstration</b>
            <span>Utilisateurs : <strong>etudiant</strong>, <strong>enseignant</strong>, <strong>ats</strong>, <strong>chef</strong>, <strong>labo</strong>, <strong>faculte</strong>, <strong>rectorat</strong></span>
            <span>Mot de passe commun : <strong>r13demo</strong></span>
          </div>
          <small className="login-disclaimer">Prototype hackathon : données locales simulées.</small>
        </form>
      </div>
    );
  }

  const bookedCountOnSim = bookings.filter(b=>b.date===simDate && b.status!=="Refusée" && b.status!=="Annulée").length;
  const usedCountOnSim = bookings.filter(b=>b.date===simDate && b.used==="oui").length;
  const realRate = bookedCountOnSim ? Math.round((usedCountOnSim / bookedCountOnSim)*100) : 0;

  return (
    <div className="app-shell" data-theme={theme}>
      <aside className={`sidebar ${mobileOpen?"open":""}`}>
        <div className="brand">
          <div className="brand-mark"><University size={21}/></div>
          <div><b>R13 <span>SPACE</span></b><small>Patrimoine & salles</small></div>
          <button className="mobile-close icon-btn" onClick={()=>setMobileOpen(false)}><X/></button>
        </div>
        <div className="workspace-label">ESPACE DE TRAVAIL</div>
        <div className="campus-select">
          <div className="campus-avatar">U</div>
          <div><b>Université démo</b><small>Horloge : {simDate}</small></div>
          <ChevronDown size={16}/>
        </div>
        <nav>
          {nav.map(([label,id,Icon])=>(
            <button key={id} className={`nav-item ${page===id?"active":""}`} onClick={()=>{setPage(id);setMobileOpen(false)}}>
              <Icon size={18}/><span>{label}</span>
              {id==="maintenance" && <i>{tickets.filter(t=>t.status!=="Clôturé").length}</i>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <CircleHelp size={18}/>
            <div><b>Horloge démo : {simDate}</b><small>Cliquez pour avancer +1j</small></div>
            <button type="button" className="icon-btn" onClick={advanceClock} title="Avancer l'horloge (+1 jour)"><Clock size={16}/></button>
          </div>
          <div className="profile">
            <div className="avatar">{(user?.name||"U").slice(0,1)}</div>
            <div><b>{user?.name||"Utilisateur"}</b><small>{role}</small></div>
            <MoreHorizontal size={18}/>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="mobile-menu icon-btn" onClick={()=>setMobileOpen(true)}><Menu/></button>
          <div className="crumb">Université <ChevronRight size={14}/> <b>{pageTitle}</b></div>
          <div className="top-actions">
            <button type="button" className="secondary-btn" onClick={advanceClock} title="Avancer l'horloge de démonstration">
              <Clock size={14}/> +1j ({simDate})
            </button>
            <button className="icon-btn theme-toggle" title={theme==="light"?"Activer le mode sombre":"Activer le mode clair"} aria-label={theme==="light"?"Activer le mode sombre":"Activer le mode clair"} onClick={()=>setTheme(current=>current==="light"?"dark":"light")}>
              {theme==="light"?<Moon size={18}/>:<Sun size={18}/>}
            </button>
            <button className="icon-btn notification-btn" title={`${notifications.length} notifications`} onClick={()=>setModal("notifications")}>
              <Bell size={19}/><i/>
            </button>
            <span className="signed-role">{role}</span>
            <button className="icon-btn" title="Déconnexion" onClick={()=>{setUser(null);setPage("dashboard");setModal("")}}>
              <LogOut size={17}/>
            </button>
            <div className="avatar top-avatar">{(user?.name||"U").slice(0,1)}</div>
          </div>
        </header>

        {notice && <div className="toast">{notice}</div>}

        <div className="content">
          {page==="dashboard" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">DATE SIMULÉE · {simDate}</div>
                  <h1>Tableau de bord ({role})</h1>
                  <p>Occupation réservée vs réelle, disponibilités et alertes de maintenance.</p>
                </div>
                {canReserve ? (
                  <button className="primary-btn" onClick={()=>setModal("booking")}><Plus size={17}/> Nouvelle réservation</button>
                ) : (
                  <span className="permission-note">Réservation désactivée pour le profil {role} (RG-09)</span>
                )}
              </div>

              <div className="stats-grid">
                <Stat label="Salles référencées" value={rooms.length} detail="3 bâtiments · 8 facultés" icon={DoorOpen} tone="blue"/>
                <Stat label="Réservations à la date" value={bookedCountOnSim} detail={`Taux réel déclaré : ${realRate}%`} icon={CalendarCheck} tone="purple"/>
                <Stat label="Salles disponibles" value={rooms.filter(r=>r.status==="Disponible").length} detail="Hors maintenance" icon={CheckCircle2} tone="green"/>
                <Stat label="Tickets ouverts" value={tickets.filter(t=>t.status!=="Clôturé").length} detail="Suivi délais & escalades" icon={Wrench} tone="orange"/>
              </div>

              <div className="dashboard-grid">
                <section className="panel">
                  <div className="panel-heading">
                    <div><h2>Occupation & utilisation réelle</h2><p>Comparaison réservé / déclaré utilisé ({simDate})</p></div>
                    <button className="text-btn" onClick={()=>setPage("calendar")}>Calendrier <ArrowUpRight size={15}/></button>
                  </div>
                  <div className="occupancy">
                    <div className="occupancy-number">
                      <strong>{Math.round(bookedCountOnSim/Math.max(rooms.length,1)*100)}%</strong>
                      <span>Réservé · {realRate}% réel</span>
                    </div>
                    <div className="progress-track"><span style={{width:`${Math.min(100,bookedCountOnSim/Math.max(rooms.length,1)*100)}%`}}/></div>
                    <div className="legend">
                      <span><i className="dot blue-dot"/>Cours régulier</span>
                      <span><i className="dot green-dot"/>Réunion / Manifestation</span>
                      <span><i className="dot orange-dot"/>En attente / Arbitrage</span>
                    </div>
                  </div>
                  <div className="mini-list">
                    {bookings.filter(b=>b.date===simDate).slice(0,5).map(b=>(
                      <div className="mini-row" key={b.id}>
                        <div className="time-pill">{b.start}</div>
                        <div className="mini-info">
                          <b>{b.title}</b>
                          <small>{b.room} · {b.person} · Réel: {b.used || "inconnu"}</small>
                        </div>
                        <Badge tone={b.status==="Confirmée"?"green":b.status==="Arbitrage"?"red":"yellow"}>{b.status}</Badge>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="panel">
                  <div className="panel-heading">
                    <div><h2>Vue par profil ({role})</h2><p>Périmètre & actions rapides</p></div>
                    <button className="icon-btn" onClick={()=>setPage("editions")}><ArrowUpRight size={17}/></button>
                  </div>
                  <div className="room-status-list">
                    <div><span className="status-bullet available"/>Salles disponibles <b>{rooms.filter(r=>r.status==="Disponible").length}</b></div>
                    <div><span className="status-bullet maintenance"/>Salles en maintenance <b>{rooms.filter(r=>r.status==="Maintenance").length}</b></div>
                    <div><span className="status-bullet reserved"/>Biens inventoriés <b>{inventory.length}</b></div>
                  </div>
                  <div className="maintenance-callout">
                    <div className="callout-icon"><Wrench size={18}/></div>
                    <div>
                      <b>{tickets.filter(t=>t.status!=="Clôturé").length} ticket(s) actif(s)</b>
                      <small>Utilisez « +1j » pour tester les escalades (24h / 72h / 168h).</small>
                    </div>
                    <button className="icon-btn" onClick={()=>setPage("maintenance")}><ChevronRight/></button>
                  </div>
                </section>
              </div>

              <section className="panel">
                <div className="panel-heading">
                  <div><h2>Accès rapide aux salles</h2><p>Cliquez sur une salle pour voir capacités (nominale / max / examen) et équipements</p></div>
                  <button className="text-btn" onClick={()=>setPage("rooms")}>Toutes les salles <ArrowUpRight size={15}/></button>
                </div>
                <div className="quick-rooms">
                  {rooms.slice(0,4).map(r=>(
                    <button className="quick-room" key={r.id} onClick={()=>{setSelectedRoom(r);setModal("room")}}>
                      <div className="room-symbol"><DoorOpen size={19}/></div>
                      <div><b>{r.name}</b><small>{r.building} · {r.capacity} pl. (exam {r.examCapacity})</small></div>
                      <Badge tone={r.status==="Disponible"?"green":"orange"}>{r.status}</Badge>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}

          {page==="faculties" && (
            <>
              <div className="page-heading">
                <div><div className="eyebrow">STRUCTURE DU CAMPUS</div><h1>Facultés & départements</h1><p>Référentiel des 8 facultés et salles centrales du rectorat (RG-01).</p></div>
              </div>
              <div className="faculty-hero">
                <div className="faculty-emblem"><University size={30}/></div>
                <div><Badge tone="green">Université</Badge><h2>Université · 8 Facultés & Rectorat</h2><p>Ouverture standard : Dim–Jeu 07:30–18:30 (RG-05)</p></div>
                <div className="faculty-metrics">
                  <div><b>8</b><small>Facultés</small></div>
                  <div><b>{facultyData.reduce((n,f)=>n+f.departments.length,0)}</b><small>Départements</small></div>
                  <div><b>{rooms.length}</b><small>Salles</small></div>
                </div>
              </div>
              <div className="faculty-list">
                {facultyData.map((faculty,i)=>(
                  <div className="faculty-card" key={faculty.name}>
                    <div className="faculty-card-top">
                      <div className="faculty-icon"><GraduationCap size={23}/></div>
                      <div className="faculty-title"><h3>{faculty.name}</h3><p>Faculté {String(i+1).padStart(2,"0")}</p></div>
                      <Badge tone="green">Active</Badge>
                    </div>
                    <div className="department-grid">
                      {faculty.departments.map(d=>(
                        <div className="department-card" key={d}>
                          <div className="department-head"><div className="department-icon"><BookOpen size={18}/></div></div>
                          <h4>{d}</h4>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {page==="attribution" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">SEMESTRE S1 2026-2027 · M2 & W1</div>
                  <h1>Attribution des salles aux départements</h1>
                  <p>Copie du semestre précédent, affectation par département, partage d'amphis et publication.</p>
                </div>
                <button type="button" className="secondary-btn" onClick={copyPreviousSemester}>Copier semestre précédent</button>
              </div>

              <div className="panel">
                <div className="panel-heading"><div><h2>Attribuer ou partager une salle</h2><p>Doyen / SG (N2) ou Rectorat (N3)</p></div></div>
                <form className="form-grid" onSubmit={saveAttribution}>
                  <label>Salle
                    <select value={attrForm.room} onChange={e=>setAttrForm({...attrForm,room:e.target.value})}>
                      {rooms.map(r=><option key={r.id} value={r.id}>{r.id} — {r.name} ({r.type})</option>)}
                    </select>
                  </label>
                  <label>Département ou périmètre
                    <select value={attrForm.department} onChange={e=>setAttrForm({...attrForm,department:e.target.value})}>
                      <option>Informatique</option>
                      <option>Télécommunications</option>
                      <option>Électronique</option>
                      <option>Partagé (Informatique / Télécommunications)</option>
                      <option>Faculté (non attribuée)</option>
                      <option>Rectorat (salle centrale)</option>
                    </select>
                  </label>
                  <label className="full">Créneau partagé hebdomadaire (amphi / salle mutualisée)
                    <input value={attrForm.sharedSlot} onChange={e=>setAttrForm({...attrForm,sharedSlot:e.target.value})} placeholder="Ex. Mer 11:00–12:30 → Électronique"/>
                  </label>
                  <div className="form-actions full">
                    <button type="submit" className="primary-btn">Valider et publier</button>
                  </div>
                </form>
                <Timeline steps={[
                  {label:"1. Préparer (A3)",done:true},
                  {label:"2. Attribuer / Créneaux (N2)",done:true},
                  {label:"3. Publier & Notifier",done:true},
                  {label:"4. Disponible dans R2",done:false}
                ]}/>
              </div>

              <div className="panel">
                <div className="panel-heading"><div><h2>Tableau d'attribution semestrielle</h2><p>{attributions.length} salle(s) configurée(s)</p></div></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Salle</th><th>Semestre</th><th>Affectation</th><th>Créneaux partagés</th><th>Statut</th></tr></thead>
                    <tbody>
                      {attributions.map(a=>(
                        <tr key={a.room}>
                          <td><b>{a.room}</b></td>
                          <td>{a.semester}</td>
                          <td>{a.department}</td>
                          <td>{a.sharedSlots?.length ? a.sharedSlots.join(" ; ") : "—"}</td>
                          <td><Badge tone={a.status==="Publiée"?"green":"yellow"}>{a.status}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {page==="rooms" && (
            <>
              <div className="page-heading">
                <div><div className="eyebrow">RÉFÉRENTIEL DES ESPACES · M1</div><h1>Gestion des salles</h1><p>Recherche multicritère : type, capacité (normale ou examen), équipements, créneau libre.</p></div>
                <button className="primary-btn" onClick={()=>canManageRooms?setModal("roomCreate"):showNotice("Création réservée au gestionnaire / responsable.")}><Plus size={17}/> Ajouter une salle</button>
              </div>

              <div className="filter-bar">
                <div className="search-box"><Search size={17}/><input placeholder="Rechercher une salle, un code..." value={query} onChange={e=>setQuery(e.target.value)}/></div>
                <select value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}>
                  <option>Tous les types</option>
                  {[...new Set(rooms.map(r=>r.type))].map(t=><option key={t}>{t}</option>)}
                </select>
                <select value={buildingFilter} onChange={e=>setBuildingFilter(e.target.value)}>
                  <option>Tous les bâtiments</option>
                  {["Bâtiment A","Bâtiment B","Bâtiment C"].map(b=><option key={b}>{b}</option>)}
                </select>
                <select value={departmentFilter} onChange={e=>setDepartmentFilter(e.target.value)}>
                  <option>Tous les départements</option>
                  {["Informatique","Télécommunications","Électronique"].map(d=><option key={d}>{d}</option>)}
                </select>
                <select value={capMode} onChange={e=>setCapMode(e.target.value)}>
                  <option value="nominal">Capacité nominale</option>
                  <option value="exam">Capacité examen</option>
                </select>
                <input type="number" min="0" className="filter-date" style={{width:"95px"}} value={minCapacity} onChange={e=>setMinCapacity(e.target.value)} placeholder="Min pl." title="Capacité minimale"/>
                <select value={freeSlotFilter} onChange={e=>setFreeSlotFilter(e.target.value)}>
                  <option>Toutes séances</option>
                  {sessions.map(s=><option key={s.name} value={s.name}>Libre : {s.name}</option>)}
                </select>
                {["Vidéoprojecteur","Accès PMR","Climatisation"].map(eq=>(
                  <label className="filter-check" key={eq}>
                    <input type="checkbox" checked={reqEquipFilter.includes(eq)} onChange={e=>setReqEquipFilter(prev=>e.target.checked?[...prev,eq]:prev.filter(x=>x!==eq))}/>
                    {eq}
                  </label>
                ))}
              </div>

              <div className="results-line">
                <span>{filteredRooms.length} salle(s) trouvée(s)</span>
                <span><Filter size={14}/> Critères combinés ({selectedDate})</span>
              </div>

              <div className="rooms-grid">
                {filteredRooms.map(r=>(
                  <button className="room-card" key={r.id} onClick={()=>{setSelectedRoom(r);setModal("room")}}>
                    <div className="room-card-top">
                      <div className="room-symbol"><DoorOpen size={20}/></div>
                      <Badge tone={r.status==="Disponible"?"green":"orange"}>{r.status}</Badge>
                    </div>
                    <h3>{r.name}</h3>
                    <p className="room-code">{r.id} · {r.type}</p>
                    <div className="room-meta">
                      <span><MapPin size={14}/>{r.building}, {r.floor}</span>
                      <span><Users size={14}/>{r.capacity} pl. (max {r.max} · exam {r.examCapacity})</span>
                    </div>
                    <div className="equipment-tags">
                      {r.equipment.slice(0,3).map(e=><span key={e}>{e}</span>)}
                      {r.equipment.length>3 && <span>+{r.equipment.length-3}</span>}
                    </div>
                    <div className="room-card-footer"><span>Dépt. {r.department}</span><ChevronRight size={17}/></div>
                  </button>
                ))}
              </div>
            </>
          )}

          {page==="inventory" && (
            <>
              <div className="page-heading">
                <div><div className="eyebrow">PATRIMOINE & MOBILIER · SA-03 & RG-15</div><h1>Inventaire du mobilier</h1><p>Suivi des biens par local et traçabilité des déplacements.</p></div>
              </div>
              <div className="panel">
                <div className="panel-heading"><div><h2>Déplacer un bien d'inventaire</h2><p>Met à jour le local et l'historique du bien</p></div></div>
                <form className="form-grid" onSubmit={moveInventoryItem}>
                  <label>Bien d'inventaire
                    <select value={moveForm.inv} onChange={e=>setMoveForm({...moveForm,inv:e.target.value})}>
                      {inventory.map(item=><option key={item.inv} value={item.inv}>{item.inv} — {item.label} (actuel : {item.room})</option>)}
                    </select>
                  </label>
                  <label>Nouveau local
                    <select value={moveForm.targetRoom} onChange={e=>setMoveForm({...moveForm,targetRoom:e.target.value})}>
                      {rooms.map(r=><option key={r.id} value={r.id}>{r.id} — {r.name}</option>)}
                    </select>
                  </label>
                  <div className="form-actions full">
                    <button type="submit" className="primary-btn">Enregistrer le déplacement</button>
                  </div>
                </form>
              </div>
              <div className="panel">
                <div className="panel-heading"><div><h2>Registre des biens ({inventory.length})</h2></div></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>N° Inventaire</th><th>Désignation</th><th>Local</th><th>État</th><th>Historique</th></tr></thead>
                    <tbody>
                      {inventory.map(item=>(
                        <tr key={item.inv}>
                          <td><b>{item.inv}</b></td>
                          <td>{item.label}</td>
                          <td>{item.room}</td>
                          <td><Badge tone={item.condition==="Bon"?"green":"orange"}>{item.condition}</Badge></td>
                          <td><small>{(item.history||[]).join(" → ")}</small></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {page==="bookings" && (
            <>
              <div className="page-heading">
                <div><div className="eyebrow">GESTION DES DEMANDES · M3 & W2</div><h1>Réservations</h1><p>Contrôles automatiques, priorités, arbitrage, validation et déclaration d'usage réel.</p></div>
                {canReserve ? (
                  <button className="primary-btn" onClick={()=>setModal("booking")}><Plus size={17}/> Nouvelle réservation</button>
                ) : (
                  <span className="permission-note">Les étudiants ne réservent pas (RG-09)</span>
                )}
              </div>

              <div className="panel">
                <div className="panel-heading">
                  <div><h2>Toutes les réservations</h2><p>Priorités : Cours régulier &gt; Examen &gt; Manifestation &gt; Soutenance &gt; Réunion &gt; Usage libre</p></div>
                  <Badge tone="blue">{bookings.length} demandes</Badge>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Réservation</th><th>Salle</th><th>Date & séance</th><th>Demandeur</th><th>Usage</th><th>Réel</th><th>Statut</th><th>Actions</th></tr></thead>
                    <tbody>
                      {bookings.slice(0,30).map(b=>(
                        <tr key={b.id}>
                          <td>
                            <b>{b.title}</b>
                            <small>#{b.id} · {b.source || "UI"}</small>
                            <Timeline steps={[
                              {label:"Créée",done:true},
                              {label:b.status==="Arbitrage"?"Arbitrage":b.status,done:b.status==="Confirmée"||b.status==="Arbitrage"}
                            ]}/>
                          </td>
                          <td>{b.room}</td>
                          <td>{b.date}<small>{sessionForBooking(b)}</small></td>
                          <td>{b.person}</td>
                          <td>{b.kind}</td>
                          <td>
                            <select value={b.used || "inconnu"} onChange={e=>toggleUsageDeclared(b.id,e.target.value)}>
                              <option value="inconnu">Inconnu</option>
                              <option value="oui">Utilisée (oui)</option>
                              <option value="non">Non utilisée</option>
                            </select>
                          </td>
                          <td><Badge tone={b.status==="Confirmée"?"green":(b.status==="Demandée"||b.status==="Arbitrage")?"yellow":b.status==="Refusée"?"red":"gray"}>{b.status}</Badge></td>
                          <td>
                            {(b.status==="Demandée"||b.status==="Arbitrage") && canManageRooms ? (
                              <div className="action-pair">
                                <button type="button" onClick={()=>decideBooking(b.id,"Confirmée")}>Valider</button>
                                <button type="button" onClick={()=>decideBooking(b.id,"Refusée")}>Refuser</button>
                              </div>
                            ) : <span className="muted">—</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="priority-note">
                <ShieldCheck size={18}/>
                <div>
                  <b>Règles communes (RG-04 à RG-11)</b>
                  <p>Fermeture vendredis/samedis et jours fériés, fenêtre 0 à 90 jours, capacité examen (50% par défaut) pour les EMD/examens, arbitrage sur conflit prioritaire, et suivi de l'utilisation réelle.</p>
                </div>
              </div>
            </>
          )}

          {page==="calendar" && (
            <>
              <div className="page-heading">
                <div><div className="eyebrow">CALENDRIER TEMPS RÉEL · M4</div><h1>Calendrier d'occupation</h1><p>Vues Jour, Semaine et Mois avec légende par usage et statut.</p></div>
                {canReserve && <button className="primary-btn" onClick={()=>setModal("booking")}><Plus size={17}/> Réserver une salle</button>}
              </div>

              <div className="panel calendar-panel">
                <div className="calendar-toolbar">
                  <div>
                    <h2>Occupation ({calendarMode})</h2>
                    <p>{filteredBookings.length} réservation(s) sur la période sélectionnée</p>
                  </div>
                  <div className="segmented">
                    {["Jour","Semaine","Mois"].map(m=>(
                      <button key={m} type="button" className={calendarMode===m?"selected":""} onClick={()=>setCalendarMode(m)}>{m}</button>
                    ))}
                  </div>
                </div>

                <div className="calendar-filters">
                  <select value={calendarBuildingFilter} onChange={e=>setCalendarBuildingFilter(e.target.value)}>
                    <option>Tous les bâtiments</option>
                    {["Bâtiment A","Bâtiment B","Bâtiment C"].map(b=><option key={b}>{b}</option>)}
                  </select>
                  <select value={calendarRoomFilter} onChange={e=>setCalendarRoomFilter(e.target.value)}>
                    <option>Toutes les salles</option>
                    {rooms.map(r=><option key={r.id} value={r.id}>{r.id}</option>)}
                  </select>
                  <div className="calendar-date">
                    <CalendarDays size={15}/>
                    <input type="date" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)}/>
                  </div>
                </div>

                <div className="calendar-legend">
                  <span><i className="dot blue-dot"/>Cours régulier</span>
                  <span><i className="dot purple-dot"/>Examen</span>
                  <span><i className="dot green-dot"/>Autre usage confirmé</span>
                  <span><i className="dot orange-dot"/>En attente / Arbitrage</span>
                </div>

                <div className="calendar-grid">
                  <div className="calendar-time-head">Créneau</div>
                  {weekDays.map(d=><div className="calendar-day-head" key={d}>{d}</div>)}
                  {sessions.map(s=>(
                    <React.Fragment key={s.name}>
                      <div className="calendar-time">{s.start}<br/><small>{s.name}</small></div>
                      {weekDays.map(d=>{
                        const cellBookings = filteredBookings.filter(b=>b.date===d && b.start===s.start);
                        return (
                          <div className="calendar-cell" key={`${d}-${s.name}`}>
                            {cellBookings.slice(0,2).map(b=>(
                              <div className={`event-chip ${eventColorClass(b)}`} key={b.id}>
                                {b.room} · {b.title}
                                <small>{b.kind} ({b.status})</small>
                              </div>
                            ))}
                            {cellBookings.length>2 && <small className="muted">+{cellBookings.length-2}</small>}
                          </div>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </>
          )}

          {page==="maintenance" && (
            <>
              <div className="page-heading">
                <div><div className="eyebrow">SUIVI TECHNIQUE · M5 & W3</div><h1>Maintenance & escalades</h1><p>Déclaration avec photo, qualification, planification, récurrence (3 pannes) et escalades.</p></div>
                <button className="primary-btn" onClick={()=>setModal("ticket")}><Plus size={17}/> Signaler une panne</button>
              </div>

              <div className="stats-grid maintenance-stats">
                <Stat label="Tickets ouverts" value={tickets.filter(t=>t.status!=="Clôturé").length} detail="Urgent 24h · Important 72h · Normal 7j" icon={Wrench} tone="orange"/>
                <Stat label="Salles en maintenance" value={rooms.filter(r=>r.status==="Maintenance").length} detail="Indisponibles pour réservation" icon={DoorOpen} tone="blue"/>
                <Stat label="Escalades actives" value={tickets.filter(t=>t.escalation && t.status!=="Clôturé").length} detail="Niveau 1 Resp. / Niveau 2 SG" icon={ClipboardList} tone="purple"/>
              </div>

              <div className="panel">
                <div className="panel-heading"><div><h2>Tickets de maintenance ({tickets.length})</h2></div></div>
                <div className="ticket-list">
                  {tickets.map(t=>(
                    <div className="ticket-card" key={t.id}>
                      <div className="ticket-icon"><Wrench size={18}/></div>
                      <div className="ticket-main">
                        <div className="ticket-title-line">
                          <b>{t.id}</b>
                          <span>{t.room}</span>
                          <Badge tone={t.urgency==="Urgent"?"red":t.urgency==="Important"?"yellow":"gray"}>{t.urgency} ({t.deadlineHours || 72}h)</Badge>
                          <Badge tone={t.status==="Clôturé"?"green":t.status==="En cours"?"blue":"yellow"}>{t.status}</Badge>
                          {t.blocking && <Badge tone="red">Bloquant</Badge>}
                          {t.escalation && <Badge tone="red">{t.escalation}</Badge>}
                        </div>
                        <p>{t.title} · Déclaré par {t.reporter} ({t.date}) · Prestataire : {t.provider || "—"} · Devis : {t.quote || 0} €</p>
                        {t.photo && <img src={t.photo} alt={`Photo ${t.id}`} className="ticket-photo-preview"/>}
                        <div className="ticket-progress">
                          <div className="progress-track"><span style={{width:`${t.progress}%`}}/></div>
                          <small>{t.progress}% · Écoulé : {t.elapsedHours || 0}h</small>
                        </div>
                        <Timeline steps={[
                          {label:"Déclarée",done:true},
                          {label:"Planifiée",done:t.progress>=25 || t.status==="Planifiée" || t.status==="En cours" || t.status==="Clôturé"},
                          {label:"En cours",done:t.progress>=65 || t.status==="En cours" || t.status==="Clôturé"},
                          {label:"Clôturée",done:t.status==="Clôturé"}
                        ]}/>
                      </div>
                      {canManageMaintenance && t.status!=="Clôturé" && (
                        <div className="action-pair">
                          <button type="button" className="ticket-action" onClick={()=>openPlanModal(t)}>Planifier</button>
                          <button type="button" className="ticket-action" onClick={()=>changeTicket(t.id,"En cours")}>En cours</button>
                          <button type="button" className="ticket-action" onClick={()=>changeTicket(t.id,"Clôturé")}>Clôturer</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {page==="editions" && (
            <>
              <div className="page-heading">
                <div><div className="eyebrow">ÉDITIONS & RAPPORTS · M8 & M9</div><h1>Éditions et rapports</h1><p>Exports CSV des salles, inventaire et taux d'occupation réservée / réelle.</p></div>
              </div>
              <div className="panel">
                <div className="panel-heading"><div><h2>Exports disponibles</h2><p>Données issues de l'état courant de l'application</p></div></div>
                <div className="action-pair">
                  <button type="button" className="primary-btn" onClick={()=>exportCsv("r13-salles.csv",[["Code","Nom","Bâtiment","Type","Capacité","CapacitéExamen","Statut"],...rooms.map(r=>[r.id,r.name,r.building,r.type,r.capacity,r.examCapacity,r.status])])}>
                    <BarChart3 size={15}/> Export Salles (CSV)
                  </button>
                  <button type="button" className="secondary-btn" onClick={()=>exportCsv("r13-inventaire.csv",[["Inventaire","Désignation","Local","État"],...inventory.map(i=>[i.inv,i.label,i.room,i.condition])])}>
                    Export Inventaire (CSV)
                  </button>
                  <button type="button" className="secondary-btn" onClick={()=>exportCsv("r13-occupation.csv",[["ID","Salle","Date","Séance","Usage","Statut","Utilisée"],...bookings.map(b=>[b.id,b.room,b.date,sessionForBooking(b),b.kind,b.status,b.used||"inconnu"])])}>
                    Export Occupation (CSV)
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      {modal==="booking" && (
        <Modal title="Nouvelle réservation" close={()=>setModal("")}>
          <form className="modal-form" onSubmit={submitBooking}>
            <label>Titre / motif<input value={bookingForm.title} onChange={e=>setBookingForm({...bookingForm,title:e.target.value})} placeholder="Ex. TD / Soutenance / Réunion"/></label>
            <label>Salle
              <select value={bookingForm.room} onChange={e=>setBookingForm({...bookingForm,room:e.target.value})}>
                {rooms.map(r=><option key={r.id} value={r.id}>{r.name} ({r.capacity} pl. · exam {r.examCapacity} · {r.status})</option>)}
              </select>
            </label>
            <label>Date<input type="date" value={bookingForm.date} onChange={e=>setBookingForm({...bookingForm,date:e.target.value})} required/></label>
            <label>Séance
              <select value={bookingForm.session} onChange={e=>setBookingForm({...bookingForm,session:e.target.value})}>
                {sessions.map(s=><option key={s.name} value={s.name}>{s.name} ({s.start} – {s.end})</option>)}
              </select>
            </label>
            <label>Type d'usage (priorité)
              <select value={bookingForm.kind} onChange={e=>setBookingForm({...bookingForm,kind:e.target.value})}>
                {usagePriority.map(k=><option key={k}>{k}</option>)}
              </select>
            </label>
            <label>Effectif<input type="number" min="1" value={bookingForm.count} onChange={e=>setBookingForm({...bookingForm,count:e.target.value})} required/></label>
            <div className="full">
              <small>Équipements requis</small>
              <div className="equipment-list">
                {["Vidéoprojecteur","Climatisation","Accès PMR","Wi-Fi"].map(eq=>(
                  <label className="filter-check" key={eq}>
                    <input type="checkbox" checked={bookingForm.equipment.includes(eq)} onChange={e=>setBookingForm(prev=>({...prev,equipment:e.target.checked?[...prev.equipment,eq]:prev.equipment.filter(x=>x!==eq)}))}/>
                    {eq}
                  </label>
                ))}
              </div>
            </div>
            <button className="primary-btn" type="submit">Enregistrer</button>
          </form>
        </Modal>
      )}

      {modal==="alternatives" && (
        <Modal title="Créneau indisponible — 3 alternatives" close={()=>setModal("")}>
          <div className="mini-list">
            {alternatives.length ? alternatives.map(alt=>(
              <div className="mini-row" key={alt.optionKey}>
                <div className="mini-info">
                  <b>{alt.name}</b>
                  <small>{alt.building} · {alt.alternativeSession.name} ({alt.alternativeSession.start}–{alt.alternativeSession.end}) · {alt.capacity} pl.</small>
                </div>
                <button className="primary-btn" type="button" onClick={()=>chooseAlternative(alt.id,alt.alternativeSession.name)}>Choisir</button>
              </div>
            )) : <p>Aucune alternative compatible trouvée.</p>}
          </div>
        </Modal>
      )}

      {modal==="room" && selectedRoom && (
        <Modal title={selectedRoom.name} close={()=>setModal("")}>
          <p><b>Code :</b> {selectedRoom.id}</p>
          <p><b>Bâtiment :</b> {selectedRoom.building}, {selectedRoom.floor}</p>
          <p><b>Département / rattachement :</b> {selectedRoom.department}</p>
          <p><b>Capacités :</b> {selectedRoom.capacity} nominale · {selectedRoom.max} max · {selectedRoom.examCapacity} examen</p>
          <p><b>Statut :</b> {selectedRoom.status}</p>
          <p><b>Équipements :</b> {selectedRoom.equipment.join(", ")}</p>
          {canReserve && (
            <button type="button" className="primary-btn" onClick={()=>{setBookingForm(prev=>({...prev,room:selectedRoom.id}));setModal("booking")}}>
              Réserver cette salle
            </button>
          )}
        </Modal>
      )}

      {modal==="roomCreate" && (
        <Modal title="Ajouter une salle" close={()=>setModal("")}>
          <form className="modal-form" onSubmit={addRoom}>
            <label>Code<input value={roomForm.id} onChange={e=>setRoomForm({...roomForm,id:e.target.value})} placeholder="Ex. A-120" required/></label>
            <label>Nom<input value={roomForm.name} onChange={e=>setRoomForm({...roomForm,name:e.target.value})} placeholder="Ex. Salle A-120" required/></label>
            <label>Bâtiment<select value={roomForm.building} onChange={e=>setRoomForm({...roomForm,building:e.target.value})}>{["Bâtiment A","Bâtiment B","Bâtiment C"].map(b=><option key={b}>{b}</option>)}</select></label>
            <label>Capacité nominale<input type="number" min="1" value={roomForm.capacity} onChange={e=>setRoomForm({...roomForm,capacity:e.target.value})} required/></label>
            <label>Capacité max<input type="number" min="1" value={roomForm.max} onChange={e=>setRoomForm({...roomForm,max:e.target.value})} required/></label>
            <label>Capacité examen<input type="number" min="1" value={roomForm.examCapacity} onChange={e=>setRoomForm({...roomForm,examCapacity:e.target.value})} required/></label>
            <label>Équipements (séparés par des virgules)<input value={roomForm.equipment} onChange={e=>setRoomForm({...roomForm,equipment:e.target.value})}/></label>
            <button className="primary-btn" type="submit">Ajouter</button>
          </form>
        </Modal>
      )}

      {modal==="ticket" && (
        <Modal title="Déclarer une panne" close={()=>setModal("")}>
          <form className="modal-form" onSubmit={submitTicket}>
            <label>Local / Salle
              <select value={ticketForm.room} onChange={e=>setTicketForm({...ticketForm,room:e.target.value})}>
                {rooms.map(r=><option key={r.id} value={r.id}>{r.id} — {r.name}</option>)}
              </select>
            </label>
            <label>Bien d'inventaire concerné
              <select value={ticketForm.item} onChange={e=>setTicketForm({...ticketForm,item:e.target.value})}>
                {inventory.map(i=><option key={i.inv} value={i.inv}>{i.inv} — {i.label}</option>)}
              </select>
            </label>
            <label>Titre<input value={ticketForm.title} onChange={e=>setTicketForm({...ticketForm,title:e.target.value})} placeholder="Ex. Climatisation en panne" required/></label>
            <label>Urgence
              <select value={ticketForm.urgency} onChange={e=>setTicketForm({...ticketForm,urgency:e.target.value})}>
                <option value="Urgent">Urgent (24h)</option>
                <option value="Important">Important (72h)</option>
                <option value="Normal">Normal (7 jours)</option>
              </select>
            </label>
            <label className="filter-check">
              <input type="checkbox" checked={ticketForm.blocking} onChange={e=>setTicketForm({...ticketForm,blocking:e.target.checked})}/>
              Intervention bloquante (rend la salle indisponible)
            </label>
            <label className="upload-box">
              Photo de la panne (mobile / fichier)
              <input type="file" accept="image/*" capture="environment" onChange={e=>{
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setTicketForm(prev=>({...prev,photo:String(reader.result || "")}));
                reader.readAsDataURL(file);
              }}/>
            </label>
            {ticketForm.photo && <img src={ticketForm.photo} alt="Aperçu panne" className="ticket-photo-preview"/>}
            <label>Description<textarea value={ticketForm.description} onChange={e=>setTicketForm({...ticketForm,description:e.target.value})}/></label>
            <button className="primary-btn" type="submit">Envoyer</button>
          </form>
        </Modal>
      )}

      {modal==="planTicket" && (
        <Modal title={`Planifier l'intervention ${planForm.ticketId}`} close={()=>setModal("")}>
          <form className="modal-form" onSubmit={savePlanTicket}>
            <label>Date d'intervention<input type="date" value={planForm.date} onChange={e=>setPlanForm({...planForm,date:e.target.value})} required/></label>
            <label>Agent / Prestataire<input value={planForm.provider} onChange={e=>setPlanForm({...planForm,provider:e.target.value})} required/></label>
            <label>Devis (€)<input type="number" min="0" value={planForm.quote} onChange={e=>setPlanForm({...planForm,quote:e.target.value})}/></label>
            <label className="filter-check">
              <input type="checkbox" checked={planForm.blocking} onChange={e=>setPlanForm({...planForm,blocking:e.target.checked})}/>
              Intervention bloquante
            </label>
            <button className="primary-btn" type="submit">Valider la planification</button>
          </form>
        </Modal>
      )}

      {modal==="notifications" && (
        <Modal title="Notifications récentes" close={()=>setModal("")}>
          <div className="mini-list">
            {notifications.length ? notifications.map(n=>(
              <div className="mini-row" key={n.id}>
                <div className="mini-info"><b>{n.message}</b><small>{n.time}</small></div>
              </div>
            )) : <p>Aucune notification récente.</p>}
          </div>
        </Modal>
      )}
    </div>
  );
}
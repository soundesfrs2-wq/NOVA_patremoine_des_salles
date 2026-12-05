import React from "react";
import { Badge } from "./ui";

const WD = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];

export default function CalendarPage({ t, day, setDay, days, isOpen, HOL, EX, dayB, blocked, visIds }) {
  return (
    <section className="panel">
      <div className="day-strip">
        {days.map((d) => (
          <button key={d} className={`day ${day === d ? "on" : ""} ${isOpen(d) ? "" : "off"}`} onClick={() => setDay(d)}>
            <span>{WD[new Date(d + "T12:00:00").getDay()]}</span>
            <strong>{+d.slice(8)}</strong>
          </button>
        ))}
      </div>
      <p className="day-title">{day}</p>
      {!isOpen(day) && <p className="note">{HOL[day] ? t("holiday") : t("closedDay")}</p>}
      {day >= EX[0] && day <= EX[1] && <p className="note">{t("examPeriod")}</p>}
      <div className="slots">
        {[
          { start: "08:00", end: "09:30" }, { start: "09:30", end: "11:00" }, { start: "11:00", end: "12:30" },
          { start: "13:00", end: "14:30" }, { start: "14:30", end: "16:00" }, { start: "16:00", end: "17:30" },
        ].map((s, i) => {
          const items = dayB.filter((b) => b.sIdx === i);
          return (
            <div className="slot" key={i}>
              <div className="slot-time">{s.start}<small>{s.end}</small></div>
              <div className="slot-body">
                {items.length ? items.map((b) => (
                  <div className="slot-row" key={b.id}>
                    <b>{b.room}</b>
                    <span>{b.title}<small>{b.person}</small></span>
                    <Badge tone={b.status === "ok" ? "teal" : b.status === "req" ? "amber" : b.status === "arb" ? "amber" : b.status === "no" ? "red" : b.status === "cancel" ? "gray" : "gray"}>{t("s_" + b.status)}</Badge>
                  </div>
                )) : <p className="muted">{t("noSession")}</p>}
                {[...blocked].filter((r) => visIds.has(r)).map((r) => (
                  <div className="slot-row blocked" key={r}>
                    <b>{r}</b>
                    <span>{t("blockedRoom")}</span>
                    <Badge tone="red">{t("unavailable")}</Badge>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

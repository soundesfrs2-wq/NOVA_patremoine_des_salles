import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "./ui";
import { tone } from "../data";

export default function Dashboard({
  t, vis, myB, myT, todays, pending, blocked, openDays, perm, pages, go,
  faultCount, monthName, fList, fy, fm, setFy, setFm, resRate, realRate,
}) {
  const week = openDays.filter((d) => d >= "2026-12-06" && d <= "2026-12-12").slice(0, 7);
  const wc = week.map((d) => myB.filter((b) => b.date === d && b.status === "ok").length);
  const maxW = Math.max(1, ...wc);
  const yearMax = Math.max(1, ...Array.from({ length: 12 }, (_, m) => faultCount(fy, m)));

  return (
    <div>
      <section className="stats">
        {[
          ["stRooms", vis.filter((r) => !blocked.has(r.id)).length],
          ["stToday", todays.length],
          ["stPending", pending.length],
          ["stTickets", myT.filter((x) => x.progress < 100).length],
        ].map(([k, v]) => (
          <button className="stat" key={k} onClick={() => { const p = k === "stRooms" ? "rooms" : k === "stToday" ? "cal" : k === "stPending" ? "bookings" : "maint"; if (pages.some((x) => x[0] === p)) go(p); }}>
            <span>{t(k)}</span>
            <strong>{v}</strong>
          </button>
        ))}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>{t("faultsTitle")}</h2>
          <div className="yr">
            <button className="icon-btn" aria-label="‹" onClick={() => setFy((y) => Math.max(2025, y - 1))} disabled={fy <= 2025}><ChevronLeft size={16} /></button>
            <b>{fy}</b>
            <button className="icon-btn" aria-label="›" onClick={() => setFy((y) => Math.min(2026, y + 1))} disabled={fy >= 2026}><ChevronRight size={16} /></button>
          </div>
        </div>
        <div className="fchart">
          {Array.from({ length: 12 }, (_, m) => {
            const c = faultCount(fy, m);
            return (
              <button key={m} className={`fcol ${fm === m ? "on" : ""}`} onClick={() => setFm(m)}>
                <b>{c}</b>
                <span style={{ height: `${Math.max(4, Math.round((c / yearMax) * 140))}px` }} />
                <small>{monthName(fy, m)}</small>
              </button>
            );
          })}
        </div>
        <h3>{monthName(fy, fm)} {fy} · {faultCount(fy, fm)} {t("faultsCount")}</h3>
        {fList.map((x) => (
          <div className="row" key={x.id}>
            <div>
              <b>{x.title}</b>
              <small>{x.id} · {x.room} · {x.reporter}</small>
            </div>
            <Badge tone={x.urgency === "urgent" ? "red" : x.urgency === "important" ? "amber" : "gray"}>{t(x.urgency).split(" ")[0]}</Badge>
          </div>
        ))}
        {!fList.length && <p className="muted">{t("empty")}</p>}
      </section>

      <section className="grid2">
        <div className="panel">
          <h2>{t("occRes")} · {t("occReal")}</h2>
          <div className="meter">
            <label>{t("occRes")}<b>{resRate}%</b></label>
            <div><span style={{ width: `${resRate}%` }} /></div>
          </div>
          <div className="meter">
            <label>{t("occReal")}<b>{realRate}%</b></label>
            <div><span className="alt" style={{ width: `${realRate}%` }} /></div>
          </div>
          {perm.val > 0 && (
            <>
              <h3>{t("toValidate")}</h3>
              {pending.slice(0, 5).map((b) => (
                <div className="row" key={b.id}>
                  <div>
                    <b>{b.title}</b>
                    <small>{b.room} · {b.date} · {b.start}</small>
                  </div>
                  <Badge tone={tone(b.status)}>{t("s_" + b.status)}</Badge>
                </div>
              ))}
              {!pending.length && <p className="muted">{t("empty")}</p>}
            </>
          )}
        </div>
        <div className="panel">
          <h2>{t("lateFirst")}</h2>
          {[...myT].filter((x) => x.progress < 100).sort((a, b) => level(b) - level(a)).map((x) => (
            <div className="row" key={x.id}>
              <div>
                <b>{x.title}</b>
                <small>{x.id} · {x.room} · {remaining(x)}</small>
              </div>
              <Badge tone={level(x) ? "red" : "gray"}>{level(x) ? t("late") : t(x.urgency).split(" ")[0]}</Badge>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

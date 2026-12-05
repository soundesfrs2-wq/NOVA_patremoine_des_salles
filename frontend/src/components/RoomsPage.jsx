import React from "react";
import { Plus } from "lucide-react";
import { Badge, Th } from "./ui";
import { EQ } from "../data";

export default function RoomsPage({ t, vis, fRooms, fl, setFl, blocked, openBooking, setSelRoom, perm, pgOf, pgNav }) {
  return (
    <section className="panel">
      <div className="filter-row">
        <select aria-label={t("building")} value={fl.b} onChange={(e) => setFl({ ...fl, b: e.target.value })}>
          <option value="">{t("building")}: {t("all")}</option>
          {["A", "B", "C"].map((b) => <option key={b} value={b}>{t("building")} {b}</option>)}
        </select>
        <select aria-label={t("type")} value={fl.type} onChange={(e) => setFl({ ...fl, type: e.target.value })}>
          <option value="">{t("type")}: {t("all")}</option>
          {["amphi", "td", "tp", "lab", "meet", "visio"].map((x) => <option key={x} value={x}>{t(x)}</option>)}
        </select>
        <input type="number" min="0" placeholder={t("minCap")} value={fl.cap} onChange={(e) => setFl({ ...fl, cap: e.target.value })} />
        <select aria-label={t("equip")} value={fl.eq} onChange={(e) => setFl({ ...fl, eq: e.target.value })}>
          <option value="">{t("equip")}: {t("all")}</option>
          {EQ.map((x) => <option key={x}>{x}</option>)}
        </select>
        <select aria-label={t("status")} value={fl.st} onChange={(e) => setFl({ ...fl, st: e.target.value })}>
          <option value="">{t("status")}: {t("all")}</option>
          <option value="ok">{t("available")}</option>
          <option value="no">{t("unavailable")}</option>
        </select>
        <span className="muted">{fRooms.length} {t("results")}</span>
        {perm.res > 0 && <button className="primary-btn push" onClick={() => openBooking()}><Plus size={15} /> {t("newBooking")}</button>}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><Th k="room" t={t} /><Th k="building" t={t} /><Th k="floor" t={t} /><Th k="type" t={t} /><Th k="cap" t={t} /><Th k="owner" t={t} /><Th k="status" t={t} /></tr>
          </thead>
          <tbody>
            {pgOf("rooms", fRooms).map((r) => (
              <tr key={r.id} className="click" tabIndex={0} onClick={() => setSelRoom(r)} onKeyDown={(e) => e.key === "Enter" && setSelRoom(r)}>
                <td><b>{r.id}</b></td>
                <td>{r.building}</td>
                <td>{r.floor}</td>
                <td>{t(r.type)}</td>
                <td>{r.capacity} / {r.max} / {r.exam}</td>
                <td>{t("f" + r.faculty)}</td>
                <td><Badge tone={blocked.has(r.id) ? "red" : "teal"}>{blocked.has(r.id) ? t("unavailable") : t("available")}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!fRooms.length && <p className="empty">{t("empty")}</p>}
      {pgNav("rooms", fRooms.length)}
    </section>
  );
}

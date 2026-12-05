import React from "react";
import { Plus, FileText, Mail, AlertTriangle, Camera } from "lucide-react";
import { Badge, Modal } from "./ui";

export default function Maintenance({
  t, rooms, tickets, fMaint, pgOf, pgNav, declare, toggleBlock, step, advance, clock, remaining, level,
  recur, setRecur, setModal, setTf, tf, canReport, modal, rEmail, setREmail, download, sendMail, perm,
}) {
  return (
    <section className="panel">
      <div className="filter-row">
        <button className="primary-btn" onClick={() => setModal("ticket")}><Plus size={15} /> {t("declare")}</button>
        {canReport && <button className="secondary-btn" onClick={() => setModal("report")}><FileText size={15} /> {t("reportBtn")}</button>}
        {perm.gest === 2 && <button className="secondary-btn" onClick={advance}>{t("advanceClock")}</button>}
        <span className="muted push">{t("clock")} : +{clock} {t("hours")}</span>
      </div>
      {recur && <p className="form-error"><AlertTriangle size={15} /> {recur} · {t("recur")}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th><th>{t("room")}</th><th>{t("title")}</th><th>{t("urgency")}</th><th>{t("due")}</th><th>{t("status")}</th><th>{t("actions")}</th>
            </tr>
          </thead>
          <tbody>
            {pgOf("maint", fMaint).map((x) => (
              <tr key={x.id}>
                <td>{x.id}</td>
                <td>{x.room}</td>
                <td><b>{x.title}</b><small>{x.reporter}</small>{x.photo && <a className="photo-link" href={x.photo} target="_blank" rel="noreferrer"><Camera size={13} /> {t("photoAdded")}</a>}</td>
                <td><Badge tone={x.urgency === "urgent" ? "red" : x.urgency === "important" ? "amber" : "gray"}>{t(x.urgency).split(" ")[0]}</Badge></td>
                <td>{x.progress >= 100 ? "—" : remaining(x)}{level(x) > 0 && (<><br /><Badge tone="red">{t(level(x) === 2 ? "esc2" : "esc1")}</Badge></>)}</td>
                <td><div className="bar"><span style={{ width: `${x.progress}%` }} /></div><small>{x.progress}%{x.blocking && x.progress < 100 ? ` · ${t("blocking")}` : ""}</small></td>
                <td className="acts">
                  {perm.gest === 2 && x.progress < 100 && <button className="mini" onClick={() => toggleBlock(x)}>{t("blocking")}</button>}
                  {perm.gest > 0 && x.progress < 100 && <button className="mini ok" onClick={() => step(x)}>{t("step")}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pgNav("maint", fMaint.length)}

      {modal === "ticket" && (
        <Modal title={t("declare")} close={() => setModal(null)}>
          <form className="form-grid" onSubmit={declare}>
            <label>{t("room")}<select value={tf.room} onChange={(e) => setTf({ ...tf, room: e.target.value })}>{rooms.map((r) => <option key={r.id} value={r.id}>{r.id}</option>)}</select></label>
            <label>{t("urgency")}<select value={tf.urgency} onChange={(e) => setTf({ ...tf, urgency: e.target.value })}>{["urgent", "important", "normal"].map((u) => <option key={u} value={u}>{t(u)}</option>)}</select></label>
            <label className="full">{t("desc")}<input required value={tf.title} onChange={(e) => setTf({ ...tf, title: e.target.value })} /></label>
            <label className="full">{t("photo")}<input type="file" accept="image/*" capture="environment" onChange={(e) => { const f = e.target.files?.[0]; if (f) setTf((x) => ({ ...x, photo: URL.createObjectURL(f) })); }} /></label>
            {tf.photo && <img className="photo-preview full" src={tf.photo} alt="" />}
            <div className="modal-foot full"><button type="button" className="secondary-btn" onClick={() => setModal(null)}>{t("cancel")}</button><button className="primary-btn">{t("declare")}</button></div>
          </form>
        </Modal>
      )}
      {modal === "report" && (
        <Modal title={t("reportBtn")} close={() => setModal(null)}>
          <div className="form-grid">
            <p className="muted full">{t("reportNote")}</p>
            <label className="full">{t("reportEmail")}<input type="email" value={rEmail} onChange={(e) => setREmail(e.target.value)} placeholder="maintenance@univ.dz" /></label>
            <div className="modal-foot full">
              <button className="secondary-btn" onClick={download}><FileText size={15} /> {t("reportDownload")}</button>
              <button className="primary-btn" disabled={!rEmail} onClick={sendMail}><Mail size={15} /> {t("reportSend")}</button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}

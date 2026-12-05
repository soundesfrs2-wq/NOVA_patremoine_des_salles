import React from "react";
import { Badge } from "./ui";

const DEPTS_LIST = ["Informatique", "Télécommunications", "Électronique"];

export default function AssignmentsPage({ t, fAssign, pgOf, pgNav, perm, attr, pubd, setPubd, push, setToast, assign, setAssign }) {
  return (
    <section className="panel">
      <div className="filter-row">
        <b>{t("semester")}</b>
        <Badge tone={pubd ? "teal" : "amber"}>{pubd ? t("published") : t("draft")}</Badge>
        {perm.attr === 2 && (
          <>
            <button className="secondary-btn push" onClick={() => setPubd(false)}>{t("copyPrev")}</button>
            <button className="primary-btn" onClick={() => { setPubd(true); push(["head"], "n_pub"); setToast(t("t_pub")); }}>{t("publish")}</button>
          </>
        )}
        {perm.attr === 1 && <span className="muted push">{t("read")}</span>}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>{t("room")}</th>
              <th>{t("type")}</th>
              <th>{t("cap")}</th>
              <th>{t("dept")}</th>
            </tr>
          </thead>
          <tbody>
            {pgOf("assign", fAssign).map((r) => (
              <tr key={r.id}>
                <td><b>{r.id}</b></td>
                <td>{t(r.type)}</td>
                <td>{r.capacity} / {r.max} / {r.exam}</td>
                <td>
                  {perm.attr === 2 ? (
                    <select value={assign[r.id]} onChange={(e) => { setAssign({ ...assign, [r.id]: e.target.value }); setPubd(false); }}>
                      <option value="">{t("kept")}</option>
                      {DEPTS_LIST.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  ) : assign[r.id] || t("kept")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pgNav("assign", fAssign.length)}
    </section>
  );
}

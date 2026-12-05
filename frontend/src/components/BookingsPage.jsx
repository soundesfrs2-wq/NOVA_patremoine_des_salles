import React from "react";
import { Plus } from "lucide-react";
import { Badge } from "./ui";

export default function BookingsPage({ t, myB, fBook, bf, setBf, perm, setSt, setModal, openBooking, user }) {
  return (
    <section className="panel">
      <div className="tabs">
        {["all", "req", "arb", "ok", "no", "cancel"].map((s) => (
          <button key={s} className={`tab ${bf === s ? "on" : ""}`} onClick={() => setBf(s)}>
            {s === "all" ? t("all") : t("s_" + s)}
            <em>{s === "all" ? myB.length : myB.filter((b) => b.status === s).length}</em>
          </button>
        ))}
      </div>
      <div className="filter-row">
        <span className="muted">{fBook.length} {t("results")}</span>
        {perm.res > 0 && <button className="primary-btn push" onClick={() => openBooking()}><Plus size={15} /> {t("newBooking")}</button>}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th key="a">activity</th><th key="b">room</th><th key="c">date</th><th key="d">session</th><th key="e">status</th><th key="f">actions</th>
          </tr>
          </thead>
          <tbody>
            {fBook.map((b) => (
              <tr key={b.id}>
                <td><b>{b.title}</b><small>{b.person} · {t("u" + b.kind)}</small></td>
                <td>{b.room}</td>
                <td>{b.date}</td>
                <td>{b.start} – {b.end}</td>
                <td><Badge tone={b.status === "ok" ? "teal" : b.status === "req" ? "amber" : b.status === "arb" ? "amber" : b.status === "no" ? "red" : b.status === "cancel" ? "gray" : "gray"}>{t("s_" + b.status)}</Badge></td>
                <td className="acts">
                  {perm.val > 0 && (b.status === "req" || b.status === "arb") && (
                    <>
                      <button className="mini ok" onClick={() => setSt(b, "ok")}>{t("confirm")}</button>
                      <button className="mini no" onClick={() => setSt(b, "no")}>{t("refuse")}</button>
                    </>
                  )}
                  {b.person === user.name && !["no", "cancel"].includes(b.status) && <button className="mini" onClick={() => setSt(b, "cancel")}>{t("cancel")}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

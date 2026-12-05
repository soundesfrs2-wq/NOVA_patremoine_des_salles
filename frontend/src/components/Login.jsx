import React, { useEffect, useState } from "react";
import { GraduationCap, AlertTriangle } from "lucide-react";
import { Prefs } from "./ui";
import * as api from "../api";

export default function Login({ onLogin, t, lang, theme, setLang, setTheme }) {
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [err, setErr] = useState(false);
  const [users, setUsers] = useState([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await api.fetchUsers();
        if (!alive) return;
        if (data.users && data.users.length) setUsers(data.users);
      } catch (e) {
        console.error("Users", e);
      }
    })();
    return () => { alive = false; };
  }, []);

  const accounts = users.length
    ? users.map((u) => ({ email: u.email, name: u.nom, kind: u.profil, faculty: u.faculte, dept: u.departement }))
    : [];

  const submit = (e) => {
    e.preventDefault();
    const u = accounts.find((x) => x.email === email.trim().toLowerCase());
    if (u && pwd === "demo") onLogin(u);
    else setErr(true);
  };

  return (
    <div className="login">
      <div className="login-top">
        <div className="brand-line">
          <GraduationCap size={22} />
          <span>{t("brand")}</span>
        </div>
        <Prefs t={t} lang={lang} theme={theme} setLang={setLang} setTheme={setTheme} />
      </div>
      <div className="login-card">
        <h1>{t("loginTitle")}</h1>
        <p className="muted">{t("brandSub")}</p>
        <form onSubmit={submit}>
          <label>
            {t("email")}
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
          </label>
          <label>
            {t("password")}
            <input type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} autoComplete="current-password" required />
          </label>
          {err && (
            <p className="form-error" role="alert">
              <AlertTriangle size={15} /> {t("badLogin")}
            </p>
          )}
          <button className="primary-btn wide">{t("signin")}</button>
          <p className="hint">{t("loginHint")}</p>
        </form>
      </div>
      <div className="demo-list">
        <h2>{t("demoAccounts")}</h2>
        {accounts.map((u) => (
          <button
            type="button"
            key={u.email}
            onClick={() => { setEmail(u.email); setPwd("demo"); setErr(false); }}
          >
            <span>
              <b>{u.name}</b>
              <small>{t("r_" + u.kind)}</small>
            </span>
            <span className="fac">{u.faculty === "C" ? t("fC") : u.faculty === "T" ? t("fT") : t("fS")}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

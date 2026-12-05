import React, { useEffect } from "react";
import { X, Globe, Sun, Moon, AlertTriangle, Check } from "lucide-react";

export function Badge({ tone = "gray", children }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function Modal({ title, close, children }) {
  useEffect(() => {
    const h = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [close]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal" role="dialog" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Close" onClick={close}>
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Prefs({ lang, setLang, theme, setTheme, t }) {
  return (
    <div className="prefs">
      <label className="select-inline">
        <Globe size={15} />
        <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)}>
          <option value="fr">Français</option>
          <option value="en">English</option>
          <option value="ar">العربية</option>
        </select>
      </label>
      <button className="icon-btn" aria-label={t("theme")} title={t("theme")} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
        {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
      </button>
    </div>
  );
}

export function Th({ k, t }) { return <th>{t(k)}</th>; }

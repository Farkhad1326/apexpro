import { ArrowRight, ArrowUpRight, Dumbbell, Layers, Target } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/app/providers/AuthContext";
import { usePreferences } from "@/app/providers/PreferencesProvider";

const destinations = [
  { to: "/workouts", title: "workouts", description: "workouts_description", icon: Dumbbell },
  { to: "/exercises", title: "exercises", description: "exercises_description", icon: Layers },
];

export default function NavbarPanel({ mobile, onNavigate }) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const { theme, setTheme, language, setLanguage } = usePreferences();
  return (
    <div className="apex-panel" data-mobile={mobile}>
      <div className="apex-panel__heading">
        <p className="apex-eyebrow">{t("navbar.training_heading")}</p>
        <span className="apex-panel__hint">{t("navbar.training_hint")}</span>
      </div>
      <nav aria-label={t(mobile ? "navbar.mobile_navigation" : "navbar.training_navigation")}>
        <div className="apex-training-grid">
          {destinations.map(({ to, title, description, icon: Icon }) => (
            <NavLink key={to} to={to} className="apex-destination" onClick={onNavigate}>
              <span className="apex-destination__icon"><Icon size={22} strokeWidth={1.6} aria-hidden="true" /></span>
              <span className="apex-destination__copy"><strong>{t(`navbar.${title}`)}</strong><span>{t(`navbar.${description}`)}</span></span>
              <ArrowUpRight size={18} className="apex-destination__arrow" aria-hidden="true" />
            </NavLink>
          ))}
        </div>
        <Link to="/assessment" className="apex-assessment" onClick={onNavigate}>
          <Target size={17} aria-hidden="true" /><span>{t("navbar.assessment_prompt")} <strong>{t("navbar.assessment_action")}</strong></span><ArrowRight size={16} aria-hidden="true" />
        </Link>
        {mobile && (
          <div className="apex-mobile-links">
            {[{ to: "/", key: "home" }, { to: "/store", key: "store" }, { to: "/blog", key: "blog" }].map(({ to, key }) => (
              <NavLink key={key} to={to} end={to === "/"} onClick={onNavigate} className="apex-nav-link">{t(`navbar.${key}`)}<ArrowUpRight size={15} aria-hidden="true" /></NavLink>
            ))}
          </div>
        )}
      </nav>
      {mobile && (
        <div className="apex-mobile-footer">
          <div className="apex-mobile-preferences">
            <label>{t("navbar.appearance")}<select aria-label={t("navbar.appearance")} value={theme} onChange={(event) => setTheme(event.target.value)}><option value="light">{t("navbar.light")}</option><option value="dark">{t("navbar.dark")}</option></select></label>
            <label>{t("navbar.language")}<select aria-label={t("navbar.language")} value={language} onChange={(event) => setLanguage(event.target.value)}><option value="az">{t("navbar.az")}</option><option value="en">{t("navbar.en")}</option></select></label>
          </div>
          <div className="apex-mobile-auth">
            {user ? <><Link to="/dashboard" className="apex-join" onClick={onNavigate}>{t("navbar.dashboard")}<ArrowUpRight size={16} aria-hidden="true" /></Link><button type="button" className="apex-nav-link" onClick={logout}>{t("navbar.logout")}</button></> : <><Link to="/auth?mode=login" className="apex-nav-link" onClick={onNavigate}>{t("navbar.login")}</Link><Link to="/auth?mode=signup" className="apex-join" onClick={onNavigate}>{t("navbar.signup")}<ArrowUpRight size={16} aria-hidden="true" /></Link></>}
          </div>
        </div>
      )}
    </div>
  );
}

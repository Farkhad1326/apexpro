import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowUpRight, ChevronDown, Dumbbell, Menu, Plus, X } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useNavbar } from "@/client/components/layout/hooks/useNavbar";
import NavbarPanel from "@/client/components/layout/NavbarPanel";
import NavbarPreferences from "@/client/components/layout/NavbarPreferences";
import NavbarAccount from "@/client/components/layout/NavbarAccount";
import "@/client/components/layout/navbar.css";

export default function Navbar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { headerRef, panel, scrolled, togglePanel, reflectPointer, closePanel } = useNavbar();
  const reducedMotion = useReducedMotion();
  const trainingActive = /^\/(workouts|exercises)(\/|$)/.test(pathname);

  return (
    <header ref={headerRef} className="apex-header" data-scrolled={scrolled} data-expanded={!!panel}>
      <a href="#apex-main" className="apex-skip">{t("navbar.skip")}</a>
      <div className="apex-header__material" onPointerMove={reflectPointer}>
        <div className="apex-header__bar">
          <Link to="/" className="apex-brand" aria-label={t("navbar.brand_home")} onClick={closePanel}>
            <span className="apex-brand__mark"><Dumbbell size={21} strokeWidth={2.3} aria-hidden="true" /></span>
            <span className="apex-brand__name">{t("navbar.brand")}<span>{t("navbar.brand_suffix")}</span></span>
          </Link>
          <nav className="apex-desktop-nav" aria-label={t("navbar.primary_navigation")}>
            <button type="button" className="apex-nav-link" data-active={trainingActive} aria-expanded={panel === "training"} aria-controls="apex-navigation-panel" onClick={(event) => togglePanel("training", event)}>
              {t("navbar.training")}<ChevronDown size={14} className="apex-chevron" aria-hidden="true" />
            </button>
            <NavLink to="/store" className="apex-nav-link" onClick={closePanel}>{t("navbar.store")}</NavLink>
            <NavLink to="/blog" className="apex-nav-link" onClick={closePanel}>{t("navbar.blog")}</NavLink>
          </nav>
          <div className="apex-header__actions">
            <NavLink to="/builder" className="apex-builder" onClick={closePanel} aria-label={t("navbar.build_routine")}>
              <Plus size={17} aria-hidden="true" /><span>{t("navbar.builder")}</span><ArrowUpRight size={14} className="apex-builder__arrow" aria-hidden="true" />
            </NavLink>
            <div className="apex-desktop-utilities">
              <NavbarPreferences onOpen={closePanel} />
              <NavbarAccount onOpen={closePanel} />
            </div>
            <button type="button" className="apex-mobile-trigger apex-nav-link" aria-expanded={panel === "mobile"} aria-controls="apex-navigation-panel" aria-label={t(panel === "mobile" ? "navbar.close_menu" : "navbar.open_menu")} onClick={(event) => togglePanel("mobile", event)}>
              <span>{t("navbar.menu")}</span>{panel === "mobile" ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
        <motion.div id="apex-navigation-panel" className="apex-panel-clip" initial={false} animate={{ height: panel ? "auto" : 0, opacity: panel ? 1 : 0 }} transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 39 }} inert={!panel} aria-hidden={!panel}>
          <NavbarPanel mobile={panel === "mobile"} onNavigate={closePanel} />
        </motion.div>
      </div>
    </header>
  );
}

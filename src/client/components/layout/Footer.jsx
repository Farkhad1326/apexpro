import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Dumbbell,
  Instagram,
  Twitter,
  Youtube,
  Mail,
  MapPin,
  ArrowUpRight,
} from "lucide-react";

import { Button } from "@/shared/ui/shadcn/button";
import { Input } from "@/shared/ui/shadcn/input";

const FooterLink = ({ to, label }) => (
  <Link
    to={to}
    className="text-muted-foreground hover:text-foreground inline-flex items-center group transition-colors duration-200 text-sm font-medium relative"
  >
    <ArrowUpRight
      size={14}
      className="absolute -left-5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-200 text-emerald-600 dark:text-accent"
    />
    <span className="transition-transform duration-200 group-hover:translate-x-1">
      {label}
    </span>
  </Link>
);

const FooterCol = ({ title, links, t }) => (
  <div className="flex flex-col items-start text-left">
    <h4 className="text-foreground font-bold uppercase tracking-widest text-sm mb-6 italic leading-none">
      {title}
    </h4>
    <ul className="space-y-4 pl-0">
      {links.map((item) => (
        <li key={item.key} className="leading-none flex justify-start">
          <FooterLink to={item.path} label={t(`footer.links.${item.key}`)} />
        </li>
      ))}
    </ul>
  </div>
);

const Footer = () => {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  const productsLinks = [
    { key: "signup", path: "/auth?mode=signup" },
    { key: "login", path: "/auth?mode=login" },
    { key: "membership", path: "/membership" },
    { key: "store", path: "/store" },
  ];

  const resourcesLinks = [
    { key: "workout_plans", path: "/workouts" },
    { key: "exercise_database", path: "/exercises" },
    { key: "routine_builder", path: "/builder" },
  ];

  const supportLinks = [
    { key: "about_us", path: "/about" },
    { key: "contact_us", path: "/contact" },
    { key: "faq", path: "/faq" },
    { key: "blog", path: "/blog" },
  ];

  const legalLinks = [
    { key: "terms", path: "/terms" },
    { key: "privacy", path: "/privacy" },
  ];

  return (
    <footer className="bg-background pt-24 pb-12 border-t border-border overflow-hidden relative">
      <div className="container relative z-10">
        {/* TOP: brand + nav columns + join */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mb-20">
          {/* Brand */}
          <div className="lg:col-span-3 space-y-6">
            <Link to="/" className="flex items-center gap-2 group w-fit">
              <div className="bg-emerald-600 dark:bg-accent p-2 rounded-lg group-hover:rotate-12 transition-transform duration-300 shadow-sm">
                <Dumbbell className="text-white dark:text-accent-foreground" size={24} />
              </div>
              <span className="text-2xl font-black tracking-tighter uppercase italic text-foreground">
                Apex<span className="text-emerald-600 dark:text-accent">Pro</span>
              </span>
            </Link>

            <p className="text-muted-foreground text-sm leading-relaxed max-w-xs">
              {t("footer.brand_mission")}
            </p>

            <div className="flex gap-4">
              {[Instagram, Twitter, Youtube].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="p-3 bg-muted hover:bg-emerald-600 dark:hover:bg-accent text-muted-foreground hover:text-white dark:hover:text-accent-foreground rounded-full transition-all duration-200 hover:scale-110"
                  aria-label="Social Link"
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>

          {/* Columns block */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-12 gap-y-10">
              <FooterCol
                title={t("footer.sections.products")}
                links={productsLinks}
                t={t}
              />
              <FooterCol
                title={t("footer.sections.resources")}
                links={resourcesLinks}
                t={t}
              />
              <FooterCol
                title={t("footer.sections.support")}
                links={supportLinks}
                t={t}
              />
              <FooterCol
                title={t("footer.sections.legal")}
                links={legalLinks}
                t={t}
              />
            </div>
          </div>

          {/* Join the Elite */}
          <div className="lg:col-span-3 space-y-6">
            <h4 className="text-foreground font-bold uppercase tracking-widest text-sm mb-2 italic leading-none">
              {t("footer.join_elite")}
            </h4>

            <p className="text-muted-foreground text-sm leading-relaxed">
              {t("footer.subscribe_desc")}
            </p>

            <form className="relative" onSubmit={(e) => e.preventDefault()}>
              <Input
                type="email"
                placeholder={t("footer.email_placeholder")}
                className="
                  w-full
                  bg-muted/50
                  border border-border
                  rounded-2xl
                  py-4 px-6
                  pr-28
                  text-sm
                  text-foreground
                  placeholder:text-muted-foreground/70
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-emerald-500/50
                  dark:focus-visible:ring-accent/50
                  focus-visible:border-emerald-500
                  dark:focus-visible:border-accent
                  transition-all
                  h-auto
                "
              />
              <Button
                type="submit"
                className="
                  absolute
                  right-2
                  top-2
                  bottom-2
                  bg-emerald-600
                  dark:bg-accent
                  text-white
                  dark:text-accent-foreground
                  hover:bg-emerald-700
                  dark:hover:bg-accent/90
                  px-4
                  rounded-xl
                  font-bold
                  text-xs
                  uppercase
                  hover:scale-[0.98]
                  active:scale-95
                  transition-all
                "
              >
                {t("footer.join_button")}
              </Button>
            </form>

            <div className="text-[11px] text-muted-foreground/70 leading-relaxed">
              {t("footer.newsletter_note")}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="relative pt-12 border-t border-border flex flex-col md:flex-row justify-between items-center gap-6 z-20">
          <p className="text-muted-foreground/60 text-[10px] font-bold uppercase tracking-[0.2em] text-center md:text-left">
            © {currentYear} Apex Fitness Collective.{" "}
            {t("footer.all_rights_reserved")}
          </p>

          <div className="flex gap-8 text-[10px] font-black uppercase text-muted-foreground/80 tracking-widest">
            <span className="flex items-center gap-2 hover:text-foreground transition-colors cursor-default">
              <MapPin size={12} className="text-emerald-600 dark:text-accent" /> {t("footer.global_hq")}
            </span>

            <a
              href="mailto:support@apex.fit"
              className="flex items-center gap-2 hover:text-foreground transition-colors"
            >
              <Mail size={12} className="text-emerald-600 dark:text-accent" /> support@apex.fit
            </a>
          </div>
        </div>
      </div>

      {/* Background wordmark */}
      <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 text-[10rem] md:text-[18rem] font-black text-foreground/[0.03] uppercase italic select-none pointer-events-none whitespace-nowrap z-0">
        {t("footer.elite_performance")}
      </div>
    </footer>
  );
};

export default Footer;
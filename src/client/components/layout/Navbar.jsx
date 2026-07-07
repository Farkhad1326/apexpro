import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Dumbbell, LogOut, Menu, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import LanguageDropdown from "@/client/components/LanguageDropdown";
import ThemeToggleButton from "@/client/components/ThemeToggleButton";
import { useAuth } from "@/client/features/auth/model/AuthContext";
import { Button } from "@/shared/ui/shared/button";

const NAV_ITEMS = [
  { key: "home", label: "Home", to: "/" },
  { key: "workouts", label: "Workouts", to: "/workouts" },
  { key: "exercises", label: "Exercises", to: "/exercises" },
  { key: "builder", label: "Builder", to: "/builder" },
  { key: "store", label: "Store", to: "/store" },
  { key: "blog", label: "Blog", to: "/blog" },
];

const navLinkClassName = ({ isActive }) =>
  [
    "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
    isActive
      ? "bg-foreground text-background"
      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
  ].join(" ");

function Navbar() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  const authLabel = user?.fullName || user?.name || user?.email || "Dashboard";

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="container mx-auto px-4 pt-4 sm:px-6 lg:px-8 xl:max-w-[1400px]">
        <div className="rounded-[28px] border border-border/70 dark:border-[rgba(255,255,255,0.06)] bg-background/80 dark:bg-gradient-to-br dark:from-white/[0.04] dark:to-white/[0.01] shadow-[0_18px_60px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl dark:backdrop-blur-[24px] dark:backdrop-saturate-[1.8] transition-colors duration-300">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
            <Link to="/" className="flex items-center gap-3">
              <div className="rounded-2xl bg-emerald-600 p-2 text-white shadow-sm dark:bg-accent dark:text-accent-foreground">
                <Dumbbell size={18} />
              </div>
              <div className="leading-none">
                <div className="text-lg font-black uppercase tracking-tight text-foreground">
                  ApexPro
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
                  Fitness System
                </div>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 lg:flex">
              {NAV_ITEMS.map((item) => (
                <NavLink key={item.key} to={item.to} end={item.to === "/"} className={navLinkClassName}>
                  {t(`navbar.${item.key}`, item.label)}
                </NavLink>
              ))}
            </nav>

            <div className="hidden items-center gap-2 lg:flex">
              <ThemeToggleButton />
              <LanguageDropdown />

              {user ? (
                <>
                  <Button asChild variant="outline" className="rounded-full">
                    <Link to="/dashboard">{authLabel}</Link>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="rounded-full"
                    onClick={logout}
                  >
                    <LogOut size={16} />
                    {t("navbar.logout", "Logout")}
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild variant="ghost" className="rounded-full">
                    <Link to="/auth?mode=login">{t("navbar.login", "Log In")}</Link>
                  </Button>
                  <Button asChild className="rounded-full bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-accent dark:text-accent-foreground dark:hover:bg-accent/90">
                    <Link to="/auth?mode=signup">{t("navbar.signup", "Join Now")}</Link>
                  </Button>
                </>
              )}
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="rounded-full lg:hidden"
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              onClick={() => setIsMenuOpen((open) => !open)}
            >
              {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </Button>
          </div>

          {isMenuOpen ? (
            <div className="border-t border-border/70 px-4 py-4 lg:hidden">
              <nav className="flex flex-col gap-2">
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.key}
                    to={item.to}
                    end={item.to === "/"}
                    className={navLinkClassName}
                  >
                    {t(`navbar.${item.key}`, item.label)}
                  </NavLink>
                ))}
              </nav>

              <div className="mt-4 flex items-center gap-2">
                <ThemeToggleButton />
                <LanguageDropdown align="start" />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2">
                {user ? (
                  <>
                    <Button asChild variant="outline" className="justify-center rounded-full">
                      <Link to="/dashboard">{authLabel}</Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="justify-center rounded-full"
                      onClick={logout}
                    >
                      <LogOut size={16} />
                      {t("navbar.logout", "Logout")}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild variant="outline" className="justify-center rounded-full">
                      <Link to="/auth?mode=login">{t("navbar.login", "Log In")}</Link>
                    </Button>
                    <Button asChild className="justify-center rounded-full bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-accent dark:text-accent-foreground dark:hover:bg-accent/90">
                      <Link to="/auth?mode=signup">{t("navbar.signup", "Join Now")}</Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}

export default Navbar;;

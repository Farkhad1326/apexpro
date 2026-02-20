import React, { useState, useEffect } from "react";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Dumbbell,
  User as UserIcon,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  LogIn,
  Layers,
  BookOpen,
  HelpCircle,
  ShoppingCart,
} from "lucide-react";

import { Button } from "@/shared/ui/shared/button";
import { useAuth } from "@/client/features/auth/model/AuthContext";

import CartIconButton from "@/client/features/store/components/CartIconButton";
import CartSidebar from "@/client/features/store/components/CartSidebar";
import { useCart } from "@/client/features/store/model/CartContext";

import ThemeToggleButton from "@/client/components/ThemeToggleButton";
import LanguageDropdown from "@/client/components/LanguageDropdown";

const Navbar = () => {
  const { t } = useTranslation();

  const [isWorkoutsOpen, setIsWorkoutsOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mobileSubmenu, setMobileSubmenu] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { isCartOpen, setCartOpen, openCart } = useCart();

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setMobileSubmenu(null);
  }, [location]);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "unset";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isMobileMenuOpen]);

  const linkStyles = ({ isActive }) =>
    `flex items-center gap-1 transition-colors duration-200 ${
      isActive ? "text-accent font-bold" : "text-foreground/70 hover:text-foreground"
    }`;

  const toggleMobileSubmenu = (menuName) => {
    setMobileSubmenu(mobileSubmenu === menuName ? null : menuName);
  };

  const handleProfileClick = () => {
    if (user) navigate("/dashboard");
    else navigate("/auth");
    setIsMobileMenuOpen(false);
  };

  const MobilePrimaryLink = ({ to, label }) => (
    <NavLink
      to={to}
      onClick={() => setIsMobileMenuOpen(false)}
      className={({ isActive }) =>
        `group flex items-center justify-between rounded-2xl px-4 py-4 border transition-all
        ${
          isActive
            ? "bg-white/6 border-white/20"
            : "bg-black/10 border-white/10 hover:bg-white/5 hover:border-white/20"
        }`
      }
    >
      <span className="text-2xl font-black italic uppercase tracking-tighter text-foreground">
        {label}
      </span>
      <ChevronRight className="h-5 w-5 text-muted-foreground/70 group-hover:text-accent transition-colors" />
    </NavLink>
  );

  const MobileSubLink = ({ to, icon: Icon, label }) => (
    <Link
      to={to}
      onClick={() => setIsMobileMenuOpen(false)}
      className="flex items-center justify-between rounded-xl px-3 py-3 hover:bg-white/5 transition"
    >
      <div className="flex items-center gap-3">
        <Icon className="h-4 w-4 text-accent" />
        <span className="text-sm font-bold uppercase tracking-widest text-foreground/85">
          {label}
        </span>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground/70" />
    </Link>
  );

  return (
    <>
      {/* ================= DESKTOP NAVBAR ================= */}
      {/* ✅ Desktop hissəyə toxunulmayıb */}
      <nav className="fixed top-0 w-full z-[100] bg-background/70 backdrop-blur-xl border-b border-border/60 text-foreground transition-all duration-300">
        <div className="container h-20 flex items-center justify-between">
          {/* LOGO */}
          <Link to="/" className="flex items-center gap-2 group relative z-[110]">
            <div className="bg-accent p-2 rounded-lg group-hover:rotate-12 transition-transform shadow-lg shadow-accent/20">
              <Dumbbell className="text-accent-foreground" size={24} />
            </div>
            <span className="text-2xl font-black tracking-tighter uppercase italic text-foreground">
              Apex<span className="text-accent">Pro</span>
            </span>
          </Link>

          {/* DESKTOP LINKS */}
          <div className="hidden md:flex items-center gap-8">
            <NavLink to="/store" className={linkStyles}>
              {t("navbar.store")}
            </NavLink>

            {/* Workouts Dropdown */}
            <div
              className="relative group cursor-pointer h-20 flex items-center"
              onMouseEnter={() => setIsWorkoutsOpen(true)}
              onMouseLeave={() => setIsWorkoutsOpen(false)}
            >
              <div
                className={`flex items-center gap-1 transition-colors duration-200 ${
                  location.pathname.includes("/workouts") ||
                  location.pathname.includes("/builder")
                    ? "text-accent"
                    : "text-foreground/70 group-hover:text-accent"
                }`}
              >
                {t("navbar.workouts")}
                <ChevronDown
                  size={16}
                  className={`transition-transform duration-300 ${
                    isWorkoutsOpen ? "rotate-180" : ""
                  }`}
                />
              </div>

              {isWorkoutsOpen && (
                <div className="absolute top-16 left-0 w-56 pt-2 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="bg-popover/95 backdrop-blur-md border border-border/60 rounded-xl shadow-2xl overflow-hidden p-1">
                    <Link
                      to="/workouts"
                      className="flex items-center gap-3 px-4 py-3 hover:bg-muted/60 rounded-lg text-sm text-foreground/80 hover:text-foreground transition-colors"
                    >
                      <Layers size={16} className="text-foreground/70" />{" "}
                      {t("navbar.routine_database")}
                    </Link>
                    <Link
                      to="/builder"
                      className="flex items-center gap-3 px-4 py-3 hover:bg-muted/60 rounded-lg text-sm text-foreground/80 hover:text-foreground transition-colors"
                    >
                      <Dumbbell size={16} className="text-foreground/70" />{" "}
                      {t("navbar.routine_builder")}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/exercises" className={linkStyles}>
              {t("navbar.exercises")}
            </NavLink>

            {/* More Dropdown */}
            <div
              className="relative group cursor-pointer h-20 flex items-center"
              onMouseEnter={() => setIsMoreOpen(true)}
              onMouseLeave={() => setIsMoreOpen(false)}
            >
              <div
                className={`flex items-center gap-1 transition-colors duration-200 ${
                  location.pathname.includes("/blog") ||
                  location.pathname.includes("/faq")
                    ? "text-accent"
                    : "text-foreground/70 group-hover:text-accent"
                }`}
              >
                {t("navbar.more")}
                <ChevronDown
                  size={16}
                  className={`transition-transform duration-300 ${
                    isMoreOpen ? "rotate-180" : ""
                  }`}
                />
              </div>

              {isMoreOpen && (
                <div className="absolute top-16 left-0 w-48 pt-2 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="bg-popover/95 backdrop-blur-md border border-border/60 rounded-xl shadow-2xl overflow-hidden p-1">
                    <Link
                      to="/blog"
                      className="flex items-center gap-3 px-4 py-3 hover:bg-muted/60 rounded-lg text-sm text-foreground/80 hover:text-foreground transition-colors"
                    >
                      <BookOpen size={16} className="text-foreground/70" />{" "}
                      {t("navbar.blog_tips")}
                    </Link>
                    <Link
                      to="/faq"
                      className="flex items-center gap-3 px-4 py-3 hover:bg-muted/60 rounded-lg text-sm text-foreground/80 hover:text-foreground transition-colors"
                    >
                      <HelpCircle size={16} className="text-foreground/70" />{" "}
                      {t("navbar.faq")}
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ✅ ACTIONS */}
          <div className="flex items-center gap-3 sm:gap-4 relative z-[110]">
            <div className="hidden md:flex items-center gap-2">
              <LanguageDropdown />
              <ThemeToggleButton />
            </div>

            <CartIconButton onClick={openCart} />

            {/* PROFILE BUTTON */}
            <Button
              onClick={handleProfileClick}
              className="hidden sm:flex items-center gap-2 bg-card/60 hover:bg-muted/60 h-auto px-4 py-2 rounded-full border border-border/60 transition-all duration-200 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {user ? (
                <>
                  <div className="w-5 h-5 bg-accent text-accent-foreground rounded-full flex items-center justify-center text-xs font-bold uppercase">
                    {user.name?.charAt(0) || "U"}
                  </div>
                  <span className="text-sm font-semibold text-foreground/80 group-hover:text-foreground transition-colors">
                    {t("navbar.my_profile")}
                  </span>
                </>
              ) : (
                <>
                  <UserIcon
                    size={18}
                    className="text-foreground/70 group-hover:text-foreground transition-colors"
                  />
                  <span className="text-sm font-semibold text-foreground/70 group-hover:text-foreground transition-colors">
                    {t("navbar.login")}
                  </span>
                </>
              )}
            </Button>

            {/* HAMBURGER TOGGLE */}
            <Button
              variant="ghost"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 h-auto text-foreground/70 hover:text-foreground hover:bg-transparent transition-colors focus-visible:outline-none"
            >
              {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
            </Button>
          </div>
        </div>
      </nav>

      <CartSidebar open={isCartOpen} onOpenChange={setCartOpen} />

      {/* ================= MOBILE MENU (FULL SCREEN) ================= */}
      {/* ✅ Full-screen overlay: covers navbar too */}
      <div
        className={`fixed inset-0 z-[120] md:hidden transition-all duration-300 ${
          isMobileMenuOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
        role="dialog"
        aria-modal="true"
      >
        {/* Fullscreen glass background */}
        <div
          className={`absolute inset-0 bg-background/92 backdrop-blur-3xl transition-opacity duration-300 ${
            isMobileMenuOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Decorative brand mark */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[rgba(202,255,0,0.10)] blur-3xl" />
          <div className="absolute bottom-24 -left-24 h-80 w-80 rounded-full bg-[rgba(202,255,0,0.08)] blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[16rem] font-black text-foreground/[0.03] uppercase italic select-none">
            Apex
          </div>
          <div className="absolute left-0 top-0 h-[2px] w-full bg-accent/60 shadow-[0_0_18px_rgba(202,255,0,0.18)]" />
        </div>

        {/* Content */}
        <div
          className={`relative h-[100dvh] w-full px-5 pt-6 pb-6 flex flex-col transition-transform duration-300 ease-out
          ${isMobileMenuOpen ? "translate-y-0" : "translate-y-2"}`}
        >
          {/* Top bar */}
          <div className="flex items-center justify-between">
            <Link
              to="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2"
            >
              <div className="bg-accent p-2 rounded-lg shadow-lg shadow-accent/20">
                <Dumbbell className="text-accent-foreground" size={20} />
              </div>
              <span className="text-lg font-black tracking-tighter uppercase italic text-foreground">
                Apex<span className="text-accent">Pro</span>
              </span>
            </Link>

            <div className="flex items-center gap-2">
              <LanguageDropdown />
              <ThemeToggleButton />
              <Button
                variant="ghost"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 h-auto rounded-xl hover:bg-white/5"
                aria-label="Close"
              >
                <X size={22} className="text-foreground/80" />
              </Button>
            </div>
          </div>

          {/* Scroll area */}
          <div className="mt-7 flex-1 overflow-y-auto pb-6">
            {/* Primary block */}
            <div className="space-y-2">
              <MobilePrimaryLink to="/" label={t("navbar.home")} />
              <MobilePrimaryLink to="/store" label={t("navbar.store")} />
              <MobilePrimaryLink to="/exercises" label={t("navbar.exercises")} />
            </div>

            {/* Workouts accordion */}
            <div className="mt-5">
              <button
                type="button"
                onClick={() => toggleMobileSubmenu("workouts")}
                className={`w-full flex items-center justify-between rounded-2xl px-4 py-4 border transition-all
                ${
                  mobileSubmenu === "workouts"
                    ? "bg-white/6 border-white/20"
                    : "bg-black/10 border-white/10 hover:bg-white/5 hover:border-white/20"
                }`}
              >
                <span className="text-2xl font-black italic uppercase tracking-tighter text-foreground">
                  {t("navbar.workouts")}
                </span>
                <ChevronDown
                  className={`h-6 w-6 transition-transform duration-300 ${
                    mobileSubmenu === "workouts"
                      ? "rotate-180 text-accent"
                      : "text-muted-foreground/70"
                  }`}
                />
              </button>

              <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  mobileSubmenu === "workouts" ? "max-h-60 mt-3" : "max-h-0"
                }`}
              >
                <div className="rounded-2xl border border-white/10 bg-black/10 p-3">
                  <MobileSubLink
                    to="/workouts"
                    icon={Layers}
                    label={t("navbar.routine_database")}
                  />
                  <div className="h-px bg-white/10 my-1" />
                  <MobileSubLink
                    to="/builder"
                    icon={Dumbbell}
                    label={t("navbar.routine_builder")}
                  />
                </div>
              </div>
            </div>

            {/* More accordion */}
            <div className="mt-5">
              <button
                type="button"
                onClick={() => toggleMobileSubmenu("more")}
                className={`w-full flex items-center justify-between rounded-2xl px-4 py-4 border transition-all
                ${
                  mobileSubmenu === "more"
                    ? "bg-white/6 border-white/20"
                    : "bg-black/10 border-white/10 hover:bg-white/5 hover:border-white/20"
                }`}
              >
                <span className="text-2xl font-black italic uppercase tracking-tighter text-foreground">
                  {t("navbar.more")}
                </span>
                <ChevronDown
                  className={`h-6 w-6 transition-transform duration-300 ${
                    mobileSubmenu === "more"
                      ? "rotate-180 text-accent"
                      : "text-muted-foreground/70"
                  }`}
                />
              </button>

              <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  mobileSubmenu === "more" ? "max-h-60 mt-3" : "max-h-0"
                }`}
              >
                <div className="rounded-2xl border border-white/10 bg-black/10 p-3">
                  <MobileSubLink to="/blog" icon={BookOpen} label={t("navbar.blog_tips")} />
                  <div className="h-px bg-white/10 my-1" />
                  <MobileSubLink to="/faq" icon={HelpCircle} label={t("navbar.faq")} />
                </div>
              </div>
            </div>
          </div>

          {/* Bottom actions (always visible) */}
          <div className="border-t border-white/10 pt-4">
            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={handleProfileClick}
                className="bg-card/50 border border-border/40 h-auto py-5 rounded-2xl flex flex-col items-center justify-center gap-2 active:scale-95 transition-all group hover:bg-muted/60"
              >
                {user ? (
                  <>
                    <div className="w-10 h-10 bg-accent text-accent-foreground rounded-full flex items-center justify-center text-lg font-black group-hover:scale-110 transition-transform">
                      {user.name?.charAt(0) || "U"}
                    </div>
                    <span className="font-bold text-[10px] uppercase tracking-widest text-accent">
                      {t("navbar.my_profile")}
                    </span>
                  </>
                ) : (
                  <>
                    <LogIn
                      className="text-foreground/60 group-hover:text-foreground transition-colors"
                      size={26}
                    />
                    <span className="font-bold text-[10px] uppercase tracking-widest text-foreground/60 group-hover:text-foreground transition-colors">
                      {t("navbar.login")}
                    </span>
                  </>
                )}
              </Button>

              <Button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  openCart();
                }}
                className="bg-accent text-accent-foreground h-auto py-5 rounded-2xl flex flex-col items-center justify-center gap-2 active:scale-95 transition-all shadow-lg shadow-accent/20 hover:brightness-110"
              >
                <ShoppingCart size={26} />
                <span className="font-bold text-[10px] uppercase tracking-widest">
                  {t("navbar.cart")}
                </span>
              </Button>
            </div>

            <div className="mt-3 text-[10px] text-muted-foreground/60 uppercase tracking-[0.24em] font-bold text-center">
              APEXPRO / Elite Performance System
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Navbar;

import React, { useState, useEffect } from "react";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import {
  Dumbbell,
  User as UserIcon,
  ChevronDown,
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
import { useCart } from "@/client/features/store/model/CartContext"; // ✅ GLOBAL cart

import ThemeToggleButton from "@/client/components/ThemeToggleButton";
import LanguageDropdown from "@/client/components/LanguageDropdown";

const Navbar = () => {
  // --- STATE ---
  const [isWorkoutsOpen, setIsWorkoutsOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mobileSubmenu, setMobileSubmenu] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  // ✅ GLOBAL Cart
  const { isCartOpen, setCartOpen, openCart } = useCart();

  // Səhifə dəyişəndə mobil menyunu bağla
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setMobileSubmenu(null);
  }, [location]);

  // Mobil menyu açılanda scroll kilidi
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

  return (
    <>
      {/* ================= DESKTOP NAVBAR ================= */}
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
              Store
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
                Workouts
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
                      <Layers size={16} className="text-foreground/70" /> Routine Database
                    </Link>
                    <Link
                      to="/builder"
                      className="flex items-center gap-3 px-4 py-3 hover:bg-muted/60 rounded-lg text-sm text-foreground/80 hover:text-foreground transition-colors"
                    >
                      <Dumbbell size={16} className="text-foreground/70" /> Routine Builder
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/exercises" className={linkStyles}>
              Exercises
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
                More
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
                      <BookOpen size={16} className="text-foreground/70" /> Blog & Tips
                    </Link>
                    <Link
                      to="/faq"
                      className="flex items-center gap-3 px-4 py-3 hover:bg-muted/60 rounded-lg text-sm text-foreground/80 hover:text-foreground transition-colors"
                    >
                      <HelpCircle size={16} className="text-foreground/70" /> FAQ
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ✅ ACTIONS (FIXED) */}
          <div className="flex items-center gap-3 sm:gap-4 relative z-[110]">
            {/* desktop only: language + theme */}
            <div className="hidden md:flex items-center gap-2">
              <LanguageDropdown />
              <ThemeToggleButton />
            </div>

            {/* ✅ ONLY ONE Cart Button */}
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
                    My Profile
                  </span>
                </>
              ) : (
                <>
                  <UserIcon
                    size={18}
                    className="text-foreground/70 group-hover:text-foreground transition-colors"
                  />
                  <span className="text-sm font-semibold text-foreground/70 group-hover:text-foreground transition-colors">
                    Login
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

      {/* ✅ Cart Sidebar (GLOBAL) */}
      <CartSidebar open={isCartOpen} onOpenChange={setCartOpen} />

      {/* ================= MOBILE MENU ================= */}
      <div
        className={`fixed inset-0 z-[90] md:hidden bg-background/95 backdrop-blur-3xl transition-all duration-500 ease-in-out flex flex-col ${
          isMobileMenuOpen
            ? "opacity-100 visible"
            : "opacity-0 invisible pointer-events-none"
        }`}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[15rem] font-black text-foreground/[0.03] uppercase italic pointer-events-none select-none">
          Apex
        </div>

        <div className="container h-full flex flex-col pt-28 pb-8 relative z-10 px-6">
          {/* top controls in mobile */}
          <div className="flex items-center justify-between mb-10">
            <LanguageDropdown />
            <ThemeToggleButton />
          </div>

          {/* NAV LINKS */}
          <div className="flex flex-col space-y-6 flex-1 justify-center">
            <NavLink
              to="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) =>
                `text-4xl font-black italic uppercase tracking-tighter transition-colors ${
                  isActive ? "text-accent" : "text-foreground/60 hover:text-foreground"
                }`
              }
            >
              Home
            </NavLink>

            <NavLink
              to="/store"
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) =>
                `text-4xl font-black italic uppercase tracking-tighter transition-colors ${
                  isActive ? "text-accent" : "text-foreground/60 hover:text-foreground"
                }`
              }
            >
              Store
            </NavLink>

            {/* WORKOUTS (Accordion) */}
            <div className="flex flex-col">
              <Button
                variant="ghost"
                onClick={() => toggleMobileSubmenu("workouts")}
                className={`flex items-center justify-between text-4xl font-black italic uppercase tracking-tighter transition-colors h-auto p-0 hover:bg-transparent ${
                  mobileSubmenu === "workouts"
                    ? "text-foreground"
                    : "text-foreground/60 hover:text-foreground"
                }`}
              >
                Workouts
                <ChevronDown
                  className={`transition-transform duration-300 ${
                    mobileSubmenu === "workouts"
                      ? "rotate-180 text-accent"
                      : "text-foreground/50"
                  }`}
                  size={32}
                />
              </Button>

              <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  mobileSubmenu === "workouts"
                    ? "max-h-40 mt-4 opacity-100"
                    : "max-h-0 opacity-0"
                }`}
              >
                <div className="flex flex-col gap-4 pl-4 border-l-4 border-border/40">
                  <Link
                    to="/workouts"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-xl font-bold uppercase tracking-wide text-foreground/60 hover:text-accent transition-colors"
                  >
                    Routine Database
                  </Link>
                  <Link
                    to="/builder"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-xl font-bold uppercase tracking-wide text-foreground/60 hover:text-accent transition-colors"
                  >
                    Routine Builder
                  </Link>
                </div>
              </div>
            </div>

            <NavLink
              to="/exercises"
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) =>
                `text-4xl font-black italic uppercase tracking-tighter transition-colors ${
                  isActive ? "text-accent" : "text-foreground/60 hover:text-foreground"
                }`
              }
            >
              Exercises
            </NavLink>

            {/* MORE (Accordion) */}
            <div className="flex flex-col">
              <Button
                variant="ghost"
                onClick={() => toggleMobileSubmenu("more")}
                className={`flex items-center justify-between text-4xl font-black italic uppercase tracking-tighter transition-colors h-auto p-0 hover:bg-transparent ${
                  mobileSubmenu === "more"
                    ? "text-foreground"
                    : "text-foreground/60 hover:text-foreground"
                }`}
              >
                More
                <ChevronDown
                  className={`transition-transform duration-300 ${
                    mobileSubmenu === "more" ? "rotate-180 text-accent" : "text-foreground/50"
                  }`}
                  size={32}
                />
              </Button>

              <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  mobileSubmenu === "more"
                    ? "max-h-40 mt-4 opacity-100"
                    : "max-h-0 opacity-0"
                }`}
              >
                <div className="flex flex-col gap-4 pl-4 border-l-4 border-border/40">
                  <Link
                    to="/blog"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-xl font-bold uppercase tracking-wide text-foreground/60 hover:text-accent transition-colors"
                  >
                    Blog & Tips
                  </Link>
                  <Link
                    to="/faq"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-xl font-bold uppercase tracking-wide text-foreground/60 hover:text-accent transition-colors"
                  >
                    FAQ
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* BOTTOM ACTIONS */}
          <div className="grid grid-cols-2 gap-4 mt-auto">
            {/* Login/Profile */}
            <Button
              onClick={handleProfileClick}
              className="bg-card/50 border border-border/40 h-auto p-6 rounded-3xl flex flex-col items-center justify-center gap-3 active:scale-95 transition-all group hover:bg-muted/60"
            >
              {user ? (
                <>
                  <div className="w-10 h-10 bg-accent text-accent-foreground rounded-full flex items-center justify-center text-lg font-black group-hover:scale-110 transition-transform">
                    {user.name?.charAt(0) || "U"}
                  </div>
                  <span className="font-bold text-[10px] uppercase tracking-widest text-accent">
                    My Profile
                  </span>
                </>
              ) : (
                <>
                  <LogIn
                    className="text-foreground/60 group-hover:text-foreground transition-colors"
                    size={28}
                  />
                  <span className="font-bold text-[10px] uppercase tracking-widest text-foreground/60 group-hover:text-foreground transition-colors">
                    Login
                  </span>
                </>
              )}
            </Button>

            {/* Cart */}
            <Button
              onClick={() => {
                setIsMobileMenuOpen(false);
                openCart();
              }}
              className="bg-accent text-accent-foreground h-auto p-6 rounded-3xl flex flex-col items-center justify-center gap-3 active:scale-95 transition-all shadow-lg shadow-accent/20 hover:brightness-110"
            >
              <ShoppingCart size={28} />
              <span className="font-bold text-[10px] uppercase tracking-widest">
                Cart
              </span>
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Navbar;
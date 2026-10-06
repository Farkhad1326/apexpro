import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

export function useNavbar() {
  const location = useLocation();
  const headerRef = useRef(null);
  const triggerRef = useRef(null);
  const [panel, setPanel] = useState(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setPanel(null);
  }, [location.key]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const desktop = window.matchMedia("(min-width: 70rem)");
    const onResize = () => {
      setPanel(null);
      if (headerRef.current?.contains(document.activeElement)) {
        headerRef.current.querySelector("a")?.focus();
      }
    };
    desktop.addEventListener("change", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      desktop.removeEventListener("change", onResize);
    };
  }, []);

  useEffect(() => {
    if (!panel) return;
    const outside = (event) => {
      if (!headerRef.current?.contains(event.target)) setPanel(null);
    };
    const escape = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setPanel(null);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [panel]);

  const togglePanel = (name, event) => {
    triggerRef.current = event.currentTarget;
    setPanel((current) => current === name ? null : name);
  };

  // Reflect the pointer on the small header surface without React renders.
  const reflectPointer = (event) => {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--nav-light-x", `${event.clientX - bounds.left}px`);
  };

  return { headerRef, panel, scrolled, togglePanel, reflectPointer, closePanel: () => setPanel(null) };
}

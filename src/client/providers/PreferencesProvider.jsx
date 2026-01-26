import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import i18n, { LS_LANG_KEY } from "@/i18n";

const PreferencesContext = createContext(null);

const LS_THEME_KEY = "apexpro.theme.v1"; // "dark" | "light"

const THEMES = ["dark", "light"];

/** ✅ Safe localStorage get */
function lsGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** ✅ Safe localStorage set */
function lsSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

/** ✅ system theme (fallback) */
function getSystemTheme() {
  try {
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
    return prefersDark ? "dark" : "light";
  } catch {
    return "dark";
  }
}

/** ✅ initial theme */
function getInitialTheme() {
  const saved = lsGet(LS_THEME_KEY);
  if (saved && THEMES.includes(saved)) return saved;
  return getSystemTheme(); // localstorage yoxdursa sistemə görə
}

/** ✅ initial language */
function getInitialLanguage() {
  const saved = lsGet(LS_LANG_KEY);
  return saved || "en";
}

/** ✅ apply theme to html root */
function applyTheme(theme) {
  const root = document.documentElement;
  const isDark = theme === "dark";

  root.classList.toggle("dark", isDark);

  // browser native UI (inputs/scrollbar) daha düzgün olur
  root.style.colorScheme = isDark ? "dark" : "light";

  // optional: data-theme istəyirsənsə
  root.setAttribute("data-theme", theme);
}

export function PreferencesProvider({ children }) {
  const [theme, setTheme] = useState(() => getInitialTheme());
  const [language, setLanguage] = useState(() => getInitialLanguage());

  // ✅ İlk mount zamanı da tətbiq elə (flash azaltmaq üçün)
  useEffect(() => {
    applyTheme(theme);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ✅ theme apply + persist
  useEffect(() => {
    if (!THEMES.includes(theme)) return;

    lsSet(LS_THEME_KEY, theme);
    applyTheme(theme);
  }, [theme]);

  // ✅ language apply + persist
  useEffect(() => {
    lsSet(LS_LANG_KEY, language);

    // i18n async ola bilər, safe yazırıq
    Promise.resolve(i18n.changeLanguage(language)).catch(() => {});
  }, [language]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      toggleTheme,
      isDark: theme === "dark",

      language,
      setLanguage,
    }),
    [theme, language]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used inside PreferencesProvider");
  }
  return ctx;
}

// src/i18n/index.js
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import az from "./locales/az.json";
import en from "./locales/en.json";

const LS_LANG_KEY = "apexpro.lang.v1";
const LEGACY_LS_LANG_KEY = "apexpro.lang";
export const SUPPORTED_LANGS = ["az", "en"];

export function normalizeLang(value) {
  if (typeof value !== "string") return null;
  const base = value.trim().toLowerCase().split(/[-_]/)[0];
  return SUPPORTED_LANGS.includes(base) ? base : null;
}

function applyDocumentLang(lng) {
  const valid = normalizeLang(lng) || "en";
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.lang = valid;
    document.documentElement.dir = "ltr";
  }
}

function detectInitialLang() {
  // 1) localStorage yoxlanışı (+ legacy miqrasiya)
  try {
    const saved = normalizeLang(localStorage.getItem(LS_LANG_KEY));
    if (saved) return saved;

    const legacyRaw = localStorage.getItem(LEGACY_LS_LANG_KEY);
    if (legacyRaw !== null) {
      const migrated = normalizeLang(legacyRaw);
      localStorage.removeItem(LEGACY_LS_LANG_KEY);
      if (migrated) {
        localStorage.setItem(LS_LANG_KEY, migrated);
        return migrated;
      }
    }
  } catch (e) {
    console.warn("LocalStorage-a giriş mümkün olmadı:", e);
  }

  // 2) Brauzer dili yoxlanışı
  if (typeof navigator !== "undefined") {
    const nav = normalizeLang(navigator.language);
    if (nav) return nav;
  }

  // 3) Heç biri yoxdursa, default olaraq "en"
  return "en";
}

i18n.use(initReactI18next).init({
  resources: {
    az: { translation: az },
    en: { translation: en },
  },
  lng: detectInitialLang(),
  fallbackLng: "en",
  supportedLngs: SUPPORTED_LANGS,
  interpolation: { escapeValue: false }, // React XSS-dən qoruduğu üçün false edirik
  react: { useSuspense: false },
});

applyDocumentLang(i18n.resolvedLanguage || i18n.language);

// Dil dəyişəndə həm LocalStorage-ı, həm də HTML-in lang atributunu yeniləyirik
i18n.on("languageChanged", (lng) => {
  const valid = normalizeLang(lng) || "en";
  try {
    localStorage.setItem(LS_LANG_KEY, valid);
  } catch (e) {
    console.error("Dili yadda saxlamaq mümkün olmadı:", e);
  }
  applyDocumentLang(valid);
});

export default i18n;
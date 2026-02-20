// src/i18n/index.js
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import az from "./locales/az.json";
import en from "./locales/en.json";

// ✅ Xətanın həlli: PreferencesProvider-ın gözlədiyi adla eyniləşdirildi
export const LS_LANG_KEY = "apexpro.lang.v1"; 
export const SUPPORTED_LANGS = ["az", "en"];

function detectInitialLang() {
  // 1) localStorage yoxlanışı
  try {
    const saved = localStorage.getItem(LS_LANG_KEY);
    if (SUPPORTED_LANGS.includes(saved)) return saved;
  } catch (e) {
    console.warn("LocalStorage-a giriş mümkün olmadı:", e);
  }

  // 2) Brauzer dili yoxlanışı
  const nav = (navigator.language || "en").toLowerCase();
  if (nav.startsWith("az")) return "az";
  if (nav.startsWith("en")) return "en";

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

// Dil dəyişəndə həm LocalStorage-ı, həm də HTML-in lang atributunu yeniləyirik
i18n.on("languageChanged", (lng) => {
  try {
    localStorage.setItem(LS_LANG_KEY, lng);
  } catch (e) {
    console.error("Dili yadda saxlamaq mümkün olmadı:", e);
  }
  document.documentElement.lang = lng;
});

export default i18n;
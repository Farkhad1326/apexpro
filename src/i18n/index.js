import i18n from "i18next";
import { initReactI18next } from "react-i18next";

// languages
import en from "./locales/en.json";
import az from "./locales/az.json";

const LS_LANG_KEY = "apexpro.lang.v1";

const savedLang = localStorage.getItem(LS_LANG_KEY) || "en";

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    az: { translation: az },
  },
  lng: savedLang,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;
export { LS_LANG_KEY };

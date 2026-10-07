import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales, localeCookieName } from "@/i18n/locales";

export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "always",
  localeCookie: {
    name: localeCookieName,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  },
});

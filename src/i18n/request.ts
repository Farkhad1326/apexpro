import "server-only";
import { getRequestConfig } from "next-intl/server";
import { resolveLocale } from "@/i18n/locales";

export default getRequestConfig(async ({ requestLocale }) => {
  // Fallback supports root error/404 pages without locale context.
  // [locale]/layout independently rejects unsupported URL segments.
  const locale = resolveLocale(await requestLocale);
  return {
    locale,
    timeZone: "Asia/Baku",
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});

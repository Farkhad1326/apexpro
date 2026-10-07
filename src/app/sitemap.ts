import type { MetadataRoute } from "next";
import { locales } from "@/i18n/locales";
import { env } from "@/server/config/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (locale: string) =>
    new URL(`/${locale}`, env.PUBLIC_SITE_URL).href;
  return locales.map((locale) => ({
    url: url(locale),
    alternates: { languages: { az: url("az"), en: url("en") } },
  }));
}

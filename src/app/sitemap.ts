import type { MetadataRoute } from "next";
import { locales } from "@/i18n/locales";
import { env } from "@/server/config/env";

const publicPaths = ["", "/exercises", "/programs"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.flatMap((suffix) =>
    locales.map((locale) => ({
      url: new URL(`/${locale}${suffix}`, env.PUBLIC_SITE_URL).href,
      alternates: {
        languages: {
          az: new URL(`/az${suffix}`, env.PUBLIC_SITE_URL).href,
          en: new URL(`/en${suffix}`, env.PUBLIC_SITE_URL).href,
        },
      },
    })),
  );
}

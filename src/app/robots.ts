import type { MetadataRoute } from "next";
import { env } from "@/server/config/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/az$", "/en$", "/az/exercises", "/en/exercises"],
      disallow: "/",
    },
    sitemap: new URL("/sitemap.xml", env.PUBLIC_SITE_URL).href,
  };
}

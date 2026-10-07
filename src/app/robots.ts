import type { MetadataRoute } from "next";
import { env } from "@/server/config/env";

export default function robots(): MetadataRoute.Robots {
  return {
    // Only today's public foundation pages are explicitly crawlable.
    rules: { userAgent: "*", allow: ["/az$", "/en$"], disallow: "/" },
    sitemap: new URL("/sitemap.xml", env.PUBLIC_SITE_URL).href,
  };
}

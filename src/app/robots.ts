import type { MetadataRoute } from "next";
import { env } from "@/server/config/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: [
        "/az$",
        "/en$",
        "/az/exercises",
        "/en/exercises",
        "/az/programs",
        "/en/programs",
      ],
      disallow: [
        "/",
        "/api",
        "/az/sign-in",
        "/en/sign-in",
        "/az/sign-up",
        "/en/sign-up",
        "/az/verify-email",
        "/en/verify-email",
        "/az/reset-password",
        "/en/reset-password",
        "/az/profile",
        "/en/profile",
        "/az/my-programs",
        "/en/my-programs",
        "/az/my-workouts",
        "/en/my-workouts",
        "/az/admin",
        "/en/admin",
        "/az/qa",
        "/en/qa",
      ],
    },
    sitemap: new URL("/sitemap.xml", env.PUBLIC_SITE_URL).href,
  };
}

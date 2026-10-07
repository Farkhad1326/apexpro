import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { env } from "@/server/config/env";
import "@/styles/globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(env.PUBLIC_SITE_URL),
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const t = await getTranslations("Shell");
  return (
    <html lang={locale}>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-surface-raised focus:p-4"
        >
          {t("skip")}
        </a>
        {children}
      </body>
    </html>
  );
}

import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { isLocale } from "@/i18n/locales";

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const messages = await getMessages();
  // Only the error boundary needs client-side translations. No domain state.
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={{ Error: messages.Error }}
    >
      {children}
    </NextIntlClientProvider>
  );
}

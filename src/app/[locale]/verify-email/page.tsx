import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { isLocale } from "@/i18n/locales";
import { resolveVerifyEmailQuery } from "@/features/auth/domain/contracts";
import { AuthShell } from "@/features/auth/ui/shell";
import { VerifyEmailView } from "@/features/auth/ui/verify-email-view";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function VerifyEmailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    verified?: string | string[];
    token?: string | string[];
    error?: string | string[];
  }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  const { initialState, token } = resolveVerifyEmailQuery(await searchParams);

  const messages = await getMessages();

  return (
    <AuthShell locale={locale} path="/verify-email">
      <NextIntlClientProvider
        locale={locale}
        timeZone="Asia/Baku"
        messages={{ Auth: messages.Auth }}
      >
        <VerifyEmailView
          locale={locale}
          initialState={initialState}
          token={token}
        />
      </NextIntlClientProvider>
    </AuthShell>
  );
}

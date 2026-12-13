import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { isLocale } from "@/i18n/locales";
import { AuthShell } from "@/features/auth/ui/shell";
import { ResetPasswordForm } from "@/features/auth/ui/reset-password-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ResetPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    token?: string | string[];
    error?: string | string[];
  }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  const query = await searchParams;
  const rawToken = Array.isArray(query.token) ? query.token[0] : query.token;
  const rawError = Array.isArray(query.error) ? query.error[0] : query.error;

  const token =
    typeof rawToken === "string" && rawToken.trim().length > 0
      ? rawToken.trim()
      : null;
  const initialInvalidToken =
    !token && typeof rawError === "string" && rawError.length > 0;

  const messages = await getMessages();

  return (
    <AuthShell locale={locale} path="/reset-password">
      <NextIntlClientProvider
        locale={locale}
        timeZone="Asia/Baku"
        messages={{ Auth: messages.Auth }}
      >
        <ResetPasswordForm
          locale={locale}
          token={token}
          initialInvalidToken={initialInvalidToken}
        />
      </NextIntlClientProvider>
    </AuthShell>
  );
}

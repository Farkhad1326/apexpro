import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { isLocale } from "@/i18n/locales";
import {
  parseSignInNotice,
  sanitizeReturnTo,
} from "@/features/auth/domain/contracts";
import { optionalPublicActor } from "@/features/auth/server/security-state";
import { AuthShell } from "@/features/auth/ui/shell";
import { SignInForm } from "@/features/auth/ui/sign-in-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SignInPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    returnTo?: string | string[];
    notice?: string | string[];
  }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  const query = await searchParams;
  const rawReturnTo = Array.isArray(query.returnTo)
    ? query.returnTo[0]
    : query.returnTo;
  const returnTo = sanitizeReturnTo(rawReturnTo, locale);

  const actor = await optionalPublicActor(await headers());
  if (actor) redirect(returnTo);

  const rawNotice = Array.isArray(query.notice)
    ? query.notice[0]
    : query.notice;
  const notice = parseSignInNotice(rawNotice);
  const messages = await getMessages();

  return (
    <AuthShell locale={locale} path="/sign-in">
      <NextIntlClientProvider
        locale={locale}
        timeZone="Asia/Baku"
        messages={{ Auth: messages.Auth }}
      >
        <SignInForm locale={locale} returnTo={returnTo} notice={notice} />
      </NextIntlClientProvider>
    </AuthShell>
  );
}

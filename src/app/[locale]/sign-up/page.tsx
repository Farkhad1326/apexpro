import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { isLocale } from "@/i18n/locales";
import { defaultReturnTo } from "@/features/auth/domain/contracts";
import { optionalPublicActor } from "@/features/auth/server/security-state";
import { AuthShell } from "@/features/auth/ui/shell";
import { SignUpForm } from "@/features/auth/ui/sign-up-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SignUpPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  const actor = await optionalPublicActor(await headers());
  if (actor) redirect(defaultReturnTo(locale));

  const messages = await getMessages();

  return (
    <AuthShell locale={locale} path="/sign-up">
      <NextIntlClientProvider
        locale={locale}
        timeZone="Asia/Baku"
        messages={{ Auth: messages.Auth }}
      >
        <SignUpForm locale={locale} />
      </NextIntlClientProvider>
    </AuthShell>
  );
}

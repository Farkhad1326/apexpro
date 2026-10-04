// src/client/features/company/pages/ContactUs.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Mail, MessageSquare, MapPin, ArrowRight, ShieldCheck } from "lucide-react";

import { Button } from "@/shared/ui/shadcn/button";
import { Card } from "@/shared/ui/shadcn/card";
import { Badge } from "@/shared/ui/shadcn/badge";
import { Input } from "@/shared/ui/shadcn/input";
import { Textarea } from "@/shared/ui/shadcn/textarea";
import { Separator } from "@/shared/ui/shadcn/separator";

function safeEncode(str) {
  return encodeURIComponent(String(str || "").trim());
}

export default function ContactUs() {
const { t, i18n } = useTranslation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // ⚠️ dəyişmək istəsən: company support mailini burada saxla
  const SUPPORT_EMAIL = useMemo(() => "support@apexpro.local", []);

  const mailtoHref = useMemo(() => {
    const subject = topic ? `APEXPRO — ${topic}` : "APEXPRO — Support";
    const body =
      `${t("company.contact.mail_body_hello")}\n\n` +
      `${t("company.contact.form.name")}: ${name || "-"}\n` +
      `${t("company.contact.form.email")}: ${email || "-"}\n\n` +
      `${t("company.contact.form.message")}\n${message || "-"}\n\n` +
      `${t("company.contact.mail_body_footer")}`;
    return `mailto:${SUPPORT_EMAIL}?subject=${safeEncode(subject)}&body=${safeEncode(body)}`;
  }, [SUPPORT_EMAIL, topic, name, email, message, i18n.language, t]);

  const canSend = (message || "").trim().length >= 10;

  return (
    <div className="relative">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[rgba(202,255,0,0.12)] blur-3xl" />
          <div className="absolute -bottom-28 -right-24 h-80 w-80 rounded-full bg-[rgba(202,255,0,0.10)] blur-3xl" />
        </div>

        <div className="mx-auto max-w-6xl px-5 pt-10 pb-8 sm:pt-14 sm:pb-10">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-2">
              <Badge className="bg-[rgba(202,255,0,0.14)] text-[rgba(202,255,0,0.95)] border border-[rgba(202,255,0,0.25)]">
                {t("company.contact.badge")}
              </Badge>
              <span className="text-xs opacity-70">{t("company.contact.badge_note")}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {t("company.contact.title")}
              <span className="block text-[rgba(202,255,0,0.95)]">
                {t("company.contact.title_highlight")}
              </span>
            </h1>

            <p className="max-w-2xl text-sm sm:text-base opacity-80 leading-relaxed">
              {t("company.contact.subtitle")}
            </p>

            <div className="flex items-center gap-2 text-xs opacity-75">
              <ShieldCheck className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
              <span>{t("company.contact.privacy_note")}</span>
            </div>
          </div>
        </div>
      </section>

      <Separator className="opacity-40" />

      {/* CONTENT */}
      <section className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
        <div className="grid lg:grid-cols-2 gap-4">
          {/* LEFT: Cards */}
          <div className="grid gap-3">
            <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-2xl flex items-center justify-center border border-[rgba(202,255,0,0.25)] bg-[rgba(202,255,0,0.10)] text-[rgba(202,255,0,0.95)]">
                  <Mail className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold">{t("company.contact.cards.email_title")}</div>
                  <div className="mt-1 text-xs opacity-80">
                    {t("company.contact.cards.email_desc")}
                  </div>
                  <div className="mt-3">
                    <Button
                      asChild
                      variant="outline"
                      className="rounded-2xl"
                    >
                      <a href={`mailto:${SUPPORT_EMAIL}`}>
                        {t("company.contact.cards.email_action")}
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </a>
                    </Button>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-2xl flex items-center justify-center border border-white/10 bg-black/20">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold">{t("company.contact.cards.faq_title")}</div>
                  <div className="mt-1 text-xs opacity-80">
                    {t("company.contact.cards.faq_desc")}
                  </div>
                  <div className="mt-3">
                    <Button asChild className="rounded-2xl">
                      <a href="/faq">
                        {t("company.contact.cards.faq_action")}
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </a>
                    </Button>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-2xl flex items-center justify-center border border-white/10 bg-black/20">
                  <MapPin className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold">{t("company.contact.cards.location_title")}</div>
                  <div className="mt-1 text-xs opacity-80">
                    {t("company.contact.cards.location_desc")}
                  </div>
                  <div className="mt-3 text-xs opacity-70">
                    {t("company.contact.cards.location_hint")}
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* RIGHT: Form */}
          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold tracking-tight">
                  {t("company.contact.form.title")}
                </h2>
                <p className="mt-1 text-xs opacity-75">
                  {t("company.contact.form.subtitle")}
                </p>
              </div>
              <Badge
                className="hidden sm:inline-flex bg-white/10 border border-white/10 rounded-full"
                variant="secondary"
              >
                {t("company.contact.form.badge")}
              </Badge>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-xs opacity-80">{t("company.contact.form.name")}</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("company.contact.form.name_ph")}
                  className="rounded-2xl bg-black/20 border-white/10"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs opacity-80">{t("company.contact.form.email")}</label>
                <Input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("company.contact.form.email_ph")}
                  className="rounded-2xl bg-black/20 border-white/10"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <label className="text-xs opacity-80">{t("company.contact.form.topic")}</label>
                <Input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder={t("company.contact.form.topic_ph")}
                  className="rounded-2xl bg-black/20 border-white/10"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <label className="text-xs opacity-80">{t("company.contact.form.message")}</label>
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t("company.contact.form.message_ph")}
                  className="min-h-[140px] rounded-2xl bg-black/20 border-white/10"
                />
                <div className="text-[11px] opacity-60">
                  {t("company.contact.form.message_hint")}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
              <div className="text-xs opacity-70">
                {t("company.contact.form.alt_text")}{" "}
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="underline underline-offset-4 hover:opacity-90"
                >
                  {SUPPORT_EMAIL}
                </a>
              </div>

              <Button
                asChild
                className="rounded-2xl"
                disabled={!canSend}
                title={!canSend ? t("company.contact.form.disabled_hint") : ""}
              >
                <a href={mailtoHref}>
                  {t("company.contact.form.send")}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}

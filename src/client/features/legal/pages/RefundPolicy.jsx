import React from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  RefreshCcw,
  AlertCircle,
  Mail,
  Zap,
  FileText,
} from "lucide-react";
import { useTranslation } from "react-i18next";

const RefundPolicy = () => {
  const { t } = useTranslation();

  const sections = [
    {
      icon: RefreshCcw,
      title: "refund.sections.window.title",
      desc: "refund.sections.window.desc",
    },
    {
      icon: Zap,
      title: "refund.sections.digital.title",
      desc: "refund.sections.digital.desc",
    },
    {
      icon: AlertCircle,
      title: "refund.sections.non_refundable.title",
      desc: "refund.sections.non_refundable.desc",
    },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-white text-zinc-950 dark:bg-black dark:text-white transition-colors duration-500 pt-32 pb-20">
      {/* Ambient + tech grid */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[#D4F458]/18 blur-3xl dark:bg-[#D4F458]/10" />
        <div className="absolute -bottom-56 left-1/2 h-[680px] w-[680px] -translate-x-1/2 rounded-full bg-[rgba(120,119,198,0.16)] blur-3xl dark:bg-white/5" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(0,0,0,0.06),transparent_55%)] dark:bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.08),transparent_55%)]" />
        <div className="absolute inset-0 opacity-[0.18] dark:opacity-[0.12]">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.06)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:22px_22px]" />
        </div>
      </div>

      <div className="container mx-auto px-6 relative z-10">
        {/* 1) HERO */}
        <div className="max-w-5xl mb-20 md:mb-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 mb-8"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/60 px-4 py-2 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/60">
              <ShieldCheck size={16} className="text-[#D4F458]" />
              <span className="text-[10px] font-black uppercase tracking-[0.42em] text-zinc-700 dark:text-[#D4F458]">
                {t("refund.badge", "SERVICE PROTOCOL")}
              </span>
            </span>

            <span className="hidden md:inline-flex text-[10px] font-black uppercase tracking-[0.42em] text-zinc-600 dark:text-zinc-500">
              {t("refund.sub_badge", "TRANSPARENCY • TERMS • SUPPORT OPS")}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-[3.2rem] sm:text-[4.2rem] md:text-[5.6rem] font-black italic uppercase tracking-tight leading-[0.86] mb-8"
          >
            <span className="block">{t("refund.title_1", "REFUND")}</span>
            <span
              className="block text-transparent mt-2
              [-webkit-text-stroke:1.5px_rgba(0,0,0,0.18)]
              dark:[-webkit-text-stroke:1.5px_rgba(255,255,255,0.12)]"
            >
              {t("refund.title_2", "POLICY.")}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.16 }}
            className="text-zinc-700 dark:text-zinc-400 font-semibold tracking-wide text-sm leading-relaxed max-w-xl"
          >
            {t(
              "refund.hero_desc",
              "Transparency is a core value of the Apex Pro protocol. Review our service terms."
            )}
          </motion.p>

          {/* micro divider */}
          <div className="mt-10 h-px w-full max-w-3xl bg-gradient-to-r from-transparent via-black/10 to-transparent dark:via-white/10" />
        </div>

        {/* 2) CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16 md:mb-20">
          {sections.map((section, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
              className="group relative rounded-[2.5rem] border border-black/10 bg-white/55 backdrop-blur-xl p-8
                         dark:border-white/5 dark:bg-zinc-950/55
                         hover:border-[#D4F458]/45 transition-all duration-500"
            >
              {/* inner shine */}
              <div className="pointer-events-none absolute inset-0 rounded-[2.5rem] opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                <div className="absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-[#D4F458]/16 blur-2xl" />
              </div>

              <div className="relative">
                <div className="mb-8 inline-flex items-center gap-3">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-black/10 bg-white/70 text-zinc-950
                                   dark:border-white/10 dark:bg-white/5 dark:text-[#D4F458]
                                   group-hover:bg-[#D4F458] group-hover:text-black transition-all"
                  >
                    <section.icon size={22} />
                  </span>

                  <span className="text-[10px] font-black uppercase tracking-[0.34em] text-zinc-600 dark:text-zinc-500">
                    {t("refund.card_label", "POLICY NODE")}
                  </span>
                </div>

                <h3 className="text-lg font-black uppercase italic tracking-wider text-zinc-950 dark:text-white mb-4">
                  {t(section.title)}
                </h3>

                <p className="text-zinc-700 dark:text-zinc-400 text-xs font-semibold leading-relaxed tracking-wide">
                  {t(section.desc)}
                </p>

                {/* spec footer */}
                <div className="mt-8 flex items-center justify-between text-[10px] font-black uppercase tracking-[0.34em] text-zinc-600 dark:text-zinc-500">
                  <span>{t("refund.card_footer_left", "STATUS")}</span>
                  <span className="text-[#D4F458]">{t("refund.card_footer_right", "ACTIVE")}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* 3) DETAIL + CONTACT */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="max-w-5xl border-t border-black/10 dark:border-white/10 pt-16"
        >
          <div className="flex items-start gap-10 flex-col lg:flex-row">
            <div className="flex-1">
              <h2 className="text-3xl font-black italic uppercase text-zinc-950 dark:text-white flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/60">
                  <FileText className="text-[#D4F458]" size={18} />
                </span>
                {t("refund.protocol_title", "01. THE PROTOCOL")}
              </h2>

              <div className="mt-8 space-y-6 text-zinc-700 dark:text-zinc-400 text-sm font-medium leading-relaxed">
                <p>
                  {t(
                    "refund.detailed_text_1",
                    "Apex Pro xidmətlərindən istifadə edərkən şəffaflıq bizim üçün prioritetdir. Rəqəmsal məhsullar dərhal giriş təmin etdiyi üçün ödənişdən sonra 14 gün ərzində, əgər xidmət istifadə olunmayıbsa, geri qaytarılma mümkündür."
                  )}
                </p>
                <p>
                  {t(
                    "refund.detailed_text_2",
                    "Lakin, fərdi şəkildə hazırlanmış qidalanma və məşq planları (Tactical & Elite planları) hazırlandıqdan sonra geri qaytarılmır."
                  )}
                </p>

                {/* optional micro note (keeps UI) */}
                <div className="mt-8 rounded-2xl border border-black/10 bg-white/60 px-5 py-4 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/50">
                  <div className="text-[10px] font-black uppercase tracking-[0.42em] text-zinc-600 dark:text-zinc-500">
                    {t("refund.micro_note_title", "NOTE")}
                  </div>
                  <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-400 leading-relaxed">
                    {t(
                      "refund.micro_note_desc",
                      "Refund approvals depend on service usage state and timestamp. Contact support for verification."
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Contact Box (Ops panel) */}
            <div className="w-full lg:w-[360px]">
              <div className="relative overflow-hidden rounded-[2.25rem] bg-[#D4F458] text-black shadow-xl shadow-[#D4F458]/20 p-8">
                {/* subtle grain */}
                <div className="pointer-events-none absolute inset-0 opacity-[0.16]">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.45),transparent_40%)]" />
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.10)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.10)_1px,transparent_1px)] bg-[size:24px_24px]" />
                </div>

                <div className="relative">
                  <div className="flex items-center justify-between">
                    <h4 className="font-black uppercase tracking-[0.34em] text-[10px]">
                      {t("refund.support_title", "SUPPORT OPS")}
                    </h4>
                    <span className="inline-flex items-center gap-2 rounded-full bg-black/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.26em]">
                      <Mail size={14} />
                      {t("refund.support_tag", "EMAIL")}
                    </span>
                  </div>

                  <p className="mt-4 text-[11px] font-semibold leading-relaxed opacity-90">
                    {t(
                      "refund.support_desc",
                      "Hər hansı bir sualınız və ya geri ödəniş tələbiniz üçün dəstək komandamızla əlaqə saxlayın."
                    )}
                  </p>

                  <a
                    href={t("refund.support_email_href", "mailto:support@apexpro.com")}
                    className="mt-8 flex items-center justify-between font-black uppercase tracking-tight text-sm group"
                  >
                    {t("refund.support_email", "support@apexpro.com")}
                    <Mail size={16} className="group-hover:translate-x-1 transition-transform" />
                  </a>

                  <div className="mt-8 h-px bg-black/15" />

                  <div className="mt-4 flex items-center justify-between text-[10px] font-black uppercase tracking-[0.34em]">
                    <span className="opacity-70">{t("refund.support_footer_left", "RESPONSE")}</span>
                    <span>{t("refund.support_footer_right", "24–48H")}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Background ghost text */}
      <div className="absolute top-1/2 left-0 w-full whitespace-nowrap opacity-[0.035] dark:opacity-[0.012] select-none pointer-events-none font-black italic uppercase text-[25vw] text-zinc-950 dark:text-white">
        {t("refund.ghost_text", "TRANSPARENCY. TRUST. PERFORMANCE.")}
      </div>
    </div>
  );
};

export default RefundPolicy;
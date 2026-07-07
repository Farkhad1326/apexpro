/* eslint-disable no-unused-vars */
import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Camera, User, Mail, Save, Zap, Check } from "lucide-react";
import { useAuth } from "@/client/features/auth/model/AuthContext";

const ProfileSection = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    bio: user?.bio || "",
  });

  // Keep in sync if user changes (login/logout/profile refresh)
  useEffect(() => {
    setTimeout(() => {
      setFormData({
        name: user?.name || "",
        email: user?.email || "",
        bio: user?.bio || "",
      });
    }, 0);
  }, [user?.name, user?.email, user?.bio]);

  const avatarUrl = useMemo(() => {
    const n = user?.name || "U";
    const safe = encodeURIComponent(n);
    return user?.avatar || `https://ui-avatars.com/api/?name=${safe}&background=random`;
  }, [user?.avatar, user?.name]);

  const tile =
    "relative overflow-hidden rounded-3xl border border-zinc-200/70 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] shadow-[0_18px_60px_-26px_rgba(0,0,0,0.45)]";
  const label =
    "text-[10px] font-black uppercase tracking-widest text-zinc-600 dark:text-zinc-400";
  const inputBase =
    "w-full rounded-2xl border bg-white/70 dark:bg-white/[0.03] border-zinc-200/70 dark:border-white/10 text-sm font-bold outline-none transition-all";
  const focus =
    "focus-visible:ring-2 focus-visible:ring-[#D4F458]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black focus-visible:border-[#D4F458]/60";

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="relative">
        <div className="flex items-end justify-between gap-6">
          <div>
            <h3 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter text-zinc-950 dark:text-white">
              {t("main_settings.profile.title")}
            </h3>
            <div className="mt-2 flex items-center gap-3">
              <span className="h-[2px] w-10 rounded-full bg-[#D4F458]" />
              <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.2em]">
                {t("main_settings.profile.subtitle")}
              </p>
            </div>
          </div>

          {/* Subtle accent */}
          <div className="hidden sm:block relative w-20 h-10">
            <div className="absolute right-0 top-0 h-10 w-10 rounded-2xl bg-[#D4F458]/20 blur-md" />
            <div className="absolute right-2 top-2 h-6 w-6 rounded-xl border border-[#D4F458]/40 bg-[#D4F458]/10" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-8 xl:gap-10">
        {/* Left: Avatar card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className={`${tile} p-6`}
        >
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] px-3 py-1">
              <Zap size={14} className="text-[#D4F458]" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-700 dark:text-zinc-300">
                {t("main_settings.profile.change_avatar")}
              </span>
            </div>

            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
              APEX
            </span>
          </div>

          <div className="mt-6 flex flex-col items-center">
            <button
              type="button"
              className="group relative focus:outline-none"
              aria-label={t("main_settings.profile.change_avatar")}
            >
              <div className="relative w-36 h-36 md:w-44 md:h-44 rounded-[2.6rem] overflow-hidden border border-zinc-200/70 dark:border-white/10 bg-zinc-100/50 dark:bg-white/[0.02] shadow-2xl">
                <img
                  src={avatarUrl}
                  alt="Profile"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />

                {/* hover overlay */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" />
                  <div className="absolute inset-0 grid place-items-center">
                    <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                      <Camera className="text-[#D4F458]" size={18} />
                      <span className="text-[10px] font-black uppercase tracking-[0.22em] text-white">
                        {t("main_settings.profile.change_avatar")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* corner badge */}
                <div className="absolute -bottom-2 -right-2">
                  <div className="h-12 w-12 rounded-2xl bg-[#D4F458] shadow-lg grid place-items-center border border-black/10">
                    <Zap size={16} className="text-black" />
                  </div>
                </div>

                {/* subtle accent line */}
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#D4F458]/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </button>

            <div className="mt-5 text-center">
              <div className="text-sm font-black text-zinc-950 dark:text-white">
                {formData.name || user?.name || "—"}
              </div>
              <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
                {formData.email || user?.email || "—"}
              </div>
            </div>

            {/* micro stats row (pure UI, no new strings) */}
            <div className="mt-6 grid grid-cols-3 gap-3 w-full">
              {[
                { k: "1", v: "FIT" },
                { k: "2", v: "MODE" },
                { k: "3", v: "PRO" },
              ].map((x) => (
                <div
                  key={x.k}
                  className="rounded-2xl border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] p-3 text-center"
                >
                  <div className="text-xs font-black text-zinc-950 dark:text-white">{x.k}</div>
                  <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
                    {x.v}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Right: Form card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05 }}
          className={`${tile} p-6 sm:p-7`}
        >
          {/* top row label */}
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] px-3 py-1">
              <Check size={14} className="text-[#D4F458]" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-700 dark:text-zinc-300">
                {t("main_settings.profile.save_changes")}
              </span>
            </div>

            <div className="h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent via-[#D4F458]/50 to-transparent" />
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Name */}
            <div className="space-y-2">
              <label className={`${label} ml-2`}>{t("main_settings.profile.full_name")}</label>
              <div className="relative">
                <User
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400"
                  size={16}
                />
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={[
                    inputBase,
                    focus,
                    "py-4 pl-12 pr-4",
                    "hover:border-zinc-900/20 dark:hover:border-white/20",
                  ].join(" ")}
                />
                <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-2xl bg-[#D4F458]/10 opacity-0 focus-within:opacity-100 transition-opacity" />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-2">
              <label className={`${label} ml-2`}>{t("main_settings.profile.email_address")}</label>
              <div className="relative opacity-70">
                <Mail
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400"
                  size={16}
                />
                <input
                  type="email"
                  value={formData.email}
                  readOnly
                  className={[
                    inputBase,
                    "py-4 pl-12 pr-4",
                    "cursor-not-allowed",
                    "bg-zinc-100/80 dark:bg-white/[0.02]",
                    "border-zinc-200/70 dark:border-white/10",
                  ].join(" ")}
                />
              </div>
            </div>
          </div>

          {/* Bio */}
          <div className="mt-6 space-y-2">
            <label className={`${label} ml-2`}>{t("main_settings.profile.bio")}</label>
            <div className="relative">
              <textarea
                rows={3}
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                placeholder={t("main_settings.profile.bio_placeholder")}
                className={[
                  inputBase,
                  focus,
                  "py-4 px-6",
                  "hover:border-zinc-900/20 dark:hover:border-white/20",
                  "resize-none",
                ].join(" ")}
              />
              <div className="pointer-events-none absolute inset-x-6 bottom-3 h-[2px] bg-gradient-to-r from-transparent via-[#D4F458]/40 to-transparent opacity-0 focus-within:opacity-100 transition-opacity" />
            </div>
          </div>

          {/* Action */}
          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="group relative h-14 w-full sm:w-72 rounded-2xl overflow-hidden border border-zinc-950/10 dark:border-white/10 shadow-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4F458]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black"
            >
              {/* base */}
              <div className="absolute inset-0 bg-zinc-950 dark:bg-white transition-colors" />
              {/* hover wash */}
              <div className="absolute inset-0 bg-[#D4F458] translate-y-full group-hover:translate-y-0 transition-transform duration-500" />

              <div className="relative z-10 h-full grid place-items-center">
                {/* default label */}
                <div className="flex items-center gap-2 text-white dark:text-black group-hover:opacity-0 transition-opacity">
                  <span className="font-black uppercase tracking-[0.2em] text-[10px]">
                    {t("main_settings.profile.save_changes")}
                  </span>
                  <Save size={14} />
                </div>

                {/* hover label */}
                <div className="absolute inset-0 grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="font-black uppercase tracking-[0.2em] text-[10px] text-black">
                    {t("main_settings.profile.confirm_update")}
                  </span>
                </div>
              </div>

              {/* bottom edge */}
              <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-black/30 to-transparent opacity-60 group-hover:opacity-0 transition-opacity" />
            </motion.button>

            {/* right-side hint strip (no new strings) */}
            <div className="flex-1 rounded-2xl border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
                  APEXPRO
                </span>
                <span className="h-[2px] w-10 rounded-full bg-[#D4F458]/60" />
              </div>
              <div className="mt-3 h-2 w-full rounded-full bg-zinc-200/70 dark:bg-white/10 overflow-hidden">
                <div className="h-full w-[62%] rounded-full bg-[#D4F458]" />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ProfileSection;
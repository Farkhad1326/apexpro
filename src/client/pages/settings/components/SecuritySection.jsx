/* eslint-disable no-unused-vars */
import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  Shield,
  Key,
  Smartphone,
  Lock,
  RefreshCw,
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";

import { useAuth } from "@/client/features/auth/model/AuthContext";

const SecuritySection = () => {
  const { t } = useTranslation();
  const { changePassword } = useAuth();

  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: "",
  });

  const [show, setShow] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);

  const fields = useMemo(
    () => [
      { id: "current", label: "main_settings.security.current_pass", icon: Lock },
      { id: "new", label: "main_settings.security.new_pass", icon: Shield },
      { id: "confirm", label: "main_settings.security.confirm_pass", icon: RefreshCw },
    ],
    []
  );

  const tile =
    "relative overflow-hidden rounded-3xl border border-zinc-200/70 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] shadow-[0_18px_60px_-26px_rgba(0,0,0,0.45)]";
  const chip =
    "inline-flex items-center gap-2 rounded-full border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] px-3 py-1";
  const label =
    "text-[10px] font-black uppercase tracking-widest text-zinc-600 dark:text-zinc-400";
  const inputBase =
    "w-full rounded-2xl border bg-white/70 dark:bg-white/[0.03] border-zinc-200/70 dark:border-white/10 text-sm font-bold outline-none transition-all";
  const focus =
    "focus-visible:ring-2 focus-visible:ring-[#D4F458]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black focus-visible:border-[#D4F458]/60";

  const canSubmit =
    passwords.current.trim().length > 0 &&
    passwords.new.trim().length >= 6 &&
    passwords.confirm.trim().length >= 6;

  const onSubmit = async () => {
    if (saving) return;

    setOk(false);
    setError("");

    // client-side validate
    if (!passwords.current) return setError("Enter your current password.");
    if (passwords.new.length < 6) return setError("New password must be at least 6 characters.");
    if (passwords.new !== passwords.confirm) return setError("New passwords do not match.");

    setSaving(true);
    try {
      await Promise.resolve(changePassword(passwords.current, passwords.new));

      setPasswords({ current: "", new: "", confirm: "" });
      setOk(true);
    } catch (e) {
      setError(e?.message || "Failed to update password.");
    } finally {
      setSaving(false);
      setTimeout(() => setOk(false), 2500);
    }
  };

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="relative">
        <div className="flex items-end justify-between gap-6">
          <div>
            <h3 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter text-zinc-950 dark:text-white">
              {t("main_settings.security.title")}
            </h3>
            <div className="mt-2 flex items-center gap-3">
              <span className="h-[2px] w-10 rounded-full bg-[#D4F458]" />
              <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.2em]">
                {t("main_settings.security.subtitle")}
              </p>
            </div>
          </div>

          <div className="hidden sm:block relative w-20 h-10">
            <div className="absolute right-0 top-0 h-10 w-10 rounded-2xl bg-[#D4F458]/20 blur-md" />
            <div className="absolute right-2 top-2 h-6 w-6 rounded-xl border border-[#D4F458]/40 bg-[#D4F458]/10" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 xl:gap-10">
        {/* Password Update */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className={`${tile} p-6 sm:p-7`}
        >
          <div className="flex items-center justify-between">
            <div className={chip}>
              <Key size={14} className="text-[#D4F458]" />
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-700 dark:text-zinc-300">
                {t("main_settings.security.change_password")}
              </h4>
            </div>

            <div className="h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent via-[#D4F458]/50 to-transparent" />
          </div>

          <div className="mt-6 space-y-4">
            {fields.map((field) => {
              const Icon = field.icon;
              const isShown = !!show[field.id];
              const type = isShown ? "text" : "password";

              return (
                <div key={field.id} className="space-y-2">
                  <label className={`${label} ml-2`}>{t(field.label)}</label>

                  <div className="group relative">
                    <Icon
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400 group-focus-within:text-[#D4F458] transition-colors"
                      size={16}
                    />

                    <input
                      type={type}
                      value={passwords[field.id]}
                      onChange={(e) =>
                        setPasswords({ ...passwords, [field.id]: e.target.value })
                      }
                      className={[
                        inputBase,
                        focus,
                        error ? "border-red-500/40 focus-visible:ring-red-500/30" : "",
                        "py-4 pl-12 pr-14",
                        "hover:border-zinc-900/20 dark:hover:border-white/20",
                      ].join(" ")}
                      placeholder="••••••••"
                      autoComplete={
                        field.id === "current"
                          ? "current-password"
                          : "new-password"
                      }
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShow((s) => ({ ...s, [field.id]: !s[field.id] }))
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-2xl border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] text-zinc-600 dark:text-zinc-300 hover:border-zinc-900/20 dark:hover:border-white/20 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4F458]/70"
                      aria-label="Toggle password visibility"
                    >
                      {isShown ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>

                    <div className="pointer-events-none absolute inset-x-12 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-[#D4F458]/35 to-transparent opacity-0 group-focus-within:opacity-100 transition-opacity" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Error / Success row */}
          <div className="mt-5 min-h-[20px]">
            {error ? (
              <div className="text-[10px] font-black uppercase tracking-widest text-red-500">
                {error}
              </div>
            ) : ok ? (
              <div className="text-[10px] font-black uppercase tracking-widest text-[#D4F458]">
                ✓
              </div>
            ) : null}
          </div>

          {/* Action button */}
          <div className="mt-3">
            <motion.button
              type="button"
              onClick={onSubmit}
              disabled={!canSubmit || saving}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              className={[
                "group relative h-14 w-full rounded-2xl overflow-hidden",
                "border border-zinc-950/10 dark:border-white/10",
                "shadow-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4F458]/70",
                "focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black",
                "disabled:opacity-60 disabled:cursor-not-allowed",
              ].join(" ")}
            >
              <div className="absolute inset-0 bg-zinc-950 dark:bg-white transition-colors" />
              <div className="absolute inset-0 bg-[#D4F458] translate-y-full group-hover:translate-y-0 transition-transform duration-500" />

              <div className="relative z-10 h-full grid place-items-center">
                <div className="flex items-center gap-2 text-white dark:text-black group-hover:opacity-0 transition-opacity">
                  <span className="font-black uppercase tracking-[0.2em] text-[10px]">
                    {t("main_settings.security.update_password_btn")}
                  </span>
                  <Check size={14} />
                </div>

                <div className="absolute inset-0 grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="font-black uppercase tracking-[0.2em] text-[10px] text-black">
                    {t("main_settings.security.confirm_security_update")}
                  </span>
                </div>
              </div>

              <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-black/30 to-transparent opacity-60 group-hover:opacity-0 transition-opacity" />
            </motion.button>
          </div>
        </motion.div>

        {/* 2FA (hələ UI) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05 }}
          className="space-y-6"
        >
          <div className={`${tile} p-6 sm:p-7`}>
            <div className="flex items-center justify-between">
              <div className={chip}>
                <Smartphone size={14} className="text-zinc-500 dark:text-zinc-400" />
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-700 dark:text-zinc-300">
                  {t("main_settings.security.extra_protection")}
                </h4>
              </div>

              <div className="h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent via-[#D4F458]/50 to-transparent" />
            </div>

            <div className="mt-6 relative overflow-hidden rounded-3xl border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] p-6 sm:p-7">
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute -top-28 -left-28 h-56 w-56 rounded-full bg-[#D4F458]/10 blur-2xl opacity-70" />
                <div className="absolute -bottom-32 -right-32 h-64 w-64 rounded-full bg-zinc-900/5 dark:bg-white/5 blur-2xl" />
                <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent_0%,rgba(212,244,88,0.08)_35%,transparent_70%)] opacity-60" />
              </div>

              <div className="relative z-10 flex items-start justify-between gap-4">
                <div className="grid place-items-center h-14 w-14 rounded-2xl border border-zinc-200/70 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] text-zinc-600 dark:text-zinc-300">
                  <Smartphone size={22} />
                </div>

                <div className="inline-flex items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1">
                  <span className="h-2 w-2 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.55)]" />
                  <span className="text-[8px] font-black uppercase tracking-widest text-red-500">
                    {t("main_settings.security.off_status")}
                  </span>
                </div>
              </div>

              <div className="relative z-10 mt-5">
                <h5 className="text-lg font-black uppercase italic tracking-wider text-zinc-950 dark:text-white">
                  {t("main_settings.security.2fa_title")}
                </h5>
                <p className="mt-2 text-zinc-500 text-[10px] font-bold uppercase leading-relaxed">
                  {t("main_settings.security.2fa_desc")}
                </p>

                <motion.button
                  type="button"
                  disabled
                  className="mt-6 w-full group relative h-14 rounded-2xl overflow-hidden border border-zinc-200/70 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] text-zinc-950 dark:text-white shadow-xl opacity-60 cursor-not-allowed"
                >
                  <div className="relative z-10 h-full flex items-center justify-center gap-2">
                    <span className="font-black uppercase tracking-[0.2em] text-[10px]">
                      {t("main_settings.security.setup_btn")}
                    </span>
                    <ArrowRight size={14} />
                  </div>
                </motion.button>
              </div>

              <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#D4F458]/50 to-transparent opacity-70" />
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 px-6 rounded-2xl bg-amber-500/5 border border-amber-500/10">
            <AlertTriangle size={18} className="text-amber-500 shrink-0" />
            <span className="text-[9px] font-bold uppercase tracking-widest text-amber-600/80 leading-relaxed">
              {t(
                "main_settings.security.last_login_info",
                "Son giriş: Bugün, 14:20 - Bakı, Azərbaycan (MacBook Pro)"
              )}
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default SecuritySection;
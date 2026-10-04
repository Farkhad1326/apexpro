import React from "react";
import { useTranslation } from "react-i18next";

import LanguageSettingCard from "@/client/features/dashboard/settings/components/LanguageSettingCard";
import ThemeSettingCard from "@/client/features/dashboard/settings/components/ThemeSettingCard";
import MembershipManager from "@/client/features/membership/components/MembershipManager"; // ✅ Yeni inteqrasiya

export default function Settings() {
  const { t } = useTranslation();

  return (
    <div className="p-6 md:p-10 space-y-12">
      
      {/* HEADER SECTION */}
      <div className="mb-10">
        <div className="text-4xl font-black italic uppercase tracking-tighter text-foreground">
          {t("dashboard.settings.title")}
        </div>
        <div className="text-xs font-bold uppercase tracking-[0.2em] text-foreground/50 mt-2 italic">
          {t("dashboard.settings.subtitle")}
        </div>
      </div>

      {/* 1. OPERATIONAL CLEARANCE (Membership Management) */}
      <section className="max-w-5xl animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-[1px] w-8 bg-accent" />
          <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400 dark:text-zinc-600">
            Operational Clearance
          </h3>
        </div>
        <MembershipManager />
      </section>

      {/* 2. SYSTEM PREFERENCES (Theme & Language) */}
      <section className="animate-in fade-in slide-in-from-bottom-6 duration-700">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-[1px] w-8 bg-accent" />
          <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400 dark:text-zinc-600">
            Interface Parameters
          </h3>
        </div>
        
        <div className="grid gap-4 max-w-2xl">
          <LanguageSettingCard />
          <ThemeSettingCard />
        </div>
      </section>

      {/* 3. SYSTEM INFO (Footer Note) */}
      <div className="pt-10 border-t border-border/40">
        <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest italic">
          ApexPro OS v1.0.4 // Connection Secure // End-to-End Encrypted
        </p>
      </div>

    </div>
  );
}
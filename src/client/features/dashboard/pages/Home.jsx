import React from 'react';
import { Bell, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import StatsGrid from '@/client/features/dashboard/components/StatsGrid';
import ActivityChart from '@/client/features/dashboard/components/ActivityChart';
import NextMission from '@/client/features/dashboard/components/NextMission';
import BlurIn from "@/shared/ui/magicui/blur-in";

// ✅ YENİ: Biometrik Beyin Komponenti import edildi
import { BiometricAnalyzer } from "@/client/features/dashboard/biometrics/components/BiometricAnalyzer";

const DashboardHome = () => {
  const { t, i18n } = useTranslation();

  // Cari dilə görə tarix formatını tənzimləyirik
  const currentLocale = i18n.language === 'az' ? 'az-AZ' : 'en-US';

  return (
    // Componentlərin rahat nəfəs alması üçün gap-8 etdim
    <div className="space-y-8 pb-10 animate-in fade-in duration-500">
      
      {/* 1. HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          {/* Magic UI: BlurIn Text - Taktiki Vibe üçün italic və uppercase əlavə edildi */}
          <BlurIn
            word={t("dashboard.welcome")}
            className="text-3xl md:text-4xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white"
            duration={0.8}
          />
          <p className="text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-widest text-xs mt-1">
            {t("dashboard.systems_nominal") || "All systems nominal. Ready for deployment."}
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 hover:border-zinc-300 dark:hover:text-white dark:hover:border-white/20 transition-all shadow-sm dark:shadow-none">
            <Search size={18} />
          </button>
          <button className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 hover:border-zinc-300 dark:hover:text-white dark:hover:border-white/20 transition-all relative shadow-sm dark:shadow-none">
            <Bell size={18} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-lime-500 dark:bg-[#D4F458] rounded-full animate-pulse shadow-[0_0_8px_rgba(212,244,88,0.5)]"></span>
          </button>
          <div className="h-11 px-4 flex items-center justify-center rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/5 text-xs font-mono font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider shadow-sm dark:shadow-none">
            {new Date().toLocaleDateString(currentLocale, { weekday: 'short', day: '2-digit', month: 'short' })}
          </div>
        </div>
      </div>

      {/* 🚀 2. BİOMETRİK NÜVƏ (ƏSAS FOKUS BURA OLACAQ) */}
      <BiometricAnalyzer />

      {/* 3. STATS ROW (Magic UI inside) */}
      <StatsGrid />

      {/* 4. BENTO GRID LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-auto lg:h-[400px]">
        
        {/* Chart Section */}
        <div className="lg:col-span-2 h-[300px] lg:h-auto">
          <ActivityChart />
        </div>

        {/* Next Mission Section (Aceternity inside) */}
        <div className="lg:col-span-1 h-auto">
          <NextMission />
        </div>
        
      </div>
      
    </div>
  );
};

export default DashboardHome;
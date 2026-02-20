import React, { useMemo } from 'react';
import { Activity, Flame, Timer, Dumbbell } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə
import { NumberTicker } from "@/shared/ui/magicui/number-ticker";

const StatsGrid = () => {
    const { t } = useTranslation();

    // ✅ Tərcümələrin avtomatik yenilənməsi üçün useMemo içinə saldıq
    const stats = useMemo(() => [
        {
            label: t("dashboard.stats.active_streak"),
            value: 12,
            suffix: ` ${t("dashboard.stats.days")}`,
            trend: `+2 ${t("dashboard.stats.days_lower")}`,
            icon: Flame,
            color: "text-orange-500",
            bg: "bg-orange-500/10",
        },
        {
            label: t("dashboard.stats.total_volume"),
            value: 24,
            suffix: ` ${t("dashboard.stats.tons")}`,
            trend: "+8%",
            icon: Dumbbell,
            color: "text-primary dark:text-[#D4F458]", // Light və Dark üçün accent rəngi
            bg: "bg-primary/10 dark:bg-[#D4F458]/10",
        },
        {
            label: t("dashboard.stats.training_hours"),
            value: 8,
            suffix: ` ${t("dashboard.stats.hrs")}`,
            trend: t("dashboard.stats.this_week"),
            icon: Timer,
            color: "text-blue-500",
            bg: "bg-blue-500/10",
        },
        {
            label: t("dashboard.stats.workouts"),
            value: 5,
            suffix: "",
            trend: t("dashboard.stats.target", { count: 6 }),
            icon: Activity,
            color: "text-purple-500",
            bg: "bg-purple-500/10",
        },
    ], [t]);

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat, index) => (
                <div
                    key={index}
                    className="relative overflow-hidden bg-white dark:bg-zinc-900/50 border border-zinc-200 dark:border-white/5 p-5 rounded-2xl hover:border-zinc-300 dark:hover:border-white/10 transition-all group hover:bg-zinc-50 dark:hover:bg-zinc-900/80 shadow-sm dark:shadow-none"
                >
                    {/* Arxa fon parıltısı (Aceternity style sadə effekt) */}
                    <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full blur-3xl opacity-0 group-hover:opacity-20 transition-opacity ${stat.bg}`} />

                    <div className="flex justify-between items-start mb-4 relative z-10">
                        <div className={`p-2 rounded-lg bg-zinc-100 dark:bg-white/5 ${stat.color} group-hover:scale-110 transition-transform`}>
                            <stat.icon size={20} />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-white/5 px-2 py-1 rounded-md border border-zinc-200 dark:border-white/5">
                            {stat.trend}
                        </span>
                    </div>

                    <div className="relative z-10">
                        <div className="flex items-baseline gap-1 text-2xl font-black text-zinc-900 dark:text-white tracking-tight">
                            {/* Magic UI: Number Ticker (Rəngi dark/light olaraq dəyişdirildi) */}
                            <NumberTicker value={stat.value} className="text-zinc-900 dark:text-white" />
                            <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{stat.suffix}</span>
                        </div>
                        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-1 uppercase tracking-wide opacity-80 dark:opacity-60">
                            {stat.label}
                        </p>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default StatsGrid;
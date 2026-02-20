import React from 'react';
import { Play, MoreHorizontal, Calendar, Zap, Clock, Activity, BarChart3 } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u
import { Card } from "@/shared/ui/shared/card";
import { Button } from "@/shared/ui/shared/button";
import { Badge } from "@/shared/ui/shared/badge";
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem,
  DropdownMenuSeparator
} from "@/shared/ui/shared/dropdown-menu";
import { useRoutine } from "@/client/model/RoutineContext"; // ✅ RoutineContext əlavə edildi

const DashboardPlanCard = ({ routine, isCustom }) => {
  const { t } = useTranslation();
  const { deleteRoutine } = useRoutine(); // ✅ Silmə funksiyası çağırıldı
  
  // --- DEFENSIVE LOGIC ---
  const safeName = routine?.name || t("dashboard.plans.untitled_plan");
  const initial = safeName.charAt(0).toUpperCase();
  const daysCount = routine?.days?.length || 0;
  const difficulty = routine?.difficulty || t("dashboard.plans.general");
  const duration = routine?.duration || 45;

  // Hibrid Rəng Palitrası (Açıq və Qaranlıq rejimə uyğun) - LIME-400 rəngləri tətbiq edildi
  const themeColor = isCustom ? "text-lime-600 dark:text-lime-400" : "text-blue-600 dark:text-blue-400";
  const borderColor = isCustom ? "group-hover:border-lime-500/50" : "group-hover:border-blue-500/50";
  const bgGlow = isCustom ? "from-lime-400/10 dark:from-lime-400/5" : "from-blue-500/10 dark:from-blue-500/5";
  const badgeBg = isCustom ? "bg-lime-500 dark:bg-lime-400" : "bg-blue-500";

  // Silmə funksiyası (Confirm ilə)
  const handleDelete = (e) => {
    e.stopPropagation(); // Menyunun qapanmasının qarşısını almaq üçün
    if (window.confirm(t("dashboard.plans.confirm_delete"))) {
      deleteRoutine(routine.id);
    }
  };

  return (
    <Card className={`group relative overflow-hidden bg-white/60 dark:bg-black/60 border border-zinc-200 dark:border-white/5 transition-all duration-500 shadow-sm dark:shadow-none ${borderColor}`}>
      
      {/* 1. Background Grid & Glow Effects */}
      <div className={`absolute inset-0 bg-gradient-to-r ${bgGlow} to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] dark:opacity-10 mix-blend-multiply dark:mix-blend-soft-light pointer-events-none"></div>

      <div className="p-1 flex flex-col sm:flex-row h-full relative z-10">
        
        {/* --- LEFT SIDE: Visual Identity --- */}
        <div className="p-5 flex-1 flex flex-row gap-5 items-center">
            
            {/* Avatar / Rank Badge */}
            <div className="relative">
                <div className={`w-16 h-16 rounded-2xl border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-zinc-900/80 flex items-center justify-center shadow-inner dark:shadow-2xl`}>
                    <span className={`text-3xl font-black ${themeColor} drop-shadow-sm dark:drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]`}>
                        {initial}
                    </span>
                </div>
                {/* Status Indicator Dot */}
                <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${badgeBg} shadow-[0_0_5px_currentColor] dark:shadow-[0_0_8px_currentColor] border border-white dark:border-black`} />
            </div>

            {/* Title & Tags */}
            <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                    {isCustom && <Badge variant="outline" className="text-[9px] h-4 px-1.5 border-lime-500/30 text-lime-600 dark:text-lime-400 uppercase tracking-wider bg-lime-100 dark:bg-lime-400/5">{t("dashboard.plans.custom")}</Badge>}
                    {!isCustom && <Badge variant="outline" className="text-[9px] h-4 px-1.5 border-blue-500/30 text-blue-600 dark:text-blue-400 uppercase tracking-wider bg-blue-100 dark:bg-blue-500/5">{t("dashboard.plans.library")}</Badge>}
                </div>
                
                <h4 className="text-zinc-900 dark:text-white font-black text-xl tracking-tight leading-none group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-zinc-900 group-hover:to-zinc-500 dark:group-hover:from-white dark:group-hover:to-zinc-400 transition-all">
                    {safeName}
                </h4>

                {/* Micro Stats Row (Mobile only or quick view) */}
                <div className="flex items-center gap-4 text-xs font-medium text-zinc-500 dark:text-zinc-500">
                     <span className="flex items-center gap-1.5">
                        <Activity size={12} className={themeColor} /> 
                        <span>{t("dashboard.plans.hypertrophy")}</span> {/* Placeholder for Goal */}
                     </span>
                </div>
            </div>
        </div>

        {/* --- CENTER: Technical Stats Grid (Desktop) --- */}
        <div className="hidden sm:flex items-center gap-2 pr-6 border-r border-zinc-200 dark:border-white/5 mr-6">
            <StatBox label={t("dashboard.plans.frequency")} value={`${daysCount} ${t("dashboard.plans.days")}`} icon={<Calendar size={14} />} />
            <StatBox label={t("dashboard.plans.duration")} value={`${duration} ${t("dashboard.plans.min_lower")}`} icon={<Clock size={14} />} />
            <StatBox label={t("dashboard.plans.intensity_label")} value={difficulty} icon={<BarChart3 size={14} />} />
        </div>

        {/* --- RIGHT SIDE: Actions --- */}
        <div className="p-4 sm:pl-0 flex items-center justify-between sm:justify-end gap-3 min-w-[140px]">
            
            {/* Start Button - LIME-400 tətbiq edildi */}
            <Button 
                className={`flex-1 sm:flex-none h-10 font-bold uppercase tracking-widest text-xs transition-all duration-300
                    ${isCustom 
                        ? 'bg-lime-500 dark:bg-lime-400 text-white dark:text-black hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-black hover:shadow-[0_0_20px_rgba(163,230,53,0.4)]' 
                        : 'bg-zinc-900 text-white dark:bg-white dark:text-black hover:bg-blue-500 hover:text-white dark:hover:bg-blue-400 dark:hover:text-white hover:shadow-[0_0_20px_rgba(59,130,246,0.4)]'
                    }
                `}
            >
                <Play size={14} className="mr-2 fill-current" /> {t("dashboard.plans.deploy")}
            </Button>

            {/* Options Menu */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-10 w-10 text-zinc-500 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10 rounded-lg">
                        <MoreHorizontal size={20} />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-white/95 dark:bg-black/95 backdrop-blur-xl border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white w-48">
                    <DropdownMenuItem className="cursor-pointer hover:bg-zinc-100 dark:hover:bg-white/10 focus:bg-zinc-100 dark:focus:bg-white/10">
                        <Zap size={16} className="mr-2 text-yellow-500" /> {t("dashboard.plans.quick_edit")}
                    </DropdownMenuItem>
                    <DropdownMenuItem className="cursor-pointer hover:bg-zinc-100 dark:hover:bg-white/10 focus:bg-zinc-100 dark:focus:bg-white/10">
                        <Activity size={16} className="mr-2 text-blue-500 dark:text-blue-400" /> {t("dashboard.plans.view_analytics")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="bg-zinc-200 dark:bg-white/10" />
                    
                    {/* ✅ onClick funksiyası əlavə edildi */}
                    <DropdownMenuItem 
                        onClick={handleDelete}
                        className="cursor-pointer text-red-600 dark:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 focus:bg-red-50 dark:focus:bg-red-500/10"
                    >
                        {t("dashboard.plans.delete_protocol")}
                    </DropdownMenuItem>

                </DropdownMenuContent>
            </DropdownMenu>
        </div>

      </div>

      {/* Mobile Stats Grid (Visible only on small screens) */}
      <div className="sm:hidden grid grid-cols-3 gap-1 p-2 border-t border-zinc-200 dark:border-white/5 bg-zinc-50/50 dark:bg-black/40">
         <div className="text-center p-1">
            <span className="text-[10px] text-zinc-500 uppercase block">{t("dashboard.plans.freq_short")}</span>
            <span className="text-xs font-bold text-zinc-900 dark:text-white">{daysCount} {t("dashboard.plans.days")}</span>
         </div>
         <div className="text-center p-1 border-l border-zinc-200 dark:border-white/5">
            <span className="text-[10px] text-zinc-500 uppercase block">{t("dashboard.plans.time_short")}</span>
            <span className="text-xs font-bold text-zinc-900 dark:text-white">{duration}{t("dashboard.plans.m_short")}</span>
         </div>
         <div className="text-center p-1 border-l border-zinc-200 dark:border-white/5">
            <span className="text-[10px] text-zinc-500 uppercase block">{t("dashboard.plans.level_short")}</span>
            <span className="text-xs font-bold text-zinc-900 dark:text-white">{difficulty}</span>
         </div>
      </div>

    </Card>
  );
};

// Kiçik köməkçi komponent (Statistika Qutusu)
const StatBox = ({ label, value, icon }) => (
    <div className="flex flex-col justify-center min-w-[80px] px-3 py-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors">
        <span className="flex items-center gap-1.5 text-[10px] text-zinc-500 dark:text-zinc-500 font-bold uppercase tracking-wider mb-0.5">
            {icon} {label}
        </span>
        <span className="text-sm font-bold text-zinc-900 dark:text-white font-mono">
            {value}
        </span>
    </div>
);

export default DashboardPlanCard;
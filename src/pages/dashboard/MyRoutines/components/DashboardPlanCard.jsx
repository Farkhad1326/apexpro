import React from 'react';
import { Play, MoreHorizontal, Calendar, Zap, Clock, Activity, BarChart3 } from 'lucide-react';
import { Card } from "@/components/ui/shared/card";
import { Button } from "@/components/ui/shared/button";
import { Badge } from "@/components/ui/shared/badge";
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem,
  DropdownMenuSeparator
} from "@/components/ui/shared/dropdown-menu";

const DashboardPlanCard = ({ routine, isCustom }) => {
  
  // --- DEFENSIVE LOGIC ---
  const safeName = routine?.name || "Untitled Protocol";
  const initial = safeName.charAt(0).toUpperCase();
  const daysCount = routine?.days?.length || 0;
  const difficulty = routine?.difficulty || 'General';
  const duration = routine?.duration || 45;

  // Rəng Palitrası (Custom vs Library)
  const themeColor = isCustom ? "text-[#D4F458]" : "text-blue-400";
  const borderColor = isCustom ? "group-hover:border-[#D4F458]/50" : "group-hover:border-blue-500/50";
  const bgGlow = isCustom ? "from-[#D4F458]/5" : "from-blue-500/5";
  const badgeBg = isCustom ? "bg-[#D4F458]" : "bg-blue-500";

  return (
    <Card className={`group relative overflow-hidden bg-black/60 border border-white/5 transition-all duration-500 ${borderColor}`}>
      
      {/* 1. Background Grid & Glow Effects */}
      <div className={`absolute inset-0 bg-gradient-to-r ${bgGlow} to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 mix-blend-soft-light pointer-events-none"></div>

      <div className="p-1 flex flex-col sm:flex-row h-full relative z-10">
        
        {/* --- LEFT SIDE: Visual Identity --- */}
        <div className="p-5 flex-1 flex flex-row gap-5 items-center">
            
            {/* Avatar / Rank Badge */}
            <div className="relative">
                <div className={`w-16 h-16 rounded-2xl border border-white/10 bg-zinc-900/80 flex items-center justify-center shadow-2xl`}>
                    <span className={`text-3xl font-black ${themeColor} drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]`}>
                        {initial}
                    </span>
                </div>
                {/* Status Indicator Dot */}
                <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${badgeBg} shadow-[0_0_8px_currentColor] border border-black`} />
            </div>

            {/* Title & Tags */}
            <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                    {isCustom && <Badge variant="outline" className="text-[9px] h-4 px-1.5 border-[#D4F458]/30 text-[#D4F458] uppercase tracking-wider bg-[#D4F458]/5">Custom Build</Badge>}
                    {!isCustom && <Badge variant="outline" className="text-[9px] h-4 px-1.5 border-blue-500/30 text-blue-400 uppercase tracking-wider bg-blue-500/5">System Plan</Badge>}
                </div>
                
                <h4 className="text-white font-black text-xl tracking-tight leading-none group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-zinc-400 transition-all">
                    {safeName}
                </h4>

                {/* Micro Stats Row (Mobile only or quick view) */}
                <div className="flex items-center gap-4 text-xs font-medium text-zinc-500">
                     <span className="flex items-center gap-1.5">
                        <Activity size={12} className={themeColor} /> 
                        <span>Hypertrophy</span> {/* Placeholder for Goal */}
                     </span>
                </div>
            </div>
        </div>

        {/* --- CENTER: Technical Stats Grid (Desktop) --- */}
        <div className="hidden sm:flex items-center gap-2 pr-6 border-r border-white/5 mr-6">
            <StatBox label="Frequency" value={`${daysCount} Days`} icon={<Calendar size={14} />} />
            <StatBox label="Duration" value={`${duration} min`} icon={<Clock size={14} />} />
            <StatBox label="Intensity" value={difficulty} icon={<BarChart3 size={14} />} />
        </div>

        {/* --- RIGHT SIDE: Actions --- */}
        <div className="p-4 sm:pl-0 flex items-center justify-between sm:justify-end gap-3 min-w-[140px]">
            
            {/* Start Button */}
            <Button 
                className={`flex-1 sm:flex-none h-10 font-bold uppercase tracking-widest text-xs transition-all duration-300
                    ${isCustom 
                        ? 'bg-[#D4F458] text-black hover:bg-white hover:shadow-[0_0_20px_rgba(212,244,88,0.6)]' 
                        : 'bg-white text-black hover:bg-blue-400 hover:text-white hover:shadow-[0_0_20px_rgba(59,130,246,0.6)]'
                    }
                `}
            >
                <Play size={14} className="mr-2 fill-current" /> Deploy
            </Button>

            {/* Options Menu */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-10 w-10 text-zinc-500 hover:text-white hover:bg-white/10 rounded-lg">
                        <MoreHorizontal size={20} />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-black/95 backdrop-blur-xl border-white/10 text-white w-48">
                    <DropdownMenuItem className="cursor-pointer hover:bg-white/10 focus:bg-white/10">
                        <Zap size={16} className="mr-2 text-yellow-500" /> Quick Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem className="cursor-pointer hover:bg-white/10 focus:bg-white/10">
                        <Activity size={16} className="mr-2 text-blue-400" /> View Analytics
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="bg-white/10" />
                    <DropdownMenuItem className="cursor-pointer text-red-500 hover:bg-red-500/10 focus:bg-red-500/10">
                        Delete Protocol
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>

      </div>

      {/* Mobile Stats Grid (Visible only on small screens) */}
      <div className="sm:hidden grid grid-cols-3 gap-1 p-2 border-t border-white/5 bg-black/40">
         <div className="text-center p-1">
            <span className="text-[10px] text-zinc-500 uppercase block">Freq</span>
            <span className="text-xs font-bold text-white">{daysCount} Days</span>
         </div>
         <div className="text-center p-1 border-l border-white/5">
            <span className="text-[10px] text-zinc-500 uppercase block">Time</span>
            <span className="text-xs font-bold text-white">{duration}m</span>
         </div>
         <div className="text-center p-1 border-l border-white/5">
            <span className="text-[10px] text-zinc-500 uppercase block">Level</span>
            <span className="text-xs font-bold text-white">{difficulty}</span>
         </div>
      </div>

    </Card>
  );
};

// Kiçik köməkçi komponent (Statistika Qutusu)
const StatBox = ({ label, value, icon }) => (
    <div className="flex flex-col justify-center min-w-[80px] px-3 py-1 rounded-lg hover:bg-white/5 transition-colors">
        <span className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-0.5">
            {icon} {label}
        </span>
        <span className="text-sm font-bold text-white font-mono">
            {value}
        </span>
    </div>
);

export default DashboardPlanCard;
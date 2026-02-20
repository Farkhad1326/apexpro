import React from 'react';
import { Play, Target } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə
import { ShinyButton } from '@/shared/ui/magicui/shiny-button'; 

const NextMission = () => {
    const { t } = useTranslation();

    return (
        <div className="h-full p-[1px] rounded-3xl bg-gradient-to-b from-zinc-200 to-transparent dark:from-white/10 relative overflow-hidden group">

            {/* Neon Glow Effect (CSS ilə Aceternity effekti) */}
            <div className="absolute inset-0 bg-gradient-to-r from-accent/20 via-purple-500/20 to-accent/20 opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-500" />

            {/* Hibrid İçlik */}
            <div className="relative h-full bg-white/90 dark:bg-zinc-950/90 backdrop-blur-sm rounded-[23px] p-6 flex flex-col justify-between overflow-hidden shadow-sm dark:shadow-none">

                {/* Dekorativ Naxış */}
                <div className="absolute top-0 right-0 p-4 opacity-5 dark:opacity-10 transition-opacity">
                    <Target size={80} className="text-zinc-900 dark:text-white" />
                </div>

                <div>
                    <div className="flex items-center gap-2 text-accent mb-2">
                        <div className="w-2 h-2 rounded-full bg-accent animate-pulse shadow-[0_0_8px_rgba(212,244,88,0.6)]" />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                            {t("dashboard.next_mission.next_protocol")}
                        </span>
                    </div>

                    <h2 className="text-3xl font-black text-zinc-900 dark:text-white italic leading-none mb-1 uppercase transition-colors">
                        {t("dashboard.next_mission.upper_body")}
                    </h2>
                    <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-zinc-400 to-zinc-600 dark:from-zinc-500 dark:to-zinc-700 italic leading-none uppercase">
                        {t("dashboard.next_mission.destruction")}
                    </h2>
                </div>

                <div className="mt-6 space-y-4">
                    <div className="flex items-center gap-4 text-xs font-mono text-zinc-500 dark:text-zinc-400 border-l-2 border-accent/40 pl-3">
                        <div>
                            <span className="block text-zinc-400 dark:text-zinc-600 uppercase text-[9px]">
                                {t("dashboard.next_mission.duration")}
                            </span>
                            <span className="text-zinc-900 dark:text-white font-bold transition-colors">
                                45 {t("dashboard.next_mission.min")}
                            </span>
                        </div>
                        <div>
                            <span className="block text-zinc-400 dark:text-zinc-600 uppercase text-[9px]">
                                {t("dashboard.next_mission.intensity")}
                            </span>
                            <span className="text-accent font-bold">
                                {t("dashboard.next_mission.high")}
                            </span>
                        </div>
                    </div>

                    {/* Magic UI: Shiny Button */}
                    <ShinyButton className="w-full bg-accent hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-black transition-all duration-300" onClick={() => console.log("Started!")}>
                        <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-black">
                            {t("dashboard.next_mission.start_session")} <Play size={14} className="fill-current" />
                        </div>
                    </ShinyButton>
                </div>
            </div>
        </div>
    );
};

export default NextMission;
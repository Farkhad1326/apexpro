import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

// --- SHADCN COMPONENTS ---
import { Card, CardContent } from "@/shared/ui/shadcn/card";
import { Badge } from "@/shared/ui/shadcn/badge";

const MacroRing = ({ label, current, target, color }) => {
    const { t } = useTranslation();
    const percentage = Math.min(100, Math.round((current / target) * 100));
    const remaining = Math.max(0, target - current);

    const data = [
        { name: 'Consumed', value: current },
        { name: 'Remaining', value: remaining },
    ];

    // Rejimə uyğun olaraq qrafikin boş hissəsinin rəngi (Light: zinc-200, Dark: zinc-800)
    const emptyPieceColor = "#e4e4e7"; // Default Light (zinc-200)
    const darkEmptyPieceColor = "#27272a"; // Dark (zinc-800)

    return (
        <Card className="border-zinc-200 dark:border-white/5 bg-white/50 dark:bg-zinc-900/50 relative overflow-hidden group shadow-sm dark:shadow-none transition-colors duration-300">
            {/* Arxa fon parıltısı (Glow Effect) - Hibrid Opacity */}
            <div
                className="absolute -top-10 -right-10 w-32 h-32 blur-[60px] opacity-5 dark:opacity-10 transition-opacity duration-500 group-hover:opacity-20 dark:group-hover:opacity-25 pointer-events-none"
                style={{ backgroundColor: color }}
            />

            <CardContent className="p-5 flex items-center justify-between h-28 relative z-10">

                {/* Sol tərəf: Info */}
                <div className="flex flex-col justify-center gap-1">
                    <span className="text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-muted-foreground transition-colors">
                        {/* Label-i açar kimi istifadə edərək tərcümə edirik (məs: protein, carbs, fats) */}
                        {t(`dashboard.nutrition.macros.${label.toLowerCase()}`)}
                    </span>

                    <div className="flex items-baseline gap-1.5">
                        <span 
                            className="text-3xl font-black text-zinc-900 dark:text-white leading-none transition-colors" 
                            style={{ color: percentage >= 100 ? color : undefined }}
                        >
                            {current}
                        </span>
                        <span className="text-xs text-zinc-500 dark:text-muted-foreground font-medium transition-colors">
                            / {target}{t("dashboard.nutrition.g")}
                        </span>
                    </div>

                    <Badge variant="outline" className="w-fit mt-1 border-zinc-200 dark:border-white/5 bg-zinc-100 dark:bg-white/5 text-[10px] font-mono text-zinc-500 dark:text-zinc-400 transition-colors">
                        {percentage}% {t("dashboard.nutrition.fuelled")}
                    </Badge>
                </div>

                {/* Sağ tərəf: Recharts */}
                <div className="w-20 h-20 relative">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                cx="50%"
                                cy="50%"
                                innerRadius={25}
                                outerRadius={35}
                                startAngle={90}
                                endAngle={-270}
                                dataKey="value"
                                stroke="none"
                            >
                                <Cell key="consumed" fill={color} />
                                {/* Boş hissə rəngini CSS-lə idarə edə bilmədiyimiz üçün JS ilə ötürürük */}
                                <Cell 
                                    key="remaining" 
                                    fill={document.documentElement.classList.contains('dark') ? darkEmptyPieceColor : emptyPieceColor} 
                                />
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>

                    {/* Mərkəzi Nöqtə (Indicator) */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-1.5 h-1.5 rounded-full shadow-[0_0_8px_currentColor]" style={{ backgroundColor: color }} />
                    </div>
                </div>

            </CardContent>
        </Card>
    );
};

export default MacroRing;
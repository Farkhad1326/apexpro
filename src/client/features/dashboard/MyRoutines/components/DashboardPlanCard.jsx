import React, { useMemo, useState } from "react";
import {
  Play,
  MoreHorizontal,
  Calendar,
  Zap,
  Clock,
  Activity,
  BarChart3,
  Dumbbell,
  Layers,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/shared/card";
import { Button } from "@/shared/ui/shared/button";
import { Badge } from "@/shared/ui/shared/badge";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/shared/ui/shared/dropdown-menu";

// ✅ shadcn dialog + accordion
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/shared/ui/shared/dialog";

import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/shared/ui/shared/accordion";

import { useRoutine } from "@/app/providers/RoutineContext";
import { cx } from "@/client/features/store/lib/helpers";

const DashboardPlanCard = ({ routine, isCustom }) => {
  const { t } = useTranslation();
  const { deleteRoutine } = useRoutine();

  const [open, setOpen] = useState(false);

  // --- DEFENSIVE LOGIC ---
  const safeName = routine?.name || routine?.title || t("dashboard.plans.untitled_plan");
  const initial = safeName.charAt(0).toUpperCase();

  const daysArr = routine?.days ?? routine?.schedule ?? [];
  const daysCount = Array.isArray(daysArr) ? daysArr.length : 0;

  const difficulty = routine?.difficulty || t("dashboard.plans.general");
  const duration = routine?.duration || 45;

  const stats = useMemo(() => {
    const days = Array.isArray(daysArr) ? daysArr : [];
    let totalExercises = 0;
    let totalSets = 0;

    for (const day of days) {
      const exs = Array.isArray(day?.exercises) ? day.exercises : [];
      totalExercises += exs.length;
      for (const ex of exs) {
        const sets = Array.isArray(ex?.sets) ? ex.sets : [];
        totalSets += sets.length;
      }
    }

    return { totalExercises, totalSets };
  }, [daysArr]);

  // Theme colors
  const themeColor = isCustom ? "text-lime-600 dark:text-lime-400" : "text-blue-600 dark:text-blue-400";
  const borderColor = isCustom ? "group-hover:border-lime-500/50" : "group-hover:border-blue-500/50";
  const bgGlow = isCustom ? "from-lime-400/10 dark:from-lime-400/5" : "from-blue-500/10 dark:from-blue-500/5";
  const badgeBg = isCustom ? "bg-lime-500 dark:bg-lime-400" : "bg-blue-500";

  const stop = (e) => {
    e.stopPropagation();
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    if (window.confirm(t("dashboard.plans.confirm_delete"))) {
      deleteRoutine(routine.id);
    }
  };

  const renderSetsSummary = (sets) => {
    const safeSets = Array.isArray(sets) ? sets : [];
    if (!safeSets.length) return t("dashboard.plans.details.no_sets");

    // example: "3 sets · 10 reps · 60s rest"
    const reps = safeSets[0]?.reps;
    const rest = safeSets[0]?.rest;
    const count = safeSets.length;

    const repsText =
      typeof reps === "number" ? `${reps} ${t("dashboard.plans.details.reps")}` : t("dashboard.plans.details.reps_na");
    const restText =
      typeof rest === "number" ? `${rest}s ${t("dashboard.plans.details.rest")}` : t("dashboard.plans.details.rest_na");

    return `${count} ${t("dashboard.plans.details.sets")} · ${repsText} · ${restText}`;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* DialogTrigger wraps the whole card */}
      <DialogTrigger asChild>
        <Card
          className={cx(
            "group relative overflow-hidden bg-white/60 dark:bg-black/60 border border-zinc-200 dark:border-white/5 transition-all duration-500 shadow-sm dark:shadow-none cursor-pointer",
            borderColor
          )}
        >
          {/* Background Grid & Glow */}
          <div className={cx("absolute inset-0 bg-gradient-to-r opacity-0 group-hover:opacity-100 transition-opacity duration-500", bgGlow, "to-transparent")} />
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] dark:opacity-10 mix-blend-multiply dark:mix-blend-soft-light pointer-events-none" />

          <div className="p-1 flex flex-col sm:flex-row h-full relative z-10">
            {/* LEFT */}
            <div className="p-5 flex-1 flex flex-row gap-5 items-center">
              <div className="relative">
                <div className="w-16 h-16 rounded-2xl border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-zinc-900/80 flex items-center justify-center shadow-inner dark:shadow-2xl">
                  <span className={cx("text-3xl font-black", themeColor, "drop-shadow-sm dark:drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]")}>
                    {initial}
                  </span>
                </div>
                <div className={cx("absolute -top-1 -right-1 w-3 h-3 rounded-full shadow-[0_0_5px_currentColor] dark:shadow-[0_0_8px_currentColor] border border-white dark:border-black", badgeBg)} />
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  {isCustom ? (
                    <Badge
                      variant="outline"
                      className="text-[9px] h-4 px-1.5 border-lime-500/30 text-lime-600 dark:text-lime-400 uppercase tracking-wider bg-lime-100 dark:bg-lime-400/5"
                    >
                      {t("dashboard.plans.custom")}
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="text-[9px] h-4 px-1.5 border-blue-500/30 text-blue-600 dark:text-blue-400 uppercase tracking-wider bg-blue-100 dark:bg-blue-500/5"
                    >
                      {t("dashboard.plans.library")}
                    </Badge>
                  )}
                </div>

                <h4 className="text-zinc-900 dark:text-white font-black text-xl tracking-tight leading-none group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-zinc-900 group-hover:to-zinc-500 dark:group-hover:from-white dark:group-hover:to-zinc-400 transition-all">
                  {safeName}
                </h4>

                <div className="flex items-center gap-4 text-xs font-medium text-zinc-500 dark:text-zinc-500">
                  <span className="flex items-center gap-1.5">
                    <Activity size={12} className={themeColor} />
                    <span>{t("dashboard.plans.hypertrophy")}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* CENTER (desktop stats) */}
            <div className="hidden sm:flex items-center gap-2 pr-6 border-r border-zinc-200 dark:border-white/5 mr-6">
              <StatBox
                label={t("dashboard.plans.frequency")}
                value={`${daysCount} ${t("dashboard.plans.days")}`}
                icon={<Calendar size={14} />}
              />
              <StatBox
                label={t("dashboard.plans.duration")}
                value={`${duration} ${t("dashboard.plans.min_lower")}`}
                icon={<Clock size={14} />}
              />
              <StatBox
                label={t("dashboard.plans.intensity_label")}
                value={difficulty}
                icon={<BarChart3 size={14} />}
              />
            </div>

            {/* RIGHT actions */}
            <div className="p-4 sm:pl-0 flex items-center justify-between sm:justify-end gap-3 min-w-[140px]">
              <Button
                onClick={(e) => {
                  stop(e);
                  // deploy logic burda olacaq (istəsən route / start)
                }}
                onPointerDown={stop}
                className={cx(
                  "flex-1 sm:flex-none h-10 font-bold uppercase tracking-widest text-xs transition-all duration-300",
                  isCustom
                    ? "bg-lime-500 dark:bg-lime-400 text-white dark:text-black hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-black hover:shadow-[0_0_20px_rgba(163,230,53,0.4)]"
                    : "bg-zinc-900 text-white dark:bg-white dark:text-black hover:bg-blue-500 hover:text-white dark:hover:bg-blue-400 dark:hover:text-white hover:shadow-[0_0_20px_rgba(59,130,246,0.4)]"
                )}
              >
                <Play size={14} className="mr-2 fill-current" /> {t("dashboard.plans.deploy")}
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 text-zinc-500 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10 rounded-lg"
                    onClick={stop}
                    onPointerDown={stop}
                  >
                    <MoreHorizontal size={20} />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  className="bg-white/95 dark:bg-black/95 backdrop-blur-xl border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white w-48"
                >
                  <DropdownMenuItem className="cursor-pointer hover:bg-zinc-100 dark:hover:bg-white/10 focus:bg-zinc-100 dark:focus:bg-white/10">
                    <Zap size={16} className="mr-2 text-yellow-500" /> {t("dashboard.plans.quick_edit")}
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer hover:bg-zinc-100 dark:hover:bg-white/10 focus:bg-zinc-100 dark:focus:bg-white/10">
                    <Activity size={16} className="mr-2 text-blue-500 dark:text-blue-400" /> {t("dashboard.plans.view_analytics")}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-zinc-200 dark:bg-white/10" />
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

          {/* Mobile Stats */}
          <div className="sm:hidden grid grid-cols-3 gap-1 p-2 border-t border-zinc-200 dark:border-white/5 bg-zinc-50/50 dark:bg-black/40">
            <div className="text-center p-1">
              <span className="text-[10px] text-zinc-500 uppercase block">{t("dashboard.plans.freq_short")}</span>
              <span className="text-xs font-bold text-zinc-900 dark:text-white">
                {daysCount} {t("dashboard.plans.days")}
              </span>
            </div>
            <div className="text-center p-1 border-l border-zinc-200 dark:border-white/5">
              <span className="text-[10px] text-zinc-500 uppercase block">{t("dashboard.plans.time_short")}</span>
              <span className="text-xs font-bold text-zinc-900 dark:text-white">
                {duration}
                {t("dashboard.plans.m_short")}
              </span>
            </div>
            <div className="text-center p-1 border-l border-zinc-200 dark:border-white/5">
              <span className="text-[10px] text-zinc-500 uppercase block">{t("dashboard.plans.level_short")}</span>
              <span className="text-xs font-bold text-zinc-900 dark:text-white">{difficulty}</span>
            </div>
          </div>
        </Card>
      </DialogTrigger>

      {/* ✅ DIALOG CONTENT */}
      <DialogContent className="max-w-3xl bg-white/95 dark:bg-black/95 backdrop-blur-xl border-zinc-200 dark:border-white/10">
        <DialogHeader>
          <DialogTitle className="text-zinc-900 dark:text-white font-black tracking-tight">
            {t("dashboard.plans.details.title")}
          </DialogTitle>
          <DialogDescription className="text-zinc-600 dark:text-zinc-400">
            {safeName}
          </DialogDescription>
        </DialogHeader>

        {/* Summary row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
          <DetailPill icon={<Calendar size={14} />} label={t("dashboard.plans.frequency")} value={`${daysCount} ${t("dashboard.plans.days")}`} />
          <DetailPill icon={<Clock size={14} />} label={t("dashboard.plans.duration")} value={`${duration} ${t("dashboard.plans.min_lower")}`} />
          <DetailPill icon={<BarChart3 size={14} />} label={t("dashboard.plans.intensity_label")} value={difficulty} />
          <DetailPill icon={<Dumbbell size={14} />} label={t("dashboard.plans.details.total_exercises")} value={`${stats.totalExercises}`} />
        </div>

        {/* Accordion days */}
        <div className="mt-4 max-h-[60vh] overflow-y-auto pr-1">
          {daysCount === 0 ? (
            <div className="text-sm text-zinc-600 dark:text-zinc-400 py-6">
              {t("dashboard.plans.details.no_days")}
            </div>
          ) : (
            <Accordion type="single" collapsible className="w-full">
              {daysArr.map((day, idx) => {
                const dayName = day?.name || t("dashboard.plans.details.day_name", { num: idx + 1 });
                const exs = Array.isArray(day?.exercises) ? day.exercises : [];

                return (
                  <AccordionItem
                    key={day?.id ?? idx}
                    value={`day-${day?.id ?? idx}`}
                    className="border-zinc-200 dark:border-white/10"
                  >
                    <AccordionTrigger className="text-zinc-900 dark:text-white">
                      <div className="flex items-center gap-3">
                        <Layers size={16} className="text-zinc-500 dark:text-zinc-400" />
                        <span className="font-bold">{dayName}</span>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                          • {exs.length} {t("dashboard.plans.details.exercises")}
                        </span>
                      </div>
                    </AccordionTrigger>

                    <AccordionContent>
                      {exs.length === 0 ? (
                        <div className="text-sm text-zinc-600 dark:text-zinc-400 py-2">
                          {t("dashboard.plans.details.no_exercises")}
                        </div>
                      ) : (
                        <div className="space-y-3 py-2">
                          {exs.map((ex, exIdx) => {
                            const exName = ex?.name || ex?.title || t("dashboard.plans.details.exercise_untitled");
                            const sets = Array.isArray(ex?.sets) ? ex.sets : [];

                            return (
                              <div
                                key={ex?.uniqueId ?? ex?.id ?? exIdx}
                                className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50/60 dark:bg-white/5 p-3"
                              >
                                <div className="flex items-start justify-between gap-4">
                                  <div>
                                    <div className="text-sm font-black text-zinc-900 dark:text-white">
                                      {exName}
                                    </div>
                                    <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                                      {renderSetsSummary(sets)}
                                    </div>
                                  </div>

                                  <Badge
                                    variant="outline"
                                    className="text-[10px] border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400"
                                  >
                                    {sets.length} {t("dashboard.plans.details.sets")}
                                  </Badge>
                                </div>

                                {/* Optional: show each set line */}
                                {sets.length > 0 && (
                                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {sets.map((s, si) => (
                                      <div
                                        key={s?.id ?? si}
                                        className="text-xs text-zinc-700 dark:text-zinc-300 rounded-lg bg-white/70 dark:bg-black/30 border border-zinc-200 dark:border-white/10 px-2 py-1"
                                      >
                                        <span className="font-bold">
                                          {t("dashboard.plans.details.set")} {si + 1}:
                                        </span>{" "}
                                        {typeof s?.reps === "number" ? `${s.reps} ${t("dashboard.plans.details.reps")}` : t("dashboard.plans.details.reps_na")}
                                        {" · "}
                                        {typeof s?.kg === "number" ? `${s.kg}kg` : "0kg"}
                                        {" · "}
                                        {typeof s?.rest === "number" ? `${s.rest}s ${t("dashboard.plans.details.rest")}` : t("dashboard.plans.details.rest_na")}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-4">
          <Button
            variant="outline"
            className="border-zinc-200 dark:border-white/10"
            onClick={() => setOpen(false)}
          >
            {t("dashboard.plans.details.close")}
          </Button>

          <Button
            className={cx(
              "font-bold uppercase tracking-widest text-xs",
              isCustom
                ? "bg-lime-500 dark:bg-lime-400 text-white dark:text-black hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-black"
                : "bg-zinc-900 text-white dark:bg-white dark:text-black hover:bg-blue-500 hover:text-white dark:hover:bg-blue-400 dark:hover:text-white"
            )}
            onClick={(e) => {
              stop(e);
              setOpen(false);
              // deploy logic burada da ola bilər
            }}
          >
            <Play size={14} className="mr-2 fill-current" />
            {t("dashboard.plans.deploy")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// StatBox helper
const StatBox = ({ label, value, icon }) => (
  <div className="flex flex-col justify-center min-w-[80px] px-3 py-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors">
    <span className="flex items-center gap-1.5 text-[10px] text-zinc-500 dark:text-zinc-500 font-bold uppercase tracking-wider mb-0.5">
      {icon} {label}
    </span>
    <span className="text-sm font-bold text-zinc-900 dark:text-white font-mono">{value}</span>
  </div>
);

const DetailPill = ({ icon, label, value }) => (
  <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50/60 dark:bg-white/5 p-3">
    <div className="flex items-center gap-2 text-[10px] text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-wider">
      {icon} {label}
    </div>
    <div className="text-sm font-black text-zinc-900 dark:text-white mt-1">{value}</div>
  </div>
);

export default DashboardPlanCard;
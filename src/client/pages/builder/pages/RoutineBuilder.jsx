import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next"; // ✅ i18n inteqrasiyası
import {
  Search,
  Save,
  Plus,
  Layers,
  List,
  ChevronLeft,
  LayoutTemplate,
} from "lucide-react";

import { exercises } from "@/client/pages/exercises/data/exercises";
import { useRoutine } from "@/app/providers/RoutineContext";

import DraggableExercise from "@/client/pages/builder/components/DraggableExercise";
import DayContainer from "@/client/pages/builder/components/DayContainer";

import { cx } from "@/client/features/store/lib/helpers";

// shadcn/ui
import { Input } from "@/shared/ui/shadcn/input";
import { Button } from "@/shared/ui/shadcn/button";
import { Badge } from "@/shared/ui/shadcn/badge";

const uid = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const RoutineBuilder = () => {
  const { t } = useTranslation(); // ✅ Hook
  const navigate = useNavigate();
  const { addRoutine } = useRoutine();

  const [searchTerm, setSearchTerm] = useState("");
  const [workoutName, setWorkoutName] = useState("");
  const [mobileView, setMobileView] = useState("builder");

  const [days, setDays] = useState([
    {
      id: 1,
      name: t("builder.day.default_name", { num: 1 }),
      exercises: [],
    },
  ]);
  const [activeDayId, setActiveDayId] = useState(1);

  const filteredExercises = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return exercises;

    return exercises.filter((ex) =>
      (ex?.name ?? "").toLowerCase().includes(q)
    );
  }, [searchTerm]);

  // --- LOGIC ---
  const addDay = () => {
    if (days.length >= 7) return;

    const newId = Date.now();
    const newDay = {
      id: newId,
      name: t("builder.day.default_name", { num: days.length + 1 }),
      exercises: [],
    };

    setDays((prev) => [...prev, newDay]);
    setActiveDayId(newId);
  };

  const addExerciseToActiveDay = (exercise) => {
    const base = Date.now();
    const newSet = { id: base, kg: 0, reps: 10, rest: 60 };

    const newEntry = {
      ...exercise,
      uniqueId: uid(),
      sets: [
        newSet,
        { ...newSet, id: base + 1 },
        { ...newSet, id: base + 2 },
      ],
    };

    setDays((prev) =>
      prev.map((day) => {
        if (day.id === activeDayId) {
          return { ...day, exercises: [...day.exercises, newEntry] };
        }
        return day;
      })
    );

    if (window.innerWidth < 1024) {
      setMobileView("builder");
    }
  };

  const updateExerciseSets = (dayId, exerciseUniqueId, newSets) => {
    setDays((prev) =>
      prev.map((day) => {
        if (day.id === dayId) {
          const updatedExercises = day.exercises.map((ex) =>
            ex.uniqueId === exerciseUniqueId ? { ...ex, sets: newSets } : ex
          );
          return { ...day, exercises: updatedExercises };
        }
        return day;
      })
    );
  };

  const removeExercise = (dayId, uniqueId) => {
    setDays((prev) =>
      prev.map((day) =>
        day.id === dayId
          ? {
              ...day,
              exercises: day.exercises.filter((ex) => ex.uniqueId !== uniqueId),
            }
          : day
      )
    );
  };

  const deleteDay = (dayId) => {
    if (days.length === 1) return alert(t("builder.alerts.min_day_required"));

    const newDays = days.filter((d) => d.id !== dayId);
    setDays(newDays);

    if (activeDayId === dayId) setActiveDayId(newDays[0].id);
  };

  const renameDay = (id, name) => {
    setDays((prev) => prev.map((d) => (d.id === id ? { ...d, name } : d)));
  };

  const handleSave = () => {
    if (!workoutName.trim()) {
      alert(t("builder.alerts.name_required"));
      return;
    }

    const now = new Date().toISOString();
    const routineId = Date.now();

    // ✅ CRITICAL FIX:
    // Dashboard çox vaxt `name` + `days` gözləyir.
    // Backward-compatible olsun deyə `title` + `schedule` də saxlayırıq.
    const newRoutine = {
      id: routineId,

      // ✅ Dashboard-friendly
      name: workoutName.trim(),
      days: days,

      // ✅ Backward-compatible (səndə başqa yerlər title/schedule istifadə edirsə)
      title: workoutName.trim(),
      schedule: days,

      isCustom: true,

      // (istəyə bağlı) çox komponent bunları da gözləyə bilər
      duration: 45,
      difficulty: "Custom",
      createdAt: now,
      updatedAt: now,

      image:
        "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1470&auto=format&fit=crop",

      meta: {
        level: "Custom",
        goal: "Hypertrophy",
        days: days.length,
        equipment: "Full Gym",
        author: t("builder.save_meta.author"),
        rating: 5.0,
      },
    };

    addRoutine(newRoutine);

    setTimeout(() => {
      navigate("/dashboard");
    }, 100);
  };

  return (
    <div className="relative min-h-screen pt-24 pb-20 px-4 font-sans overflow-hidden bg-gray-50 dark:bg-[#09090b] transition-colors duration-300">
      <div className="hidden dark:block pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-40 h-[500px] w-[500px] rounded-full bg-accent/10 blur-[100px]" />
        <div className="absolute top-20 right-0 h-[400px] w-[400px] rounded-full bg-purple-500/10 blur-[100px]" />
      </div>

      <div className="container relative z-10 mx-auto flex flex-col h-[calc(100vh-120px)]">
        {/* --- HEADER --- */}
        <div className="flex-shrink-0 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <Button
                variant="ghost"
                className="pl-0 hover:bg-transparent text-gray-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white mb-1 h-auto py-0"
                onClick={() => navigate("/dashboard")}
              >
                <ChevronLeft size={16} className="mr-1" />{" "}
                {t("builder.header.back")}
              </Button>
              <h1 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white leading-none">
                {t("builder.header.title_part1")}{" "}
                <span className="text-emerald-600 dark:text-accent">
                  {t("builder.header.title_part2")}
                </span>
              </h1>
            </div>

            <div className="w-full lg:w-auto flex flex-col sm:flex-row gap-3">
              <Input
                type="text"
                placeholder={t("builder.header.input_placeholder")}
                className={cx(
                  "h-12 text-lg font-bold w-full sm:w-80 transition-colors",
                  "bg-white border-gray-200 text-zinc-900 placeholder:text-gray-400 focus:ring-emerald-500",
                  "dark:bg-zinc-900 dark:border-zinc-800 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-accent"
                )}
                value={workoutName}
                onChange={(e) => setWorkoutName(e.target.value)}
              />

              <Button
                onClick={handleSave}
                className={cx(
                  "h-12 px-8 font-black uppercase tracking-widest transition-all active:scale-95 shadow-lg",
                  "bg-zinc-900 text-white hover:bg-zinc-800 shadow-zinc-900/10",
                  "dark:bg-accent dark:text-black dark:hover:bg-[#c9e82e] dark:shadow-[0_0_20px_rgba(212,244,88,0.25)]"
                )}
              >
                <Save size={18} className="mr-2" />
                {t("builder.header.save_btn")}
              </Button>
            </div>
          </div>

          {/* --- MOBILE TABS --- */}
          <div className="flex lg:hidden mt-6 p-1 rounded-xl bg-gray-200 dark:bg-zinc-800">
            <button
              onClick={() => setMobileView("builder")}
              className={cx(
                "flex-1 h-10 rounded-lg text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all",
                mobileView === "builder"
                  ? "bg-white text-zinc-900 shadow-sm dark:bg-accent dark:text-black"
                  : "text-gray-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              )}
            >
              <LayoutTemplate size={14} /> {t("builder.tabs.my_split")}
            </button>
            <button
              onClick={() => setMobileView("library")}
              className={cx(
                "flex-1 h-10 rounded-lg text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all",
                mobileView === "library"
                  ? "bg-white text-zinc-900 shadow-sm dark:bg-accent dark:text-black"
                  : "text-gray-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              )}
            >
              <List size={14} /> {t("builder.tabs.exercises")}
            </button>
          </div>
        </div>

        {/* --- MAIN CONTENT GRID --- */}
        <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
          {/* === LEFT: LIBRARY (Exercises) === */}
          <div
            className={cx(
              "lg:w-[35%] flex-col h-full overflow-hidden rounded-3xl transition-colors duration-300",
              "bg-white border border-gray-200 shadow-sm",
              "dark:bg-zinc-900 dark:border-zinc-800",
              mobileView === "library"
                ? "flex w-full absolute inset-0 z-20 top-[220px] bg-white dark:bg-zinc-950"
                : "hidden lg:flex"
            )}
          >
            <div className="p-4 border-b border-gray-100 dark:border-zinc-800 flex-shrink-0">
              <div className="relative group">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-500"
                  size={18}
                />
                <Input
                  type="text"
                  placeholder={t("builder.library.search_placeholder")}
                  className={cx(
                    "w-full h-11 pl-10 pr-4 text-sm rounded-xl transition-all",
                    "bg-gray-50 border-gray-200 text-zinc-900 focus:bg-white",
                    "dark:bg-zinc-950 dark:border-zinc-800 dark:text-white dark:focus:border-accent"
                  )}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-gray-500 dark:text-zinc-400 font-medium px-1">
                <span>{t("builder.library.available")}</span>
                <Badge
                  variant="outline"
                  className="border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400"
                >
                  {filteredExercises.length}
                </Badge>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {filteredExercises.map((ex) => (
                <DraggableExercise
                  key={ex.id}
                  exercise={ex}
                  onAdd={addExerciseToActiveDay}
                />
              ))}
              <div className="h-10"></div>
            </div>
          </div>

          {/* === RIGHT: BUILDER (Days) === */}
          <div
            className={cx(
              "lg:w-[65%] flex-col h-full",
              mobileView === "builder" ? "flex w-full" : "hidden lg:flex"
            )}
          >
            <div className="flex items-center justify-between mb-4 px-1 flex-shrink-0">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider">
                <Layers size={14} />
                {days.length} / 7 {t("builder.toolbar.days_suffix")}
              </div>

              <Button
                variant="ghost"
                onClick={addDay}
                disabled={days.length >= 7}
                className={cx(
                  "h-8 px-3 text-xs font-bold uppercase tracking-wider rounded-lg border transition-all",
                  "text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100",
                  "dark:text-accent dark:border-accent/20 dark:bg-accent/10 dark:hover:bg-accent/20"
                )}
              >
                <Plus size={14} className="mr-1" />{" "}
                {t("builder.toolbar.add_day_btn")}
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 pb-20 space-y-6">
              {days.map((day) => (
                <DayContainer
                  key={day.id}
                  day={day}
                  isActive={activeDayId === day.id}
                  onClick={setActiveDayId}
                  onDropExercise={(dayId, ex) => {
                    setActiveDayId(dayId);
                    addExerciseToActiveDay(ex);
                  }}
                  onRemoveExercise={removeExercise}
                  onUpdateSets={updateExerciseSets}
                  onRenameDay={renameDay}
                  onDeleteDay={deleteDay}
                />
              ))}

              <button
                onClick={addDay}
                className={cx(
                  "w-full py-8 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-3 transition-all group",
                  "border-gray-200 text-gray-400 hover:border-emerald-500 hover:bg-emerald-50/50 hover:text-emerald-600",
                  "dark:border-zinc-800 dark:text-zinc-500 dark:hover:border-accent dark:hover:bg-accent/5 dark:hover:text-accent"
                )}
              >
                <div className="h-12 w-12 rounded-full flex items-center justify-center border-2 border-current opacity-50 group-hover:opacity-100 transition-opacity">
                  <Plus size={24} />
                </div>
                <span className="text-xs font-black uppercase tracking-widest">
                  {t("builder.footer.add_day_full")}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoutineBuilder;
import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Layers,
  LineChart,
  ShoppingBag,
  Utensils,
  ChevronRight,
  ChevronLeft,
  Database,
  UserRound,
  Dumbbell,
} from "lucide-react";

// ✅ LOCAL IMAGES (shared/assets/images)
import storeImg from "@/shared/assets/images/store.jpg";
import routineBuilderImg from "@/shared/assets/images/routine-builder.jpg";
import readyRoutinesImg from "@/shared/assets/images/ready-routines.jpg";
import exercisesDbImg from "@/shared/assets/images/exercises-db.jpg";
import progressTrackerImg from "@/shared/assets/images/progress-tracker.jpg";
import dietNutritionImg from "@/shared/assets/images/diet-nutrition.jpg";
import userProfileImg from "@/shared/assets/images/user-profile.jpg";

const cn = (...c) => c.filter(Boolean).join(" ");

// --- REUSABLE ANIMATED TITLE COMPONENT ---
const AnimatedTitle = ({ children, className }) => {
  return (
    <motion.h2
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-100px" }}
      variants={{
        hidden: { 
          opacity: 0, 
          y: 20, 
          filter: 'blur(10px)', 
          scale: 0.95 
        },
        visible: { 
          opacity: 1, 
          y: 0, 
          filter: 'blur(0px)', 
          scale: 1,
          transition: { 
            duration: 0.8, 
            ease: [0.16, 1, 0.3, 1] 
          } 
        }
      }}
      className={className}
    >
      {children}
    </motion.h2>
  );
};

const features = [
  {
    id: 1,
    category: "Routine Builder",
    title: "Build routines with military-level structure.",
    desc: "Split, exercise logic, weekly flow — everything aligned for results.",
    icon: Layers,
    accent: "emerald",
    image: routineBuilderImg,
    stat: "Smart Builder",
  },
  {
    id: 2,
    category: "Ready Routines",
    title: "Ready plans that actually work.",
    desc: "Strength, hypertrophy, cut, recomposition — pick and start instantly.",
    icon: Dumbbell,
    accent: "cyan",
    image: readyRoutinesImg,
    stat: "Instant Start",
  },
  {
    id: 3,
    category: "Exercises Database",
    title: "Clean library. Fast decisions.",
    desc: "Muscle group + equipment filters → find the right move in seconds.",
    icon: Database,
    accent: "teal",
    image: exercisesDbImg,
    stat: "500+ Exercises",
  },
  {
    id: 4,
    category: "Progress Tracker",
    title: "Precision analytics that keeps users consistent.",
    desc: "PRs, weekly trends, volume load — progress becomes addictive (good way).",
    icon: LineChart,
    accent: "lime",
    image: progressTrackerImg,
    stat: "Live Metrics",
  },
  {
    id: 5,
    category: "Diet & Nutrition",
    title: "Fuel the machine. Macro-ready nutrition.",
    desc: "Macros + meal planning to fit your goal — not generic advice.",
    icon: Utensils,
    accent: "green",
    image: dietNutritionImg,
    stat: "Macro Sync",
  },
  {
    id: 6,
    category: "APEX Store",
    title: "Gear up with premium performance products.",
    desc: "Supplements, recovery tools, equipment — clean & curated selection.",
    icon: ShoppingBag,
    accent: "emerald",
    image: storeImg,
    stat: "Premium Store",
  },
  {
    id: 7,
    category: "User Profile",
    title: "Profile that personalizes the entire experience.",
    desc: "Your goals, history, achievements — everything adapts to you.",
    icon: UserRound,
    accent: "cyan",
    image: userProfileImg,
    stat: "Personalized",
  },
];

const ACCENT = {
  emerald: {
    dot: "bg-emerald-400",
    glow: "from-emerald-500/25",
    iconBg: "bg-emerald-500/15",
    icon: "text-emerald-300",
  },
  cyan: {
    dot: "bg-cyan-400",
    glow: "from-cyan-500/25",
    iconBg: "bg-cyan-500/15",
    icon: "text-cyan-300",
  },
  teal: {
    dot: "bg-teal-400",
    glow: "from-teal-500/25",
    iconBg: "bg-teal-500/15",
    icon: "text-teal-300",
  },
  lime: {
    dot: "bg-lime-400",
    glow: "from-lime-500/25",
    iconBg: "bg-lime-500/15",
    icon: "text-lime-300",
  },
  green: {
    dot: "bg-green-400",
    glow: "from-green-500/25",
    iconBg: "bg-green-500/15",
    icon: "text-green-300",
  },
};

const swipePower = (offset, velocity) => Math.abs(offset) * velocity;

const Features = () => {
  const shouldReduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState(1);

  const lockRef = useRef(false);
  const wheelAreaRef = useRef(null);

  const current = features[active];
  const theme = ACCENT[current.accent] ?? ACCENT.emerald;

  const handleNext = () => {
    if (lockRef.current) return;
    lockRef.current = true;

    setDirection(1);
    setActive((prev) => (prev + 1) % features.length);

    setTimeout(() => (lockRef.current = false), shouldReduceMotion ? 120 : 520);
  };

  const handlePrev = () => {
    if (lockRef.current) return;
    lockRef.current = true;

    setDirection(-1);
    setActive((prev) => (prev - 1 + features.length) % features.length);

    setTimeout(() => (lockRef.current = false), shouldReduceMotion ? 120 : 520);
  };

  // ✅ wheel only inside carousel + allow normal scroll at edges
  useEffect(() => {
    const el = wheelAreaRef.current;
    if (!el) return;

    let acc = 0;

    const onWheel = (e) => {
      if (window.innerWidth < 1024) return;

      const dir = e.deltaY > 0 ? 1 : -1;
      const atStart = active === 0;
      const atEnd = active === features.length - 1;

      if ((dir === -1 && atStart) || (dir === 1 && atEnd)) return;

      e.preventDefault();
      acc += e.deltaY;

      if (Math.abs(acc) < 60) return;
      acc = 0;

      dir === 1 ? handleNext() : handlePrev();
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, shouldReduceMotion]);

  const variants = {
    enter: (dir) => ({
      opacity: 0,
      x: dir > 0 ? 60 : -60,
      scale: 0.98,
      rotateY: dir > 0 ? 18 : -18,
    }),
    center: {
      opacity: 1,
      x: 0,
      scale: 1,
      rotateY: 0,
    },
    exit: (dir) => ({
      opacity: 0,
      x: dir > 0 ? -60 : 60,
      scale: 0.98,
      rotateY: dir > 0 ? -18 : 18,
    }),
  };

  const next1 = useMemo(() => (active + 1) % features.length, [active]);
  const next2 = useMemo(() => (active + 2) % features.length, [active]);

  // ✅ liquid glass base
  const glassCard =
    "border border-black/10 dark:border-white/10 " +
    "bg-white/55 dark:bg-black/20 " +
    "backdrop-blur-2xl saturate-150 " +
    "shadow-[0_12px_40px_rgba(0,0,0,0.10)] dark:shadow-[0_18px_60px_rgba(0,0,0,0.55)] " +
    "ring-1 ring-black/5 dark:ring-white/5";

  return (
    // ✅ NO background on section
    <section className="relative w-full py-24 overflow-hidden">
      <div className="container px-4 mx-auto relative z-10">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
          <div>
            {/* Animasiyalı Kiçik Başlıq */}
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="inline-flex items-center gap-3 mb-4"
            >
              <div className="h-px w-10 bg-accent" />
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">
                Core Modules
              </span>
            </motion.div>

            {/* Animasiyalı Əsas Title - AGGRESSIVE SPORT STYLE */}
            <AnimatedTitle className="text-5xl md:text-7xl font-black italic tracking-tighter uppercase leading-[0.9]">
              {/* WHY: Mobile=Solid, Desktop=Outline */}
              <span className="text-foreground md:text-transparent md:[-webkit-text-stroke:2px_#09090b] dark:md:[-webkit-text-stroke:2px_white] mr-2">
                WHY
              </span>{" "}
              {/* APEX: Gradient */}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-emerald-400">
                APEX
              </span>
            </AnimatedTitle>

            {/* Animasiyalı Açıqlama */}
            <motion.p 
                initial={{ opacity: 0, filter: 'blur(5px)' }}
                whileInView={{ opacity: 1, filter: 'blur(0px)' }}
                viewport={{ once: true }}
                transition={{ delay: 0.3, duration: 0.8 }}
                className="mt-4 text-base md:text-lg text-muted-foreground max-w-xl leading-relaxed"
            >
              APEX sadəcə tətbiq deyil — routine builder, hazır planlar, exercise
              database, progress tracker, nutrition və store hamısı birlikdə işləyən{" "}
              <span className="text-foreground">nəticə sistemi</span>.
            </motion.p>
          </div>

          {/* Controls */}
          <div className="flex gap-2">
            <button
              onClick={handlePrev}
              className="w-12 h-12 rounded-full border border-border bg-card/60 dark:bg-white/5 backdrop-blur flex items-center justify-center hover:bg-muted/70 transition-colors"
              aria-label="Previous"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={handleNext}
              className="w-12 h-12 rounded-full border border-border bg-card/60 dark:bg-white/5 backdrop-blur flex items-center justify-center hover:bg-accent hover:text-black hover:border-accent transition-all"
              aria-label="Next"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* GRID */}
        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* LEFT TEXT */}
          <div className="relative min-h-[320px]">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={current.id}
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  duration: shouldReduceMotion ? 0.15 : 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="absolute inset-0 flex flex-col justify-center"
              >
                <div
                  className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center mb-6 border border-border shadow-sm",
                    "bg-card/70 backdrop-blur",
                    theme.iconBg
                  )}
                >
                  {React.createElement(current.icon, {
                    size: 24,
                    className: theme.icon,
                  })}
                </div>

                <div className="inline-flex items-center gap-2 mb-4">
                  <span className={cn("w-2 h-2 rounded-full", theme.dot)} />
                  <span className="text-xs font-bold uppercase tracking-[0.22em] text-muted-foreground">
                    {current.category}
                  </span>
                </div>

                <h3 className="text-3xl md:text-5xl font-black tracking-tight text-foreground mb-4">
                  {current.title}
                </h3>

                <p className="text-lg text-muted-foreground leading-relaxed max-w-md">
                  {current.desc}
                </p>

                <div className="mt-8 pt-6 border-t border-border flex items-center gap-4">
                  <span className="text-xs font-bold uppercase text-muted-foreground tracking-wider">
                    Key Metric:
                  </span>
                  <span className="text-xl font-mono font-bold text-foreground">
                    {current.stat}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* RIGHT CAROUSEL */}
          <div
            className="relative h-[420px] md:h-[560px] w-full lg:-mt-10"
            style={{ perspective: 1200 }}
          >
            {/* wheel capture only here */}
            <div ref={wheelAreaRef} className="absolute inset-0">
              {/* Preview stack */}
              <div className="absolute right-0 top-6 hidden lg:block w-[42%] pointer-events-none">
                {[features[next2], features[next1]].map((f, i) => {
                  const th = ACCENT[f.accent] ?? ACCENT.emerald;
                  return (
                    <div
                      key={f.id}
                      className={cn(
                        "absolute right-0 w-full rounded-[28px] overflow-hidden",
                        glassCard
                      )}
                      style={{
                        top: i === 0 ? 120 : 46,
                        transform: `translateX(${i === 0 ? 94 : 56}px) scale(${
                          i === 0 ? 0.86 : 0.92
                        })`,
                        opacity: i === 0 ? 0.48 : 0.78,
                      }}
                    >
                      <div
                        className={cn(
                          "absolute inset-0 bg-gradient-to-br",
                          th.glow,
                          "to-transparent"
                        )}
                      />
                      <div className="relative p-5">
                        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 dark:bg-black/30 backdrop-blur px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-foreground/80 dark:text-white/80">
                          <span className={cn("h-2 w-2 rounded-full", th.dot)} />
                          {f.category}
                        </div>
                        <div className="mt-3 text-sm font-semibold text-foreground dark:text-white">
                          {f.title}
                        </div>
                        <div className="mt-2 text-xs text-muted-foreground dark:text-white/60 line-clamp-2">
                          {f.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Main card */}
              <div className="absolute inset-0 lg:pr-[44%]">
                <AnimatePresence mode="wait" custom={direction}>
                  <motion.div
                    key={current.id}
                    custom={direction}
                    variants={variants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{
                      duration: shouldReduceMotion ? 0.15 : 0.5,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={cn(
                      "relative w-full h-full rounded-[2rem] overflow-hidden",
                      glassCard
                    )}
                    style={{
                      transformStyle: "preserve-3d",
                      backfaceVisibility: "hidden",
                    }}
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.12}
                    onDragEnd={(_, info) => {
                      const swipe = swipePower(info.offset.x, info.velocity.x);
                      if (swipe > 7000) handlePrev();
                      else if (swipe < -7000) handleNext();
                    }}
                  >
                    <img
                      src={current.image}
                      alt={current.title}
                      className="w-full h-full object-cover"
                    />

                    {/* keep overlay for readability */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div
                      className={cn(
                        "absolute inset-0 bg-gradient-to-br",
                        theme.glow,
                        "to-transparent"
                      )}
                    />

                    {/* Badge glass */}
                    <div className="absolute top-6 left-6 px-4 py-2 rounded-full border border-border bg-white/55 text-foreground dark:bg-black/45 dark:text-white backdrop-blur-md flex items-center gap-2">
                      <div className={cn("w-2 h-2 rounded-full", theme.dot)} />
                      <span className="text-xs font-bold uppercase tracking-widest">
                        {current.category}
                      </span>
                    </div>

                    {/* bottom info */}
                    <div className="absolute bottom-6 left-6 right-6">
                      <div className="flex items-end justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-white text-xl md:text-2xl font-black tracking-tight">
                            {current.title}
                          </div>
                          <div className="mt-2 text-white/70 text-sm leading-relaxed line-clamp-2">
                            {current.desc}
                          </div>
                        </div>

                        <div className="shrink-0 rounded-2xl border border-white/10 bg-black/35 backdrop-blur px-4 py-3">
                          <div className="text-[10px] uppercase tracking-[0.25em] text-white/60 font-bold">
                            Metric
                          </div>
                          <div className="mt-1 text-white font-mono font-bold">
                            {current.stat}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <motion.div
                          className="h-full rounded-full bg-accent"
                          initial={false}
                          animate={{
                            width: `${((active + 1) / features.length) * 100}%`,
                          }}
                          transition={{
                            duration: shouldReduceMotion ? 0.12 : 0.5,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        />
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>

                <div className="absolute -z-10 top-6 right-8 w-full h-full rounded-[2rem] bg-black/5 dark:bg-white/5 rotate-[2.5deg] opacity-50" />
              </div>
            </div>
          </div>
        </div>

        {/* Dots */}
        <div className="flex justify-center mt-12 gap-3">
          {features.map((_, idx) => (
            <button
              key={idx}
              onClick={() => {
                setDirection(idx > active ? 1 : -1);
                setActive(idx);
              }}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                active === idx
                  ? "w-10 bg-accent"
                  : "w-2 bg-zinc-300 dark:bg-white/20"
              )}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
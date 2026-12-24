"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
} from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ForceOscilloscope } from "@/features/home/ui/force-oscilloscope";
import {
  KINETIC_MODES,
  type KineticMode,
} from "@/features/home/ui/kinetic-field-math";
import {
  computeVernierNeedleRatio,
  VernierScale,
} from "@/features/home/ui/vernier-scale";
import type { Locale } from "@/i18n/locales";
import { cn } from "@/lib/utils";
import { VISUAL_ASSETS } from "@/lib/visual-assets";

const DynamicKineticFieldCanvas = dynamic(
  () =>
    import("@/features/home/ui/kinetic-field-canvas").then(
      (mod) => mod.KineticFieldCanvas,
    ),
  { ssr: false },
);

const DEFAULT_SPOTLIGHT_X_RATIO = 0.7;
const DEFAULT_SPOTLIGHT_Y_RATIO = 0.42;
const RETICLE_HALF_SIZE_PX = 22;
const VERNIER_DETENT_RELEASE_PX = 4;
const VERNIER_SETTLE_EPSILON = 0.0004;

export type HeroModeCopy = Readonly<{
  label: string;
  description: string;
}>;

export type HeroApertureLabels = Readonly<{
  headlineLine1: string;
  headlineLine2: string;
  modeGroupLabel: string;
  modes: Readonly<Record<KineticMode, HeroModeCopy>>;
  exploreExercises: string;
  scrollCue: string;
  heroAlt: string;
  backdropAlt: string;
}>;

type HeroStageStyle = CSSProperties & {
  "--hx": string;
  "--hy": string;
};

const INITIAL_STAGE_STYLE: HeroStageStyle = {
  "--hx": `${DEFAULT_SPOTLIGHT_X_RATIO * 100}%`,
  "--hy": `${DEFAULT_SPOTLIGHT_Y_RATIO * 100}%`,
};

const SPOTLIGHT_MASK_STYLE: CSSProperties = {
  maskImage:
    "radial-gradient(circle 280px at var(--hx, 70%) var(--hy, 42%), rgba(0, 0, 0, 0.94) 0%, rgba(0, 0, 0, 0.42) 46%, transparent 78%)",
  WebkitMaskImage:
    "radial-gradient(circle 280px at var(--hx, 70%) var(--hy, 42%), rgba(0, 0, 0, 0.94) 0%, rgba(0, 0, 0, 0.42) 46%, transparent 78%)",
};

function formatOpticalCoordinate(ratio: number): string {
  const scaled = Math.round(Math.min(1, Math.max(0, ratio)) * 1000);
  return String(scaled).padStart(4, "0");
}

function renderTerminalHeadlineLine(text: string): ReactNode {
  if (text.endsWith(".")) {
    return (
      <>
        {text.slice(0, -1)}
        <span className="text-primary">.</span>
      </>
    );
  }
  return text;
}

/**
 * Interactive "Kinetic Aperture" Hero Stage (Nike Lab chiaroscuro x Porsche Design instrument geometry).
 * Drives the radial optical spotlight mask, desktop reticle, Vernier needle, and telemetry coordinate readout
 * in a single zero-re-render requestAnimationFrame loop alongside the mode-synced ForceOscilloscope.
 */
export function HeroApertureStage({
  locale,
  labels,
  children,
}: {
  locale: Locale;
  labels: HeroApertureLabels;
  children: ReactNode;
}) {
  const [activeMode, setActiveMode] = useState<KineticMode>("strength");
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const coordRef = useRef<HTMLSpanElement | null>(null);
  const vernierNeedleRef = useRef<HTMLDivElement | null>(null);
  const activeModeRef = useRef<KineticMode>(activeMode);
  const onModeChangeRef = useRef<((mode: KineticMode) => void) | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const finePointerQuery = window.matchMedia("(pointer: fine)");

    const applyVernierRatio = (ratio: number) => {
      if (vernierNeedleRef.current) {
        vernierNeedleRef.current.style.transform = `translate3d(${(ratio * 100).toFixed(3)}%, 0, 0)`;
      }
    };

    const resetStaticAperture = () => {
      section.style.setProperty("--hx", `${DEFAULT_SPOTLIGHT_X_RATIO * 100}%`);
      section.style.setProperty("--hy", `${DEFAULT_SPOTLIGHT_Y_RATIO * 100}%`);
      if (reticleRef.current) {
        reticleRef.current.style.opacity = "0";
      }
      if (coordRef.current) {
        coordRef.current.textContent = `X ${formatOpticalCoordinate(DEFAULT_SPOTLIGHT_X_RATIO)} · Y ${formatOpticalCoordinate(DEFAULT_SPOTLIGHT_Y_RATIO)}`;
      }
      applyVernierRatio(
        computeVernierNeedleRatio(activeModeRef.current, 0, false),
      );
    };

    if (reducedMotionQuery.matches || !finePointerQuery.matches) {
      resetStaticAperture();
      return;
    }

    let rafId: number | null = null;
    let rect = section.getBoundingClientRect();
    let currentX = rect.width * DEFAULT_SPOTLIGHT_X_RATIO;
    let currentY = rect.height * DEFAULT_SPOTLIGHT_Y_RATIO;
    let targetX = currentX;
    let targetY = currentY;
    let reticleX = currentX;
    let reticleY = currentY;
    let pointerActive = false;
    let vernierRatio = computeVernierNeedleRatio(
      activeModeRef.current,
      DEFAULT_SPOTLIGHT_X_RATIO,
      false,
    );
    let vernierTracksPointer = false;
    let lastPointerClientX: number | null = null;
    let modeSwitchAnchorX: number | null = null;

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = () => {
      rafId = null;
      const width = Math.max(rect.width, 1);
      const height = Math.max(rect.height, 1);

      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      reticleX += (targetX - reticleX) * 0.19;
      reticleY += (targetY - reticleY) * 0.19;

      const ratioX = Math.min(1, Math.max(0, currentX / width));
      const ratioY = Math.min(1, Math.max(0, currentY / height));

      section.style.setProperty("--hx", `${(ratioX * 100).toFixed(2)}%`);
      section.style.setProperty("--hy", `${(ratioY * 100).toFixed(2)}%`);

      if (reticleRef.current) {
        reticleRef.current.style.transform = `translate3d(${(reticleX - RETICLE_HALF_SIZE_PX).toFixed(1)}px, ${(reticleY - RETICLE_HALF_SIZE_PX).toFixed(1)}px, 0)`;
      }

      if (coordRef.current) {
        coordRef.current.textContent = `X ${formatOpticalCoordinate(ratioX)} · Y ${formatOpticalCoordinate(ratioY)}`;
      }

      const targetPointerRatioX = Math.min(1, Math.max(0, targetX / width));
      const targetVernierRatio = computeVernierNeedleRatio(
        activeModeRef.current,
        targetPointerRatioX,
        vernierTracksPointer,
      );
      vernierRatio += (targetVernierRatio - vernierRatio) * 0.16;
      const vernierDelta = Math.abs(targetVernierRatio - vernierRatio);
      if (vernierDelta <= VERNIER_SETTLE_EPSILON) {
        vernierRatio = targetVernierRatio;
      }
      applyVernierRatio(vernierRatio);

      const spotlightDelta = Math.hypot(targetX - currentX, targetY - currentY);
      const reticleDelta = Math.hypot(targetX - reticleX, targetY - reticleY);
      if (
        spotlightDelta > 0.25 ||
        reticleDelta > 0.25 ||
        vernierDelta > VERNIER_SETTLE_EPSILON
      ) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const scheduleTick = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const refreshBounds = () => {
      rect = section.getBoundingClientRect();
      if (!pointerActive) {
        targetX = rect.width * DEFAULT_SPOTLIGHT_X_RATIO;
        targetY = rect.height * DEFAULT_SPOTLIGHT_Y_RATIO;
        currentX = targetX;
        currentY = targetY;
        reticleX = targetX;
        reticleY = targetY;
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (
        event.pointerType !== "mouse" ||
        reducedMotionQuery.matches ||
        !finePointerQuery.matches
      ) {
        return;
      }
      rect = section.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const localX = Math.min(
        rect.width,
        Math.max(0, event.clientX - rect.left),
      );
      const localY = Math.min(
        rect.height,
        Math.max(0, event.clientY - rect.top),
      );

      if (!pointerActive) {
        reticleX = localX;
        reticleY = localY;
        pointerActive = true;
      }

      lastPointerClientX = event.clientX;
      if (modeSwitchAnchorX !== null) {
        if (
          Math.abs(event.clientX - modeSwitchAnchorX) >=
          VERNIER_DETENT_RELEASE_PX
        ) {
          modeSwitchAnchorX = null;
          vernierTracksPointer = true;
        }
      } else {
        vernierTracksPointer = true;
      }

      targetX = localX;
      targetY = localY;

      if (reticleRef.current) {
        reticleRef.current.style.opacity = "1";
      }
      scheduleTick();
    };

    const handlePointerLeave = () => {
      pointerActive = false;
      vernierTracksPointer = false;
      modeSwitchAnchorX = null;
      lastPointerClientX = null;
      rect = section.getBoundingClientRect();
      targetX = rect.width * DEFAULT_SPOTLIGHT_X_RATIO;
      targetY = rect.height * DEFAULT_SPOTLIGHT_Y_RATIO;
      if (reticleRef.current) {
        reticleRef.current.style.opacity = "0";
      }
      scheduleTick();
    };

    const handlePreferenceChange = () => {
      if (reducedMotionQuery.matches || !finePointerQuery.matches) {
        stopLoop();
        pointerActive = false;
        vernierTracksPointer = false;
        modeSwitchAnchorX = null;
        lastPointerClientX = null;
        vernierRatio = computeVernierNeedleRatio(
          activeModeRef.current,
          0,
          false,
        );
        resetStaticAperture();
      }
    };

    onModeChangeRef.current = (nextMode: KineticMode) => {
      activeModeRef.current = nextMode;
      vernierTracksPointer = false;
      modeSwitchAnchorX = lastPointerClientX;
      const nextDetent = computeVernierNeedleRatio(nextMode, 0, false);
      if (reducedMotionQuery.matches || !finePointerQuery.matches) {
        stopLoop();
        vernierRatio = nextDetent;
        applyVernierRatio(nextDetent);
        return;
      }
      if (Math.abs(nextDetent - vernierRatio) <= VERNIER_SETTLE_EPSILON) {
        vernierRatio = nextDetent;
        applyVernierRatio(nextDetent);
        return;
      }
      scheduleTick();
    };

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => refreshBounds())
        : null;

    resizeObserver?.observe(section);
    section.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    section.addEventListener("pointerleave", handlePointerLeave, {
      passive: true,
    });
    window.addEventListener("resize", refreshBounds, { passive: true });
    reducedMotionQuery.addEventListener("change", handlePreferenceChange);
    finePointerQuery.addEventListener("change", handlePreferenceChange);

    return () => {
      onModeChangeRef.current = null;
      stopLoop();
      resizeObserver?.disconnect();
      section.removeEventListener("pointermove", handlePointerMove);
      section.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("resize", refreshBounds);
      reducedMotionQuery.removeEventListener("change", handlePreferenceChange);
      finePointerQuery.removeEventListener("change", handlePreferenceChange);
    };
  }, []);

  useEffect(() => {
    activeModeRef.current = activeMode;
    if (onModeChangeRef.current) {
      onModeChangeRef.current(activeMode);
      return;
    }
    if (vernierNeedleRef.current) {
      const detentRatio = computeVernierNeedleRatio(activeMode, 0, false);
      vernierNeedleRef.current.style.transform = `translate3d(${(detentRatio * 100).toFixed(3)}%, 0, 0)`;
    }
  }, [activeMode]);

  const heroPhoto = VISUAL_ASSETS.heroEditorial;
  const fallbackBackdrop = VISUAL_ASSETS.studioBackdrop;
  const activeModeIndex = `0${KINETIC_MODES.indexOf(activeMode) + 1}`;
  const activeModeCopy = labels.modes[activeMode];

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        data-slot="spatial-hero"
        data-hero-mode={activeMode}
        style={INITIAL_STAGE_STYLE}
        className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-x-clip bg-background"
      >
        {/* Layer 0: Chiaroscuro studio photography + 60fps cursor Optical Spotlight Reveal */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <Image
            src={fallbackBackdrop.src}
            alt={labels.backdropAlt}
            fill
            sizes="100vw"
            aria-hidden="true"
            className="object-cover opacity-0 motion-reduce:opacity-25"
          />

          {/* Ambient deeply veiled obsidian layer */}
          <Image
            src={heroPhoto.src}
            alt={labels.heroAlt}
            fill
            preload
            sizes="100vw"
            className="object-cover object-[66%_26%] opacity-[0.19] brightness-[0.86] contrast-[1.08] sm:object-[72%_40%] lg:object-[76%_44%]"
          />

          {/* High-contrast crisp chiaroscuro beam revealed strictly inside the optical aperture */}
          <div
            aria-hidden="true"
            data-slot="optical-spotlight-reveal"
            style={SPOTLIGHT_MASK_STYLE}
            className="pointer-events-none absolute inset-0"
          >
            <Image
              src={heroPhoto.src}
              alt=""
              fill
              sizes="100vw"
              aria-hidden="true"
              className="object-cover object-[66%_26%] brightness-[1.05] contrast-[1.14] sm:object-[72%_40%] lg:object-[76%_44%]"
            />
          </div>

          {/* Disciplined obsidian perimeter vignettes for navbar refraction and editorial legibility */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#090A0C]/78 via-[#090A0C]/30 via-45% to-[#090A0C]/18"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/28 via-28% to-[#090A0C]/55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#090A0C]/85 via-[#090A0C]/35 to-transparent"
          />
        </div>

        {/* Layer 1: Upgraded 3D Magnetic Relief WebGL Canvas with Live Mode Morphing */}
        <DynamicKineticFieldCanvas
          mode={activeMode}
          accentIntensity={0.9}
          className="opacity-70 mix-blend-screen"
        />

        {/* Layer 2: Restrained Porsche Design Optical Reticle (desktop fine-pointer only) */}
        <div
          ref={reticleRef}
          aria-hidden="true"
          data-slot="optical-reticle"
          className="pointer-events-none absolute top-0 left-0 z-20 hidden size-11 opacity-0 transition-opacity duration-200 will-change-transform md:block motion-reduce:hidden"
        >
          <span className="absolute inset-0 rounded-full border border-[#F3F4EF]/22" />
          <span className="absolute top-0 left-1/2 h-1.5 w-px -translate-x-1/2 bg-[#F3F4EF]/30" />
          <span className="absolute bottom-0 left-1/2 h-1.5 w-px -translate-x-1/2 bg-[#F3F4EF]/30" />
          <span className="absolute top-1/2 left-0 h-px w-1.5 -translate-y-1/2 bg-[#F3F4EF]/30" />
          <span className="absolute top-1/2 right-0 h-px w-1.5 -translate-y-1/2 bg-[#F3F4EF]/30" />
          <span className="absolute top-1/2 left-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" />
        </div>

        {/* Center Architectural Frame: Top Telemetry Strip + Full-Span Inline-Cinema Typography */}
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-5 pt-28 pb-8 sm:px-8 sm:pt-32 sm:pb-10 lg:pt-36 lg:pb-12">
          {/* Top Perimeter Telemetry Strip */}
          <div className="flex items-center justify-between gap-5 border-b border-border/70 pb-4">
            <VernierScale
              activeMode={activeMode}
              needleRef={vernierNeedleRef}
            />

            <div
              aria-hidden="true"
              data-slot="vernier-perimeter-bridge"
              className="hidden h-px flex-1 bg-[linear-gradient(90deg,rgba(243,244,239,0.08)_0%,rgba(243,244,239,0.03)_42%,transparent_72%,rgba(243,244,239,0.06)_100%)] md:block"
            />

            <div
              aria-hidden="true"
              className="hidden shrink-0 items-center gap-4 font-mono text-[11px] tracking-[0.16em] text-muted-foreground tabular-nums md:flex"
            >
              <span ref={coordRef} data-slot="hero-optical-coords">
                X {formatOpticalCoordinate(DEFAULT_SPOTLIGHT_X_RATIO)} · Y{" "}
                {formatOpticalCoordinate(DEFAULT_SPOTLIGHT_Y_RATIO)}
              </span>
              <span className="h-3 w-px bg-border-strong/60" />
              <span className="text-foreground/85">{activeModeIndex} / 03</span>
            </div>
          </div>

          {/* Monumental Full-Span 2-Line Editorial Headline + Live Force Oscilloscope Capsule */}
          <div className="my-auto py-8 sm:py-10 lg:py-12">
            <h1
              data-slot="hero-headline"
              className="w-full font-display text-[clamp(2.75rem,7.6vw,7rem)] leading-[0.94] font-bold tracking-[-0.045em] text-foreground"
            >
              <span className="flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-[0.26em] sm:gap-y-2">
                <span>{labels.headlineLine1}</span>
                <ForceOscilloscope mode={activeMode} />
              </span>{" "}
              <span className="mt-2 block sm:mt-1.5">
                {renderTerminalHeadlineLine(labels.headlineLine2)}
              </span>
            </h1>

            {/* Dynamic Mode Readout Subline */}
            <div className="mt-7 max-w-2xl sm:mt-9">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={activeMode}
                  data-slot="hero-subhead"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -4 }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: 0.22, ease: [0.32, 0.72, 0, 1] }
                  }
                  className="text-base leading-relaxed text-foreground/84 sm:text-lg"
                >
                  {activeModeCopy.description}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Bottom Architectural Command Dock (3-Zone Porsche Design Instrument Bar) */}
        <div
          data-slot="hero-command-dock"
          className="relative z-10 w-full border-t border-border bg-background/90"
        >
          <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-4 px-5 pt-4 pb-24 sm:px-8 md:py-5 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:gap-8">
            {/* Zone 1 (Left): Live WebGL Mode Switcher */}
            <div
              role="group"
              aria-label={labels.modeGroupLabel}
              data-slot="hero-mode-switcher"
              className="flex flex-wrap items-center gap-1 sm:gap-2"
            >
              {KINETIC_MODES.map((modeKey, index) => {
                const isActive = activeMode === modeKey;
                const indexLabel = `0${index + 1}`;
                return (
                  <button
                    key={modeKey}
                    type="button"
                    aria-pressed={isActive}
                    data-mode-button={modeKey}
                    onClick={() => setActiveMode(modeKey)}
                    className={cn(
                      "relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 py-2 font-mono text-xs tracking-[0.14em] uppercase transition-[color,background-color,transform] duration-(--motion-fast) active:scale-[0.98]",
                      isActive
                        ? "bg-surface/90 text-foreground"
                        : "text-foreground/72 hover:bg-surface/55 hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "tabular-nums transition-colors duration-(--motion-fast)",
                        isActive ? "text-primary" : "text-muted-foreground",
                      )}
                    >
                      {indexLabel}
                    </span>
                    <span className="font-medium whitespace-nowrap">
                      {labels.modes[modeKey].label}
                    </span>
                    {isActive && (
                      <motion.span
                        layoutId="hero-mode-indicator"
                        aria-hidden="true"
                        data-slot="hero-mode-indicator"
                        className="pointer-events-none absolute inset-x-3 bottom-0 h-[2px] bg-primary"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 420, damping: 36 }
                        }
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Zone 2 (Center): Quiet Precision Catalog Shortcut + Scroll Cue */}
            <div className="flex items-center justify-between gap-4 border-t border-border/60 pt-3 lg:justify-end lg:border-t-0 lg:border-l lg:border-border/70 lg:pt-0 lg:pl-7">
              <a
                href={`/${locale}/exercises`}
                data-full-document-link="true"
                className="group inline-flex min-h-11 items-center gap-1.5 font-mono text-xs font-medium tracking-[0.14em] text-foreground/80 uppercase whitespace-nowrap transition-colors duration-(--motion-fast) hover:text-foreground"
              >
                <span>{labels.exploreExercises}</span>
                <ArrowUpRight
                  className="size-3.5 text-primary transition-transform duration-(--motion-standard) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </a>

              <span
                aria-hidden="true"
                className="hidden h-4 w-px bg-border-strong/50 lg:block"
              />

              <a
                href="#cockpit-stage"
                aria-label={labels.scrollCue}
                title={labels.scrollCue}
                className="group inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border text-muted-foreground transition-[border-color,color,transform] duration-(--motion-fast) hover:border-border-strong hover:text-foreground active:scale-[0.96]"
              >
                <ArrowDown
                  className="size-4 text-primary transition-transform duration-(--motion-standard) group-hover:translate-y-0.5 motion-reduce:transform-none"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </a>
            </div>

            {/* Zone 3 (Right): Single Signature Kinetic Ignition CTA */}
            <div className="flex items-center lg:justify-end">{children}</div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}

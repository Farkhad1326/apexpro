"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  DesktopLeaderOverlay,
  MobileZonePills,
  MuscleMicroInspector,
  type AnatomyCalloutsCopy,
} from "@/features/home/sections/training-architecture/anatomy-callouts";
import { AnatomyWebGLCanvas } from "@/features/home/sections/training-architecture/anatomy-webgl-canvas";
import {
  adjustZoneSets,
  computeZoneLoadVector,
  cycleZoneExerciseOffset,
  DEFAULT_TRAINING_MODE,
  PROGRAM_ZONE_SETS,
  TRAINING_MODE_CODES,
  TRAINING_MODE_IDS,
  type MuscleZoneId,
  type TrainingModeId,
  type ZoneSetsMap,
} from "@/features/home/sections/training-architecture/anatomy-zones";
import { WindTunnelBackdrop } from "@/features/home/sections/training-architecture/wind-tunnel-backdrop";
import { cn } from "@/lib/utils";

export type SculptStageLabels = Readonly<{
  headingLine1: string;
  headingLine2: string;
  modesLabel: string;
  modes: Readonly<Record<TrainingModeId, string>>;
  whisperLine1: string;
  whisperLine2: string;
  sculptureAriaLabel: string;
  imageSrc: string;
  imageAlt: string;
  callouts: AnatomyCalloutsCopy;
}>;

export type SculptStageClientProps = Readonly<{
  labels: SculptStageLabels;
  programsPrimaryCta: ReactNode;
  builderPrimaryCta: ReactNode;
  programsSecondaryLink: ReactNode;
  builderSecondaryLink: ReactNode;
  defaultMode?: TrainingModeId;
}>;

const INITIAL_EXERCISE_OFFSETS: Readonly<Record<MuscleZoneId, number>> = {
  chest: 0,
  upperBack: 0,
  arms: 0,
  core: 0,
  quads: 0,
};

/**
 * Spatial borderless stage orchestrator for Section 03 ("Sculpt The Load").
 * Layers the Porsche wind-tunnel architectural backdrop directly behind the
 * transparent WebGL 3D particle anatomy with opposing pointer parallax and
 * mode/zone-synced kinetic streamline pulses. Strictly zero outer dashboard
 * boxes, zero cards, zero glassmorphism, zero browser-storage persistence, and
 * 0px desktop vertical shift across all interactions.
 */
export function SculptStageClient({
  labels,
  programsPrimaryCta,
  builderPrimaryCta,
  programsSecondaryLink,
  builderSecondaryLink,
  defaultMode = DEFAULT_TRAINING_MODE,
}: SculptStageClientProps) {
  const [activeMode, setActiveMode] = useState<TrainingModeId>(defaultMode);
  const [customSets, setCustomSets] = useState<ZoneSetsMap>(
    PROGRAM_ZONE_SETS.custom,
  );
  const [selectedZone, setSelectedZone] = useState<MuscleZoneId | null>(null);
  const [hoveredZone, setHoveredZone] = useState<MuscleZoneId | null>(null);
  const [pulseKey, setPulseKey] = useState(0);
  const [exerciseOffsets, setExerciseOffsets] = useState<
    Readonly<Record<MuscleZoneId, number>>
  >(INITIAL_EXERCISE_OFFSETS);

  const stageSurfaceRef = useRef<HTMLDivElement>(null);
  const chamberParallaxRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<
    Partial<Record<TrainingModeId, HTMLButtonElement | null>>
  >({});

  const activeSets: ZoneSetsMap =
    activeMode === "custom" ? customSets : PROGRAM_ZONE_SETS[activeMode];

  const zoneLoads = useMemo(
    () => computeZoneLoadVector(activeSets),
    [activeSets],
  );

  const handleSelectMode = useCallback((mode: TrainingModeId) => {
    setActiveMode(mode);
    setPulseKey((count) => count + 1);
    if (mode === "custom") {
      setSelectedZone((current) => current ?? "chest");
    }
  }, []);

  const handleModeKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
      let nextIndex: number | null = null;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        nextIndex = (currentIndex + 1) % TRAINING_MODE_IDS.length;
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        nextIndex =
          (currentIndex - 1 + TRAINING_MODE_IDS.length) %
          TRAINING_MODE_IDS.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = TRAINING_MODE_IDS.length - 1;
      }

      if (nextIndex !== null) {
        event.preventDefault();
        const nextMode = TRAINING_MODE_IDS[nextIndex];
        if (nextMode) {
          handleSelectMode(nextMode);
          tabRefs.current[nextMode]?.focus();
        }
      }
    },
    [handleSelectMode],
  );

  const handleSelectZone = useCallback((zone: MuscleZoneId) => {
    setSelectedZone((current) => (current === zone ? null : zone));
    setPulseKey((count) => count + 1);
  }, []);

  const handleAdjustSets = useCallback(
    (zone: MuscleZoneId, delta: number) => {
      const baseline =
        activeMode === "custom" ? customSets : PROGRAM_ZONE_SETS[activeMode];
      const nextValue = adjustZoneSets(baseline[zone], delta);
      setCustomSets({
        ...baseline,
        [zone]: nextValue,
      });
      if (activeMode !== "custom") {
        setActiveMode("custom");
      }
      setPulseKey((count) => count + 1);
    },
    [activeMode, customSets],
  );

  const handleCycleLift = useCallback((zone: MuscleZoneId) => {
    setExerciseOffsets((current) => ({
      ...current,
      [zone]: cycleZoneExerciseOffset(zone, current[zone]),
    }));
  }, []);

  const handleCloseInspector = useCallback(() => {
    setSelectedZone(null);
  }, []);

  useEffect(() => {
    if (!selectedZone) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedZone(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedZone]);

  const isCustomMode = activeMode === "custom";

  return (
    <div ref={stageSurfaceRef} className="relative h-full w-full">
      {/* Full-Bleed Porsche Motorsport × Nike Lab Wind-Tunnel Architectural Backdrop */}
      <WindTunnelBackdrop
        pulseKey={pulseKey}
        parallaxRef={chamberParallaxRef}
      />

      <div
        data-slot="training-arch-stage"
        data-active-mode={activeMode}
        className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col gap-7 px-5 py-16 sm:px-8 lg:block lg:h-full lg:px-12 lg:py-0"
      >
        {/* Left Open Obsidian Space: Chapter 03 + Monumental Headline + Borderless Vertical Mode List */}
        <div className="relative z-20 flex flex-col items-start lg:pointer-events-none lg:absolute lg:top-0 lg:left-12 lg:z-20 lg:max-w-[340px] lg:pt-[clamp(138px,19svh,184px)]">
          <span
            data-slot="training-arch-chapter"
            className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground tabular-nums"
          >
            03
          </span>

          <h2
            id="training-architecture-heading"
            className="mt-3 font-display text-[clamp(2.5rem,4.6vw,4.25rem)] leading-[0.96] font-medium tracking-[-0.04em] text-foreground uppercase"
          >
            <span className="block">{labels.headingLine1}</span>
            <span className="block">{labels.headingLine2}</span>
          </h2>

          <div
            role="tablist"
            aria-label={labels.modesLabel}
            aria-orientation="vertical"
            data-slot="training-arch-mode-list"
            className="mt-6 flex w-full flex-wrap items-center gap-x-5 gap-y-1 lg:pointer-events-auto lg:mt-7 lg:w-auto lg:flex-col lg:items-start lg:gap-0"
          >
            {TRAINING_MODE_IDS.map((mode, index) => {
              const isActive = activeMode === mode;
              return (
                <button
                  key={mode}
                  ref={(node) => {
                    tabRefs.current[mode] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`training-mode-tab-${mode}`}
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  data-mode-id={mode}
                  onClick={() => handleSelectMode(mode)}
                  onKeyDown={(event) => handleModeKeyDown(event, index)}
                  className={cn(
                    "group inline-flex min-h-11 cursor-pointer items-center gap-3.5 text-left text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.99] motion-reduce:transition-none sm:text-[15px]",
                    isActive
                      ? "font-medium text-brand"
                      : "font-normal text-foreground/64 hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "font-mono text-xs tabular-nums transition-colors duration-200 motion-reduce:transition-none",
                      isActive
                        ? "text-brand"
                        : "text-muted-foreground group-hover:text-foreground/85",
                    )}
                  >
                    {TRAINING_MODE_CODES[mode]}
                  </span>
                  <span className="whitespace-nowrap">
                    {labels.modes[mode]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dead-Center 3D Anatomical Particle Sculpture + Precision 1px Swiss Leader Callouts */}
        <div className="relative z-10 mx-auto aspect-[3/4] w-full max-w-[380px] sm:max-w-[420px] lg:absolute lg:top-[5%] lg:bottom-[3%] lg:left-1/2 lg:h-[92%] lg:w-auto lg:max-w-none lg:-translate-x-1/2">
          <AnatomyWebGLCanvas
            zoneLoads={zoneLoads}
            hoveredZone={hoveredZone}
            selectedZone={selectedZone}
            imageSrc={labels.imageSrc}
            imageAlt={labels.imageAlt}
            ariaLabel={labels.sculptureAriaLabel}
            onHoverZoneChange={setHoveredZone}
            onSelectZone={handleSelectZone}
            chamberParallaxRef={chamberParallaxRef}
            stageSurfaceRef={stageSurfaceRef}
          />

          <DesktopLeaderOverlay
            setsByZone={activeSets}
            hoveredZone={hoveredZone}
            selectedZone={selectedZone}
            copy={labels.callouts}
            onHoverZone={setHoveredZone}
            onSelectZone={handleSelectZone}
          />
        </div>

        {/* Mobile (< lg) accessible muscle zone triggers directly beneath figure */}
        <MobileZonePills
          setsByZone={activeSets}
          selectedZone={selectedZone}
          copy={labels.callouts}
          onSelectZone={handleSelectZone}
        />

        {/* Floating Razor-Minimal Micro-Inspector (0px desktop layout shift) */}
        <MuscleMicroInspector
          selectedZone={selectedZone}
          setsByZone={activeSets}
          exerciseOffsets={exerciseOffsets}
          isCustomMode={isCustomMode}
          copy={labels.callouts}
          onAdjustSets={handleAdjustSets}
          onCycleLift={handleCycleLift}
          onClose={handleCloseInspector}
        />

        {/* Bottom-Right Open Obsidian Space: Mono Whisper + Single Solid #C8FF00 Pill CTA */}
        <div
          data-slot="training-arch-cta-zone"
          className="relative z-20 flex flex-col items-center gap-3.5 pt-2 lg:absolute lg:right-12 lg:bottom-8 lg:items-end lg:pt-0"
        >
          <p className="text-center font-mono text-[11px] leading-[1.6] tracking-[0.14em] text-muted-foreground uppercase lg:text-right">
            <span className="block">{labels.whisperLine1}</span>
            <span className="block">{labels.whisperLine2}</span>
          </p>

          <div className="flex flex-col items-center gap-1 lg:items-end">
            {isCustomMode ? builderPrimaryCta : programsPrimaryCta}
            {isCustomMode ? programsSecondaryLink : builderSecondaryLink}
          </div>
        </div>
      </div>
    </div>
  );
}

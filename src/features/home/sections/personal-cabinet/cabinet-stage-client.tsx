"use client";

import { useReducedMotion, useSpring } from "framer-motion";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  CABINET_HOTSPOT_IDS,
  CABINET_MODE_CODES,
  CABINET_MODE_IDS,
  DEFAULT_CABINET_MODE,
  DEFAULT_LOAD_TIER,
  formatCalories,
  formatKg,
  LOAD_TIER_IDS,
  LOAD_TIER_PROFILES,
  PR_WEEK_SERIES,
  type CabinetHotspotId,
  type CabinetModeId,
  type LoadTierId,
} from "@/features/home/sections/personal-cabinet/cabinet-data";
import {
  CabinetHudOverlay,
  type CabinetHudCopy,
} from "@/features/home/sections/personal-cabinet/cabinet-hud-overlay";
import {
  CabinetWebGLCanvas,
  type CabinetLiveTelemetry,
  type CabinetStageDimensions,
  type CabinetWebGLCanvasHandle,
} from "@/features/home/sections/personal-cabinet/cabinet-webgl-canvas";
import { cn } from "@/lib/utils";

export type CabinetModeCopy = Readonly<{
  title: string;
  tag: string;
}>;

export type CabinetStageLabels = Readonly<{
  headingLine1: string;
  headingLine2: string;
  subtitle: string;
  modeTablistLabel: string;
  loadTierGroupLabel: string;
  ingredientSelectorLabel: string;
  canvasAriaLabel: string;
  imageSrc: string;
  imageAlt: string;
  modes: Readonly<Record<CabinetModeId, CabinetModeCopy>>;
  loadTiers: Readonly<Record<LoadTierId, string>>;
  units: Readonly<{
    kcal: string;
    proteinShort: string;
    carbsShort: string;
    fatsShort: string;
    weeksSummary: string;
    coachSummary: string;
  }>;
  mobileIngredients: Readonly<Record<CabinetHotspotId, string>>;
  hud: CabinetHudCopy;
}>;

export type CabinetStageClientProps = Readonly<{
  labels: CabinetStageLabels;
  primaryCta: ReactNode;
  defaultMode?: CabinetModeId;
  defaultLoadTier?: LoadTierId;
}>;

const DEFAULT_DESKTOP_STAGE_SIZE: CabinetStageDimensions = {
  width: 1440,
  height: 800,
};

const DEFAULT_MOBILE_STAGE_SIZE: CabinetStageDimensions = {
  width: 640,
  height: 400,
};

const INITIAL_TELEMETRY: CabinetLiveTelemetry = {
  hoveredHotspotId: null,
  prWeekIndex: PR_WEEK_SERIES.length - 1,
  prCursorX: 1,
  magneticLock: 0.48,
};

type AnimatedTabularNumberProps = Readonly<{
  value: number;
  reducedMotion: boolean;
  formatter: (val: number) => string;
  className?: string;
}>;

/**
 * Critically damped Apple-spring counter updating its own DOM text node
 * directly with zero per-frame React re-renders and instant snap under
 * `prefers-reduced-motion: reduce`.
 */
function AnimatedTabularNumber({
  value,
  reducedMotion,
  formatter,
  className,
}: AnimatedTabularNumberProps) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const formatterRef = useRef(formatter);
  const spring = useSpring(value, {
    stiffness: 240,
    damping: 32,
    mass: 0.8,
  });

  useEffect(() => {
    formatterRef.current = formatter;
  }, [formatter]);

  useEffect(() => {
    if (reducedMotion) {
      spring.jump(value);
      if (spanRef.current) {
        spanRef.current.textContent = formatterRef.current(value);
      }
      return;
    }
    spring.set(value);
  }, [value, reducedMotion, spring]);

  useEffect(() => {
    if (reducedMotion) return;
    return spring.on("change", (latest) => {
      if (spanRef.current) {
        spanRef.current.textContent = formatterRef.current(latest);
      }
    });
  }, [reducedMotion, spring]);

  return (
    <span ref={spanRef} className={cn("tabular-nums", className)}>
      {formatter(value)}
    </span>
  );
}

const formatGrams = (v: number): string => `${Math.round(v)}G`;

/**
 * Single-viewport (`100svh` calm, zero scroll-jack) multi-mode WebGL2/GLSL
 * stage orchestrator for Section 05 ("Personal Cabinet & Living Nutrition
 * Engine"). Coordinates the unified 3-mode shader canvas, load-synced Leica
 * aperture HUD, magnetic ingredient snapping, animated tabular telemetry,
 * full keyboard navigation, `prefers-reduced-motion`, and `375px` mobile UX.
 */
export function CabinetStageClient({
  labels,
  primaryCta,
  defaultMode = DEFAULT_CABINET_MODE,
  defaultLoadTier = DEFAULT_LOAD_TIER,
}: CabinetStageClientProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeMode, setActiveMode] = useState<CabinetModeId>(defaultMode);
  const [loadTier, setLoadTier] = useState<LoadTierId>(defaultLoadTier);
  const [selectedHotspot, setSelectedHotspot] =
    useState<CabinetHotspotId | null>(null);
  const [telemetry, setTelemetry] =
    useState<CabinetLiveTelemetry>(INITIAL_TELEMETRY);
  const [desktopSize, setDesktopSize] = useState<CabinetStageDimensions>(
    DEFAULT_DESKTOP_STAGE_SIZE,
  );
  const [mobileSize, setMobileSize] = useState<CabinetStageDimensions>(
    DEFAULT_MOBILE_STAGE_SIZE,
  );

  const desktopCanvasRef = useRef<CabinetWebGLCanvasHandle | null>(null);
  const mobileCanvasRef = useRef<CabinetWebGLCanvasHandle | null>(null);
  const desktopModeRefs = useRef<
    Partial<Record<CabinetModeId, HTMLButtonElement | null>>
  >({});
  const mobileModeRefs = useRef<
    Partial<Record<CabinetModeId, HTMLButtonElement | null>>
  >({});
  const desktopTierRefs = useRef<
    Partial<Record<LoadTierId, HTMLButtonElement | null>>
  >({});
  const mobileTierRefs = useRef<
    Partial<Record<LoadTierId, HTMLButtonElement | null>>
  >({});

  const isDraggingMobileRef = useRef(false);

  const handleSelectMode = useCallback((mode: CabinetModeId) => {
    setActiveMode(mode);
  }, []);

  const handleSelectLoadTier = useCallback((tier: LoadTierId) => {
    setLoadTier(tier);
  }, []);

  const handleSelectHotspot = useCallback((hotspotId: CabinetHotspotId) => {
    setSelectedHotspot(hotspotId);
    desktopCanvasRef.current?.focusHotspot(hotspotId);
    mobileCanvasRef.current?.focusHotspot(hotspotId);
  }, []);

  const handleDesktopPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const sx = (event.clientX - rect.left) / rect.width;
      const sy = (event.clientY - rect.top) / rect.height;
      desktopCanvasRef.current?.setPointer(sx, sy, true);
    },
    [],
  );

  const handleDesktopPointerLeave = useCallback(() => {
    desktopCanvasRef.current?.setPointer(0.65, 0.52, false);
  }, []);

  const handleMobilePointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      isDraggingMobileRef.current = true;
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const sx = (event.clientX - rect.left) / rect.width;
      const sy = (event.clientY - rect.top) / rect.height;
      mobileCanvasRef.current?.setPointer(sx, sy, true);
    },
    [],
  );

  const handleMobilePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!isDraggingMobileRef.current && event.pointerType === "touch") return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const sx = (event.clientX - rect.left) / rect.width;
      const sy = (event.clientY - rect.top) / rect.height;
      mobileCanvasRef.current?.setPointer(sx, sy, true);
    },
    [],
  );

  const handleMobilePointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      isDraggingMobileRef.current = false;
      mobileCanvasRef.current?.setPointer(0.65, 0.52, false);
    },
    [],
  );

  const handleModeKeyDown = useCallback(
    (
      event: KeyboardEvent<HTMLButtonElement>,
      index: number,
      surface: "desktop" | "mobile",
    ) => {
      let nextIndex = index;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        nextIndex = (index + 1) % CABINET_MODE_IDS.length;
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        nextIndex =
          (index - 1 + CABINET_MODE_IDS.length) % CABINET_MODE_IDS.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = CABINET_MODE_IDS.length - 1;
      } else {
        return;
      }

      event.preventDefault();
      const nextMode = CABINET_MODE_IDS[nextIndex]!;
      handleSelectMode(nextMode);
      const map =
        surface === "desktop"
          ? desktopModeRefs.current
          : mobileModeRefs.current;
      map[nextMode]?.focus();
    },
    [handleSelectMode],
  );

  const handleLoadTierKeyDown = useCallback(
    (
      event: KeyboardEvent<HTMLButtonElement>,
      index: number,
      surface: "desktop" | "mobile",
    ) => {
      let nextIndex = index;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        nextIndex = (index + 1) % LOAD_TIER_IDS.length;
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        nextIndex = (index - 1 + LOAD_TIER_IDS.length) % LOAD_TIER_IDS.length;
      } else {
        return;
      }

      event.preventDefault();
      const nextTier = LOAD_TIER_IDS[nextIndex]!;
      handleSelectLoadTier(nextTier);
      const map =
        surface === "desktop"
          ? desktopTierRefs.current
          : mobileTierRefs.current;
      map[nextTier]?.focus();
    },
    [handleSelectLoadTier],
  );

  const activeTierProfile = LOAD_TIER_PROFILES[loadTier];
  const activeWeek =
    PR_WEEK_SERIES[
      Math.min(PR_WEEK_SERIES.length - 1, Math.max(0, telemetry.prWeekIndex))
    ]!;
  const activeHotspotForHud =
    telemetry.hoveredHotspotId ?? selectedHotspot ?? null;
  const activeMobileHotspot = selectedHotspot ?? "steak";
  const mobileHotspotCopy = labels.hud.hotspots[activeMobileHotspot];
  const mobilePlateValues = activeTierProfile.plateValues;
  const mobileIngredientDetail =
    activeMobileHotspot === "steak"
      ? `${mobileHotspotCopy.metricPrefix} · ${mobilePlateValues.steakProteinG}G`
      : activeMobileHotspot === "broccolini"
        ? `${mobileHotspotCopy.metricPrefix} · ${mobilePlateValues.broccoliniCarbsG}G`
        : activeMobileHotspot === "avocado"
          ? `${mobileHotspotCopy.metricPrefix} · ${mobilePlateValues.avocadoFatsG}G`
          : `${mobileHotspotCopy.metricPrefix} · ${mobilePlateValues.carafeLiters} · ${mobileHotspotCopy.creatineTag} ${mobilePlateValues.creatineG}G`;

  const renderTabularReadout = () => {
    if (activeMode === "nutrition") {
      return (
        <div
          data-slot="cabinet-telemetry-readout"
          className="flex min-h-[46px] flex-col justify-center gap-1"
        >
          <p className="font-mono text-xs font-semibold tracking-[0.12em] text-brand uppercase tabular-nums">
            <AnimatedTabularNumber
              value={activeTierProfile.calories}
              reducedMotion={prefersReducedMotion}
              formatter={formatCalories}
            />{" "}
            {labels.units.kcal} · {labels.loadTiers[loadTier]}
          </p>
          <p className="font-mono text-[11px] font-medium tracking-[0.1em] text-foreground/72 uppercase tabular-nums">
            {labels.units.proteinShort}{" "}
            <AnimatedTabularNumber
              value={activeTierProfile.proteinG}
              reducedMotion={prefersReducedMotion}
              formatter={formatGrams}
            />{" "}
            · {labels.units.carbsShort}{" "}
            <AnimatedTabularNumber
              value={activeTierProfile.carbsG}
              reducedMotion={prefersReducedMotion}
              formatter={formatGrams}
            />{" "}
            · {labels.units.fatsShort}{" "}
            <AnimatedTabularNumber
              value={activeTierProfile.fatsG}
              reducedMotion={prefersReducedMotion}
              formatter={formatGrams}
            />
          </p>
        </div>
      );
    }

    if (activeMode === "prVault") {
      return (
        <div
          data-slot="cabinet-telemetry-readout"
          className="flex min-h-[46px] flex-col justify-center gap-1"
        >
          <p className="font-mono text-xs font-semibold tracking-[0.12em] text-brand uppercase tabular-nums">
            {labels.units.weeksSummary}
          </p>
          <p className="font-mono text-[11px] font-medium tracking-[0.1em] text-foreground/72 uppercase tabular-nums">
            {activeWeek.weekCode} · {labels.hud.prVault.squatLabel}{" "}
            {formatKg(activeWeek.squatKg)} KG · {labels.hud.prVault.rdlLabel}{" "}
            {formatKg(activeWeek.rdlKg)} KG · {activeWeek.consistencyDone}/
            {activeWeek.consistencyTotal}
          </p>
        </div>
      );
    }

    return (
      <div
        data-slot="cabinet-telemetry-readout"
        className="flex min-h-[46px] flex-col justify-center gap-1"
      >
        <p className="font-mono text-xs font-semibold tracking-[0.12em] text-brand uppercase tabular-nums">
          {labels.units.coachSummary}
        </p>
        <p className="font-mono text-[11px] font-medium tracking-[0.1em] text-foreground/72 uppercase tabular-nums">
          {labels.hud.coachSync.lockStatusLabel} ·{" "}
          {Math.round(telemetry.magneticLock * 100)}%
        </p>
      </div>
    );
  };

  return (
    <div
      data-slot="cabinet-stage-root"
      data-active-mode={activeMode}
      data-load-tier={loadTier}
      className="relative w-full bg-background"
    >
      {/* DESKTOP (lg+): Locked Single-Viewport 100svh Calm Optical Stage (CLS = 0) */}
      <div
        data-slot="cabinet-desktop-stage"
        onPointerMove={handleDesktopPointerMove}
        onPointerLeave={handleDesktopPointerLeave}
        className="relative hidden w-full items-center overflow-hidden bg-background lg:flex lg:h-[clamp(680px,100svh,880px)]"
      >
        <div className="relative mx-auto h-full w-full max-w-[1920px]">
          {/* Full-stage unified 3-mode WebGL2/WebGL1 optical shader + SVG HUD */}
          <div className="absolute inset-0">
            <CabinetWebGLCanvas
              ref={desktopCanvasRef}
              imageSrc={labels.imageSrc}
              imageAlt={labels.imageAlt}
              activeMode={activeMode}
              loadTier={loadTier}
              selectedHotspotId={selectedHotspot}
              prefersReducedMotion={prefersReducedMotion}
              ariaLabel={labels.canvasAriaLabel}
              onStageResize={setDesktopSize}
              onTelemetryChange={setTelemetry}
            />
            <CabinetHudOverlay
              activeMode={activeMode}
              loadTier={loadTier}
              activeHotspotId={activeHotspotForHud}
              activePrWeekIndex={telemetry.prWeekIndex}
              magneticLock={telemetry.magneticLock}
              stageSize={desktopSize}
              prefersReducedMotion={prefersReducedMotion}
              copy={labels.hud}
            />
          </div>

          {/* Left Open Obsidian Space (Zero Cards, Zero Glass, Zero Duplicate APEXPRO Logo) */}
          <div className="pointer-events-none relative z-20 mx-auto flex h-full w-full max-w-[1440px] flex-col justify-between px-12 py-[clamp(44px,7.5svh,80px)]">
            <div className="max-w-[420px]">
              <span
                data-slot="personal-cabinet-chapter"
                className="font-mono text-xs font-medium tracking-[0.16em] text-muted-foreground tabular-nums"
              >
                05
              </span>

              <h2
                id="personal-cabinet-heading"
                className="mt-4 font-display text-[clamp(2.35rem,4.2vw,3.85rem)] leading-[0.96] font-bold tracking-[-0.04em] text-foreground uppercase"
              >
                <span className="block">{labels.headingLine1}</span>
                <span className="block">{labels.headingLine2}</span>
              </h2>

              <p className="mt-4 max-w-[38ch] text-sm leading-relaxed text-foreground/72">
                {labels.subtitle}
              </p>

              {/* Borderless Vertical 3-Mode Selector */}
              <div
                role="tablist"
                aria-orientation="vertical"
                aria-label={labels.modeTablistLabel}
                className="pointer-events-auto mt-8 flex flex-col gap-0.5"
              >
                {CABINET_MODE_IDS.map((modeId, index) => {
                  const isActive = activeMode === modeId;
                  const modeCopy = labels.modes[modeId];
                  return (
                    <button
                      key={modeId}
                      ref={(node) => {
                        desktopModeRefs.current[modeId] = node;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      tabIndex={isActive ? 0 : -1}
                      data-cabinet-mode={modeId}
                      onClick={() => handleSelectMode(modeId)}
                      onKeyDown={(event) =>
                        handleModeKeyDown(event, index, "desktop")
                      }
                      className={cn(
                        "group inline-flex min-h-11 w-fit cursor-pointer items-center gap-3 text-left transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.99] motion-reduce:transition-none",
                        isActive
                          ? "text-brand"
                          : "text-foreground/68 hover:text-foreground",
                      )}
                    >
                      <span className="font-mono text-[11px] font-medium tracking-[0.1em] tabular-nums">
                        {CABINET_MODE_CODES[modeId]}
                      </span>
                      <span
                        className={cn(
                          "text-sm tracking-[-0.01em]",
                          isActive ? "font-semibold" : "font-normal",
                        )}
                      >
                        {modeCopy.title}
                      </span>
                      {isActive ? (
                        <span
                          aria-hidden="true"
                          data-slot="cabinet-active-dot"
                          className="size-[5px] shrink-0 rounded-full bg-brand"
                        />
                      ) : null}
                      <span
                        className={cn(
                          "font-mono text-[10px] tracking-[0.12em] uppercase",
                          isActive
                            ? "text-foreground/78"
                            : "text-muted-foreground",
                        )}
                      >
                        {modeCopy.tag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom-Left Dynamic Tabular Telemetry + Single Solid #C8FF00 PrivateLink CTA */}
            <div className="pointer-events-auto flex max-w-[440px] flex-col items-start gap-5">
              {renderTabularReadout()}
              {primaryCta}
            </div>
          </div>

          {/* Bottom-Right Borderless Load Calibration Rail (Mode 01) */}
          <div
            data-slot="cabinet-load-rail"
            aria-hidden={activeMode !== "nutrition"}
            className={cn(
              "absolute right-12 bottom-[clamp(44px,7.5svh,80px)] z-20 transition-opacity duration-(--motion-standard)",
              activeMode === "nutrition"
                ? "pointer-events-auto opacity-100"
                : "pointer-events-none opacity-0",
            )}
          >
            <div
              role="radiogroup"
              aria-label={labels.loadTierGroupLabel}
              className="flex items-center gap-6"
            >
              {LOAD_TIER_IDS.map((tierId, index) => {
                const isSelected = loadTier === tierId;
                const tierProfile = LOAD_TIER_PROFILES[tierId];
                return (
                  <button
                    key={tierId}
                    ref={(node) => {
                      desktopTierRefs.current[tierId] = node;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={activeMode === "nutrition" && isSelected ? 0 : -1}
                    data-load-tier-option={tierId}
                    onClick={() => handleSelectLoadTier(tierId)}
                    onKeyDown={(event) =>
                      handleLoadTierKeyDown(event, index, "desktop")
                    }
                    className={cn(
                      "relative inline-flex min-h-11 cursor-pointer flex-col items-start justify-center gap-0.5 text-left transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none",
                      isSelected
                        ? "text-brand"
                        : "text-foreground/65 hover:text-foreground",
                    )}
                  >
                    <span className="text-xs font-semibold tracking-[0.02em] whitespace-nowrap">
                      {labels.loadTiers[tierId]}
                    </span>
                    <span
                      className={cn(
                        "font-mono text-[10px] tracking-[0.12em] uppercase tabular-nums",
                        isSelected ? "text-brand/90" : "text-muted-foreground",
                      )}
                    >
                      {formatCalories(tierProfile.calories)} {labels.units.kcal}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-1 h-px w-full transition-opacity duration-(--motion-fast)",
                        isSelected ? "bg-brand opacity-100" : "opacity-0",
                      )}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE (< lg, 375px safe): Zero Horizontal Overflow Stacked Optical Flow */}
      <div
        data-slot="cabinet-mobile-stage"
        className="flex w-full flex-col gap-6 overflow-x-clip px-5 py-16 lg:hidden"
      >
        <div className="flex flex-col gap-3">
          <span className="font-mono text-xs font-medium tracking-[0.16em] text-muted-foreground tabular-nums">
            05
          </span>
          <p
            aria-hidden="true"
            className="font-display text-[clamp(2.15rem,9vw,3rem)] leading-[0.96] font-bold tracking-[-0.04em] text-foreground uppercase"
          >
            <span className="block">{labels.headingLine1}</span>
            <span className="block">{labels.headingLine2}</span>
          </p>
          <p className="max-w-[40ch] text-sm leading-relaxed text-foreground/72">
            {labels.subtitle}
          </p>
        </div>

        {/* Compact Borderless 01 · 02 · 03 Mode Switcher */}
        <div
          role="tablist"
          aria-label={labels.modeTablistLabel}
          className="flex flex-wrap items-center gap-x-5 gap-y-1"
        >
          {CABINET_MODE_IDS.map((modeId, index) => {
            const isActive = activeMode === modeId;
            return (
              <button
                key={modeId}
                ref={(node) => {
                  mobileModeRefs.current[modeId] = node;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                data-mobile-cabinet-mode={modeId}
                onClick={() => handleSelectMode(modeId)}
                onKeyDown={(event) => handleModeKeyDown(event, index, "mobile")}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center gap-2 text-left text-sm transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none",
                  isActive
                    ? "font-semibold text-brand"
                    : "font-normal text-foreground/68 hover:text-foreground",
                )}
              >
                <span className="font-mono text-[11px] tabular-nums">
                  {CABINET_MODE_CODES[modeId]}
                </span>
                <span>{labels.modes[modeId].title}</span>
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="size-[5px] shrink-0 rounded-full bg-brand"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Interactive 16:10 Touch-Draggable WebGL Lens Stage + SVG HUD */}
        <div
          data-slot="cabinet-mobile-viewport"
          onPointerDown={handleMobilePointerDown}
          onPointerMove={handleMobilePointerMove}
          onPointerUp={handleMobilePointerUp}
          onPointerCancel={handleMobilePointerUp}
          className="relative aspect-[16/10] w-full touch-none overflow-hidden bg-background"
        >
          <CabinetWebGLCanvas
            ref={mobileCanvasRef}
            imageSrc={labels.imageSrc}
            imageAlt={labels.imageAlt}
            activeMode={activeMode}
            loadTier={loadTier}
            selectedHotspotId={activeMobileHotspot}
            prefersReducedMotion={prefersReducedMotion}
            compact
            ariaLabel={labels.canvasAriaLabel}
            onStageResize={setMobileSize}
            onTelemetryChange={setTelemetry}
          />
          <CabinetHudOverlay
            activeMode={activeMode}
            loadTier={loadTier}
            activeHotspotId={activeMobileHotspot}
            activePrWeekIndex={telemetry.prWeekIndex}
            magneticLock={telemetry.magneticLock}
            stageSize={mobileSize}
            prefersReducedMotion={prefersReducedMotion}
            compact
            copy={labels.hud}
          />
        </div>

        {/* Mode 01 Mobile Tap-to-Inspect Ingredient Pills + 3 Load-Tier Buttons */}
        {activeMode === "nutrition" ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div
                role="group"
                aria-label={labels.ingredientSelectorLabel}
                className="flex flex-wrap items-center gap-2"
              >
                {CABINET_HOTSPOT_IDS.map((hotspotId) => {
                  const isActive = activeMobileHotspot === hotspotId;
                  return (
                    <button
                      key={hotspotId}
                      type="button"
                      aria-pressed={isActive}
                      data-mobile-hotspot={hotspotId}
                      onClick={() => handleSelectHotspot(hotspotId)}
                      className={cn(
                        "inline-flex min-h-11 cursor-pointer items-center border-b px-2.5 font-mono text-xs font-medium tracking-[0.06em] transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none",
                        isActive
                          ? "border-brand text-brand"
                          : "border-border text-foreground/72 hover:text-foreground",
                      )}
                    >
                      {labels.mobileIngredients[hotspotId]}
                    </button>
                  );
                })}
              </div>
              <p className="font-mono text-[11px] font-medium tracking-[0.1em] text-foreground/82 uppercase tabular-nums">
                {mobileHotspotCopy.label} · {mobileIngredientDetail}
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label={labels.loadTierGroupLabel}
              className="grid grid-cols-3 gap-2 border-t border-border pt-3"
            >
              {LOAD_TIER_IDS.map((tierId, index) => {
                const isSelected = loadTier === tierId;
                const tierProfile = LOAD_TIER_PROFILES[tierId];
                return (
                  <button
                    key={tierId}
                    ref={(node) => {
                      mobileTierRefs.current[tierId] = node;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    data-mobile-load-tier={tierId}
                    onClick={() => handleSelectLoadTier(tierId)}
                    onKeyDown={(event) =>
                      handleLoadTierKeyDown(event, index, "mobile")
                    }
                    className={cn(
                      "inline-flex min-h-11 cursor-pointer flex-col items-start justify-center gap-0.5 text-left transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none",
                      isSelected
                        ? "text-brand"
                        : "text-foreground/68 hover:text-foreground",
                    )}
                  >
                    <span className="text-xs leading-tight font-semibold">
                      {labels.loadTiers[tierId]}
                    </span>
                    <span className="font-mono text-[10px] tracking-[0.08em] text-muted-foreground tabular-nums">
                      {formatCalories(tierProfile.calories)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Mobile Tabular Summary + Solid #C8FF00 PrivateLink CTA */}
        <div className="flex flex-col items-start gap-5 pt-1">
          {renderTabularReadout()}
          {primaryCta}
        </div>
      </div>
    </div>
  );
}

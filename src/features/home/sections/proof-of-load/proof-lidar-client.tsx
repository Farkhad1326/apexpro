"use client";

import { useReducedMotion } from "framer-motion";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  clampReconstructionProgress,
  DEFAULT_PROOF_PROFILE_ID,
  DEFAULT_RECONSTRUCTION_PROGRESS,
  formatSecondaryLiftKg,
  formatWeekNumber,
  interpolateReconstructionMetrics,
  progressToScanY,
  PROOF_PROFILE_IDS,
  PROOF_PROFILE_MAP,
  PROOF_PROFILES,
  type ProofProfileId,
} from "@/features/home/sections/proof-of-load/proof-data";
import {
  ProofLidarCanvas,
  type ProofLidarCanvasHandle,
  type ProofLidarProfileTextures,
} from "@/features/home/sections/proof-of-load/proof-lidar-canvas";
import {
  ProofLidarHud,
  type ProofLidarHudCopy,
  type ProofLidarHudHandle,
} from "@/features/home/sections/proof-of-load/proof-lidar-hud";
import { cn } from "@/lib/utils";
import { getVisualAsset } from "@/lib/visual-assets";

export type ProofProfileCopy = Readonly<{
  title: string;
  meta: string;
  beforeAlt: string;
  afterAlt: string;
}>;

export type ProofLidarLabels = Readonly<{
  chapterIndex: string;
  headingLine1: string;
  headingLine2: string;
  profilesTablistLabel: string;
  canvasAriaLabel: string;
  weekPrefix: string;
  sessionsUnit: string;
  weightLabel: string;
  disclaimer: string;
  hud: ProofLidarHudCopy;
  profiles: Readonly<Record<ProofProfileId, ProofProfileCopy>>;
}>;

export type ProofLidarClientProps = Readonly<{
  labels: ProofLidarLabels;
  primaryCta: ReactNode;
  defaultProfileId?: ProofProfileId;
  defaultProgress?: number;
}>;

const DESKTOP_BREAKPOINT_PX = 1024;
const TOUCH_HYSTERESIS_PX = 10;

/**
 * Spatial 3D Lidar Reconstruction chamber orchestrator for Section 06
 * ("Proof of Load"). Coordinates the active athlete profile (`01 | 02 | 03`),
 * silky damped pointer/touch/keyboard scan plane control, real-time
 * scan-synced tabular telemetry, and far-right Leica vertical vernier HUD —
 * with zero cards, zero glassmorphism, zero browser storage, and zero
 * text-over-subject collisions.
 */
export function ProofLidarClient({
  labels,
  primaryCta,
  defaultProfileId = DEFAULT_PROOF_PROFILE_ID,
  defaultProgress = DEFAULT_RECONSTRUCTION_PROGRESS,
}: ProofLidarClientProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const initialProgress = clampReconstructionProgress(defaultProgress);

  const [activeProfileId, setActiveProfileId] =
    useState<ProofProfileId>(defaultProfileId);
  const [displayProgress, setDisplayProgress] =
    useState<number>(initialProgress);

  const canvasRef = useRef<ProofLidarCanvasHandle | null>(null);
  const hudRef = useRef<ProofLidarHudHandle | null>(null);
  const tabRefs = useRef<
    Partial<Record<ProofProfileId, HTMLButtonElement | null>>
  >({});

  const activeIndexRef = useRef(
    Math.max(0, PROOF_PROFILE_IDS.indexOf(defaultProfileId)),
  );
  const lastCommittedPercentRef = useRef(Math.round(initialProgress * 100));
  const mobileTouchOriginRef = useRef<{
    x: number;
    y: number;
    lockedHorizontal: boolean;
  } | null>(null);

  const activeIndex = Math.max(0, PROOF_PROFILE_IDS.indexOf(activeProfileId));
  const activeProfile = PROOF_PROFILE_MAP[activeProfileId] ?? PROOF_PROFILES[0];

  const profileTextures = useMemo<readonly ProofLidarProfileTextures[]>(
    () =>
      PROOF_PROFILES.map((profile) => ({
        id: profile.id,
        beforeSrc: getVisualAsset(profile.beforeAssetId).src,
        afterSrc: getVisualAsset(profile.afterAssetId).src,
        beforeAlt: labels.profiles[profile.id].beforeAlt,
        afterAlt: labels.profiles[profile.id].afterAlt,
      })),
    [labels.profiles],
  );

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  // Quantize live WebGL scan progress into integer-percent React telemetry updates
  // while forwarding exact 60fps progress directly to the HUD ruler via DOM refs.
  const handleCanvasScanUpdate = useCallback(
    (_scanY: number, liveProgress: number) => {
      hudRef.current?.syncProgressVisuals(liveProgress);
      const nextPercent = Math.round(
        clampReconstructionProgress(liveProgress) * 100,
      );
      if (nextPercent !== lastCommittedPercentRef.current) {
        lastCommittedPercentRef.current = nextPercent;
        setDisplayProgress(nextPercent / 100);
      }
    },
    [],
  );

  const handleProgressChange = useCallback(
    (nextProgress: number, immediate = false) => {
      const clamped = clampReconstructionProgress(nextProgress);
      const nextScanY = progressToScanY(clamped);
      hudRef.current?.syncProgressVisuals(clamped);
      canvasRef.current?.setTargetScanY(
        nextScanY,
        immediate || prefersReducedMotion,
      );
      const nextPercent = Math.round(clamped * 100);
      lastCommittedPercentRef.current = nextPercent;
      setDisplayProgress(clamped);
    },
    [prefersReducedMotion],
  );

  const handleSelectProfile = useCallback(
    (nextId: ProofProfileId) => {
      const nextIndex = Math.max(0, PROOF_PROFILE_IDS.indexOf(nextId));
      const prevIndex = activeIndexRef.current;
      activeIndexRef.current = nextIndex;
      setActiveProfileId(nextId);
      if (!prefersReducedMotion) {
        canvasRef.current?.triggerProfileMorph(prevIndex, nextIndex);
      }
    },
    [prefersReducedMotion],
  );

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
      let nextIdx: number | null = null;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        nextIdx = (currentIdx + 1) % PROOF_PROFILE_IDS.length;
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        nextIdx =
          (currentIdx - 1 + PROOF_PROFILE_IDS.length) %
          PROOF_PROFILE_IDS.length;
      } else if (event.key === "Home") {
        nextIdx = 0;
      } else if (event.key === "End") {
        nextIdx = PROOF_PROFILE_IDS.length - 1;
      }

      if (nextIdx !== null) {
        event.preventDefault();
        const nextId = PROOF_PROFILE_IDS[nextIdx];
        if (nextId) {
          handleSelectProfile(nextId);
          tabRefs.current[nextId]?.focus();
        }
      }
    },
    [handleSelectProfile],
  );

  // Desktop stage-wide damped pointer 3D relighting + smooth vertical laser scan
  const handleStagePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (prefersReducedMotion || event.pointerType === "touch") return;
      if (
        typeof window !== "undefined" &&
        window.innerWidth < DESKTOP_BREAKPOINT_PX
      ) {
        return;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const targetEl = event.target as HTMLElement | null;
      const isOverVernier = Boolean(
        targetEl?.closest('[data-slot="proof-lidar-vernier-desktop"]'),
      );
      const isOverLeftControls = Boolean(
        targetEl?.closest('[data-slot="proof-lidar-left-controls"]') ||
        targetEl?.closest('[data-slot="proof-lidar-telemetry-zone"]'),
      );

      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      const screenRatioY = (event.clientY - rect.top) / rect.height;

      // Always keep live 3D studio key-light & tilt responding; hand off vertical
      // laser plane directly whenever gliding over the open portrait chamber.
      canvasRef.current?.setPointerFromStageRatio(
        nx,
        ny,
        screenRatioY,
        true,
        !isOverVernier && !isOverLeftControls,
      );
    },
    [prefersReducedMotion],
  );

  const handleStagePointerLeave = useCallback(() => {
    canvasRef.current?.clearPointer();
  }, []);

  // Mobile 1:1 stage: preserves native vertical page scroll (touch-pan-y) while
  // allowing quick tap elevation or horizontal light/scan sweeps after hysteresis.
  const handleMobileStagePointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (
        typeof window !== "undefined" &&
        window.innerWidth >= DESKTOP_BREAKPOINT_PX
      ) {
        return;
      }
      mobileTouchOriginRef.current = {
        x: event.clientX,
        y: event.clientY,
        lockedHorizontal: false,
      };
    },
    [],
  );

  const handleMobileStagePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const origin = mobileTouchOriginRef.current;
      if (!origin || prefersReducedMotion) return;
      if (
        typeof window !== "undefined" &&
        window.innerWidth >= DESKTOP_BREAKPOINT_PX
      ) {
        return;
      }

      const dx = event.clientX - origin.x;
      const dy = event.clientY - origin.y;
      if (
        !origin.lockedHorizontal &&
        Math.hypot(dx, dy) >= TOUCH_HYSTERESIS_PX
      ) {
        if (Math.abs(dx) > Math.abs(dy)) {
          origin.lockedHorizontal = true;
        } else {
          mobileTouchOriginRef.current = null;
          return;
        }
      }

      if (!origin.lockedHorizontal) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const ratioX = clampReconstructionProgress(
        (event.clientX - rect.left) / rect.width,
      );
      const nx = ratioX * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      canvasRef.current?.setPointerFromStageRatio(nx, ny, ratioX, true, false);
      handleProgressChange(ratioX);
    },
    [handleProgressChange, prefersReducedMotion],
  );

  const handleMobileStagePointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const origin = mobileTouchOriginRef.current;
      mobileTouchOriginRef.current = null;
      if (!origin) return;
      if (
        typeof window !== "undefined" &&
        window.innerWidth >= DESKTOP_BREAKPOINT_PX
      ) {
        return;
      }

      const dist = Math.hypot(
        event.clientX - origin.x,
        event.clientY - origin.y,
      );
      if (dist < TOUCH_HYSTERESIS_PX) {
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.height > 0) {
          const tapRatio = clampReconstructionProgress(
            (event.clientY - rect.top) / rect.height,
          );
          handleProgressChange(tapRatio, prefersReducedMotion);
        }
      }
      canvasRef.current?.clearPointer();
    },
    [handleProgressChange, prefersReducedMotion],
  );

  const metrics = interpolateReconstructionMetrics(
    activeProfile,
    displayProgress,
  );
  const currentSecondaryFormatted = formatSecondaryLiftKg(
    metrics.secondaryKg,
    activeProfile.secondaryUsesAddedSign,
  );
  const endSecondaryFormatted = formatSecondaryLiftKg(
    activeProfile.secondaryEndKg,
    activeProfile.secondaryUsesAddedSign,
  );

  return (
    <div
      data-slot="proof-lidar-chamber"
      data-active-profile={activeProfile.id}
      onPointerMove={handleStagePointerMove}
      onPointerLeave={handleStagePointerLeave}
      className="relative mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-5 py-16 sm:px-8 lg:h-full lg:justify-center lg:gap-7 lg:px-12 lg:py-0"
    >
      {/* Whisper-subtle Leica optical axis calibration lines in the open chamber (desktop lg+) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 hidden lg:block"
      >
        <span
          className="absolute top-1/2 right-12 left-[34%] h-px -translate-y-1/2"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(243,244,239,0.04) 24%, rgba(243,244,239,0.04) 76%, transparent 100%)",
          }}
        />
        <span
          className="absolute top-12 bottom-12 left-[60%] w-px -translate-x-1/2"
          style={{
            background:
              "linear-gradient(180deg, transparent 0%, rgba(243,244,239,0.045) 22%, rgba(243,244,239,0.045) 78%, transparent 100%)",
          }}
        />
      </div>

      {/* Block 1: Left Open Obsidian Header + Borderless 3-Athlete Selector */}
      <div
        data-slot="proof-lidar-left-controls"
        className="relative z-20 flex flex-col items-start lg:max-w-[360px] xl:max-w-[390px]"
      >
        <span
          data-slot="proof-of-load-chapter"
          className="font-mono text-xs font-medium tracking-[0.14em] text-muted-foreground tabular-nums"
        >
          {labels.chapterIndex}
        </span>

        <h2
          id="proof-of-load-heading"
          className="mt-3 font-display text-[clamp(2.4rem,4.3vw,4.0rem)] leading-[0.95] font-medium tracking-[-0.04em] text-foreground uppercase"
        >
          <span className="block">{labels.headingLine1}</span>
          <span className="block">{labels.headingLine2}</span>
        </h2>

        {/* Borderless 3-Athlete Selector (compact horizontal row on mobile, vertical stack on desktop) */}
        <div
          role="tablist"
          aria-label={labels.profilesTablistLabel}
          aria-orientation="vertical"
          data-slot="proof-profile-tabs"
          className="mt-5 flex w-full flex-wrap items-center gap-x-4 gap-y-1 lg:mt-7 lg:w-auto lg:flex-col lg:items-start lg:gap-1"
        >
          {PROOF_PROFILES.map((profile, idx) => {
            const isActive = profile.id === activeProfile.id;
            const copy = labels.profiles[profile.id];
            return (
              <button
                key={profile.id}
                ref={(node) => {
                  tabRefs.current[profile.id] = node;
                }}
                type="button"
                role="tab"
                id={`proof-profile-tab-${profile.id}`}
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                data-profile-id={profile.id}
                data-slot={`proof-profile-tab-${profile.index}`}
                onClick={() => handleSelectProfile(profile.id)}
                onKeyDown={(event) => handleTabKeyDown(event, idx)}
                className={cn(
                  "group inline-flex min-h-11 cursor-pointer items-center gap-3 text-left transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.99] motion-reduce:transition-none",
                  isActive
                    ? "text-brand"
                    : "text-foreground/64 hover:text-foreground",
                )}
              >
                <span className="inline-flex w-2.5 shrink-0 items-center justify-center">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-[5px] rounded-full transition-opacity duration-(--motion-fast) motion-reduce:transition-none",
                      isActive ? "bg-brand opacity-100" : "opacity-0",
                    )}
                  />
                </span>
                <span
                  className={cn(
                    "font-mono text-xs tabular-nums transition-colors duration-(--motion-fast) motion-reduce:transition-none",
                    isActive
                      ? "font-semibold text-brand"
                      : "text-muted-foreground group-hover:text-foreground/85",
                  )}
                >
                  {profile.index}
                </span>
                <span className="flex flex-col">
                  <span
                    className={cn(
                      "text-sm leading-snug sm:text-[15px]",
                      isActive ? "font-medium" : "font-normal",
                    )}
                  >
                    {copy.title}
                  </span>
                  <span className="hidden font-mono text-[10.5px] tracking-[0.12em] text-muted-foreground/85 uppercase lg:inline">
                    {copy.meta}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Mobile active athlete profile meta */}
        <p className="mt-1 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase lg:hidden">
          {labels.profiles[activeProfile.id].meta}
        </p>
      </div>

      {/* Center-Right Monumental Zero-Frame WebGL2 Lidar Reconstruction Stage */}
      <div
        onPointerDown={handleMobileStagePointerDown}
        onPointerMove={handleMobileStagePointerMove}
        onPointerUp={handleMobileStagePointerUp}
        onPointerCancel={handleMobileStagePointerUp}
        className="relative z-10 mx-auto aspect-square w-full max-w-[420px] touch-pan-y lg:pointer-events-none lg:absolute lg:inset-0 lg:m-0 lg:aspect-auto lg:h-full lg:w-full lg:max-w-none"
      >
        <ProofLidarCanvas
          ref={canvasRef}
          profiles={profileTextures}
          activeIndex={activeIndex}
          scanY={metrics.scanY}
          prefersReducedMotion={prefersReducedMotion}
          ariaLabel={labels.canvasAriaLabel}
          onScanUpdate={handleCanvasScanUpdate}
        />
      </div>

      {/* Far-Right Desktop Leica Vertical Vernier Gauge + Mobile Horizontal Slider */}
      <ProofLidarHud
        ref={hudRef}
        progress={metrics.progress}
        percent={metrics.percent}
        totalWeeks={activeProfile.weeks}
        prefersReducedMotion={prefersReducedMotion}
        copy={labels.hud}
        onProgressChange={handleProgressChange}
      />

      {/* Block 2: Live Scan-Synced Tabular Telemetry + Single Solid #C8FF00 Pill CTA */}
      <div
        data-slot="proof-lidar-telemetry-zone"
        className="relative z-20 flex flex-col items-start gap-6 lg:max-w-[360px] xl:max-w-[390px]"
      >
        <div
          data-slot="proof-lidar-telemetry"
          aria-live="off"
          className="flex w-full flex-col gap-2.5 border-t border-foreground/10 pt-5 font-mono text-xs tracking-[0.1em] uppercase tabular-nums"
        >
          {/* Line 1: Live Reconstructed Week & Logged Sessions */}
          <p
            data-slot="proof-telemetry-timeline"
            className="flex flex-wrap items-baseline gap-x-2 text-foreground/90"
          >
            <span className="font-semibold text-brand">
              {labels.weekPrefix} {formatWeekNumber(metrics.week)}
            </span>
            <span className="text-muted-foreground">
              / {formatWeekNumber(activeProfile.weeks)}
            </span>
            <span aria-hidden="true" className="text-foreground/25">
              ·
            </span>
            <span>
              {metrics.sessions} / {activeProfile.sessions}{" "}
              {labels.sessionsUnit}
            </span>
          </p>

          {/* Line 2: Live Body Mass + Verified Block Span */}
          <p
            data-slot="proof-telemetry-mass"
            className="flex flex-wrap items-baseline gap-x-2 text-muted-foreground"
          >
            <span>{labels.weightLabel}</span>
            <span className="font-semibold text-foreground">
              {metrics.bodyWeightKg} KG
            </span>
            <span className="text-[11px] text-muted-foreground/75">
              ({activeProfile.bodyWeightStartKg} →{" "}
              {activeProfile.bodyWeightEndKg} KG)
            </span>
          </p>

          {/* Line 3: Live Primary & Secondary Strength Lifts + Verified Block Span */}
          <p
            data-slot="proof-telemetry-lifts"
            className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-muted-foreground"
          >
            <span>
              {activeProfile.primaryLiftCode}{" "}
              <span className="font-semibold text-foreground">
                {metrics.primaryKg} KG
              </span>{" "}
              <span className="text-[11px] text-muted-foreground/75">
                ({activeProfile.primaryStartKg} → {activeProfile.primaryEndKg})
              </span>
            </span>
            <span aria-hidden="true" className="text-foreground/25">
              ·
            </span>
            <span>
              {activeProfile.secondaryLiftCode}{" "}
              <span className="font-semibold text-foreground">
                {currentSecondaryFormatted} KG
              </span>{" "}
              <span className="text-[11px] text-muted-foreground/75">
                ({activeProfile.secondaryStartKg} → {endSecondaryFormatted})
              </span>
            </span>
          </p>
        </div>

        {/* Single High-Contrast Solid #C8FF00 Pill Public CTA */}
        <div className="pt-0.5">{primaryCta}</div>
      </div>

      {/* Bottom-Right Quiet Honest Disclaimer */}
      <p
        data-slot="proof-lidar-disclaimer"
        className="relative z-20 font-mono text-[11px] leading-relaxed tracking-[0.06em] text-muted-foreground/80 lg:pointer-events-none lg:absolute lg:right-8 lg:bottom-7 lg:max-w-[380px] lg:text-right xl:right-12"
      >
        {labels.disclaimer}
      </p>
    </div>
  );
}

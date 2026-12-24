"use client";

import { useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";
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
  AtlasCanvasStage,
  type AtlasCanvasStageHandle,
} from "@/features/home/sections/exercise-atlas/atlas-canvas-stage";
import {
  ATLAS_LIFT_CODES,
  ATLAS_LIFT_IDS,
  ATLAS_PEAK_FRAME_INDEX,
  clampAtlasProgress,
  dampAtlasProgress,
  DEFAULT_ATLAS_LIFT,
  evaluateLiftKinematics,
  progressToFrameIndex,
  type AtlasLiftId,
  type AtlasRepPhase,
} from "@/features/home/sections/exercise-atlas/atlas-kinematics";
import {
  BiomechanicsOverlay,
  type AtlasLiftOverlayCopy,
  type BiomechanicsOverlayHandle,
} from "@/features/home/sections/exercise-atlas/biomechanics-overlay";
import { cn } from "@/lib/utils";

export type AtlasLiftCopy = Readonly<{
  name: string;
  equipmentLine: string;
  trackingLine: string;
  mobileSummary: string;
  overlay: AtlasLiftOverlayCopy;
}>;

export type AtlasStageLabels = Readonly<{
  headingLine1: string;
  headingLine2: string;
  liftSelectorLabel: string;
  canvasAriaLabel: string;
  playRep: string;
  pauseRep: string;
  scrubberAriaLabel: string;
  phases: Readonly<Record<AtlasRepPhase, string>>;
  posterSrcByLift: Readonly<Record<AtlasLiftId, string>>;
  posterAltByLift: Readonly<Record<AtlasLiftId, string>>;
  lifts: Readonly<Record<AtlasLiftId, AtlasLiftCopy>>;
}>;

export type AtlasStageClientProps = Readonly<{
  labels: AtlasStageLabels;
  primaryCta: ReactNode;
  defaultLift?: AtlasLiftId;
}>;

const AUTO_PLAY_DURATION_SEC = 4.0;
const DAMPING_RATE = 14;
const SCROLL_INTERRUPT_THRESHOLD_PX = 28;
const REDUCED_MOTION_PROGRESS = 0.5;

/**
 * Apple-grade sticky scroll-scrubbed biomechanics stage orchestrator for
 * Section 04 ("Master The Mechanics"). Drives 60fps damped canvas frames and
 * synchronized SVG telemetry via direct rAF refs with zero per-frame React
 * re-renders, interruptible `Play Rep` playback, pointer-scrubbing, and clean
 * `prefers-reduced-motion` + 375px mobile choreography.
 */
export function AtlasStageClient({
  labels,
  primaryCta,
  defaultLift = DEFAULT_ATLAS_LIFT,
}: AtlasStageClientProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeLift, setActiveLift] = useState<AtlasLiftId>(defaultLift);
  const [playRequested, setPlayRequested] = useState(false);
  const [shouldPreload, setShouldPreload] = useState(false);

  const isPlaying = !prefersReducedMotion && playRequested;

  const runwayRef = useRef<HTMLDivElement | null>(null);
  const desktopCanvasRef = useRef<AtlasCanvasStageHandle | null>(null);
  const mobileCanvasRef = useRef<AtlasCanvasStageHandle | null>(null);
  const desktopOverlayRef = useRef<BiomechanicsOverlayHandle | null>(null);
  const mobileOverlayRef = useRef<BiomechanicsOverlayHandle | null>(null);
  const desktopBarFillRef = useRef<HTMLSpanElement | null>(null);
  const mobileBarFillRef = useRef<HTMLSpanElement | null>(null);
  const desktopScrubberRef = useRef<HTMLDivElement | null>(null);
  const mobileScrubberRef = useRef<HTMLDivElement | null>(null);
  const desktopPhaseTextRef = useRef<HTMLSpanElement | null>(null);
  const mobilePhaseTextRef = useRef<HTMLSpanElement | null>(null);

  const desktopTabRefs = useRef<
    Partial<Record<AtlasLiftId, HTMLButtonElement | null>>
  >({});
  const mobileTabRefs = useRef<
    Partial<Record<AtlasLiftId, HTMLButtonElement | null>>
  >({});

  const activeLiftRef = useRef<AtlasLiftId>(activeLift);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const isOnScreenRef = useRef<boolean>(false);
  const isDraggingScrubberRef = useRef<boolean>(false);
  const manualProgressActiveRef = useRef<boolean>(false);
  const targetProgressRef = useRef<number>(
    prefersReducedMotion ? REDUCED_MOTION_PROGRESS : 0,
  );
  const renderedProgressRef = useRef<number>(
    prefersReducedMotion ? REDUCED_MOTION_PROGRESS : 0,
  );
  const lastScrollYRef = useRef<number>(0);
  const playStartScrollYRef = useRef<number>(0);
  const phasesCopyRef = useRef(labels.phases);

  useEffect(() => {
    activeLiftRef.current = activeLift;
  }, [activeLift]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    phasesCopyRef.current = labels.phases;
  }, [labels.phases]);

  const syncAllVisuals = useCallback(
    (liftId: AtlasLiftId, progress: number, forceCanvas = false) => {
      const clamped = clampAtlasProgress(progress);
      const frameIndex = progressToFrameIndex(clamped);
      const snapshot = evaluateLiftKinematics(liftId, clamped);
      const phaseLabel = phasesCopyRef.current[snapshot.phase];

      desktopCanvasRef.current?.drawFrame(liftId, frameIndex, forceCanvas);
      mobileCanvasRef.current?.drawFrame(liftId, frameIndex, forceCanvas);
      desktopOverlayRef.current?.sync(liftId, clamped);
      mobileOverlayRef.current?.sync(liftId, clamped);

      const scaleTransform = `scaleX(${clamped.toFixed(4)})`;
      const percentString = String(Math.round(clamped * 100));
      if (desktopBarFillRef.current) {
        desktopBarFillRef.current.style.transform = scaleTransform;
      }
      if (mobileBarFillRef.current) {
        mobileBarFillRef.current.style.transform = scaleTransform;
      }
      if (desktopScrubberRef.current) {
        desktopScrubberRef.current.setAttribute("aria-valuenow", percentString);
      }
      if (mobileScrubberRef.current) {
        mobileScrubberRef.current.setAttribute("aria-valuenow", percentString);
      }
      if (desktopPhaseTextRef.current) {
        desktopPhaseTextRef.current.textContent = phaseLabel;
      }
      if (mobilePhaseTextRef.current) {
        mobilePhaseTextRef.current.textContent = phaseLabel;
      }
    },
    [],
  );

  // Near-viewport preload gate (700px lookahead) + on-screen rAF pause gate
  useEffect(() => {
    const runway = runwayRef.current;
    if (!runway || typeof IntersectionObserver === "undefined") return;

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldPreload(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: "700px 0px" },
    );

    const activeObserver = new IntersectionObserver(
      (entries) => {
        isOnScreenRef.current = entries.some((entry) => entry.isIntersecting);
      },
      { rootMargin: "120px 0px" },
    );

    preloadObserver.observe(runway);
    activeObserver.observe(runway);

    return () => {
      preloadObserver.disconnect();
      activeObserver.disconnect();
    };
  }, []);

  // Scroll listener (passive, zero setState per scroll tick; cleanly interrupts Play Rep)
  useEffect(() => {
    if (prefersReducedMotion) return;

    const computeScrollProgress = () => {
      const runway = runwayRef.current;
      if (!runway) return 0;
      const rect = runway.getBoundingClientRect();
      const scrollableDistance = rect.height - window.innerHeight;
      if (scrollableDistance <= 1) return targetProgressRef.current;
      return clampAtlasProgress(-rect.top / scrollableDistance);
    };

    lastScrollYRef.current = window.scrollY;
    if (window.matchMedia("(min-width: 1024px)").matches) {
      const initial = computeScrollProgress();
      targetProgressRef.current = initial;
      renderedProgressRef.current = initial;
    }

    const onScroll = () => {
      const currentY = window.scrollY;
      const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
      lastScrollYRef.current = currentY;

      if (!isDesktop || isDraggingScrubberRef.current) return;

      if (isPlayingRef.current) {
        if (
          Math.abs(currentY - playStartScrollYRef.current) >
          SCROLL_INTERRUPT_THRESHOLD_PX
        ) {
          isPlayingRef.current = false;
          setPlayRequested(false);
          manualProgressActiveRef.current = false;
        } else {
          return;
        }
      }

      manualProgressActiveRef.current = false;
      targetProgressRef.current = computeScrollProgress();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [prefersReducedMotion]);

  // Single display-synced 60fps damped rAF choreographer (pauses off-screen or tab hidden)
  useEffect(() => {
    if (prefersReducedMotion) {
      syncAllVisuals(activeLift, REDUCED_MOTION_PROGRESS, true);
      return;
    }

    let rafId = 0;
    let lastTimestamp = performance.now();
    let hidden = document.hidden;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (hidden || !isOnScreenRef.current) {
        lastTimestamp = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      if (isPlayingRef.current && !isDraggingScrubberRef.current) {
        const next =
          (targetProgressRef.current + dt / AUTO_PLAY_DURATION_SEC) % 1;
        targetProgressRef.current = next;
        // Wrap smoothly around 1 -> 0 without snapping backward through the entire sequence
        if (renderedProgressRef.current - next > 0.5) {
          renderedProgressRef.current = next;
        }
      }

      const alpha = 1 - Math.exp(-DAMPING_RATE * dt);
      const nextRendered = dampAtlasProgress(
        renderedProgressRef.current,
        targetProgressRef.current,
        alpha,
      );

      if (
        Math.abs(nextRendered - renderedProgressRef.current) > 0.0002 ||
        isPlayingRef.current
      ) {
        renderedProgressRef.current = nextRendered;
        syncAllVisuals(activeLiftRef.current, nextRendered, false);
      }
    };

    const onVisibilityChange = () => {
      hidden = document.hidden;
      if (!hidden) {
        lastTimestamp = performance.now();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [activeLift, prefersReducedMotion, syncAllVisuals]);

  // Immediate crisp sync whenever the selected lift changes (zero flash, zero CLS)
  useEffect(() => {
    const progress = prefersReducedMotion
      ? REDUCED_MOTION_PROGRESS
      : renderedProgressRef.current;
    syncAllVisuals(activeLift, progress, true);
  }, [activeLift, prefersReducedMotion, syncAllVisuals]);

  const handleSelectLift = useCallback(
    (liftId: AtlasLiftId) => {
      setActiveLift(liftId);
      activeLiftRef.current = liftId;
      const progress = prefersReducedMotion
        ? REDUCED_MOTION_PROGRESS
        : renderedProgressRef.current;
      syncAllVisuals(liftId, progress, true);
    },
    [prefersReducedMotion, syncAllVisuals],
  );

  const handleTabKeyDown = useCallback(
    (
      event: KeyboardEvent<HTMLButtonElement>,
      currentIndex: number,
      surface: "desktop" | "mobile",
    ) => {
      let nextIndex: number | null = null;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        nextIndex = (currentIndex + 1) % ATLAS_LIFT_IDS.length;
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        nextIndex =
          (currentIndex - 1 + ATLAS_LIFT_IDS.length) % ATLAS_LIFT_IDS.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = ATLAS_LIFT_IDS.length - 1;
      }

      if (nextIndex !== null) {
        event.preventDefault();
        const nextLift = ATLAS_LIFT_IDS[nextIndex];
        if (nextLift) {
          handleSelectLift(nextLift);
          const refs =
            surface === "desktop"
              ? desktopTabRefs.current
              : mobileTabRefs.current;
          refs[nextLift]?.focus();
        }
      }
    },
    [handleSelectLift],
  );

  const handleTogglePlay = useCallback(() => {
    if (prefersReducedMotion) return;
    setPlayRequested((currentlyPlaying) => {
      const nextPlaying = !currentlyPlaying;
      isPlayingRef.current = nextPlaying;
      if (nextPlaying) {
        playStartScrollYRef.current = window.scrollY;
        manualProgressActiveRef.current = true;
      }
      return nextPlaying;
    });
  }, [prefersReducedMotion]);

  const scrubFromPointer = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = clampAtlasProgress(
        (event.clientX - rect.left) / rect.width,
      );
      targetProgressRef.current = ratio;
      renderedProgressRef.current = ratio;
      manualProgressActiveRef.current = true;
      syncAllVisuals(activeLiftRef.current, ratio, false);
    },
    [syncAllVisuals],
  );

  const handleScrubberPointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (prefersReducedMotion) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      isDraggingScrubberRef.current = true;
      if (isPlayingRef.current) {
        isPlayingRef.current = false;
        setPlayRequested(false);
      }
      scrubFromPointer(event);
    },
    [prefersReducedMotion, scrubFromPointer],
  );

  const handleScrubberPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!isDraggingScrubberRef.current || prefersReducedMotion) return;
      scrubFromPointer(event);
    },
    [prefersReducedMotion, scrubFromPointer],
  );

  const handleScrubberPointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!isDraggingScrubberRef.current) return;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      isDraggingScrubberRef.current = false;
    },
    [],
  );

  const handleScrubberKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (prefersReducedMotion) return;
      const step =
        event.key === "ArrowRight" || event.key === "ArrowUp"
          ? 0.08
          : event.key === "ArrowLeft" || event.key === "ArrowDown"
            ? -0.08
            : 0;
      if (step === 0) return;
      event.preventDefault();
      if (isPlayingRef.current) {
        isPlayingRef.current = false;
        setPlayRequested(false);
      }
      const next = clampAtlasProgress(targetProgressRef.current + step);
      targetProgressRef.current = next;
      renderedProgressRef.current = next;
      manualProgressActiveRef.current = true;
      syncAllVisuals(activeLiftRef.current, next, false);
    },
    [prefersReducedMotion, syncAllVisuals],
  );

  const overlayCopyByLift: Readonly<Record<AtlasLiftId, AtlasLiftOverlayCopy>> =
    {
      squat: labels.lifts.squat.overlay,
      rdl: labels.lifts.rdl.overlay,
      incline: labels.lifts.incline.overlay,
      pullup: labels.lifts.pullup.overlay,
    };

  const activeLiftCopy = labels.lifts[activeLift];
  const initialProgress = prefersReducedMotion ? REDUCED_MOTION_PROGRESS : 0;
  const initialPhase = evaluateLiftKinematics(
    activeLift,
    initialProgress,
  ).phase;

  return (
    <div
      ref={runwayRef}
      data-slot="atlas-runway"
      data-active-lift={activeLift}
      data-peak-frame={ATLAS_PEAK_FRAME_INDEX + 1}
      className={cn(
        "relative w-full bg-background",
        prefersReducedMotion
          ? "lg:h-[clamp(640px,88svh,820px)]"
          : "lg:h-[220svh] motion-reduce:lg:h-[clamp(640px,88svh,820px)]",
      )}
    >
      {/* DESKTOP (lg+): Apple-grade Sticky Pinned Cinema Viewport Stage (0px CLS) */}
      <div
        data-slot="atlas-sticky-stage"
        className={cn(
          "hidden w-full items-center overflow-hidden bg-background lg:flex",
          prefersReducedMotion
            ? "lg:h-full"
            : "lg:sticky lg:top-0 lg:h-[100svh] motion-reduce:lg:static motion-reduce:lg:h-full",
        )}
      >
        <div className="relative mx-auto h-full w-full max-w-[1920px]">
          {/* Full-bleed studio <canvas> + synchronized 1px Leica/Nike Lab SVG telemetry */}
          <div className="absolute inset-0">
            <AtlasCanvasStage
              ref={desktopCanvasRef}
              activeLift={activeLift}
              posterSrcByLift={labels.posterSrcByLift}
              posterAltByLift={labels.posterAltByLift}
              canvasAriaLabel={labels.canvasAriaLabel}
              shouldPreload={shouldPreload}
              prefersReducedMotion={prefersReducedMotion}
            />
            <BiomechanicsOverlay
              ref={desktopOverlayRef}
              liftId={activeLift}
              initialProgress={initialProgress}
              copyByLift={overlayCopyByLift}
            />
          </div>

          {/* Left Open Obsidian Editorial Column (Zero Cards, Zero Glass, Zero Duplicate Logo) */}
          <div className="pointer-events-none relative z-20 mx-auto flex h-full w-full max-w-[1440px] flex-col justify-between px-12 py-[clamp(48px,8svh,88px)]">
            <div className="max-w-[380px]">
              <span
                data-slot="exercise-atlas-chapter"
                className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground tabular-nums"
              >
                04
              </span>

              <h2
                id="exercise-atlas-heading"
                className="mt-3 font-display text-[clamp(2.4rem,4.4vw,4.1rem)] leading-[0.96] font-medium tracking-[-0.04em] text-foreground uppercase"
              >
                <span className="block">{labels.headingLine1}</span>
                <span className="block">{labels.headingLine2}</span>
              </h2>

              <div
                role="tablist"
                aria-label={labels.liftSelectorLabel}
                aria-orientation="vertical"
                data-slot="atlas-lift-selector"
                className="pointer-events-auto mt-9 flex flex-col items-start gap-0.5"
              >
                {ATLAS_LIFT_IDS.map((liftId, index) => {
                  const isActive = activeLift === liftId;
                  return (
                    <button
                      key={liftId}
                      ref={(node) => {
                        desktopTabRefs.current[liftId] = node;
                      }}
                      type="button"
                      role="tab"
                      id={`atlas-lift-tab-${liftId}`}
                      aria-selected={isActive}
                      tabIndex={isActive ? 0 : -1}
                      data-lift-id={liftId}
                      onClick={() => handleSelectLift(liftId)}
                      onKeyDown={(event) =>
                        handleTabKeyDown(event, index, "desktop")
                      }
                      className={cn(
                        "group inline-flex min-h-11 cursor-pointer items-center gap-3.5 text-left text-[15px] transition-[color,transform] duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.99] motion-reduce:transition-none",
                        isActive
                          ? "font-medium text-brand"
                          : "font-normal text-foreground/65 hover:text-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "font-mono text-xs tabular-nums transition-colors duration-(--motion-fast) motion-reduce:transition-none",
                          isActive
                            ? "text-brand"
                            : "text-muted-foreground group-hover:text-foreground/85",
                        )}
                      >
                        {ATLAS_LIFT_CODES[liftId]}
                      </span>
                      <span className="whitespace-nowrap">
                        {labels.lifts[liftId].name}
                      </span>
                      {isActive ? (
                        <span
                          aria-hidden="true"
                          data-slot="atlas-active-dot"
                          className="ml-0.5 size-[5px] shrink-0 rounded-full bg-brand"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom-left metadata + single solid #C8FF00 pill CTA */}
            <div className="pointer-events-auto flex flex-col items-start gap-5">
              <div
                data-slot="atlas-tech-meta"
                className="space-y-1 font-mono text-[11px] leading-[1.6] tracking-[0.14em] text-muted-foreground uppercase"
              >
                <p>{activeLiftCopy.equipmentLine}</p>
                <p>{activeLiftCopy.trackingLine}</p>
              </div>
              {primaryCta}
            </div>
          </div>

          {/* Bottom-Right Whisper-Minimal Rep Control (Play Rep / Pause + 2px Interactive Scrubber) */}
          {!prefersReducedMotion ? (
            <div
              data-slot="atlas-rep-controls"
              className="pointer-events-auto absolute right-12 bottom-[clamp(48px,8svh,88px)] z-20 flex flex-col items-end gap-2 motion-reduce:hidden"
            >
              <div className="flex items-center gap-4">
                <span
                  ref={desktopPhaseTextRef}
                  data-slot="atlas-phase-label"
                  className="font-mono text-[10.5px] font-medium tracking-[0.16em] text-muted-foreground uppercase tabular-nums"
                >
                  {labels.phases[initialPhase]}
                </span>

                <button
                  type="button"
                  data-slot="atlas-play-toggle"
                  aria-pressed={isPlaying}
                  onClick={handleTogglePlay}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-mono text-[11px] font-medium tracking-[0.14em] text-foreground/80 uppercase transition-[color,transform] duration-(--motion-fast) hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none"
                >
                  <span>{isPlaying ? labels.pauseRep : labels.playRep}</span>
                  {isPlaying ? (
                    <Pause
                      className="size-3.5 text-brand"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <Play
                      className="size-3.5 text-brand"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                </button>
              </div>

              <div
                ref={desktopScrubberRef}
                role="slider"
                aria-label={labels.scrubberAriaLabel}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(initialProgress * 100)}
                tabIndex={0}
                data-slot="atlas-rep-scrubber"
                onPointerDown={handleScrubberPointerDown}
                onPointerMove={handleScrubberPointerMove}
                onPointerUp={handleScrubberPointerUp}
                onPointerCancel={handleScrubberPointerUp}
                onKeyDown={handleScrubberKeyDown}
                className="flex min-h-11 w-48 cursor-ew-resize items-center py-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
              >
                <span className="relative block h-[2px] w-full overflow-hidden bg-foreground/15">
                  <span
                    ref={desktopBarFillRef}
                    data-slot="atlas-rep-progress-fill"
                    className="block h-full w-full origin-left bg-brand"
                    style={{ transform: `scaleX(${initialProgress})` }}
                  />
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* MOBILE / TABLET (< lg): Zero scroll trap, zero horizontal overflow, clean 16:9 interactive stage */}
      <div
        data-slot="atlas-mobile-stage"
        className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-16 sm:px-8 lg:hidden"
      >
        <div>
          <span className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground tabular-nums">
            04
          </span>
          <h2 className="mt-2.5 font-display text-[clamp(2.2rem,9vw,3.2rem)] leading-[0.96] font-medium tracking-[-0.04em] text-foreground uppercase">
            <span className="block">{labels.headingLine1}</span>
            <span className="block">{labels.headingLine2}</span>
          </h2>
        </div>

        {/* Compact 2x2 borderless mobile lift switcher (>= 44px touch targets) */}
        <div
          role="tablist"
          aria-label={labels.liftSelectorLabel}
          className="grid grid-cols-2 gap-x-4 gap-y-1"
        >
          {ATLAS_LIFT_IDS.map((liftId, index) => {
            const isActive = activeLift === liftId;
            return (
              <button
                key={liftId}
                ref={(node) => {
                  mobileTabRefs.current[liftId] = node;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                data-mobile-lift-id={liftId}
                onClick={() => handleSelectLift(liftId)}
                onKeyDown={(event) => handleTabKeyDown(event, index, "mobile")}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center gap-2 text-left text-sm transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.99] motion-reduce:transition-none",
                  isActive
                    ? "font-medium text-brand"
                    : "font-normal text-foreground/65 hover:text-foreground",
                )}
              >
                <span className="font-mono text-[11px] tabular-nums">
                  {ATLAS_LIFT_CODES[liftId]}
                </span>
                <span className="truncate">{labels.lifts[liftId].name}</span>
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

        {/* Crisp 16:9 interactive canvas + synchronized SVG overlay */}
        <div className="relative aspect-video w-full overflow-hidden bg-background">
          <AtlasCanvasStage
            ref={mobileCanvasRef}
            activeLift={activeLift}
            posterSrcByLift={labels.posterSrcByLift}
            posterAltByLift={labels.posterAltByLift}
            canvasAriaLabel={labels.canvasAriaLabel}
            shouldPreload={shouldPreload}
            prefersReducedMotion={prefersReducedMotion}
          />
          <BiomechanicsOverlay
            ref={mobileOverlayRef}
            liftId={activeLift}
            initialProgress={initialProgress}
            copyByLift={overlayCopyByLift}
          />
        </div>

        {/* Mobile Play Rep toggle + hairline scrubber */}
        {!prefersReducedMotion ? (
          <div className="flex items-center gap-4 motion-reduce:hidden">
            <button
              type="button"
              aria-pressed={isPlaying}
              onClick={handleTogglePlay}
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 font-mono text-[11px] font-medium tracking-[0.14em] text-foreground/85 uppercase transition-colors duration-(--motion-fast) hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98]"
            >
              {isPlaying ? (
                <Pause
                  className="size-3.5 text-brand"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              ) : (
                <Play
                  className="size-3.5 text-brand"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
              <span>{isPlaying ? labels.pauseRep : labels.playRep}</span>
            </button>

            <div
              ref={mobileScrubberRef}
              role="slider"
              aria-label={labels.scrubberAriaLabel}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(initialProgress * 100)}
              tabIndex={0}
              onPointerDown={handleScrubberPointerDown}
              onPointerMove={handleScrubberPointerMove}
              onPointerUp={handleScrubberPointerUp}
              onPointerCancel={handleScrubberPointerUp}
              onKeyDown={handleScrubberKeyDown}
              className="flex min-h-11 flex-1 cursor-ew-resize items-center py-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              <span className="relative block h-[2px] w-full overflow-hidden bg-foreground/15">
                <span
                  ref={mobileBarFillRef}
                  className="block h-full w-full origin-left bg-brand"
                  style={{ transform: `scaleX(${initialProgress})` }}
                />
              </span>
            </div>

            <span
              ref={mobilePhaseTextRef}
              className="shrink-0 font-mono text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase tabular-nums"
            >
              {labels.phases[initialPhase]}
            </span>
          </div>
        ) : null}

        {/* Concise mobile muscle/equipment telemetry + single #C8FF00 pill CTA */}
        <div className="space-y-4 pt-1">
          <div className="space-y-1 font-mono text-[11px] leading-[1.6] tracking-[0.14em] text-muted-foreground uppercase">
            <p className="text-foreground/80">{activeLiftCopy.mobileSummary}</p>
            <p>{activeLiftCopy.equipmentLine}</p>
            <p>{activeLiftCopy.trackingLine}</p>
          </div>
          {primaryCta}
        </div>
      </div>
    </div>
  );
}

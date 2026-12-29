"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
} from "framer-motion";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  clampStopIndex,
  computeRubberbandRatio,
  computeVernierRatioFromClientX,
  FAQ_SPECS,
  FAQ_STOP_COUNT,
  FAQ_VERNIER_TICKS,
  projectVernierMomentumRatio,
  snapRatioToStopIndex,
  stopIndexToRailRatio,
  type FaqSpecId,
} from "@/features/home/sections/faq/faq-data";
import { cn } from "@/lib/utils";

type PointerSample = Readonly<{
  ratio: number;
  time: number;
}>;

export type FaqVernierRailProps = Readonly<{
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  stopLabels: Readonly<Record<FaqSpecId, string>>;
  railAriaLabel: string;
  railHint: string;
}>;

const MARGIN_TICK_COUNT = 8;

/**
 * Full-width Leica Optical Vernier Calibration Rail replacing traditional FAQ
 * accordions. Combines 121 razor-thin millimeter calibration ticks, continuous
 * pointer-capture scrubbing with Apple momentum projection & edge rubber-banding,
 * a GPU-composited `#C8FF00` optical needle, and full WAI-ARIA tablist navigation.
 */
export function FaqVernierRail({
  activeIndex,
  onSelectIndex,
  stopLabels,
  railAriaLabel,
  railHint,
}: FaqVernierRailProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const railRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeAnimRef = useRef<AnimationPlaybackControls | null>(null);
  const draggingPointerIdRef = useRef<number | null>(null);
  const samplesRef = useRef<PointerSample[]>([]);
  const lastCommittedIndexRef = useRef<number>(activeIndex);

  const [isDragging, setIsDragging] = useState(false);

  const initialRatio = stopIndexToRailRatio(activeIndex);
  const needleRatio = useMotionValue(initialRatio);
  const needleXPercent = useTransform(
    needleRatio,
    (ratio) => `${(ratio * 100).toFixed(3)}%`,
  );

  const stopNeedleAnimation = useCallback(() => {
    if (activeAnimRef.current) {
      activeAnimRef.current.stop();
      activeAnimRef.current = null;
    }
  }, []);

  const animateNeedleToStop = useCallback(
    (stopIndex: number, velocityRatioPerSec = 0) => {
      const targetRatio = stopIndexToRailRatio(stopIndex);
      stopNeedleAnimation();
      if (prefersReducedMotion) {
        needleRatio.set(targetRatio);
        return;
      }
      const hasFlickMomentum = Math.abs(velocityRatioPerSec) > 0.65;
      activeAnimRef.current = animate(needleRatio, targetRatio, {
        type: "spring",
        bounce: hasFlickMomentum ? 0.14 : 0,
        duration: hasFlickMomentum ? 0.36 : 0.3,
        velocity: velocityRatioPerSec,
      });
    },
    [needleRatio, prefersReducedMotion, stopNeedleAnimation],
  );

  // Sync needle whenever activeIndex changes externally (tab click or keyboard)
  useEffect(() => {
    lastCommittedIndexRef.current = activeIndex;
    if (draggingPointerIdRef.current !== null) return;
    animateNeedleToStop(activeIndex, 0);
  }, [activeIndex, animateNeedleToStop]);

  useEffect(() => {
    return () => {
      stopNeedleAnimation();
    };
  }, [stopNeedleAnimation]);

  const computeReleaseVelocity = useCallback((): number => {
    const samples = samplesRef.current;
    if (samples.length < 2) return 0;
    const latest = samples[samples.length - 1];
    if (!latest) return 0;
    let earliest = samples[0] ?? latest;
    for (let i = samples.length - 2; i >= 0; i -= 1) {
      const candidate = samples[i];
      if (!candidate) continue;
      earliest = candidate;
      if (latest.time - candidate.time >= 48) {
        break;
      }
    }
    const dtSeconds = (latest.time - earliest.time) / 1000;
    if (dtSeconds <= 0.004) return 0;
    return (latest.ratio - earliest.ratio) / dtSeconds;
  }, []);

  const recordSample = useCallback((ratio: number, time: number) => {
    const next = [...samplesRef.current.slice(-5), { ratio, time }];
    samplesRef.current = next;
  }, []);

  const handleTrackPointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      const rail = railRef.current;
      if (!rail) return;

      stopNeedleAnimation();
      draggingPointerIdRef.current = event.pointerId;
      setIsDragging(true);

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic environments may not support pointer capture
      }

      const rect = rail.getBoundingClientRect();
      const rawRatio = computeVernierRatioFromClientX(
        event.clientX,
        rect.left,
        rect.width,
      );
      const rubberRatio = computeRubberbandRatio(rawRatio);
      needleRatio.set(rubberRatio);
      samplesRef.current = [{ ratio: rawRatio, time: event.timeStamp }];

      const immediateStop = snapRatioToStopIndex(rawRatio);
      if (immediateStop !== lastCommittedIndexRef.current) {
        lastCommittedIndexRef.current = immediateStop;
        onSelectIndex(immediateStop);
      }
    },
    [needleRatio, onSelectIndex, stopNeedleAnimation],
  );

  const handleTrackPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (draggingPointerIdRef.current !== event.pointerId) return;
      const rail = railRef.current;
      if (!rail) return;

      const rect = rail.getBoundingClientRect();
      const rawRatio = computeVernierRatioFromClientX(
        event.clientX,
        rect.left,
        rect.width,
      );
      const rubberRatio = computeRubberbandRatio(rawRatio);
      needleRatio.set(rubberRatio);
      recordSample(rawRatio, event.timeStamp);

      const liveStop = snapRatioToStopIndex(rawRatio);
      if (liveStop !== lastCommittedIndexRef.current) {
        lastCommittedIndexRef.current = liveStop;
        onSelectIndex(liveStop);
      }
    },
    [needleRatio, onSelectIndex, recordSample],
  );

  const finishPointerScrub = useCallback(
    (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
      if (draggingPointerIdRef.current !== event.pointerId) return;
      draggingPointerIdRef.current = null;
      setIsDragging(false);

      try {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore release errors in non-interactive environments
      }

      const currentRatio = needleRatio.get();
      const velocity = cancelled ? 0 : computeReleaseVelocity();
      const projectedRatio = cancelled
        ? currentRatio
        : projectVernierMomentumRatio(currentRatio, velocity);
      const targetStop = snapRatioToStopIndex(projectedRatio);

      lastCommittedIndexRef.current = targetStop;
      onSelectIndex(targetStop);
      animateNeedleToStop(targetStop, velocity);
      samplesRef.current = [];
    },
    [animateNeedleToStop, computeReleaseVelocity, needleRatio, onSelectIndex],
  );

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      let nextIdx: number | null = null;
      if (event.key === "ArrowRight") {
        nextIdx = (activeIndex + 1) % FAQ_STOP_COUNT;
      } else if (event.key === "ArrowLeft") {
        nextIdx = (activeIndex - 1 + FAQ_STOP_COUNT) % FAQ_STOP_COUNT;
      } else if (event.key === "Home") {
        nextIdx = 0;
      } else if (event.key === "End") {
        nextIdx = FAQ_STOP_COUNT - 1;
      }
      if (nextIdx === null) return;
      event.preventDefault();
      const safeIdx = clampStopIndex(nextIdx);
      onSelectIndex(safeIdx);
      tabRefs.current[safeIdx]?.focus();
    },
    [activeIndex, onSelectIndex],
  );

  const activeSpec = FAQ_SPECS[clampStopIndex(activeIndex)] ?? FAQ_SPECS[2];
  const activeStopLabel = activeSpec ? stopLabels[activeSpec.id] : "";

  return (
    <div
      data-slot="faq-vernier-rail"
      data-active-stop={activeSpec?.indexCode ?? "03"}
      data-scrubbing={isDragging ? "true" : "false"}
      className="relative w-full border-t border-foreground/10 pt-5"
    >
      {/* Interactive Full-Width Millimeter Ruler Track (Pointer Scrub + Magnetic Snap) */}
      <div
        data-slot="faq-vernier-track"
        onPointerDown={handleTrackPointerDown}
        onPointerMove={handleTrackPointerMove}
        onPointerUp={(event) => finishPointerScrub(event, false)}
        onPointerCancel={(event) => finishPointerScrub(event, true)}
        style={{ touchAction: "pan-y" }}
        className={cn(
          "relative flex h-11 w-full items-end select-none",
          isDragging ? "cursor-grabbing" : "cursor-grab",
        )}
      >
        {/* Whisper-subtle left edge millimeter extension ticks */}
        <div
          aria-hidden="true"
          className="pointer-events-none flex h-6 w-[8.3333%] items-end justify-between pr-2"
        >
          {Array.from({ length: MARGIN_TICK_COUNT }, (_, idx) => (
            <span
              key={`left-${idx}`}
              className="block h-1.5 w-px bg-foreground/10"
            />
          ))}
        </div>

        {/* Core Calibration Scale aligned 1:1 with the 6 tab column centers */}
        <div
          ref={railRef}
          data-slot="faq-vernier-scale"
          className="relative h-8 flex-1"
        >
          {/* Baseline hairline */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 left-0 h-px bg-foreground/12"
          />

          {/* 121 Razor-Thin Millimeter Calibration Ticks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 flex h-6 items-end justify-between"
          >
            {FAQ_VERNIER_TICKS.map((tick) => {
              const isSelectedMajor = tick.stopIndex === activeIndex;
              return (
                <span
                  key={tick.index}
                  data-tick-kind={tick.kind}
                  className={cn(
                    "block w-px shrink-0 transition-colors duration-(--motion-fast)",
                    tick.kind === "major"
                      ? isSelectedMajor
                        ? "h-5 bg-brand/75"
                        : "h-4 bg-foreground/35"
                      : tick.kind === "medium"
                        ? "hidden h-2.5 bg-foreground/22 sm:block"
                        : "hidden h-1.5 bg-foreground/15 lg:block",
                  )}
                />
              );
            })}
          </div>

          {/* Mobile compact ticks so 375px remains crisp without subpixel crowding */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 flex h-6 items-end justify-between sm:hidden"
          >
            {Array.from({ length: 31 }, (_, idx) => {
              const isMajor = idx % 6 === 0;
              return (
                <span
                  key={`mobile-${idx}`}
                  className={cn(
                    "block w-px",
                    isMajor ? "h-4 bg-foreground/35" : "h-1.5 bg-foreground/15",
                  )}
                />
              );
            })}
          </div>

          {/* GPU-Composited Kinetic Lime Leica Optical Needle */}
          <motion.div
            aria-hidden="true"
            data-slot="faq-vernier-needle"
            style={{ x: needleXPercent }}
            className="pointer-events-none absolute inset-0 will-change-transform"
          >
            <span className="absolute bottom-0 left-0 flex -translate-x-1/2 flex-col items-center">
              <svg
                width="8"
                height="5"
                viewBox="0 0 8 5"
                fill="none"
                focusable="false"
                className="mb-0.5 block"
              >
                <polygon points="1,0 7,0 4,4.5" fill="var(--brand)" />
              </svg>
              <span className="block h-7 w-0.5 bg-brand shadow-[0_0_12px_color-mix(in_srgb,var(--brand)_65%,transparent)]" />
            </span>
          </motion.div>
        </div>

        {/* Whisper-subtle right edge millimeter extension ticks */}
        <div
          aria-hidden="true"
          className="pointer-events-none flex h-6 w-[8.3333%] items-end justify-between pl-2"
        >
          {Array.from({ length: MARGIN_TICK_COUNT }, (_, idx) => (
            <span
              key={`right-${idx}`}
              className="block h-1.5 w-px bg-foreground/10"
            />
          ))}
        </div>
      </div>

      {/* WAI-ARIA 6-Stop Tablist Aligned Directly Beneath Major Ticks */}
      <div
        role="tablist"
        aria-label={railAriaLabel}
        onKeyDown={handleTabKeyDown}
        data-slot="faq-vernier-tablist"
        className="mt-1 grid grid-cols-6 items-stretch"
      >
        {FAQ_SPECS.map((spec) => {
          const isSelected = spec.index === activeIndex;
          const label = stopLabels[spec.id];
          return (
            <button
              key={spec.id}
              ref={(node) => {
                tabRefs.current[spec.index] = node;
              }}
              id={`faq-tab-${spec.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`faq-panel-${spec.id}`}
              tabIndex={isSelected ? 0 : -1}
              data-spec-id={spec.id}
              data-stop-index={spec.indexCode}
              onClick={() => onSelectIndex(spec.index)}
              className={cn(
                "group inline-flex min-h-11 w-full cursor-pointer flex-col items-center justify-center gap-0.5 px-1 py-2 text-center font-mono transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.98] md:flex-row md:gap-2",
                isSelected
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground/85",
              )}
            >
              <span
                className={cn(
                  "text-xs tracking-[0.14em] tabular-nums transition-colors duration-(--motion-fast)",
                  isSelected
                    ? "font-semibold text-brand"
                    : "text-muted-foreground group-hover:text-foreground/80",
                )}
              >
                {spec.indexCode}
              </span>
              <span className="sr-only md:not-sr-only md:truncate md:text-[11px] md:tracking-[0.12em] md:uppercase">
                {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Meta Line: Active Stop Label on Mobile + Quiet Calibration Hint */}
      <div className="mt-2 flex items-center justify-between gap-4">
        <span className="font-mono text-[11px] tracking-[0.14em] text-brand uppercase tabular-nums md:hidden">
          {activeSpec?.indexCode ?? "03"} · {activeStopLabel}
        </span>
        <p
          data-slot="faq-vernier-hint"
          className="ml-auto font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase"
        >
          {railHint}
        </p>
      </div>
    </div>
  );
}

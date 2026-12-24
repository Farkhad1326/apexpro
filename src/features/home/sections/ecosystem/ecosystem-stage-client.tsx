"use client";

import { useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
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
import { dampScalar } from "@/features/home/sections/ecosystem/artifact-shaders";
import {
  ArtifactWebGLCanvas,
  type ArtifactTextureSpec,
  type ArtifactWebGLCanvasHandle,
} from "@/features/home/sections/ecosystem/artifact-webgl-canvas";
import {
  computeModuleScrollTarget,
  computeScrollModuleState,
  ECOSYSTEM_MODULE_MAP,
  ECOSYSTEM_MODULES,
  getModuleIndex,
  getModuleVisualAsset,
  getNextLiveModuleIndex,
  type EcosystemModuleId,
  type EcosystemStageLabels,
} from "@/features/home/sections/ecosystem/ecosystem-data";
import { cn } from "@/lib/utils";

export type EcosystemStageClientProps = Readonly<{
  labels: EcosystemStageLabels;
  actionSlots: Readonly<Partial<Record<EcosystemModuleId, ReactNode>>>;
  defaultModuleId?: EcosystemModuleId;
}>;

const MODULE_COUNT = ECOSYSTEM_MODULES.length;
const VERNIER_TICK_COUNT = 26;
const SWIPE_THRESHOLD_PX = 36;
const DESKTOP_BREAKPOINT_PX = 1024;
const SCROLL_DAMP_RATE = 10.5;
const VELOCITY_DECAY_RATE = 8.5;
const PULSE_DECAY_RATE = 4.2;

export function EcosystemStageClient({
  labels,
  actionSlots,
  defaultModuleId = "programs",
}: EcosystemStageClientProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const initialIndex = getModuleIndex(defaultModuleId);
  const [activeIndex, setActiveIndex] = useState<number>(initialIndex);

  const runwayRef = useRef<HTMLDivElement | null>(null);
  const canvasHandleRef = useRef<ArtifactWebGLCanvasHandle | null>(null);
  const needleRef = useRef<HTMLSpanElement | null>(null);
  const tabButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const initialProgress =
    MODULE_COUNT > 1 ? initialIndex / (MODULE_COUNT - 1) : 0;

  const activeIndexRef = useRef(initialIndex);
  const targetProgressRef = useRef(initialProgress);
  const currentProgressRef = useRef(initialProgress);
  const velocityRef = useRef(0);
  const pulseRef = useRef(0);
  const swipeOriginRef = useRef<{ x: number; y: number } | null>(null);

  const artifacts = useMemo<readonly ArtifactTextureSpec[]>(
    () =>
      ECOSYSTEM_MODULES.map((mod) => ({
        id: mod.id,
        src: getModuleVisualAsset(mod.id).src,
        alt: labels.artifactAlts[mod.id],
      })),
    [labels.artifactAlts],
  );

  const isScrollRunwayActive = !prefersReducedMotion;

  const updateNeedlePosition = useCallback((progress: number) => {
    if (!needleRef.current) return;
    const clamped = Math.min(1, Math.max(0, progress));
    needleRef.current.style.left = `${(clamped * 100).toFixed(3)}%`;
  }, []);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
    if (prefersReducedMotion) {
      const snapped = MODULE_COUNT > 1 ? activeIndex / (MODULE_COUNT - 1) : 0;
      targetProgressRef.current = snapped;
      currentProgressRef.current = snapped;
      updateNeedlePosition(snapped);
    }
  }, [activeIndex, prefersReducedMotion, updateNeedlePosition]);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const runway = runwayRef.current;
    if (!runway) return;

    let disposed = false;
    let isVisible = true;
    let isTabVisible = document.visibilityState !== "hidden";
    let rafId = 0;
    let lastTs = 0;

    const readDesktopScrollProgress = (): number | null => {
      if (window.innerWidth < DESKTOP_BREAKPOINT_PX) return null;
      const rect = runway.getBoundingClientRect();
      const scrollable = runway.offsetHeight - window.innerHeight;
      if (scrollable <= 1) return null;
      return Math.min(1, Math.max(0, -rect.top / scrollable));
    };

    const handleScrollOrResize = () => {
      const nextProgress = readDesktopScrollProgress();
      if (nextProgress === null) return;
      const delta = nextProgress - targetProgressRef.current;
      targetProgressRef.current = nextProgress;
      if (Math.abs(delta) > 0.0004) {
        velocityRef.current = Math.min(
          1,
          Math.max(-1, velocityRef.current + delta * 14),
        );
        pulseRef.current = Math.min(
          1,
          Math.max(pulseRef.current, Math.min(1, Math.abs(delta) * 24 + 0.32)),
        );
      }
    };

    const tick = (ts: number) => {
      rafId = 0;
      if (disposed || !isVisible || !isTabVisible) return;

      const dtSec =
        lastTs > 0
          ? Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000))
          : 1 / 60;
      lastTs = ts;

      currentProgressRef.current = dampScalar(
        currentProgressRef.current,
        targetProgressRef.current,
        SCROLL_DAMP_RATE,
        dtSec,
      );
      velocityRef.current = dampScalar(
        velocityRef.current,
        0,
        VELOCITY_DECAY_RATE,
        dtSec,
      );
      pulseRef.current = dampScalar(
        pulseRef.current,
        0,
        PULSE_DECAY_RATE,
        dtSec,
      );

      const p = currentProgressRef.current;
      const v = velocityRef.current;
      const pulse = pulseRef.current;

      canvasHandleRef.current?.setScrollState(p, v, pulse);
      updateNeedlePosition(p);

      const state = computeScrollModuleState(p, MODULE_COUNT);
      if (state.displayIndex !== activeIndexRef.current) {
        activeIndexRef.current = state.displayIndex;
        setActiveIndex(state.displayIndex);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (disposed || rafId !== 0 || !isVisible || !isTabVisible) return;
      lastTs = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) {
          handleScrollOrResize();
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.01 },
    );
    observer.observe(runway);

    const handleVisibility = () => {
      isTabVisible = document.visibilityState !== "hidden";
      if (isTabVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    };

    handleScrollOrResize();
    window.addEventListener("scroll", handleScrollOrResize, { passive: true });
    window.addEventListener("resize", handleScrollOrResize, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      observer.disconnect();
      window.removeEventListener("scroll", handleScrollOrResize);
      window.removeEventListener("resize", handleScrollOrResize);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [prefersReducedMotion, updateNeedlePosition]);

  const handleSelectIndex = useCallback(
    (index: number) => {
      const clampedIndex = Math.min(MODULE_COUNT - 1, Math.max(0, index));
      const targetProgress =
        MODULE_COUNT > 1 ? clampedIndex / (MODULE_COUNT - 1) : 0;

      if (
        !prefersReducedMotion &&
        typeof window !== "undefined" &&
        window.innerWidth >= DESKTOP_BREAKPOINT_PX &&
        runwayRef.current
      ) {
        const rect = runwayRef.current.getBoundingClientRect();
        const runwayTop = rect.top + window.scrollY;
        const scrollable = Math.max(
          0,
          runwayRef.current.offsetHeight - window.innerHeight,
        );
        const scrollY = computeModuleScrollTarget(
          clampedIndex,
          MODULE_COUNT,
          runwayTop,
          scrollable,
        );
        pulseRef.current = 0.82;
        window.scrollTo({ top: scrollY, behavior: "smooth" });
        return;
      }

      const direction = clampedIndex >= activeIndexRef.current ? 1 : -1;
      targetProgressRef.current = targetProgress;
      velocityRef.current = direction * 0.55;
      pulseRef.current = 0.85;
      activeIndexRef.current = clampedIndex;
      setActiveIndex(clampedIndex);
      if (prefersReducedMotion) {
        currentProgressRef.current = targetProgress;
        updateNeedlePosition(targetProgress);
      }
    },
    [prefersReducedMotion, updateNeedlePosition],
  );

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      let nextIdx: number | null = null;
      if (event.key === "ArrowRight") {
        nextIdx = (activeIndex + 1) % MODULE_COUNT;
      } else if (event.key === "ArrowLeft") {
        nextIdx = (activeIndex - 1 + MODULE_COUNT) % MODULE_COUNT;
      } else if (event.key === "Home") {
        nextIdx = 0;
      } else if (event.key === "End") {
        nextIdx = MODULE_COUNT - 1;
      }
      if (nextIdx === null) return;
      event.preventDefault();
      handleSelectIndex(nextIdx);
      tabButtonRefs.current[nextIdx]?.focus();
    },
    [activeIndex, handleSelectIndex],
  );

  const handleStagePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (prefersReducedMotion) return;
      if (
        typeof window !== "undefined" &&
        window.innerWidth < DESKTOP_BREAKPOINT_PX
      ) {
        return;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      canvasHandleRef.current?.setPointer(nx, ny, true);
    },
    [prefersReducedMotion],
  );

  const handleStagePointerLeave = useCallback(() => {
    canvasHandleRef.current?.setPointer(0, 0, false);
  }, []);

  const handleSwipeStart = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      swipeOriginRef.current = { x: event.clientX, y: event.clientY };
    },
    [],
  );

  const handleSwipeEnd = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const origin = swipeOriginRef.current;
      swipeOriginRef.current = null;
      if (!origin) return;
      const dx = event.clientX - origin.x;
      const dy = event.clientY - origin.y;
      if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy)) {
        return;
      }
      if (dx < 0) {
        handleSelectIndex((activeIndex + 1) % MODULE_COUNT);
      } else {
        handleSelectIndex((activeIndex - 1 + MODULE_COUNT) % MODULE_COUNT);
      }
    },
    [activeIndex, handleSelectIndex],
  );

  const activeModule =
    ECOSYSTEM_MODULES[activeIndex] ?? ECOSYSTEM_MODULE_MAP.programs;
  const activeCopy = labels.modules[activeModule.id];
  const nextLiveIndex = getNextLiveModuleIndex(activeIndex);
  const nextLiveModule =
    ECOSYSTEM_MODULES[nextLiveIndex] ?? ECOSYSTEM_MODULE_MAP.programs;
  const activeStatusLabel = labels.statusLabels[activeModule.status];
  const needleInitialPct = `${(initialProgress * 100).toFixed(3)}%`;
  const liveSlot = actionSlots[activeModule.id];

  return (
    <div
      ref={runwayRef}
      data-slot="ecosystem-runway"
      data-active-module={activeModule.id}
      className={cn(
        "relative w-full bg-background",
        isScrollRunwayActive
          ? "lg:h-[280svh]"
          : "lg:h-[clamp(660px,90svh,820px)]",
      )}
    >
      <div
        onPointerMove={handleStagePointerMove}
        onPointerLeave={handleStagePointerLeave}
        data-slot="ecosystem-stage"
        className={cn(
          "relative w-full overflow-x-clip bg-background lg:overflow-hidden",
          isScrollRunwayActive
            ? "lg:sticky lg:top-0 lg:h-[100svh]"
            : "lg:h-full",
        )}
      >
        {/* Whisper-subtle architectural crosshairs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 hidden lg:block"
        >
          <span
            className="absolute top-1/2 right-0 left-0 h-px -translate-y-1/2"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(243,244,239,0.04) 24%, rgba(243,244,239,0.04) 76%, transparent 100%)",
            }}
          />
          <span
            className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2"
            style={{
              background:
                "linear-gradient(180deg, transparent 0%, rgba(243,244,239,0.04) 20%, rgba(243,244,239,0.04) 80%, transparent 100%)",
            }}
          />
        </div>

        {/* Center-Right 1px Swiss Leader Callout (Desktop lg+) */}
        <div
          data-slot="ecosystem-leader-callout"
          aria-hidden="true"
          className="pointer-events-none absolute top-[39%] left-[calc(50%+min(17vw,200px))] z-20 hidden items-center gap-3 lg:flex"
        >
          <span className="size-1 shrink-0 rounded-full bg-brand" />
          <span className="h-px w-12 bg-foreground/24 xl:w-20" />
          <span className="font-mono text-[11px] tracking-[0.14em] whitespace-nowrap text-foreground/82 uppercase tabular-nums">
            {activeModule.indexCode} / 06 · {activeCopy.calloutTitle} ·{" "}
            {activeCopy.calloutMeta}
          </span>
        </div>

        {/* Unified Responsive Perimeter Container */}
        <div className="relative mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-5 pt-20 pb-16 sm:px-8 lg:h-full lg:justify-between lg:gap-0 lg:px-10 lg:pt-28 lg:pb-10 xl:px-12">
          {/* Top Open Corners */}
          <div className="relative z-20 flex items-start justify-between gap-4 lg:gap-8">
            <header className="max-w-xl">
              <p
                data-slot="ecosystem-chapter"
                className="font-mono text-xs tracking-[0.22em] text-muted-foreground tabular-nums"
              >
                02
              </p>
              <h2
                id="ecosystem-heading"
                className="mt-2.5 font-display text-[clamp(2rem,7.5vw,3.5rem)] leading-[0.98] font-bold tracking-[-0.035em] text-foreground lg:mt-3 lg:text-[clamp(2.2rem,3.8vw,3.5rem)]"
              >
                <span className="block">{labels.headingLine1}</span>
                <span className="block">{labels.headingLine2}</span>
              </h2>
            </header>

            <div className="flex shrink-0 flex-col items-end gap-2 pt-1 text-right">
              <div
                data-slot="ecosystem-counter"
                className="flex flex-wrap items-center justify-end gap-2 font-mono text-xs tracking-[0.16em] tabular-nums lg:gap-3"
              >
                <span>
                  <span className="font-semibold text-brand">
                    {activeModule.indexCode}
                  </span>
                  <span className="text-muted-foreground"> / 06</span>
                </span>
                <span
                  aria-hidden="true"
                  className="hidden text-foreground/25 lg:inline"
                >
                  ·
                </span>
                <span
                  className={cn(
                    "hidden uppercase lg:inline",
                    activeModule.status === "live"
                      ? "text-foreground/88"
                      : "text-muted-foreground",
                  )}
                >
                  {activeStatusLabel}
                </span>
              </div>
              <p className="hidden font-mono text-[10px] tracking-[0.2em] text-muted-foreground/80 uppercase lg:block">
                {labels.scrollCue}
              </p>
            </div>
          </div>

          <p className="relative z-20 font-mono text-[10.5px] tracking-[0.14em] text-muted-foreground uppercase lg:hidden">
            {activeStatusLabel}
          </p>

          {/* Single Levitating WebGL Sculpture Stage (centered box on mobile, full-bleed void on lg+) */}
          <div
            onPointerDown={handleSwipeStart}
            onPointerUp={handleSwipeEnd}
            className="relative z-10 mx-auto my-2 aspect-square w-full max-w-[320px] touch-pan-y lg:pointer-events-none lg:absolute lg:inset-0 lg:m-0 lg:aspect-auto lg:h-full lg:w-full lg:max-w-none"
          >
            <ArtifactWebGLCanvas
              ref={canvasHandleRef}
              artifacts={artifacts}
              activeIndex={activeIndex}
              prefersReducedMotion={prefersReducedMotion}
              ariaLabel={labels.canvasAriaLabel}
            />
          </div>

          {/* Bottom Open Corners */}
          <div className="relative z-20 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
            <div data-slot="ecosystem-active-story" className="max-w-[440px]">
              <h3 className="font-display text-2xl leading-[1.08] font-semibold tracking-[-0.025em] text-foreground lg:text-[1.75rem]">
                {activeCopy.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground/74 lg:text-[15px]">
                {activeCopy.subtitle}
              </p>
              <p className="mt-3 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase tabular-nums">
                {activeCopy.specLine}
              </p>

              {activeModule.status === "live" && liveSlot ? (
                <div className="mt-5 flex flex-wrap items-center">
                  {liveSlot}
                </div>
              ) : (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <span
                    data-slot={`ecosystem-roadmap-pill-${activeModule.id}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-border-strong bg-surface px-4 font-mono text-[11px] font-medium tracking-[0.1em] whitespace-nowrap text-foreground/85 uppercase"
                  >
                    {labels.roadmapPill}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectIndex(nextLiveIndex)}
                    data-slot="ecosystem-jump-live"
                    className="group inline-flex min-h-11 cursor-pointer items-center gap-2 font-mono text-[11px] font-medium tracking-[0.12em] whitespace-nowrap text-muted-foreground uppercase transition-colors duration-(--motion-fast) hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
                  >
                    <span>
                      {labels.jumpNextLive} ({nextLiveModule.indexCode})
                    </span>
                    <ArrowRight
                      aria-hidden="true"
                      className="size-3.5 transition-transform duration-(--motion-fast) group-hover:translate-x-0.5 motion-reduce:transform-none"
                      strokeWidth={1.75}
                    />
                  </button>
                </div>
              )}
            </div>

            {/* Clickable Leica Vernier Scale */}
            <div className="flex w-full flex-col items-center lg:w-auto lg:shrink-0 lg:items-end">
              <div
                data-slot="ecosystem-vernier"
                className="w-full max-w-[340px] lg:w-[372px] lg:max-w-[372px]"
              >
                <div
                  aria-hidden="true"
                  className="relative mb-2 h-4 w-full select-none"
                >
                  <div className="flex h-full items-end justify-between px-4">
                    {Array.from(
                      { length: VERNIER_TICK_COUNT },
                      (_, tickIdx) => {
                        const isMajor = tickIdx % 5 === 0;
                        return (
                          <span
                            key={tickIdx}
                            className={cn(
                              "block w-px",
                              isMajor
                                ? "h-3 bg-foreground/28"
                                : "h-1.5 bg-foreground/12",
                            )}
                          />
                        );
                      },
                    )}
                  </div>
                  <div className="pointer-events-none absolute inset-y-0 right-4 left-4">
                    <span
                      ref={needleRef}
                      data-slot="ecosystem-vernier-needle"
                      style={{ left: needleInitialPct }}
                      className="absolute bottom-0 h-4 w-0.5 -translate-x-1/2 bg-brand shadow-[0_0_10px_color-mix(in_srgb,var(--brand)_65%,transparent)]"
                    />
                  </div>
                </div>

                <div
                  role="tablist"
                  aria-label={labels.tablistLabel}
                  onKeyDown={handleTabKeyDown}
                  className="grid grid-cols-6 items-center"
                >
                  {ECOSYSTEM_MODULES.map((mod, idx) => {
                    const isSelected = idx === activeIndex;
                    const modCopy = labels.modules[mod.id];
                    return (
                      <button
                        key={mod.id}
                        ref={(node) => {
                          tabButtonRefs.current[idx] = node;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        tabIndex={isSelected ? 0 : -1}
                        data-module-id={mod.id}
                        data-slot={`ecosystem-vernier-tab-${mod.indexCode}`}
                        onClick={() => handleSelectIndex(idx)}
                        className={cn(
                          "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center font-mono text-xs tracking-[0.14em] tabular-nums transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand",
                          isSelected
                            ? "font-semibold text-brand"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <span>{mod.indexCode}</span>
                        <span className="sr-only"> {modCopy.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="mt-2 font-mono text-[10px] tracking-[0.16em] text-muted-foreground/75 uppercase lg:hidden">
                {labels.swipeHint}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

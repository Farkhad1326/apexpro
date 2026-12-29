"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  BARBELL_LOCKOUT_SPRING,
  BARBELL_WHIP_SPRING,
  buildBarbellGeometrySnapshot,
  clampCanvasDpr,
  clampLoadXRatio,
  clampMagneticOffset,
  clampNumber,
  computePointerLoadKg,
  DEFAULT_BASELINE_Y,
  DEFAULT_STAGE_HEIGHT,
  DEFAULT_STAGE_WIDTH,
  deflectionPxToLoadKg,
  evaluateBeamDeflectionPx,
  LOAD_X_SPRING,
  loadKgToDeflectionPx,
  MAGNETIC_CTA_SPRING,
  MAX_MAGNETIC_OFFSET_PX,
  resolveMaxDeflectionPx,
  RESTING_LOAD_KG,
  stepSpring,
  type SpringState,
} from "@/features/home/sections/closing-cta/tension-physics";

export type ClosingCtaLabels = Readonly<{
  chapterIndex: string;
  heading: string;
  specLeft: string;
  kgUnit: string;
  lockoutLabel: string;
  primaryCta: string;
  factBase: string;
  factNoCard: string;
  factCancel: string;
  secondaryCta: string;
  barbellAriaLabel: string;
}>;

export type TensionHorizonClientProps = Readonly<{
  labels: ClosingCtaLabels;
  primaryHref: string;
  secondaryHref: string;
}>;

type ChalkParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  age: number;
  life: number;
  driftPhase: number;
};

type SimulationRefState = {
  width: number;
  height: number;
  baselineY: number;
  dpr: number;
  deflection: SpringState;
  loadX: SpringState;
  magX: SpringState;
  magY: SpringState;
  targetDeflection: number;
  targetLoadX: number;
  targetMagX: number;
  targetMagY: number;
  pointerInside: boolean;
  isLockedOut: boolean;
  lockoutPulse: number;
  isVisible: boolean;
  isTabHidden: boolean;
  hasRackDropped: boolean;
  lastTimestamp: number;
  lastReadoutText: string;
  chalk: ChalkParticle[];
  chalkSpawnCooldown: number;
  rafId: number | null;
};

const MAX_CHALK_PARTICLES = 64;

function spawnChalkSpecks(
  pool: ChalkParticle[],
  originX: number,
  originY: number,
  spreadX: number,
  count: number,
  upwardBoost = 1,
): void {
  for (let i = 0; i < count; i += 1) {
    if (pool.length >= MAX_CHALK_PARTICLES) {
      pool.shift();
    }
    const offset = (Math.random() - 0.5) * spreadX;
    pool.push({
      x: originX + offset,
      y: originY + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 18 + (offset / Math.max(40, spreadX)) * 10,
      vy: -(10 + Math.random() * 24) * upwardBoost,
      radius: 0.75 + Math.random() * 1.35,
      alpha: 0.14 + Math.random() * 0.2,
      age: 0,
      life: 1.0 + Math.random() * 1.15,
      driftPhase: Math.random() * Math.PI * 2,
    });
  }
}

/**
 * Interactive monumental closing chamber for Section 09 ("The Tension Horizon").
 *
 * - Full-bleed native SVG machined titanium steel barbell driven by damped
 *   Euler-Bernoulli beam physics directly via DOM refs (zero per-frame React re-renders).
 * - Symmetrical 810MM powerlifting knurling rings rotate continuously along the
 *   bar's exact analytical tangent angle.
 * - Hovering or keyboard-focusing the central #C8FF00 pill CTA snaps the flexed
 *   bar upward into razor-straight LOCKOUT with a crisp kinetic highlight pulse.
 * - Sparse 2D Canvas magnesia chalk mist (WebGL-free, DPR <= 2, paused offscreen
 *   and on hidden tabs, disabled cleanly under prefers-reduced-motion).
 */
export function TensionHorizonClient({
  labels,
  primaryHref,
  secondaryHref,
}: TensionHorizonClientProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const uid = useId().replace(/:/g, "");
  const [isLockedOutVisual, setIsLockedOutVisual] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const horizonRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const shadowPathRef = useRef<SVGPathElement>(null);
  const shaftPathRef = useRef<SVGPathElement>(null);
  const specularPathRef = useRef<SVGPathElement>(null);
  const leftSleevePathRef = useRef<SVGPathElement>(null);
  const rightSleevePathRef = useRef<SVGPathElement>(null);
  const knurlingPrimaryPathRef = useRef<SVGPathElement>(null);
  const knurlingSecondaryPathRef = useRef<SVGPathElement>(null);
  const ringGroovesPathRef = useRef<SVGPathElement>(null);
  const contactSheenPathRef = useRef<SVGPathElement>(null);
  const lockoutPulsePathRef = useRef<SVGPathElement>(null);

  const ctaAnchorRef = useRef<HTMLDivElement>(null);
  const ctaLinkRef = useRef<HTMLAnchorElement>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);

  const initialRestingDeflection = useMemo(
    () =>
      loadKgToDeflectionPx(
        RESTING_LOAD_KG,
        resolveMaxDeflectionPx(DEFAULT_STAGE_WIDTH),
      ),
    [],
  );

  const initialSnapshot = useMemo(
    () =>
      buildBarbellGeometrySnapshot({
        widthPx: DEFAULT_STAGE_WIDTH,
        baselineY: DEFAULT_BASELINE_Y,
        deflectionPx: initialRestingDeflection,
        loadXRatio: 0.5,
      }),
    [initialRestingDeflection],
  );

  const initialReadout = `${RESTING_LOAD_KG} ${labels.kgUnit}`;

  const simRef = useRef<SimulationRefState>({
    width: DEFAULT_STAGE_WIDTH,
    height: DEFAULT_STAGE_HEIGHT,
    baselineY: DEFAULT_BASELINE_Y,
    dpr: 1,
    deflection: { value: initialRestingDeflection, velocity: 0 },
    loadX: { value: 0.5, velocity: 0 },
    magX: { value: 0, velocity: 0 },
    magY: { value: 0, velocity: 0 },
    targetDeflection: initialRestingDeflection,
    targetLoadX: 0.5,
    targetMagX: 0,
    targetMagY: 0,
    pointerInside: false,
    isLockedOut: false,
    lockoutPulse: 0,
    isVisible: false,
    isTabHidden: false,
    hasRackDropped: false,
    lastTimestamp: 0,
    lastReadoutText: initialReadout,
    chalk: [],
    chalkSpawnCooldown: 0,
    rafId: null,
  });

  useEffect(() => {
    const container = containerRef.current;
    const horizon = horizonRef.current;
    const svg = svgRef.current;
    const canvas = canvasRef.current;
    if (!container || !horizon || !svg) return;

    const sim = simRef.current;
    const ctx2d = canvas ? canvas.getContext("2d") : null;

    const applyGeometryToDom = (
      deflectionPx: number,
      loadXRatio: number,
      magX: number,
      magY: number,
      pulseOpacity: number,
    ): void => {
      const snapshot = buildBarbellGeometrySnapshot({
        widthPx: sim.width,
        baselineY: sim.baselineY,
        deflectionPx,
        loadXRatio,
      });

      shadowPathRef.current?.setAttribute("d", snapshot.shadowPath);
      shaftPathRef.current?.setAttribute("d", snapshot.shaftPath);
      specularPathRef.current?.setAttribute("d", snapshot.specularPath);
      leftSleevePathRef.current?.setAttribute("d", snapshot.leftSleevePath);
      rightSleevePathRef.current?.setAttribute("d", snapshot.rightSleevePath);
      knurlingPrimaryPathRef.current?.setAttribute(
        "d",
        snapshot.knurlingPrimaryPath,
      );
      knurlingSecondaryPathRef.current?.setAttribute(
        "d",
        snapshot.knurlingSecondaryPath,
      );
      ringGroovesPathRef.current?.setAttribute("d", snapshot.ringGroovesPath);
      contactSheenPathRef.current?.setAttribute("d", snapshot.contactSheenPath);

      if (lockoutPulsePathRef.current) {
        lockoutPulsePathRef.current.setAttribute("d", snapshot.shaftPath);
        lockoutPulsePathRef.current.setAttribute(
          "stroke-opacity",
          pulseOpacity.toFixed(3),
        );
      }

      if (ctaAnchorRef.current) {
        const yOffset = snapshot.centerDeflectionPx + magY;
        ctaAnchorRef.current.style.transform = `translate3d(${magX.toFixed(2)}px, ${yOffset.toFixed(2)}px, 0)`;
      }
    };

    const syncReadout = (deflectionPx: number): void => {
      const node = readoutRef.current;
      if (!node) return;
      const nextText = sim.isLockedOut
        ? labels.lockoutLabel
        : `${deflectionPxToLoadKg(deflectionPx, resolveMaxDeflectionPx(sim.width))} ${labels.kgUnit}`;
      if (nextText !== sim.lastReadoutText) {
        sim.lastReadoutText = nextText;
        node.textContent = nextText;
      }
    };

    const measureStage = (): void => {
      const rect = horizon.getBoundingClientRect();
      const nextWidth = Math.max(280, Math.round(rect.width));
      const nextHeight = Math.max(168, Math.round(rect.height));
      const nextBaseline = Math.round(nextHeight * 0.434);
      const nextDpr = clampCanvasDpr(window.devicePixelRatio || 1);

      sim.width = nextWidth;
      sim.height = nextHeight;
      sim.baselineY = nextBaseline;
      sim.dpr = nextDpr;

      svg.setAttribute("viewBox", `0 0 ${nextWidth} ${nextHeight}`);

      if (canvas && ctx2d) {
        canvas.width = Math.round(nextWidth * nextDpr);
        canvas.height = Math.round(nextHeight * nextDpr);
        ctx2d.setTransform(nextDpr, 0, 0, nextDpr, 0, 0);
        if (prefersReducedMotion) {
          ctx2d.clearRect(0, 0, nextWidth, nextHeight);
        }
      }

      const maxDefl = resolveMaxDeflectionPx(nextWidth);
      const restingDefl = loadKgToDeflectionPx(RESTING_LOAD_KG, maxDefl);
      if (prefersReducedMotion) {
        sim.deflection = { value: restingDefl, velocity: 0 };
        sim.targetDeflection = restingDefl;
        sim.loadX = { value: 0.5, velocity: 0 };
        sim.targetLoadX = 0.5;
        applyGeometryToDom(restingDefl, 0.5, 0, 0, sim.isLockedOut ? 0.55 : 0);
        syncReadout(restingDefl);
        return;
      }

      if (!sim.pointerInside && !sim.isLockedOut) {
        sim.targetDeflection = restingDefl;
      }
      applyGeometryToDom(
        sim.deflection.value,
        sim.loadX.value,
        sim.magX.value,
        sim.magY.value,
        sim.lockoutPulse,
      );
    };

    const stopLoop = (): void => {
      if (sim.rafId !== null) {
        window.cancelAnimationFrame(sim.rafId);
        sim.rafId = null;
      }
      sim.lastTimestamp = 0;
    };

    const tick = (timestamp: number): void => {
      sim.rafId = null;
      if (prefersReducedMotion || !sim.isVisible || sim.isTabHidden) {
        sim.lastTimestamp = 0;
        return;
      }

      const dt =
        sim.lastTimestamp > 0
          ? clampNumber((timestamp - sim.lastTimestamp) / 1000, 0.001, 0.032)
          : 1 / 60;
      sim.lastTimestamp = timestamp;

      const barSpring = sim.isLockedOut
        ? BARBELL_LOCKOUT_SPRING
        : BARBELL_WHIP_SPRING;
      sim.deflection = stepSpring(
        sim.deflection,
        sim.targetDeflection,
        barSpring,
        dt,
      );
      sim.loadX = stepSpring(sim.loadX, sim.targetLoadX, LOAD_X_SPRING, dt);
      sim.magX = stepSpring(sim.magX, sim.targetMagX, MAGNETIC_CTA_SPRING, dt);
      sim.magY = stepSpring(sim.magY, sim.targetMagY, MAGNETIC_CTA_SPRING, dt);

      const pulseTarget = sim.isLockedOut ? 0.72 : 0;
      const pulseSpeed = sim.isLockedOut ? 9 : 4.5;
      sim.lockoutPulse +=
        (pulseTarget - sim.lockoutPulse) * Math.min(1, dt * pulseSpeed);
      if (Math.abs(sim.lockoutPulse - pulseTarget) < 0.003) {
        sim.lockoutPulse = pulseTarget;
      }

      // Emit sparse chalk dust when steel whip velocity spikes
      sim.chalkSpawnCooldown = Math.max(0, sim.chalkSpawnCooldown - dt);
      const whipSpeed = Math.abs(sim.deflection.velocity);
      if (whipSpeed > 42 && sim.chalkSpawnCooldown <= 0) {
        const apexX = sim.width * sim.loadX.value;
        const apexY =
          sim.baselineY +
          evaluateBeamDeflectionPx(
            sim.loadX.value,
            sim.deflection.value,
            sim.loadX.value,
          );
        spawnChalkSpecks(
          sim.chalk,
          apexX,
          apexY,
          Math.min(220, sim.width * 0.24),
          whipSpeed > 130 ? 4 : 2,
          1,
        );
        sim.chalkSpawnCooldown = 0.06;
      }

      applyGeometryToDom(
        sim.deflection.value,
        sim.loadX.value,
        sim.magX.value,
        sim.magY.value,
        sim.lockoutPulse,
      );
      syncReadout(sim.deflection.value);

      if (ctx2d) {
        ctx2d.clearRect(0, 0, sim.width, sim.height);
        for (let i = sim.chalk.length - 1; i >= 0; i -= 1) {
          const particle = sim.chalk[i];
          if (!particle) continue;
          particle.age += dt;
          if (particle.age >= particle.life) {
            sim.chalk.splice(i, 1);
            continue;
          }
          const progress = particle.age / particle.life;
          const airDrag = Math.max(0, 1 - dt * 1.45);
          particle.vx *= airDrag;
          particle.vy *= Math.max(0, 1 - dt * 0.9);
          particle.x +=
            (particle.vx +
              Math.sin(particle.driftPhase + particle.age * 3.1) * 4.5) *
            dt;
          particle.y += particle.vy * dt;

          const fadeIn = Math.min(1, progress * 5);
          const fadeOut = (1 - progress) * (1 - progress);
          const alpha = particle.alpha * fadeIn * fadeOut;

          if (alpha > 0.004) {
            ctx2d.fillStyle = `rgba(229, 233, 238, ${alpha.toFixed(3)})`;
            ctx2d.beginPath();
            ctx2d.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
            ctx2d.fill();
          }
        }
      }

      const settled =
        Math.abs(sim.deflection.value - sim.targetDeflection) < 0.01 &&
        Math.abs(sim.deflection.velocity) < 0.01 &&
        Math.abs(sim.loadX.value - sim.targetLoadX) < 0.001 &&
        Math.abs(sim.loadX.velocity) < 0.001 &&
        Math.abs(sim.magX.value - sim.targetMagX) < 0.01 &&
        Math.abs(sim.magY.value - sim.targetMagY) < 0.01 &&
        Math.abs(sim.lockoutPulse - pulseTarget) < 0.004 &&
        sim.chalk.length === 0;

      if (!settled) {
        sim.rafId = window.requestAnimationFrame(tick);
      } else {
        sim.lastTimestamp = 0;
      }
    };

    const ensureRunning = (): void => {
      if (prefersReducedMotion || !sim.isVisible || sim.isTabHidden) return;
      if (sim.rafId === null) {
        sim.rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = (): void => {
      sim.isTabHidden = document.hidden;
      if (sim.isTabHidden) {
        stopLoop();
      } else {
        ensureRunning();
      }
    };

    const handlePointerMove = (event: PointerEvent): void => {
      if (prefersReducedMotion || event.pointerType === "touch") return;
      const horizonRect = horizon.getBoundingClientRect();
      if (horizonRect.width <= 0) return;

      sim.pointerInside = true;
      const u = clampNumber(
        (event.clientX - horizonRect.left) / horizonRect.width,
        0,
        1,
      );
      const verticalDelta = clampNumber(
        (event.clientY - (horizonRect.top + sim.baselineY)) /
          Math.max(90, horizonRect.height * 0.6),
        -0.4,
        1,
      );

      if (sim.isLockedOut) {
        sim.targetDeflection = 0;
        sim.targetLoadX = 0.5;
        const ctaRect = ctaLinkRef.current?.getBoundingClientRect();
        if (ctaRect && ctaRect.width > 0 && ctaRect.height > 0) {
          const dx =
            (event.clientX - (ctaRect.left + ctaRect.width * 0.5)) * 0.14;
          const dy =
            (event.clientY - (ctaRect.top + ctaRect.height * 0.5)) * 0.18;
          const clamped = clampMagneticOffset(dx, dy, MAX_MAGNETIC_OFFSET_PX);
          sim.targetMagX = clamped.x;
          sim.targetMagY = clamped.y;
        }
      } else {
        const loadKg = computePointerLoadKg(u, verticalDelta);
        const maxDefl = resolveMaxDeflectionPx(sim.width);
        sim.targetDeflection = loadKgToDeflectionPx(loadKg, maxDefl);
        sim.targetLoadX = clampLoadXRatio(u);
        sim.targetMagX = 0;
        sim.targetMagY = 0;
      }

      ensureRunning();
    };

    const handlePointerLeave = (): void => {
      if (prefersReducedMotion) return;
      sim.pointerInside = false;
      sim.targetLoadX = 0.5;
      sim.targetMagX = 0;
      sim.targetMagY = 0;
      if (!sim.isLockedOut) {
        const maxDefl = resolveMaxDeflectionPx(sim.width);
        sim.targetDeflection = loadKgToDeflectionPx(RESTING_LOAD_KG, maxDefl);
      }
      ensureRunning();
    };

    const handleTouchHorizonPulse = (event: PointerEvent): void => {
      if (prefersReducedMotion || event.pointerType !== "touch") return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("a")) return;

      const horizonRect = horizon.getBoundingClientRect();
      const tapU =
        horizonRect.width > 0
          ? clampLoadXRatio(
              (event.clientX - horizonRect.left) / horizonRect.width,
            )
          : 0.5;
      sim.targetLoadX = tapU;
      sim.deflection = {
        value: sim.deflection.value,
        velocity: sim.deflection.velocity + 190,
      };
      spawnChalkSpecks(
        sim.chalk,
        sim.width * tapU,
        sim.baselineY + sim.deflection.value,
        110,
        12,
        1.1,
      );
      ensureRunning();
    };

    const handleLockoutEngage = (): void => {
      sim.isLockedOut = true;
      setIsLockedOutVisual(true);
      if (prefersReducedMotion) {
        syncReadout(sim.deflection.value);
        applyGeometryToDom(sim.deflection.value, 0.5, 0, 0, 0.55);
        return;
      }

      sim.targetDeflection = 0;
      sim.targetLoadX = 0.5;
      spawnChalkSpecks(
        sim.chalk,
        sim.width * 0.5,
        sim.baselineY + sim.deflection.value * 0.5,
        Math.min(340, sim.width * 0.36),
        18,
        1.35,
      );
      syncReadout(0);
      ensureRunning();
    };

    const handleLockoutRelease = (): void => {
      sim.isLockedOut = false;
      setIsLockedOutVisual(false);
      sim.targetMagX = 0;
      sim.targetMagY = 0;
      const maxDefl = resolveMaxDeflectionPx(sim.width);
      const restingDefl = loadKgToDeflectionPx(RESTING_LOAD_KG, maxDefl);
      if (prefersReducedMotion) {
        syncReadout(restingDefl);
        applyGeometryToDom(restingDefl, 0.5, 0, 0, 0);
        return;
      }
      sim.targetDeflection = restingDefl;
      syncReadout(sim.deflection.value);
      ensureRunning();
    };

    measureStage();

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            measureStage();
          })
        : null;
    resizeObserver?.observe(horizon);

    const intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              sim.isVisible = entry.isIntersecting;
              if (sim.isVisible) {
                if (!sim.hasRackDropped && !prefersReducedMotion) {
                  sim.hasRackDropped = true;
                  const maxDefl = resolveMaxDeflectionPx(sim.width);
                  const restingDefl = loadKgToDeflectionPx(
                    RESTING_LOAD_KG,
                    maxDefl,
                  );
                  // Weighted rack-drop settle oscillation on first viewport entry
                  sim.deflection = {
                    value: restingDefl * 0.12,
                    velocity: 280,
                  };
                  sim.targetDeflection = restingDefl;
                  spawnChalkSpecks(
                    sim.chalk,
                    sim.width * 0.5,
                    sim.baselineY + restingDefl * 0.6,
                    Math.min(360, sim.width * 0.38),
                    24,
                    1.2,
                  );
                }
                ensureRunning();
              } else {
                stopLoop();
              }
            },
            { threshold: 0.22 },
          )
        : null;
    intersectionObserver?.observe(container);

    const ctaEl = ctaLinkRef.current;
    container.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    container.addEventListener("pointerleave", handlePointerLeave, {
      passive: true,
    });
    horizon.addEventListener("pointerdown", handleTouchHorizonPulse, {
      passive: true,
    });
    ctaEl?.addEventListener("pointerenter", handleLockoutEngage);
    ctaEl?.addEventListener("pointerleave", handleLockoutRelease);
    ctaEl?.addEventListener("focus", handleLockoutEngage);
    ctaEl?.addEventListener("blur", handleLockoutRelease);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      stopLoop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      horizon.removeEventListener("pointerdown", handleTouchHorizonPulse);
      ctaEl?.removeEventListener("pointerenter", handleLockoutEngage);
      ctaEl?.removeEventListener("pointerleave", handleLockoutRelease);
      ctaEl?.removeEventListener("focus", handleLockoutEngage);
      ctaEl?.removeEventListener("blur", handleLockoutRelease);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [labels.kgUnit, labels.lockoutLabel, prefersReducedMotion]);

  const shaftGradId = `titanium-shaft-${uid}`;
  const sheenGradId = `lime-contact-${uid}`;
  const pulseGradId = `lockout-pulse-${uid}`;
  const sleeveGradId = `collar-sleeve-${uid}`;

  return (
    <div
      ref={containerRef}
      data-slot="closing-cta-stage"
      data-lockout={isLockedOutVisual ? "true" : "false"}
      className="relative flex min-h-[clamp(620px,84svh,820px)] w-full touch-pan-y flex-col items-center justify-center overflow-x-clip py-20 sm:py-28"
    >
      {/* Calibrated monochrome overhead studio chiaroscuro (zero neon blob) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(62%_46%_at_50%_26%,rgba(243,244,239,0.032)_0%,transparent_72%)]"
      />

      {/* 1. Upper Center — Quiet Chapter Index + Monumental Commanding Headline */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1380px] flex-col items-center gap-4 px-6 text-center lg:px-10">
        <span
          data-slot="closing-cta-chapter"
          className="font-mono text-xs font-medium tracking-[0.18em] text-muted-foreground tabular-nums"
        >
          {labels.chapterIndex}
        </span>

        <h2
          id="closing-cta-heading"
          data-slot="closing-cta-heading"
          className="font-display text-[clamp(2.8rem,6.2vw,5.5rem)] leading-[0.94] font-bold tracking-[-0.045em] text-foreground uppercase text-balance"
        >
          {labels.heading}
        </h2>
      </div>

      {/* 2. Middle Full-Bleed Horizon — Elastic Titanium Steel Barbell + Apex Pill CTA */}
      <div
        ref={horizonRef}
        data-slot="tension-horizon"
        className="relative z-10 mt-6 flex h-[188px] w-full items-center justify-center sm:mt-8 sm:h-[212px]"
      >
        {/* Sparse 2D Magnesia Chalk Mist Layer (WebGL-free) */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          data-slot="tension-chalk-canvas"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {/* Full-Bleed Multi-Layer Native SVG Olympic Steel Barbell */}
        <svg
          ref={svgRef}
          role="img"
          aria-label={labels.barbellAriaLabel}
          data-slot="tension-horizon-svg"
          viewBox={`0 0 ${DEFAULT_STAGE_WIDTH} ${DEFAULT_STAGE_HEIGHT}`}
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <defs>
            {/* Cylindrical Brushed Titanium Steel Shaft Gradient */}
            <linearGradient id={shaftGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2A2E35" />
              <stop offset="14%" stopColor="#5B626E" />
              <stop offset="34%" stopColor="#9EA6B2" />
              <stop offset="50%" stopColor="#D8DDE4" />
              <stop offset="66%" stopColor="#9EA6B2" />
              <stop offset="86%" stopColor="#5B626E" />
              <stop offset="100%" stopColor="#2A2E35" />
            </linearGradient>

            {/* Outer Machined Collar Sleeves */}
            <linearGradient id={sleeveGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1D2026" />
              <stop offset="50%" stopColor="#4A505C" />
              <stop offset="100%" stopColor="#2A2E35" />
            </linearGradient>

            {/* Surgical #C8FF00 Bottom Contact Sheen Strictly Under Center Pill */}
            <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity="0" />
              <stop offset="22%" stopColor="var(--brand)" stopOpacity="0.62" />
              <stop offset="50%" stopColor="var(--brand)" stopOpacity="0.96" />
              <stop offset="78%" stopColor="var(--brand)" stopOpacity="0.62" />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
            </linearGradient>

            {/* Fine #C8FF00 Lockout Highlight Pulse Traveling Along Taut Shaft */}
            <linearGradient id={pulseGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity="0" />
              <stop offset="16%" stopColor="var(--brand)" stopOpacity="0.38" />
              <stop offset="50%" stopColor="var(--brand)" stopOpacity="0.95" />
              <stop offset="84%" stopColor="var(--brand)" stopOpacity="0.38" />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Under-shaft machined depth shadow */}
          <path
            ref={shadowPathRef}
            d={initialSnapshot.shadowPath}
            fill="none"
            stroke="#040507"
            strokeWidth="5.2"
            strokeLinecap="butt"
          />

          {/* Outer machined barbell sleeve collars */}
          <path
            ref={leftSleevePathRef}
            d={initialSnapshot.leftSleevePath}
            fill="none"
            stroke={`url(#${sleeveGradId})`}
            strokeWidth="6.5"
            strokeLinecap="butt"
          />
          <path
            ref={rightSleevePathRef}
            d={initialSnapshot.rightSleevePath}
            fill="none"
            stroke={`url(#${sleeveGradId})`}
            strokeWidth="6.5"
            strokeLinecap="butt"
          />

          {/* Main brushed titanium steel shaft */}
          <path
            ref={shaftPathRef}
            data-slot="tension-steel-shaft"
            d={initialSnapshot.shaftPath}
            fill="none"
            stroke={`url(#${shaftGradId})`}
            strokeWidth="3.2"
            strokeLinecap="butt"
          />

          {/* Hairline specular top edge highlight */}
          <path
            ref={specularPathRef}
            d={initialSnapshot.specularPath}
            fill="none"
            stroke="#E5E9EF"
            strokeOpacity="0.56"
            strokeWidth="0.85"
            strokeLinecap="butt"
          />

          {/* Symmetrical 810MM Powerlifting Knurling Rings (tangent-tracking micro-ticks) */}
          <path
            ref={knurlingSecondaryPathRef}
            data-slot="tension-knurling-secondary"
            d={initialSnapshot.knurlingSecondaryPath}
            fill="none"
            stroke="#525864"
            strokeOpacity="0.72"
            strokeWidth="1"
            strokeLinecap="square"
          />
          <path
            ref={knurlingPrimaryPathRef}
            data-slot="tension-knurling-primary"
            d={initialSnapshot.knurlingPrimaryPath}
            fill="none"
            stroke="#AEB5C0"
            strokeOpacity="0.84"
            strokeWidth="1.05"
            strokeLinecap="square"
          />

          {/* Precision 810MM smooth powerlifting ring groove markers */}
          <path
            ref={ringGroovesPathRef}
            data-slot="tension-ring-grooves"
            d={initialSnapshot.ringGroovesPath}
            fill="none"
            stroke="#D8DDE4"
            strokeOpacity="0.65"
            strokeWidth="1.15"
            strokeLinecap="butt"
          />

          {/* Localized #C8FF00 edge reflection strictly on bottom rim under central pill */}
          <path
            ref={contactSheenPathRef}
            data-slot="tension-contact-sheen"
            d={initialSnapshot.contactSheenPath}
            fill="none"
            stroke={`url(#${sheenGradId})`}
            strokeWidth="1.65"
            strokeLinecap="round"
          />

          {/* Fine #C8FF00 Lockout shaft charge line (illuminates on CTA hover/focus) */}
          <path
            ref={lockoutPulsePathRef}
            data-slot="tension-lockout-pulse"
            d={initialSnapshot.shaftPath}
            fill="none"
            stroke={`url(#${pulseGradId})`}
            strokeWidth="1.5"
            strokeOpacity={isLockedOutVisual ? "0.72" : "0"}
            strokeLinecap="butt"
          />
        </svg>

        {/* Whisper-Quiet Far-Left (810MM) & Far-Right (Live Load / LOCKOUT) Telemetry */}
        <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 mx-auto flex w-full max-w-[1380px] items-center justify-between px-6 sm:inset-y-0 sm:bottom-auto lg:px-10">
          <span
            data-slot="closing-cta-spec-left"
            className="font-mono text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase tabular-nums sm:translate-y-7"
          >
            {labels.specLeft}
          </span>

          <span
            ref={readoutRef}
            aria-live="off"
            data-slot="closing-cta-load-readout"
            data-lockout={isLockedOutVisual ? "true" : "false"}
            className={`font-mono text-[11px] font-medium tracking-[0.16em] uppercase tabular-nums transition-colors duration-(--motion-fast) sm:translate-y-7 ${
              isLockedOutVisual ? "text-brand" : "text-muted-foreground"
            }`}
          >
            {initialReadout}
          </span>
        </div>

        {/* 3. Exact Center Apex — Single Dominant Solid #C8FF00 Pill CTA */}
        <div className="absolute top-[43.4%] left-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
          <div
            ref={ctaAnchorRef}
            data-slot="closing-cta-apex-anchor"
            style={{
              transform: `translate3d(0px, ${initialSnapshot.centerDeflectionPx.toFixed(2)}px, 0)`,
            }}
            className="will-change-transform"
          >
            <a
              ref={ctaLinkRef}
              href={primaryHref}
              data-full-document-link="true"
              data-slot="closing-cta-primary"
              className="group inline-flex min-h-14 cursor-pointer items-center justify-center gap-3 rounded-full bg-brand px-8 text-[15px] font-semibold tracking-[-0.01em] whitespace-nowrap text-primary-foreground shadow-[0_14px_34px_rgba(9,10,12,0.72)] transition-[background-color,transform] duration-(--motion-fast) hover:bg-brand/92 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.97] motion-reduce:transition-none"
            >
              <span>{labels.primaryCta}</span>
              <span
                aria-hidden="true"
                className="inline-block text-base leading-none font-semibold transition-transform duration-(--motion-standard) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transform-none"
              >
                →
              </span>
            </a>
          </div>
        </div>
      </div>

      {/* 4. Lower Center — Honest Mono Fact Strip + Quiet Secondary Atlas Route */}
      <div className="relative z-10 mx-auto mt-8 flex w-full max-w-[1380px] flex-col items-center gap-5 px-6 text-center sm:mt-10 lg:px-10">
        <ul
          data-slot="closing-cta-facts"
          className="flex flex-col items-center justify-center gap-y-1.5 font-mono text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase tabular-nums sm:flex-row sm:flex-wrap sm:gap-x-3"
        >
          <li>{labels.factBase}</li>
          <li
            aria-hidden="true"
            className="hidden text-foreground/25 sm:inline"
          >
            ·
          </li>
          <li>{labels.factNoCard}</li>
          <li
            aria-hidden="true"
            className="hidden text-foreground/25 sm:inline"
          >
            ·
          </li>
          <li>{labels.factCancel}</li>
        </ul>

        <a
          href={secondaryHref}
          data-full-document-link="true"
          data-slot="closing-cta-secondary"
          className="group inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 px-4 text-sm font-medium tracking-[-0.01em] whitespace-nowrap text-foreground/80 transition-colors duration-(--motion-fast) hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          <span>{labels.secondaryCta}</span>
          <span
            aria-hidden="true"
            className="inline-block transition-transform duration-(--motion-standard) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transform-none"
          >
            →
          </span>
        </a>
      </div>
    </div>
  );
}

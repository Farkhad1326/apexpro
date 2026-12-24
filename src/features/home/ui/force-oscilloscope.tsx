"use client";

import { useEffect, useId, useRef } from "react";
import {
  clampDevicePixelRatio,
  KINETIC_MODES,
  type KineticMode,
} from "@/features/home/ui/kinetic-field-math";
import { cn } from "@/lib/utils";

const TWO_PI = Math.PI * 2;
const TRACE_SAMPLES = 96;
const VIEWBOX_WIDTH = 245;
const VIEWBOX_HEIGHT = 76;
const TRACE_LEFT_RATIO = 0.095;
const TRACE_RIGHT_RATIO = 0.875;
const BASELINE_Y_RATIO = 0.585;
const AMPLITUDE_Y_RATIO = 0.355;

/**
 * Exponential morphing time constant (~130 ms):
 * reaches ~93% convergence in 350 ms and ~97% in 450 ms,
 * matching the background WebGL KineticFieldCanvas cadence.
 */
export const OSCILLOSCOPE_MORPH_TAU_SECONDS = 0.13;

export type OscilloscopeModeProfile = Readonly<{
  /** Continuous cycle propagation speed in Hz (synced to mode biomechanics). */
  cadenceHz: number;
  /** Peak vertical displacement scalar in (0, 1]. */
  amplitude: number;
  /** Trailing phase offset for the faint scientific reference trace. */
  ghostPhaseLag: number;
  /** Curated static phase for SSR and prefers-reduced-motion rendering. */
  staticPhase: number;
}>;

export type OscilloscopeBlendWeights = Readonly<Record<KineticMode, number>>;

type RgbTriplet = Readonly<{
  r: number;
  g: number;
  b: number;
}>;

/**
 * Calibrated telemetry profiles for all three Hero training disciplines:
 * - strength: slow high-torque cadence, wide maximal-force bell peak.
 * - hypertrophy: sustained rhythmic time-under-tension harmonic plateaus.
 * - performance: fast ballistic Rate-of-Force-Development (RFD) double-impulse spikes.
 */
export const OSCILLOSCOPE_MODE_PROFILES: Readonly<
  Record<KineticMode, OscilloscopeModeProfile>
> = {
  strength: {
    cadenceHz: 0.28,
    amplitude: 0.96,
    ghostPhaseLag: 0.085,
    staticPhase: 0.02,
  },
  hypertrophy: {
    cadenceHz: 0.56,
    amplitude: 0.82,
    ghostPhaseLag: 0.11,
    staticPhase: 0.12,
  },
  performance: {
    cadenceHz: 0.96,
    amplitude: 0.98,
    ghostPhaseLag: 0.065,
    staticPhase: 0.06,
  },
};

function clampFinite(
  value: number,
  min: number,
  max: number,
  fallback: number,
): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function positiveFract(value: number): number {
  const mod = value % 1;
  return mod < 0 ? mod + 1 : mod;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clampFinite((x - edge0) / (edge1 - edge0), 0, 1, 0);
  return t * t * (3 - 2 * t);
}

function gaussian(distance: number, width: number): number {
  const ratio = distance / width;
  return Math.exp(-(ratio * ratio));
}

/**
 * Evaluate the normalized biomechanical force curve for a training discipline.
 *
 * - `xNormalized` in [0, 1]: horizontal trace coordinate (left = recent history, right = live head).
 * - `phase`: continuous monotonic cycle offset.
 * - Returns a finite value strictly bounded within [-1, 1].
 */
export function evaluateForceWave(
  mode: KineticMode,
  xNormalized: number,
  phase: number,
): number {
  const x = clampFinite(xNormalized, 0, 1, 0);
  const safePhase = Number.isFinite(phase) ? phase : 0;
  // Taper cleanly from baseline at the trailing left edge while preserving full live amplitude at x = 1.
  const entryEnvelope = smoothstep(0, 0.14, x);

  let raw = 0;

  if (mode === "strength") {
    const u = positiveFract(x * 0.96 + safePhase);
    const eccentricDip = -0.24 * gaussian(u - 0.24, 0.085);
    const maximalBell = 0.94 * gaussian(u - 0.54, 0.145);
    const lockoutShoulder = 0.24 * gaussian(u - 0.71, 0.105);
    raw =
      (eccentricDip + maximalBell + lockoutShoulder) *
      OSCILLOSCOPE_MODE_PROFILES.strength.amplitude;
  } else if (mode === "hypertrophy") {
    const theta = TWO_PI * (x * 2.45 + safePhase);
    // Fundamental + 3rd harmonic produces broad, rounded time-under-tension plateaus.
    const plateauHarmonic = Math.sin(theta) + 0.15 * Math.sin(3 * theta);
    const tempoSkew = 0.06 * Math.sin(2 * theta - 0.4);
    raw =
      (0.16 + 0.62 * plateauHarmonic + tempoSkew) *
      OSCILLOSCOPE_MODE_PROFILES.hypertrophy.amplitude;
  } else {
    const u = positiveFract(x * 1.55 + safePhase);
    const primarySigma = u < 0.24 ? 0.022 : 0.044;
    const primaryImpulse = 0.98 * gaussian(u - 0.24, primarySigma);
    const recoilTrough = -0.36 * gaussian(u - 0.36, 0.032);
    const secondarySigma = u < 0.47 ? 0.021 : 0.04;
    const secondaryImpulse = 0.62 * gaussian(u - 0.47, secondarySigma);
    const dampedSettle = -0.14 * gaussian(u - 0.59, 0.042);
    raw =
      (primaryImpulse + recoilTrough + secondaryImpulse + dampedSettle) *
      OSCILLOSCOPE_MODE_PROFILES.performance.amplitude;
  }

  const clamped = clampFinite(raw * entryEnvelope, -1, 1, 0);
  return clamped === 0 ? 0 : clamped;
}

/** Create an initial one-hot blend weight vector for a given mode. */
export function createOscilloscopeWeights(
  mode: KineticMode,
): OscilloscopeBlendWeights {
  return {
    strength: mode === "strength" ? 1 : 0,
    hypertrophy: mode === "hypertrophy" ? 1 : 0,
    performance: mode === "performance" ? 1 : 0,
  };
}

/**
 * Interruptible, frame-rate-independent exponential weight interpolation.
 * Always blends from the live presentation state so rapid mode switches stay continuous.
 */
export function interpolateOscilloscopeWeights(
  current: OscilloscopeBlendWeights,
  targetMode: KineticMode,
  deltaSeconds: number,
  tauSeconds = OSCILLOSCOPE_MORPH_TAU_SECONDS,
): OscilloscopeBlendWeights {
  const safeDt = clampFinite(deltaSeconds, 0, 1, 0);
  const safeTau = Math.max(0.01, clampFinite(tauSeconds, 0.01, 2, 0.13));
  const alpha = safeDt <= 0 ? 0 : 1 - Math.exp(-safeDt / safeTau);

  const nextStrength =
    clampFinite(current.strength, 0, 1, 0) +
    ((targetMode === "strength" ? 1 : 0) -
      clampFinite(current.strength, 0, 1, 0)) *
      alpha;
  const nextHypertrophy =
    clampFinite(current.hypertrophy, 0, 1, 0) +
    ((targetMode === "hypertrophy" ? 1 : 0) -
      clampFinite(current.hypertrophy, 0, 1, 0)) *
      alpha;
  const nextPerformance =
    clampFinite(current.performance, 0, 1, 0) +
    ((targetMode === "performance" ? 1 : 0) -
      clampFinite(current.performance, 0, 1, 0)) *
      alpha;

  const total = nextStrength + nextHypertrophy + nextPerformance;
  if (total <= 0.0001) {
    return createOscilloscopeWeights(targetMode);
  }

  return {
    strength: nextStrength / total,
    hypertrophy: nextHypertrophy / total,
    performance: nextPerformance / total,
  };
}

/** Evaluate the smoothly morphed force curve across the active mode blend weights. */
export function evaluateBlendedForceWave(
  weights: OscilloscopeBlendWeights,
  xNormalized: number,
  phase: number,
): number {
  const total =
    weights.strength * evaluateForceWave("strength", xNormalized, phase) +
    weights.hypertrophy * evaluateForceWave("hypertrophy", xNormalized, phase) +
    weights.performance * evaluateForceWave("performance", xNormalized, phase);
  return clampFinite(total, -1, 1, 0);
}

function getTraceGeometry(width: number, height: number) {
  const leftX = width * TRACE_LEFT_RATIO;
  const rightX = width * TRACE_RIGHT_RATIO;
  const spanX = Math.max(1, rightX - leftX);
  const baselineY = height * BASELINE_Y_RATIO;
  const ampPx = height * AMPLITUDE_Y_RATIO;
  return { leftX, rightX, spanX, baselineY, ampPx };
}

/** Build a crisp SVG path string for static SSR and prefers-reduced-motion rendering. */
export function buildForceWavePath(
  mode: KineticMode,
  phase: number,
  width = VIEWBOX_WIDTH,
  height = VIEWBOX_HEIGHT,
  sampleCount = TRACE_SAMPLES,
): string {
  const steps = Math.max(8, Math.round(sampleCount));
  const { leftX, spanX, baselineY, ampPx } = getTraceGeometry(width, height);
  const parts: string[] = [];

  for (let i = 0; i <= steps; i += 1) {
    const xNorm = i / steps;
    const force = evaluateForceWave(mode, xNorm, phase);
    const px = leftX + xNorm * spanX;
    const py = baselineY - force * ampPx;
    parts.push(`${i === 0 ? "M" : "L"}${px.toFixed(2)} ${py.toFixed(2)}`);
  }

  return parts.join(" ");
}

function buildForceAreaPath(
  mode: KineticMode,
  phase: number,
  width = VIEWBOX_WIDTH,
  height = VIEWBOX_HEIGHT,
  sampleCount = TRACE_SAMPLES,
): string {
  const linePath = buildForceWavePath(mode, phase, width, height, sampleCount);
  const { leftX, rightX, baselineY } = getTraceGeometry(width, height);
  return `${linePath} L${rightX.toFixed(2)} ${baselineY.toFixed(2)} L${leftX.toFixed(2)} ${baselineY.toFixed(2)} Z`;
}

function parseCssColorToRgb(raw: string, fallback: RgbTriplet): RgbTriplet {
  const value = raw.trim().toLowerCase();
  if (value.startsWith("#")) {
    const hex = value.slice(1);
    if (hex.length === 3) {
      const r = Number.parseInt(`${hex[0]}${hex[0]}`, 16);
      const g = Number.parseInt(`${hex[1]}${hex[1]}`, 16);
      const b = Number.parseInt(`${hex[2]}${hex[2]}`, 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        return { r, g, b };
      }
    } else if (hex.length === 6) {
      const r = Number.parseInt(hex.slice(0, 2), 16);
      const g = Number.parseInt(hex.slice(2, 4), 16);
      const b = Number.parseInt(hex.slice(4, 6), 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        return { r, g, b };
      }
    }
  }

  const rgbMatch = value.match(
    /^rgba?\(\s*(\d+(?:\.\d+)?)\s*[\s,]\s*(\d+(?:\.\d+)?)\s*[\s,]\s*(\d+(?:\.\d+)?)/,
  );
  if (rgbMatch) {
    const r = Math.round(Number(rgbMatch[1]));
    const g = Math.round(Number(rgbMatch[2]));
    const b = Math.round(Number(rgbMatch[3]));
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }

  return fallback;
}

function rgba({ r, g, b }: RgbTriplet, alpha: number): string {
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const GRATICULE_TICK_DIVISIONS = [
  { ratio: 0.0, major: true },
  { ratio: 0.125, major: false },
  { ratio: 0.25, major: true },
  { ratio: 0.375, major: false },
  { ratio: 0.5, major: true },
  { ratio: 0.625, major: false },
  { ratio: 0.75, major: true },
  { ratio: 0.875, major: false },
  { ratio: 1.0, major: true },
] as const;

export type ForceOscilloscopeProps = Readonly<{
  mode: KineticMode;
  className?: string;
}>;

/**
 * Porsche Design-grade inline Biomechanical Force Oscilloscope Capsule.
 *
 * - Solid matte anodized double-bezel housing (zero glassmorphism).
 * - Strictly `aria-hidden="true"` so the surrounding `<h1>` accessible name stays clean.
 * - Zero per-frame React re-renders: live wave motion runs inside a DPR-clamped `[1, 2]`
 *   Canvas 2D `requestAnimationFrame` loop paused via `IntersectionObserver` + `visibilitychange`.
 * - Under `prefers-reduced-motion: reduce` (or SSR / no-JS), renders a crisp static SVG
 *   biomechanical curve for the active mode with zero rAF loop.
 */
export function ForceOscilloscope({ mode, className }: ForceOscilloscopeProps) {
  const reactId = useId().replaceAll(":", "");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticTraceRef = useRef<SVGGElement | null>(null);
  const modeRef = useRef<KineticMode>(mode);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotionMedia = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let prefersReducedMotion = reducedMotionMedia.matches;
    let inViewport = true;
    let tabVisible = document.visibilityState !== "hidden";
    let rafId: number | null = null;

    const rootStyles = window.getComputedStyle(document.documentElement);
    const brandRgb = parseCssColorToRgb(
      rootStyles.getPropertyValue("--brand"),
      {
        r: 200,
        g: 255,
        b: 0,
      },
    );
    const foregroundRgb = parseCssColorToRgb(
      rootStyles.getPropertyValue("--foreground"),
      {
        r: 243,
        g: 244,
        b: 239,
      },
    );

    let logicalWidth = VIEWBOX_WIDTH;
    let logicalHeight = VIEWBOX_HEIGHT;
    let activeDpr = clampDevicePixelRatio(window.devicePixelRatio);

    let weights = createOscilloscopeWeights(modeRef.current);
    let phase = OSCILLOSCOPE_MODE_PROFILES[modeRef.current].staticPhase;
    let lastTimestamp = performance.now();

    const setStaticFallbackVisible = (visible: boolean) => {
      if (staticTraceRef.current) {
        staticTraceRef.current.style.opacity = visible ? "1" : "0";
      }
    };

    const clearCanvas = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      logicalWidth = rect.width;
      logicalHeight = rect.height;
      activeDpr = clampDevicePixelRatio(window.devicePixelRatio);
      const pixelWidth = Math.max(1, Math.round(logicalWidth * activeDpr));
      const pixelHeight = Math.max(1, Math.round(logicalHeight * activeDpr));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const renderFrame = (timestamp: number) => {
      rafId = null;
      if (prefersReducedMotion || !inViewport || !tabVisible) {
        return;
      }

      const deltaSeconds = Math.min(
        0.05,
        Math.max(0.001, (timestamp - lastTimestamp) * 0.001),
      );
      lastTimestamp = timestamp;

      weights = interpolateOscilloscopeWeights(
        weights,
        modeRef.current,
        deltaSeconds,
      );

      let blendedCadence = 0;
      let blendedGhostLag = 0;
      for (const modeKey of KINETIC_MODES) {
        const w = weights[modeKey];
        const profile = OSCILLOSCOPE_MODE_PROFILES[modeKey];
        blendedCadence += w * profile.cadenceHz;
        blendedGhostLag += w * profile.ghostPhaseLag;
      }
      phase += deltaSeconds * blendedCadence;

      const width = logicalWidth;
      const height = logicalHeight;
      const { leftX, rightX, spanX, baselineY, ampPx } = getTraceGeometry(
        width,
        height,
      );

      ctx.setTransform(activeDpr, 0, 0, activeDpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // 1. Subtle vertical gradient fade below the primary force trace
      const peakCeilingY = baselineY - ampPx;
      const areaGradient = ctx.createLinearGradient(
        0,
        peakCeilingY,
        0,
        baselineY + ampPx * 0.3,
      );
      areaGradient.addColorStop(0, rgba(brandRgb, 0.15));
      areaGradient.addColorStop(0.72, rgba(brandRgb, 0.03));
      areaGradient.addColorStop(1, rgba(brandRgb, 0));

      ctx.beginPath();
      for (let i = 0; i <= TRACE_SAMPLES; i += 1) {
        const xNorm = i / TRACE_SAMPLES;
        const force = evaluateBlendedForceWave(weights, xNorm, phase);
        const px = leftX + xNorm * spanX;
        const py = baselineY - force * ampPx;
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.lineTo(rightX, baselineY);
      ctx.lineTo(leftX, baselineY);
      ctx.closePath();
      ctx.fillStyle = areaGradient;
      ctx.fill();

      // 2. Faint trailing ghost reference trace (1px) for scientific depth
      const ghostPhase = phase - blendedGhostLag;
      ctx.beginPath();
      for (let i = 0; i <= TRACE_SAMPLES; i += 1) {
        const xNorm = i / TRACE_SAMPLES;
        const ghostForce = evaluateBlendedForceWave(weights, xNorm, ghostPhase);
        const px = leftX + xNorm * spanX;
        const py = baselineY - ghostForce * ampPx;
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.strokeStyle = rgba(foregroundRgb, 0.16);
      ctx.lineWidth = 1;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();

      // 3. Crisp primary brand waveform stroke with trailing-to-leading phosphor ramp
      const traceStrokeGradient = ctx.createLinearGradient(leftX, 0, rightX, 0);
      traceStrokeGradient.addColorStop(0, rgba(brandRgb, 0.16));
      traceStrokeGradient.addColorStop(0.22, rgba(brandRgb, 0.72));
      traceStrokeGradient.addColorStop(0.84, rgba(brandRgb, 0.96));
      traceStrokeGradient.addColorStop(1, rgba(brandRgb, 1));

      let leadY = baselineY;
      let leadForce = 0;
      ctx.beginPath();
      for (let i = 0; i <= TRACE_SAMPLES; i += 1) {
        const xNorm = i / TRACE_SAMPLES;
        const force = evaluateBlendedForceWave(weights, xNorm, phase);
        const px = leftX + xNorm * spanX;
        const py = baselineY - force * ampPx;
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
        if (i === TRACE_SAMPLES) {
          leadY = py;
          leadForce = force;
        }
      }
      ctx.strokeStyle = traceStrokeGradient;
      ctx.lineWidth = 1.85;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();

      // 4. Restrained 3px leading-edge peak pulse dot + crisp micro reticle halo
      const positiveImpulse = Math.max(0, leadForce);
      ctx.beginPath();
      ctx.arc(rightX, leadY, 3.6 + positiveImpulse * 0.9, 0, TWO_PI);
      ctx.strokeStyle = rgba(brandRgb, 0.2 + positiveImpulse * 0.24);
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(rightX, leadY, 1.55, 0, TWO_PI);
      ctx.fillStyle = rgba(brandRgb, 1);
      ctx.fill();

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const syncLoop = () => {
      if (prefersReducedMotion) {
        stopLoop();
        clearCanvas();
        setStaticFallbackVisible(true);
        return;
      }

      if (inViewport && tabVisible) {
        resizeCanvas();
        setStaticFallbackVisible(false);
        if (rafId === null) {
          lastTimestamp = performance.now();
          rafId = window.requestAnimationFrame(renderFrame);
        }
      } else {
        stopLoop();
      }
    };

    const handleVisibilityChange = () => {
      tabVisible = document.visibilityState !== "hidden";
      syncLoop();
    };

    const handleReducedMotionChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
      syncLoop();
    };

    const intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              inViewport = entries.some((entry) => entry.isIntersecting);
              syncLoop();
            },
            { threshold: 0 },
          )
        : null;

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => resizeCanvas())
        : null;

    intersectionObserver?.observe(canvas);
    resizeObserver?.observe(canvas);
    window.addEventListener("resize", resizeCanvas, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    reducedMotionMedia.addEventListener("change", handleReducedMotionChange);

    syncLoop();

    return () => {
      stopLoop();
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", resizeCanvas);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      reducedMotionMedia.removeEventListener(
        "change",
        handleReducedMotionChange,
      );
    };
  }, []);

  const staticProfile = OSCILLOSCOPE_MODE_PROFILES[mode];
  const staticPrimaryPath = buildForceWavePath(mode, staticProfile.staticPhase);
  const staticGhostPath = buildForceWavePath(
    mode,
    staticProfile.staticPhase - staticProfile.ghostPhaseLag,
  );
  const staticAreaPath = buildForceAreaPath(mode, staticProfile.staticPhase);
  const staticGeo = getTraceGeometry(VIEWBOX_WIDTH, VIEWBOX_HEIGHT);
  const staticLeadForce = evaluateForceWave(mode, 1, staticProfile.staticPhase);
  const staticLeadY = staticGeo.baselineY - staticLeadForce * staticGeo.ampPx;

  const areaGradientId = `osc-area-${reactId}`;
  const strokeGradientId = `osc-stroke-${reactId}`;

  return (
    <span
      aria-hidden="true"
      data-slot="force-oscilloscope"
      data-oscilloscope-mode={mode}
      className={cn(
        "relative flex h-[3.25rem] w-[11rem] shrink-0 select-none items-center justify-center rounded-full border border-[#2A2F3A] bg-surface p-[3px] shadow-[inset_0_1px_0_rgba(243,244,239,0.1),0_10px_28px_rgba(0,0,0,0.48)] sm:inline-flex sm:h-[0.76em] sm:w-[2.45em] sm:-translate-y-[0.02em] sm:align-middle",
        className,
      )}
    >
      {/* Inner recessed dark optical instrument chamber */}
      <span className="relative block h-full w-full overflow-hidden rounded-full bg-[#0D0F13] shadow-[inset_0_2px_6px_rgba(0,0,0,0.82),inset_0_0_0_1px_rgba(243,244,239,0.06)]">
        {/* Precision graticule + crisp SSR / reduced-motion static biomechanical waveform */}
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 block h-full w-full"
        >
          <defs>
            <linearGradient id={areaGradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.16" />
              <stop offset="76%" stopColor="var(--brand)" stopOpacity="0.02" />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={strokeGradientId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.18" />
              <stop offset="24%" stopColor="var(--brand)" stopOpacity="0.78" />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity="1" />
            </linearGradient>
          </defs>

          {/* Calibrated horizontal baseline axis, vertical center reticle, and precision tick marks */}
          <g data-slot="oscilloscope-graticule">
            <line
              x1={staticGeo.leftX}
              y1={staticGeo.baselineY}
              x2={staticGeo.rightX + 8}
              y2={staticGeo.baselineY}
              stroke="rgba(243,244,239,0.10)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={VIEWBOX_WIDTH / 2}
              y1={12}
              x2={VIEWBOX_WIDTH / 2}
              y2={VIEWBOX_HEIGHT - 12}
              stroke="rgba(243,244,239,0.06)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            {GRATICULE_TICK_DIVISIONS.map(({ ratio, major }) => {
              const tx = staticGeo.leftX + ratio * staticGeo.spanX;
              const halfTick = major ? 3.2 : 1.8;
              return (
                <line
                  key={ratio}
                  x1={tx}
                  y1={staticGeo.baselineY - halfTick}
                  x2={tx}
                  y2={staticGeo.baselineY + halfTick}
                  stroke={
                    major ? "rgba(243,244,239,0.14)" : "rgba(243,244,239,0.08)"
                  }
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}
          </g>

          {/* Static biomechanical trace (active for SSR, no-JS, and prefers-reduced-motion) */}
          <g ref={staticTraceRef} data-slot="oscilloscope-static-trace">
            <path d={staticAreaPath} fill={`url(#${areaGradientId})`} />
            <path
              d={staticGhostPath}
              fill="none"
              stroke="rgba(243,244,239,0.16)"
              strokeWidth="1"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={staticPrimaryPath}
              fill="none"
              stroke={`url(#${strokeGradientId})`}
              strokeWidth="1.85"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            <circle
              cx={staticGeo.rightX}
              cy={staticLeadY}
              r="3.8"
              fill="none"
              stroke="var(--brand)"
              strokeOpacity="0.24"
              strokeWidth="0.9"
              vectorEffect="non-scaling-stroke"
            />
            <circle
              cx={staticGeo.rightX}
              cy={staticLeadY}
              r="1.65"
              fill="var(--brand)"
            />
          </g>
        </svg>

        {/* Live 60fps Canvas 2D waveform trace (zero per-frame React re-renders) */}
        <canvas
          ref={canvasRef}
          data-slot="oscilloscope-canvas"
          className="pointer-events-none absolute inset-0 block h-full w-full"
        />

        {/* Recessed 4px telemetry status micro-dot */}
        <span className="pointer-events-none absolute top-[18%] left-[9.5%] size-1 rounded-full bg-primary shadow-[0_0_0_2px_rgba(9,10,12,0.85)]" />
      </span>
    </span>
  );
}

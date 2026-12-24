export type PointerCoords = Readonly<{
  x: number;
  y: number;
}>;

export type KineticWebGLGate = Readonly<{
  prefersReducedMotion: boolean;
  hasWebGL: boolean;
  contextLost?: boolean;
}>;

export const KINETIC_MODES = [
  "strength",
  "hypertrophy",
  "performance",
] as const;

export type KineticMode = (typeof KINETIC_MODES)[number];

export type KineticModeProfile = Readonly<{
  tension: number;
  frequency: number;
  flowSpeed: number;
  ridgeSharpness: number;
}>;

/**
 * Calibrated GLSL elevation uniforms for each training discipline.
 * - strength: wide heavy tectonic contours, deep gravitational tension, slow deliberate pulse.
 * - hypertrophy: tighter rhythmic harmonic waves with continuous steady cadence.
 * - performance: high-contrast angular velocity vectors and crisp sweeping telemetry wavefronts.
 */
export const KINETIC_MODE_PROFILES: Readonly<
  Record<KineticMode, KineticModeProfile>
> = {
  strength: {
    tension: 1.35,
    frequency: 8.2,
    flowSpeed: 0.11,
    ridgeSharpness: 1.15,
  },
  hypertrophy: {
    tension: 0.92,
    frequency: 13.4,
    flowSpeed: 0.21,
    ridgeSharpness: 0.85,
  },
  performance: {
    tension: 1.18,
    frequency: 16.5,
    flowSpeed: 0.34,
    ridgeSharpness: 1.55,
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

/** Clamp device pixel ratio strictly to [1, 2] to protect fill-rate and battery. */
export function clampDevicePixelRatio(rawDpr: number): number {
  if (!Number.isFinite(rawDpr) || rawDpr <= 0) return 1;
  return Math.min(2, Math.max(1, rawDpr));
}

/** Smoothly damp a scalar value toward its target with clamped smoothing factor [0, 1]. */
export function dampScalar(
  current: number,
  target: number,
  smoothing = 0.08,
): number {
  const safeCurrent = Number.isFinite(current) ? current : 0;
  const safeTarget = Number.isFinite(target) ? target : safeCurrent;
  const alpha = clampFinite(smoothing, 0, 1, 0.08);
  return safeCurrent + (safeTarget - safeCurrent) * alpha;
}

/** Smoothly morph between two KineticModeProfile parameter sets without harsh jumps. */
export function interpolateModeProfile(
  current: KineticModeProfile,
  target: KineticModeProfile,
  smoothing = 0.065,
): KineticModeProfile {
  return {
    tension: dampScalar(current.tension, target.tension, smoothing),
    frequency: dampScalar(current.frequency, target.frequency, smoothing),
    flowSpeed: dampScalar(current.flowSpeed, target.flowSpeed, smoothing),
    ridgeSharpness: dampScalar(
      current.ridgeSharpness,
      target.ridgeSharpness,
      smoothing,
    ),
  };
}

/** Smoothly damp pointer coordinates in normalized device coordinates [-1, 1]. */
export function computeDampedPointer(
  current: PointerCoords,
  target: PointerCoords,
  smoothing = 0.08,
): PointerCoords {
  const alpha = clampFinite(smoothing, 0, 1, 0.08);
  const clampedTargetX = clampFinite(target.x, -1, 1, 0);
  const clampedTargetY = clampFinite(target.y, -1, 1, 0);
  const currentX = Number.isFinite(current.x) ? current.x : 0;
  const currentY = Number.isFinite(current.y) ? current.y : 0;

  return {
    x: currentX + (clampedTargetX - currentX) * alpha,
    y: currentY + (clampedTargetY - currentY) * alpha,
  };
}

/**
 * Compute normalized pointer speed in [0, 1] from consecutive NDC pointer samples
 * and elapsed frame duration in seconds.
 */
export function computePointerVelocity(
  previous: PointerCoords,
  next: PointerCoords,
  deltaSeconds: number,
  maxNdcSpeed = 3.2,
): number {
  if (
    !Number.isFinite(deltaSeconds) ||
    deltaSeconds <= 0 ||
    !Number.isFinite(maxNdcSpeed) ||
    maxNdcSpeed <= 0
  ) {
    return 0;
  }
  const dx = clampFinite(next.x, -1, 1, 0) - clampFinite(previous.x, -1, 1, 0);
  const dy = clampFinite(next.y, -1, 1, 0) - clampFinite(previous.y, -1, 1, 0);
  const ndcSpeed = Math.hypot(dx, dy) / deltaSeconds;
  return clampFinite(ndcSpeed / maxNdcSpeed, 0, 1, 0);
}

/**
 * Asymmetric attack/release damper for pointer velocity glow:
 * fast ignition on movement, crisp smooth decay when the pointer settles.
 */
export function decayPointerVelocity(
  current: number,
  sample: number,
  attack = 0.28,
  release = 0.085,
): number {
  const safeCurrent = clampFinite(current, 0, 1, 0);
  const safeSample = clampFinite(sample, 0, 1, 0);
  const alpha = safeSample > safeCurrent ? attack : release;
  return clampFinite(dampScalar(safeCurrent, safeSample, alpha), 0, 1, 0);
}

/** Compute normalized [0, 1] scroll progress across the hero stage height. */
export function computeHeroScrollProgress(
  scrollY: number,
  heroHeight: number,
): number {
  if (!Number.isFinite(scrollY) || !Number.isFinite(heroHeight)) return 0;
  if (heroHeight <= 0) return 0;
  return Math.min(1, Math.max(0, scrollY / heroHeight));
}

/** Determine whether live WebGL rendering should be active. */
export function shouldEnableKineticWebGL({
  prefersReducedMotion,
  hasWebGL,
  contextLost = false,
}: KineticWebGLGate): boolean {
  if (prefersReducedMotion || !hasWebGL || contextLost) return false;
  return true;
}

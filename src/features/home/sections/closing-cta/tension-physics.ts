/**
 * Pure deterministic physics and SVG geometry engine for Section 09
 * ("The Tension Horizon" — Euler-Bernoulli Elastic Steel Barbell).
 *
 * Zero DOM dependencies: cleanly testable in Node/Vitest and safe to share
 * between Server Component SSR initial geometry and Client Component rAF loops.
 */

export const MIN_LOAD_KG = 20;
export const MAX_LOAD_KG = 200;
export const RESTING_LOAD_KG = 140;

export const DESKTOP_MAX_DEFLECTION_PX = 30;
export const MOBILE_MAX_DEFLECTION_PX = 22;
export const MOBILE_BREAKPOINT_PX = 640;

export const MAX_MAGNETIC_OFFSET_PX = 6;
export const MIN_LOAD_X_RATIO = 0.22;
export const MAX_LOAD_X_RATIO = 0.78;

export const DEFAULT_STAGE_WIDTH = 1440;
export const DEFAULT_STAGE_HEIGHT = 212;
export const DEFAULT_BASELINE_Y = 92;
export const BEAM_SAMPLE_COUNT = 72;

export const MIN_DPR = 1;
export const MAX_DPR = 2;

export type SpringState = Readonly<{
  value: number;
  velocity: number;
}>;

export type SpringConfig = Readonly<{
  stiffness: number;
  damping: number;
}>;

export const BARBELL_WHIP_SPRING: SpringConfig = {
  stiffness: 240,
  damping: 14.5,
};

export const BARBELL_LOCKOUT_SPRING: SpringConfig = {
  stiffness: 420,
  damping: 36,
};

export const LOAD_X_SPRING: SpringConfig = {
  stiffness: 180,
  damping: 26,
};

export const MAGNETIC_CTA_SPRING: SpringConfig = {
  stiffness: 260,
  damping: 30,
};

export type KnurlingZoneSpec = Readonly<{
  startU: number;
  endU: number;
  ringGapStartU: number;
  ringGapEndU: number;
  tickCount: number;
  halfLengthPx: number;
}>;

export type KnurlingTick = Readonly<{
  u: number;
  side: "left" | "right";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  angleRad: number;
  weight: "primary" | "secondary";
}>;

export type RingGrooveMarker = Readonly<{
  u: number;
  side: "left" | "right";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  angleRad: number;
}>;

export type BarbellGeometrySnapshot = Readonly<{
  shaftPath: string;
  shadowPath: string;
  specularPath: string;
  contactSheenPath: string;
  leftSleevePath: string;
  rightSleevePath: string;
  knurlingPrimaryPath: string;
  knurlingSecondaryPath: string;
  ringGroovesPath: string;
  centerApexX: number;
  centerApexY: number;
  centerDeflectionPx: number;
}>;

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function clampUnit(value: number): number {
  return clampNumber(value, 0, 1);
}

export function clampCanvasDpr(rawDpr: number): number {
  if (!Number.isFinite(rawDpr) || rawDpr <= MIN_DPR) return MIN_DPR;
  return Math.min(MAX_DPR, rawDpr);
}

export function clampLoadKg(kg: number): number {
  if (!Number.isFinite(kg)) return RESTING_LOAD_KG;
  return clampNumber(kg, MIN_LOAD_KG, MAX_LOAD_KG);
}

export function clampLoadXRatio(loadXRatio: number): number {
  if (!Number.isFinite(loadXRatio)) return 0.5;
  return clampNumber(loadXRatio, MIN_LOAD_X_RATIO, MAX_LOAD_X_RATIO);
}

export function resolveMaxDeflectionPx(widthPx: number): number {
  if (!Number.isFinite(widthPx) || widthPx < MOBILE_BREAKPOINT_PX) {
    return MOBILE_MAX_DEFLECTION_PX;
  }
  return DESKTOP_MAX_DEFLECTION_PX;
}

/**
 * Clamped-clamped Euler-Bernoulli elastic beam deflection shape w(u; a)
 * on normalized span u in [0, 1] with transverse load applied at a in [0.22, 0.78].
 *
 * Exact boundary conditions:
 * - w(0) = 0, w'(0) = 0 (left clamped collar)
 * - w(1) = 0, w'(1) = 0 (right clamped collar)
 * - C2-continuous across u = a
 * - Normalized by 192 so symmetric center load (a = 0.5) yields w(0.5; 0.5) = 1.0.
 */
export function evaluateEulerBernoulliUnit(
  u: number,
  loadXRatio = 0.5,
): number {
  if (!Number.isFinite(u) || u <= 0 || u >= 1) return 0;
  const a = clampLoadXRatio(loadXRatio);
  const b = 1 - a;

  if (u <= a) {
    const raw = ((b * b * u * u) / 6) * (3 * a - (1 + 2 * a) * u);
    return Math.max(0, 192 * raw);
  }

  const v = 1 - u;
  const raw = ((a * a * v * v) / 6) * (3 * b - (1 + 2 * b) * v);
  return Math.max(0, 192 * raw);
}

/**
 * Exact analytical first derivative dw/du of evaluateEulerBernoulliUnit(u; a).
 * Zero at both clamped endpoints u = 0 and u = 1, and antisymmetric at a = 0.5.
 */
export function evaluateEulerBernoulliSlopeUnit(
  u: number,
  loadXRatio = 0.5,
): number {
  if (!Number.isFinite(u) || u <= 0 || u >= 1) return 0;
  const a = clampLoadXRatio(loadXRatio);
  const b = 1 - a;

  if (u <= a) {
    const rawSlope = b * b * u * (a - ((1 + 2 * a) * u) / 2);
    return 192 * rawSlope;
  }

  const v = 1 - u;
  const rawSlope = -a * a * v * (b - ((1 + 2 * b) * v) / 2);
  return 192 * rawSlope;
}

/**
 * Pixel deflection y(u) downward from the unloaded horizontal axis.
 */
export function evaluateBeamDeflectionPx(
  u: number,
  deflectionPx: number,
  loadXRatio = 0.5,
): number {
  if (!Number.isFinite(deflectionPx) || deflectionPx === 0) return 0;
  return deflectionPx * evaluateEulerBernoulliUnit(u, loadXRatio);
}

/**
 * Screen-space tangent angle (radians) at normalized position u along the beam.
 */
export function evaluateBeamTangentAngleRad(
  u: number,
  deflectionPx: number,
  widthPx: number,
  loadXRatio = 0.5,
): number {
  if (
    !Number.isFinite(deflectionPx) ||
    deflectionPx === 0 ||
    !Number.isFinite(widthPx) ||
    widthPx <= 0
  ) {
    return 0;
  }
  const dyDu = deflectionPx * evaluateEulerBernoulliSlopeUnit(u, loadXRatio);
  return Math.atan2(dyDu, widthPx);
}

/**
 * Maps live pointer coordinates inside the closing chamber to an authentic
 * barbell load in [20, 200] KG (lighter near clamped ends, heavier at center apex).
 */
export function computePointerLoadKg(
  pointerXRatio: number,
  pointerYDeltaRatio = 0,
): number {
  const u = clampUnit(pointerXRatio);
  const centrality = 1 - Math.min(1, Math.abs(u - 0.5) * 2);
  const verticalPull = clampNumber(pointerYDeltaRatio, -0.4, 1);
  const rawKg = MIN_LOAD_KG + centrality * 145 + verticalPull * 35;
  return Math.round(clampLoadKg(rawKg));
}

export function loadKgToDeflectionPx(
  loadKg: number,
  maxDeflectionPx: number,
): number {
  if (!Number.isFinite(loadKg) || !Number.isFinite(maxDeflectionPx)) return 0;
  const clampedKg = clampNumber(loadKg, 0, MAX_LOAD_KG);
  return (clampedKg / MAX_LOAD_KG) * Math.max(0, maxDeflectionPx);
}

export function deflectionPxToLoadKg(
  deflectionPx: number,
  maxDeflectionPx: number,
): number {
  if (
    !Number.isFinite(deflectionPx) ||
    !Number.isFinite(maxDeflectionPx) ||
    maxDeflectionPx <= 0
  ) {
    return RESTING_LOAD_KG;
  }
  const rawKg = (Math.max(0, deflectionPx) / maxDeflectionPx) * MAX_LOAD_KG;
  return Math.round(clampLoadKg(rawKg));
}

/**
 * Radially clamps magnetic CTA pull so displacement never exceeds maxPx (<= 6px).
 */
export function clampMagneticOffset(
  dx: number,
  dy: number,
  maxPx = MAX_MAGNETIC_OFFSET_PX,
): Readonly<{ x: number; y: number }> {
  const limit = Math.max(0, Number.isFinite(maxPx) ? maxPx : 0);
  if (limit === 0 || !Number.isFinite(dx) || !Number.isFinite(dy)) {
    return { x: 0, y: 0 };
  }
  const mag = Math.hypot(dx, dy);
  if (mag <= limit || mag === 0) {
    return { x: dx, y: dy };
  }
  const scale = limit / mag;
  return { x: dx * scale, y: dy * scale };
}

/**
 * Sub-stepped semi-implicit harmonic spring integrator.
 * Unconditionally stable across varying frame intervals (clamped dt <= 32ms).
 */
export function stepSpring(
  state: SpringState,
  target: number,
  config: SpringConfig,
  dtSeconds: number,
): SpringState {
  if (
    !Number.isFinite(state.value) ||
    !Number.isFinite(state.velocity) ||
    !Number.isFinite(target)
  ) {
    return { value: Number.isFinite(target) ? target : 0, velocity: 0 };
  }

  const totalDt = clampNumber(dtSeconds, 0, 0.032);
  if (totalDt === 0) return state;

  const maxSubStep = 0.008;
  const steps = Math.max(1, Math.ceil(totalDt / maxSubStep));
  const subDt = totalDt / steps;

  let value = state.value;
  let velocity = state.velocity;

  for (let i = 0; i < steps; i += 1) {
    const accel =
      -config.stiffness * (value - target) - config.damping * velocity;
    velocity += accel * subDt;
    value += velocity * subDt;
  }

  if (Math.abs(value - target) < 0.001 && Math.abs(velocity) < 0.001) {
    return { value: target, velocity: 0 };
  }

  return { value, velocity };
}

/**
 * Symmetrical IPF Olympic powerlifting knurling zone layout (mirror around u = 0.5).
 * Each outer knurling band includes the smooth 810mm powerlifting ring mark gap.
 */
export function resolveKnurlingLeftZone(widthPx: number): KnurlingZoneSpec {
  if (!Number.isFinite(widthPx) || widthPx < MOBILE_BREAKPOINT_PX) {
    return {
      startU: 0.06,
      endU: 0.36,
      ringGapStartU: 0.148,
      ringGapEndU: 0.168,
      tickCount: 24,
      halfLengthPx: 2.8,
    };
  }
  return {
    startU: 0.135,
    endU: 0.405,
    ringGapStartU: 0.252,
    ringGapEndU: 0.268,
    tickCount: 44,
    halfLengthPx: 3.4,
  };
}

/**
 * Computes exact perpendicular knurling micro-ticks and 810MM ring groove edges
 * tracking the flexing barbell's live Euler-Bernoulli curvature and tangent angle.
 */
export function computeKnurlingGeometry(options: {
  widthPx: number;
  baselineY: number;
  deflectionPx: number;
  loadXRatio?: number;
}): Readonly<{
  ticks: readonly KnurlingTick[];
  ringGrooves: readonly RingGrooveMarker[];
}> {
  const { widthPx, baselineY, deflectionPx, loadXRatio = 0.5 } = options;
  const safeWidth =
    Number.isFinite(widthPx) && widthPx > 0 ? widthPx : DEFAULT_STAGE_WIDTH;
  const zone = resolveKnurlingLeftZone(safeWidth);

  const ticks: KnurlingTick[] = [];
  const span = zone.endU - zone.startU;
  const divisor = Math.max(1, zone.tickCount - 1);

  const pushTick = (u: number, side: "left" | "right", index: number): void => {
    const cx = u * safeWidth;
    const cy =
      baselineY + evaluateBeamDeflectionPx(u, deflectionPx, loadXRatio);
    const angleRad = evaluateBeamTangentAngleRad(
      u,
      deflectionPx,
      safeWidth,
      loadXRatio,
    );
    const nx = -Math.sin(angleRad);
    const ny = Math.cos(angleRad);
    const halfLen =
      index % 2 === 0 ? zone.halfLengthPx : zone.halfLengthPx * 0.82;

    ticks.push({
      u,
      side,
      x1: cx - nx * halfLen,
      y1: cy - ny * halfLen,
      x2: cx + nx * halfLen,
      y2: cy + ny * halfLen,
      angleRad,
      weight: index % 2 === 0 ? "primary" : "secondary",
    });
  };

  for (let i = 0; i < zone.tickCount; i += 1) {
    const leftU = zone.startU + (span * i) / divisor;
    if (leftU >= zone.ringGapStartU && leftU <= zone.ringGapEndU) {
      continue;
    }
    pushTick(leftU, "left", i);
    pushTick(1 - leftU, "right", i);
  }

  const ringGrooves: RingGrooveMarker[] = [];
  const grooveHalfLen = zone.halfLengthPx + 1.2;
  const grooveUs: readonly { u: number; side: "left" | "right" }[] = [
    { u: zone.ringGapStartU, side: "left" },
    { u: zone.ringGapEndU, side: "left" },
    { u: 1 - zone.ringGapEndU, side: "right" },
    { u: 1 - zone.ringGapStartU, side: "right" },
  ];

  for (const marker of grooveUs) {
    const cx = marker.u * safeWidth;
    const cy =
      baselineY + evaluateBeamDeflectionPx(marker.u, deflectionPx, loadXRatio);
    const angleRad = evaluateBeamTangentAngleRad(
      marker.u,
      deflectionPx,
      safeWidth,
      loadXRatio,
    );
    const nx = -Math.sin(angleRad);
    const ny = Math.cos(angleRad);

    ringGrooves.push({
      u: marker.u,
      side: marker.side,
      x1: cx - nx * grooveHalfLen,
      y1: cy - ny * grooveHalfLen,
      x2: cx + nx * grooveHalfLen,
      y2: cy + ny * grooveHalfLen,
      angleRad,
    });
  }

  return { ticks, ringGrooves };
}

function fmt(n: number): string {
  return n.toFixed(2);
}

/**
 * Builds an SVG path string tracing the Euler-Bernoulli beam between startU and endU,
 * optionally offset along the exact beam normal (for specular top ridge or bottom sheen).
 */
export function buildBeamPathD(options: {
  widthPx: number;
  baselineY: number;
  deflectionPx: number;
  loadXRatio?: number;
  startU?: number;
  endU?: number;
  normalOffsetPx?: number;
  sampleCount?: number;
}): string {
  const {
    widthPx,
    baselineY,
    deflectionPx,
    loadXRatio = 0.5,
    startU = 0,
    endU = 1,
    normalOffsetPx = 0,
    sampleCount = BEAM_SAMPLE_COUNT,
  } = options;

  const safeWidth =
    Number.isFinite(widthPx) && widthPx > 0 ? widthPx : DEFAULT_STAGE_WIDTH;
  const u0 = clampUnit(startU);
  const u1 = clampUnit(endU);
  const count = Math.max(2, Math.round(sampleCount));
  const segments: string[] = [];

  for (let i = 0; i <= count; i += 1) {
    const u = u0 + ((u1 - u0) * i) / count;
    let x = u * safeWidth;
    let y = baselineY + evaluateBeamDeflectionPx(u, deflectionPx, loadXRatio);

    if (normalOffsetPx !== 0) {
      const angleRad = evaluateBeamTangentAngleRad(
        u,
        deflectionPx,
        safeWidth,
        loadXRatio,
      );
      x += -Math.sin(angleRad) * normalOffsetPx;
      y += Math.cos(angleRad) * normalOffsetPx;
    }

    segments.push(`${i === 0 ? "M" : "L"}${fmt(x)} ${fmt(y)}`);
  }

  return segments.join(" ");
}

function buildTickBatchPath(
  items: readonly Pick<KnurlingTick, "x1" | "y1" | "x2" | "y2">[],
): string {
  if (items.length === 0) return "";
  const parts: string[] = [];
  for (const item of items) {
    parts.push(
      `M${fmt(item.x1)} ${fmt(item.y1)} L${fmt(item.x2)} ${fmt(item.y2)}`,
    );
  }
  return parts.join(" ");
}

/**
 * Generates all synchronized SVG paths and exact center apex coordinates for a single frame.
 */
export function buildBarbellGeometrySnapshot(options: {
  widthPx: number;
  baselineY: number;
  deflectionPx: number;
  loadXRatio?: number;
}): BarbellGeometrySnapshot {
  const { widthPx, baselineY, deflectionPx, loadXRatio = 0.5 } = options;
  const safeWidth =
    Number.isFinite(widthPx) && widthPx > 0 ? widthPx : DEFAULT_STAGE_WIDTH;
  const isCompact = safeWidth < MOBILE_BREAKPOINT_PX;

  const contactHalfSpanU = clampNumber(
    (isCompact ? 132 : 184) / safeWidth,
    0.09,
    0.44,
  );
  const contactStartU = 0.5 - contactHalfSpanU;
  const contactEndU = 0.5 + contactHalfSpanU;

  const shaftPath = buildBeamPathD({
    widthPx: safeWidth,
    baselineY,
    deflectionPx,
    loadXRatio,
  });

  const shadowPath = buildBeamPathD({
    widthPx: safeWidth,
    baselineY,
    deflectionPx,
    loadXRatio,
    normalOffsetPx: 1.9,
  });

  const specularPath = buildBeamPathD({
    widthPx: safeWidth,
    baselineY,
    deflectionPx,
    loadXRatio,
    normalOffsetPx: -1.15,
  });

  const contactSheenPath = buildBeamPathD({
    widthPx: safeWidth,
    baselineY,
    deflectionPx,
    loadXRatio,
    startU: contactStartU,
    endU: contactEndU,
    normalOffsetPx: 1.55,
    sampleCount: 24,
  });

  const sleeveSpanU = isCompact ? 0.032 : 0.042;
  const leftSleevePath = buildBeamPathD({
    widthPx: safeWidth,
    baselineY,
    deflectionPx,
    loadXRatio,
    startU: 0,
    endU: sleeveSpanU,
    sampleCount: 8,
  });

  const rightSleevePath = buildBeamPathD({
    widthPx: safeWidth,
    baselineY,
    deflectionPx,
    loadXRatio,
    startU: 1 - sleeveSpanU,
    endU: 1,
    sampleCount: 8,
  });

  const { ticks, ringGrooves } = computeKnurlingGeometry({
    widthPx: safeWidth,
    baselineY,
    deflectionPx,
    loadXRatio,
  });

  const primaryTicks = ticks.filter((tick) => tick.weight === "primary");
  const secondaryTicks = ticks.filter((tick) => tick.weight === "secondary");

  const centerDeflectionPx = evaluateBeamDeflectionPx(
    0.5,
    deflectionPx,
    loadXRatio,
  );

  return {
    shaftPath,
    shadowPath,
    specularPath,
    contactSheenPath,
    leftSleevePath,
    rightSleevePath,
    knurlingPrimaryPath: buildTickBatchPath(primaryTicks),
    knurlingSecondaryPath: buildTickBatchPath(secondaryTicks),
    ringGroovesPath: buildTickBatchPath(ringGrooves),
    centerApexX: safeWidth * 0.5,
    centerApexY: baselineY + centerDeflectionPx,
    centerDeflectionPx,
  };
}

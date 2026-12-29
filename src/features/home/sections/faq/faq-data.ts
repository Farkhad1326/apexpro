export type FaqSpecId =
  | "baseFree"
  | "cancelAnytime"
  | "nutritionAdaptive"
  | "experienceLevel"
  | "gymSpeed"
  | "coachLab";

export type FaqTierReference = "base" | "athlete" | "all" | "coach";

export type FaqSpecItem = Readonly<{
  id: FaqSpecId;
  index: 0 | 1 | 2 | 3 | 4 | 5;
  indexCode: "01" | "02" | "03" | "04" | "05" | "06";
  tierRef: FaqTierReference;
}>;

export const FAQ_SPEC_IDS: readonly FaqSpecId[] = [
  "baseFree",
  "cancelAnytime",
  "nutritionAdaptive",
  "experienceLevel",
  "gymSpeed",
  "coachLab",
] as const;

export const FAQ_SPECS: readonly FaqSpecItem[] = [
  { id: "baseFree", index: 0, indexCode: "01", tierRef: "base" },
  { id: "cancelAnytime", index: 1, indexCode: "02", tierRef: "athlete" },
  { id: "nutritionAdaptive", index: 2, indexCode: "03", tierRef: "athlete" },
  { id: "experienceLevel", index: 3, indexCode: "04", tierRef: "all" },
  { id: "gymSpeed", index: 4, indexCode: "05", tierRef: "athlete" },
  { id: "coachLab", index: 5, indexCode: "06", tierRef: "coach" },
] as const;

export const FAQ_STOP_COUNT = FAQ_SPECS.length;
/** Default to Stop 03 (Nutrition Adaptation) so the signature circadian curve is active on load. */
export const DEFAULT_FAQ_STOP_INDEX = 2;

/** Leica Optical Vernier Rail geometry (120 millimeter intervals = 121 hairline ticks). */
export const VERNIER_INTERVALS_PER_STOP = 24;
export const VERNIER_TOTAL_INTERVALS =
  (FAQ_STOP_COUNT - 1) * VERNIER_INTERVALS_PER_STOP;
export const VERNIER_TICK_COUNT = VERNIER_TOTAL_INTERVALS + 1;
export const VERNIER_DECELERATION_RATE = 0.992;
export const VERNIER_RUBBERBAND_CONSTANT = 0.28;

export type VernierTickKind = "major" | "medium" | "minor";

export type VernierTickSpec = Readonly<{
  index: number;
  ratio: number;
  kind: VernierTickKind;
  stopIndex: number | null;
}>;

export const FAQ_VERNIER_TICKS: readonly VernierTickSpec[] = Array.from(
  { length: VERNIER_TICK_COUNT },
  (_, index) => {
    const ratio = index / VERNIER_TOTAL_INTERVALS;
    if (index % VERNIER_INTERVALS_PER_STOP === 0) {
      return {
        index,
        ratio,
        kind: "major",
        stopIndex: index / VERNIER_INTERVALS_PER_STOP,
      };
    }
    if (index % 6 === 0) {
      return {
        index,
        ratio,
        kind: "medium",
        stopIndex: null,
      };
    }
    return {
      index,
      ratio,
      kind: "minor",
      stopIndex: null,
    };
  },
);

export function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function clampStopIndex(index: number): number {
  if (!Number.isFinite(index)) return DEFAULT_FAQ_STOP_INDEX;
  return Math.min(FAQ_STOP_COUNT - 1, Math.max(0, Math.round(index)));
}

export function formatStopCounter(index: number): string {
  const safeIndex = clampStopIndex(index);
  return String(safeIndex + 1).padStart(2, "0");
}

export function stopIndexToRailRatio(index: number): number {
  const safeIndex = clampStopIndex(index);
  return safeIndex / (FAQ_STOP_COUNT - 1);
}

export function snapRatioToStopIndex(ratio: number): number {
  if (!Number.isFinite(ratio)) return DEFAULT_FAQ_STOP_INDEX;
  const clamped = clampUnit(ratio);
  return clampStopIndex(Math.round(clamped * (FAQ_STOP_COUNT - 1)));
}

export function computeVernierRatioFromClientX(
  clientX: number,
  rectLeft: number,
  rectWidth: number,
): number {
  if (
    !Number.isFinite(clientX) ||
    !Number.isFinite(rectLeft) ||
    !Number.isFinite(rectWidth) ||
    rectWidth <= 0
  ) {
    return stopIndexToRailRatio(DEFAULT_FAQ_STOP_INDEX);
  }
  return (clientX - rectLeft) / rectWidth;
}

/**
 * Apple WWDC 2018 soft rubber-band boundary curve applied only past [0, 1].
 * Tracks 1:1 inside the calibration rail and yields with progressive tension
 * beyond the outer stops instead of hitting a rigid wall.
 */
export function computeRubberbandRatio(
  rawRatio: number,
  constant = VERNIER_RUBBERBAND_CONSTANT,
): number {
  if (!Number.isFinite(rawRatio)) {
    return stopIndexToRailRatio(DEFAULT_FAQ_STOP_INDEX);
  }
  const safeConstant = Number.isFinite(constant) && constant > 0 ? constant : 0;
  if (rawRatio < 0) {
    const overshoot = -rawRatio;
    const damped =
      (overshoot * safeConstant) / (1 + safeConstant * Math.abs(overshoot));
    return -Math.min(0.06, damped);
  }
  if (rawRatio > 1) {
    const overshoot = rawRatio - 1;
    const damped =
      (overshoot * safeConstant) / (1 + safeConstant * Math.abs(overshoot));
    return 1 + Math.min(0.06, damped);
  }
  return rawRatio;
}

/**
 * Apple exponential-decay momentum projection used on pointer release to land
 * on the calibration stop toward which the user flicked the Vernier needle.
 */
export function projectVernierMomentumRatio(
  currentRatio: number,
  velocityRatioPerSec: number,
  decelerationRate = VERNIER_DECELERATION_RATE,
): number {
  if (!Number.isFinite(currentRatio)) {
    return stopIndexToRailRatio(DEFAULT_FAQ_STOP_INDEX);
  }
  const safeVelocity = Number.isFinite(velocityRatioPerSec)
    ? Math.max(-6, Math.min(6, velocityRatioPerSec))
    : 0;
  const safeDecel =
    Number.isFinite(decelerationRate) &&
    decelerationRate > 0 &&
    decelerationRate < 1
      ? decelerationRate
      : VERNIER_DECELERATION_RATE;

  const projectedDelta = ((safeVelocity / 1000) * safeDecel) / (1 - safeDecel);
  return clampUnit(currentRatio + projectedDelta);
}

/* -------------------------------------------------------------------------- */
/* Stop 01 — Base $0 Horizon Instrument Math                                  */
/* -------------------------------------------------------------------------- */

export const BASE_HORIZON_MIN_YEAR = 2026;
export const BASE_HORIZON_MAX_YEAR = 2036;

export type BaseHorizonState = Readonly<{
  year: number;
  elapsedYears: number;
  progressRatio: number;
  monthlyCostUsd: 0;
  formattedMonthlyCost: "$0.00";
  atlasActive: true;
  baseLogActive: true;
}>;

export function resolveBaseHorizonState(year: number): BaseHorizonState {
  const safeYear = Number.isFinite(year)
    ? Math.min(
        BASE_HORIZON_MAX_YEAR,
        Math.max(BASE_HORIZON_MIN_YEAR, Math.round(year)),
      )
    : BASE_HORIZON_MIN_YEAR;
  const span = BASE_HORIZON_MAX_YEAR - BASE_HORIZON_MIN_YEAR;
  const elapsedYears = safeYear - BASE_HORIZON_MIN_YEAR;
  return {
    year: safeYear,
    elapsedYears,
    progressRatio: span > 0 ? elapsedYears / span : 0,
    monthlyCostUsd: 0,
    formattedMonthlyCost: "$0.00",
    atlasActive: true,
    baseLogActive: true,
  };
}

/* -------------------------------------------------------------------------- */
/* Stop 02 — 1-Click Cancel Mechanical Switch Math                            */
/* -------------------------------------------------------------------------- */

export type CancelSwitchState = Readonly<{
  isCancelled: boolean;
  penaltyUsd: 0;
  formattedPenalty: "$0";
  accessThroughCycleEnd: true;
  dataRetained: true;
}>;

export function resolveCancelSwitchState(
  isCancelled: boolean,
): CancelSwitchState {
  return {
    isCancelled: Boolean(isCancelled),
    penaltyUsd: 0,
    formattedPenalty: "$0",
    accessThroughCycleEnd: true,
    dataRetained: true,
  };
}

/* -------------------------------------------------------------------------- */
/* Stop 03 — Adaptive Circadian Nutrition Curve & Macro Delta Math            */
/* -------------------------------------------------------------------------- */

export type NutritionDayMode = "rest" | "heavy";

export const NUTRITION_DAY_MODES: readonly NutritionDayMode[] = [
  "rest",
  "heavy",
] as const;

export const DEFAULT_NUTRITION_DAY_MODE: NutritionDayMode = "heavy";

export type MacroProfile = Readonly<{
  proteinG: number;
  carbsG: number;
  fatsG: number;
  calories: number;
}>;

export const NUTRITION_PROFILES: Readonly<
  Record<NutritionDayMode, MacroProfile>
> = {
  rest: {
    proteinG: 195,
    carbsG: 245,
    fatsG: 78,
    calories: 195 * 4 + 245 * 4 + 78 * 9,
  },
  heavy: {
    proteinG: 195,
    carbsG: 340,
    fatsG: 68,
    calories: 195 * 4 + 340 * 4 + 68 * 9,
  },
};

export type NutritionMacroReadout = Readonly<{
  mode: NutritionDayMode;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  calories: number;
  carbsDeltaFromRestG: number;
  fatsDeltaFromHeavyG: number;
}>;

export function calculateMacroDelta(
  mode: NutritionDayMode,
): NutritionMacroReadout {
  const active = NUTRITION_PROFILES[mode];
  const rest = NUTRITION_PROFILES.rest;
  const heavy = NUTRITION_PROFILES.heavy;
  return {
    mode,
    proteinG: active.proteinG,
    carbsG: active.carbsG,
    fatsG: active.fatsG,
    calories: active.calories,
    carbsDeltaFromRestG: active.carbsG - rest.carbsG,
    fatsDeltaFromHeavyG: active.fatsG - heavy.fatsG,
  };
}

export type SvgPoint = Readonly<{
  x: number;
  y: number;
}>;

export type CurveGeometry = Readonly<{
  linePath: string;
  areaPath: string;
  points: readonly SvgPoint[];
  peakPoint: SvgPoint;
}>;

/**
 * Generates a smooth C1-continuous Catmull-Rom-to-Cubic-Bezier SVG path with a
 * fixed segment count across modes so Framer Motion morphs paths without jumps.
 */
function buildSmoothBezierGeometry(
  normalizedPoints: readonly SvgPoint[],
  width: number,
  height: number,
  padX = 16,
  padTop = 18,
  padBottom = 22,
): CurveGeometry {
  const safeWidth = Number.isFinite(width) && width > 40 ? width : 420;
  const safeHeight = Number.isFinite(height) && height > 40 ? height : 148;
  const usableW = safeWidth - padX * 2;
  const usableH = safeHeight - padTop - padBottom;
  const baseLineY = safeHeight - padBottom;

  const points: SvgPoint[] = normalizedPoints.map((pt) => ({
    x: Number((padX + clampUnit(pt.x) * usableW).toFixed(2)),
    y: Number((baseLineY - clampUnit(pt.y) * usableH).toFixed(2)),
  }));

  const first = points[0] ?? { x: padX, y: baseLineY };
  const last = points[points.length - 1] ?? {
    x: safeWidth - padX,
    y: baseLineY,
  };

  let linePath = `M ${first.x} ${first.y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)] ?? first;
    const p1 = points[i] ?? first;
    const p2 = points[i + 1] ?? last;
    const p3 = points[Math.min(points.length - 1, i + 2)] ?? last;

    const cp1x = Number((p1.x + (p2.x - p0.x) / 6).toFixed(2));
    const cp1y = Number((p1.y + (p2.y - p0.y) / 6).toFixed(2));
    const cp2x = Number((p2.x - (p3.x - p1.x) / 6).toFixed(2));
    const cp2y = Number((p2.y - (p3.y - p1.y) / 6).toFixed(2));

    linePath += ` C ${cp1x} ${cp1y} ${cp2x} ${cp2y} ${p2.x} ${p2.y}`;
  }

  const areaPath = `${linePath} L ${last.x} ${baseLineY} L ${first.x} ${baseLineY} Z`;

  let peakPoint = first;
  for (const pt of points) {
    if (pt.y < peakPoint.y) {
      peakPoint = pt;
    }
  }

  return { linePath, areaPath, points, peakPoint };
}

const CIRCADIAN_CURVE_KNOTS: Readonly<
  Record<NutritionDayMode, readonly SvgPoint[]>
> = {
  // Steady moderate circadian curve for recovery / rest days
  rest: [
    { x: 0.0, y: 0.28 },
    { x: 0.25, y: 0.42 },
    { x: 0.5, y: 0.46 },
    { x: 0.75, y: 0.38 },
    { x: 1.0, y: 0.24 },
  ],
  // Pronounced peri-workout glycogen peak around 14:00-18:00 on heavy days
  heavy: [
    { x: 0.0, y: 0.34 },
    { x: 0.25, y: 0.62 },
    { x: 0.5, y: 0.94 },
    { x: 0.75, y: 0.72 },
    { x: 1.0, y: 0.3 },
  ],
};

export function buildCircadianCurvePath(
  mode: NutritionDayMode,
  width = 420,
  height = 148,
): CurveGeometry {
  return buildSmoothBezierGeometry(CIRCADIAN_CURVE_KNOTS[mode], width, height);
}

/* -------------------------------------------------------------------------- */
/* Stop 04 — Experience Level Load-Progression Curve Math                     */
/* -------------------------------------------------------------------------- */

export type ExperienceLevel = "beginner" | "intermediate" | "advanced";

export const EXPERIENCE_LEVELS: readonly ExperienceLevel[] = [
  "beginner",
  "intermediate",
  "advanced",
] as const;

export const DEFAULT_EXPERIENCE_LEVEL: ExperienceLevel = "intermediate";

const EXPERIENCE_CURVE_KNOTS: Readonly<
  Record<ExperienceLevel, readonly SvgPoint[]>
> = {
  // Clean linear progression ramp
  beginner: [
    { x: 0.0, y: 0.16 },
    { x: 0.17, y: 0.28 },
    { x: 0.33, y: 0.41 },
    { x: 0.5, y: 0.54 },
    { x: 0.67, y: 0.67 },
    { x: 0.83, y: 0.8 },
    { x: 1.0, y: 0.92 },
  ],
  // Double-progression plateau steps + structured load jumps
  intermediate: [
    { x: 0.0, y: 0.18 },
    { x: 0.17, y: 0.34 },
    { x: 0.33, y: 0.38 },
    { x: 0.5, y: 0.58 },
    { x: 0.67, y: 0.62 },
    { x: 0.83, y: 0.82 },
    { x: 1.0, y: 0.88 },
  ],
  // Undulating RPE/1RM block waves with intentional deload trough before peak
  advanced: [
    { x: 0.0, y: 0.26 },
    { x: 0.17, y: 0.66 },
    { x: 0.33, y: 0.44 },
    { x: 0.5, y: 0.82 },
    { x: 0.67, y: 0.36 },
    { x: 0.83, y: 0.78 },
    { x: 1.0, y: 0.96 },
  ],
};

export function buildProgressionCurvePath(
  level: ExperienceLevel,
  width = 420,
  height = 148,
): CurveGeometry {
  return buildSmoothBezierGeometry(
    EXPERIENCE_CURVE_KNOTS[level],
    width,
    height,
  );
}

/* -------------------------------------------------------------------------- */
/* Stop 05 — Gym Speed 1-Tap Logger & Epley 1RM Math                          */
/* -------------------------------------------------------------------------- */

export const GYM_SET_LOAD_KG = 100;
export const GYM_SET_REPS = 5;
export const GYM_SET_TONNAGE_KG = GYM_SET_LOAD_KG * GYM_SET_REPS;
export const GYM_MAX_SETS = 5;
export const DEFAULT_GYM_SETS_LOGGED = 1;
export const GYM_LOG_LATENCY_TEXT = "< 1.2s";

export function calculateEpleyOneRm(loadKg: number, reps: number): number {
  if (!Number.isFinite(loadKg) || !Number.isFinite(reps)) return 0;
  if (loadKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(loadKg * 10) / 10;
  return Math.round(loadKg * (1 + reps / 30) * 10) / 10;
}

export type GymSpeedTelemetry = Readonly<{
  setsLogged: number;
  maxSets: number;
  tonnageKg: number;
  estimatedOneRmKg: number;
  progressRatio: number;
  isAtCap: boolean;
}>;

export function calculateGymSpeedTelemetry(
  setsLogged: number,
): GymSpeedTelemetry {
  const safeSets = Number.isFinite(setsLogged)
    ? Math.min(GYM_MAX_SETS, Math.max(0, Math.round(setsLogged)))
    : 0;
  const tonnageKg = safeSets * GYM_SET_TONNAGE_KG;
  const estimatedOneRmKg =
    safeSets > 0 ? calculateEpleyOneRm(GYM_SET_LOAD_KG, GYM_SET_REPS) : 0;

  return {
    setsLogged: safeSets,
    maxSets: GYM_MAX_SETS,
    tonnageKg,
    estimatedOneRmKg,
    progressRatio: safeSets / GYM_MAX_SETS,
    isAtCap: safeSets >= GYM_MAX_SETS,
  };
}

export function advanceGymSetCount(currentSets: number): number {
  const safeSets = Number.isFinite(currentSets)
    ? Math.min(GYM_MAX_SETS, Math.max(0, Math.round(currentSets)))
    : 0;
  return safeSets >= GYM_MAX_SETS ? 0 : safeSets + 1;
}

/* -------------------------------------------------------------------------- */
/* Stop 06 — Coach & Lab Architectural Fan-Out Schematic Math                 */
/* -------------------------------------------------------------------------- */

export type CoachRosterMode = "single" | "roster";

export const COACH_ROSTER_MODES: readonly CoachRosterMode[] = [
  "single",
  "roster",
] as const;

export const DEFAULT_COACH_ROSTER_MODE: CoachRosterMode = "roster";
export const COACH_ROSTER_CHANNEL_COUNT = 12;

export type CoachFanOutChannel = Readonly<{
  index: number;
  code: string;
  active: boolean;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  path: string;
}>;

export type CoachFanOutTopology = Readonly<{
  mode: CoachRosterMode;
  activeCount: number;
  coachNode: SvgPoint;
  channels: readonly CoachFanOutChannel[];
}>;

export function buildCoachFanOutNodes(
  mode: CoachRosterMode,
  width = 420,
  height = 160,
): CoachFanOutTopology {
  const safeWidth = Number.isFinite(width) && width > 120 ? width : 420;
  const safeHeight = Number.isFinite(height) && height > 80 ? height : 160;

  const startX = 48;
  const startY = Number((safeHeight / 2).toFixed(2));
  const endX = safeWidth - 46;
  const topPad = 14;
  const bottomPad = 14;
  const usableH = safeHeight - topPad - bottomPad;
  const midControlX1 = Number((startX + (endX - startX) * 0.42).toFixed(2));
  const midControlX2 = Number((startX + (endX - startX) * 0.62).toFixed(2));

  const channels: CoachFanOutChannel[] = Array.from(
    { length: COACH_ROSTER_CHANNEL_COUNT },
    (_, idx) => {
      const ratio = idx / (COACH_ROSTER_CHANNEL_COUNT - 1);
      const endY = Number((topPad + ratio * usableH).toFixed(2));
      const isCenterChannel = idx === 5;
      const active = mode === "roster" ? true : isCenterChannel;
      const resolvedEndY = mode === "single" && isCenterChannel ? startY : endY;
      const path = `M ${startX} ${startY} C ${midControlX1} ${startY} ${midControlX2} ${resolvedEndY} ${endX} ${resolvedEndY}`;

      return {
        index: idx,
        code: String(idx + 1).padStart(2, "0"),
        active,
        startX,
        startY,
        endX,
        endY: resolvedEndY,
        path,
      };
    },
  );

  return {
    mode,
    activeCount: mode === "roster" ? COACH_ROSTER_CHANNEL_COUNT : 1,
    coachNode: { x: startX, y: startY },
    channels,
  };
}

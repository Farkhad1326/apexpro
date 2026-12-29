export const TRAINING_DAY_IDS = ["recovery", "upper", "heavy"] as const;
export type TrainingDayId = (typeof TRAINING_DAY_IDS)[number];

export const DEFAULT_TRAINING_DAY: TrainingDayId = "upper";

export const MACRO_KEYS = ["protein", "carbs", "fats"] as const;
export type MacroKey = (typeof MACRO_KEYS)[number];

export const NUTRITION_BOWL_SIZE = 1024;

export const OPTICAL_RING_VIEWBOX_SIZE = 400;
export const OPTICAL_RING_CENTER = 200;
export const OPTICAL_RING_RADIUS = 186;
export const OPTICAL_RING_CIRCUMFERENCE = 2 * Math.PI * OPTICAL_RING_RADIUS;
export const OPTICAL_ARC_GAP_DEG = 4;
export const OPTICAL_TOTAL_ARC_SWEEP_DEG =
  360 - OPTICAL_ARC_GAP_DEG * MACRO_KEYS.length;
export const OPTICAL_DIAL_TICK_COUNT = 72;
export const OPTICAL_LENS_DETENT_DEG = 8;

export const MACRO_STROKE_COLORS: Readonly<Record<MacroKey, string>> = {
  protein: "#F3F4EF",
  carbs: "#C8FF00",
  fats: "#5A606B",
};

export type TrainingDayProfile = Readonly<{
  id: TrainingDayId;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  hydrationL: string;
  creatineG: number;
  highlightedMacro: MacroKey | null;
  imageSrc: `/images/nutrition/${string}.png`;
}>;

export const TRAINING_DAY_PROFILES: Readonly<
  Record<TrainingDayId, TrainingDayProfile>
> = {
  recovery: {
    id: "recovery",
    calories: 2250,
    proteinG: 180,
    carbsG: 190,
    fatsG: 86,
    hydrationL: "2.8L",
    creatineG: 5,
    highlightedMacro: null,
    imageSrc: "/images/nutrition/recovery-bowl.png",
  },
  upper: {
    id: "upper",
    calories: 2650,
    proteinG: 185,
    carbsG: 295,
    fatsG: 74,
    hydrationL: "3.2L",
    creatineG: 5,
    highlightedMacro: "carbs",
    imageSrc: "/images/nutrition/upper-body-bowl.png",
  },
  heavy: {
    id: "heavy",
    calories: 3100,
    proteinG: 200,
    carbsG: 410,
    fatsG: 72,
    hydrationL: "3.8L",
    creatineG: 5,
    highlightedMacro: "carbs",
    imageSrc: "/images/nutrition/heavy-leg-bowl.png",
  },
};

export type MacroCaloricBreakdown = Readonly<{
  proteinKcal: number;
  carbsKcal: number;
  fatsKcal: number;
  totalMacroKcal: number;
  ratios: Readonly<Record<MacroKey, number>>;
  percentages: Readonly<Record<MacroKey, number>>;
}>;

export type OpticalArcSegment = Readonly<{
  key: MacroKey;
  grams: number;
  kcal: number;
  ratio: number;
  percentage: number;
  startDeg: number;
  endDeg: number;
  sweepDeg: number;
  arcLength: number;
  dashOffset: number;
  stroke: string;
}>;

export type OpticalRingCalibration = Readonly<{
  dayId: TrainingDayId;
  calories: number;
  breakdown: MacroCaloricBreakdown;
  totalSweepDeg: number;
  circumference: number;
  segments: readonly [OpticalArcSegment, OpticalArcSegment, OpticalArcSegment];
}>;

export type OpticalDialTick = Readonly<{
  index: number;
  angleDeg: number;
  isCardinal: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}>;

/**
 * Allocates integer percentages summing strictly to 100 using the
 * largest-remainder (Hamilton) method so displayed shares never drift to 99/101.
 */
function allocateIntegerPercentages(
  ratios: Readonly<Record<MacroKey, number>>,
): Readonly<Record<MacroKey, number>> {
  const exact = MACRO_KEYS.map((key) => ({
    key,
    exact: ratios[key] * 100,
    floor: Math.floor(ratios[key] * 100),
    remainder: ratios[key] * 100 - Math.floor(ratios[key] * 100),
  }));

  let remaining = 100 - exact.reduce((sum, entry) => sum + entry.floor, 0);
  const byRemainder = [...exact].sort((a, b) => b.remainder - a.remainder);

  const result: Record<MacroKey, number> = {
    protein: exact[0]!.floor,
    carbs: exact[1]!.floor,
    fats: exact[2]!.floor,
  };

  for (const entry of byRemainder) {
    if (remaining <= 0) break;
    result[entry.key] += 1;
    remaining -= 1;
  }

  return result;
}

/**
 * Computes exact Atwater caloric macro shares (`protein * 4`, `carbs * 4`,
 * `fats * 9`) with normalized ratios summing to `1.0` and integer percentages
 * summing strictly to `100`.
 */
export function computeMacroCaloricBreakdown(
  profile: Pick<TrainingDayProfile, "proteinG" | "carbsG" | "fatsG">,
): MacroCaloricBreakdown {
  const proteinG = Math.max(
    0,
    Number.isFinite(profile.proteinG) ? profile.proteinG : 0,
  );
  const carbsG = Math.max(
    0,
    Number.isFinite(profile.carbsG) ? profile.carbsG : 0,
  );
  const fatsG = Math.max(0, Number.isFinite(profile.fatsG) ? profile.fatsG : 0);

  const proteinKcal = proteinG * 4;
  const carbsKcal = carbsG * 4;
  const fatsKcal = fatsG * 9;
  const totalMacroKcal = proteinKcal + carbsKcal + fatsKcal;

  if (totalMacroKcal <= 0) {
    return {
      proteinKcal: 0,
      carbsKcal: 0,
      fatsKcal: 0,
      totalMacroKcal: 0,
      ratios: { protein: 1 / 3, carbs: 1 / 3, fats: 1 / 3 },
      percentages: { protein: 34, carbs: 33, fats: 33 },
    };
  }

  const proteinRatio = proteinKcal / totalMacroKcal;
  const carbsRatio = carbsKcal / totalMacroKcal;
  const fatsRatio = 1 - proteinRatio - carbsRatio;

  const ratios: Readonly<Record<MacroKey, number>> = {
    protein: proteinRatio,
    carbs: carbsRatio,
    fats: fatsRatio,
  };

  return {
    proteinKcal,
    carbsKcal,
    fatsKcal,
    totalMacroKcal,
    ratios,
    percentages: allocateIntegerPercentages(ratios),
  };
}

/**
 * Computes concentric Leica SVG macro ring arcs separated by crisp `4 deg`
 * optical gaps, starting cleanly after the 12 o'clock cardinal crosshair
 * (`-90 + gap/2 = -88 deg` in SVG 3-o'clock-zero coordinates).
 */
export function computeOpticalRingCalibration(
  dayId: TrainingDayId,
): OpticalRingCalibration {
  const profile = TRAINING_DAY_PROFILES[dayId];
  const breakdown = computeMacroCaloricBreakdown(profile);
  const circumference = OPTICAL_RING_CIRCUMFERENCE;
  const totalSweepDeg = OPTICAL_TOTAL_ARC_SWEEP_DEG;

  const proteinSweep = totalSweepDeg * breakdown.ratios.protein;
  const carbsSweep = totalSweepDeg * breakdown.ratios.carbs;
  const fatsSweep = totalSweepDeg - proteinSweep - carbsSweep;

  const proteinStart = -90 + OPTICAL_ARC_GAP_DEG / 2;
  const proteinEnd = proteinStart + proteinSweep;

  const carbsStart = proteinEnd + OPTICAL_ARC_GAP_DEG;
  const carbsEnd = carbsStart + carbsSweep;

  const fatsStart = carbsEnd + OPTICAL_ARC_GAP_DEG;
  const fatsEnd = fatsStart + fatsSweep;

  const buildSegment = (
    key: MacroKey,
    grams: number,
    kcal: number,
    startDeg: number,
    endDeg: number,
    sweepDeg: number,
  ): OpticalArcSegment => {
    const arcLength = (sweepDeg / 360) * circumference;
    return {
      key,
      grams,
      kcal,
      ratio: breakdown.ratios[key],
      percentage: breakdown.percentages[key],
      startDeg,
      endDeg,
      sweepDeg,
      arcLength,
      dashOffset: circumference - arcLength,
      stroke: MACRO_STROKE_COLORS[key],
    };
  };

  return {
    dayId,
    calories: profile.calories,
    breakdown,
    totalSweepDeg,
    circumference,
    segments: [
      buildSegment(
        "protein",
        profile.proteinG,
        breakdown.proteinKcal,
        proteinStart,
        proteinEnd,
        proteinSweep,
      ),
      buildSegment(
        "carbs",
        profile.carbsG,
        breakdown.carbsKcal,
        carbsStart,
        carbsEnd,
        carbsSweep,
      ),
      buildSegment(
        "fats",
        profile.fatsG,
        breakdown.fatsKcal,
        fatsStart,
        fatsEnd,
        fatsSweep,
      ),
    ],
  };
}

/**
 * Generates the static 72-tick Leica circular optical degree dial (`5 deg`
 * intervals) with 4 longer cardinal crosshair ticks at 12, 3, 6, and 9 o'clock.
 */
export function buildOpticalDialTicks(): readonly OpticalDialTick[] {
  const ticks: OpticalDialTick[] = [];
  const cx = OPTICAL_RING_CENTER;
  const cy = OPTICAL_RING_CENTER;

  for (let i = 0; i < OPTICAL_DIAL_TICK_COUNT; i += 1) {
    const angleDeg = -90 + i * (360 / OPTICAL_DIAL_TICK_COUNT);
    const rad = (angleDeg * Math.PI) / 180;
    const isCardinal = i % (OPTICAL_DIAL_TICK_COUNT / 4) === 0;
    const innerR = isCardinal ? 166 : 171;
    const outerR = isCardinal ? 179 : 176;

    ticks.push({
      index: i,
      angleDeg,
      isCardinal,
      x1: Number((cx + innerR * Math.cos(rad)).toFixed(2)),
      y1: Number((cy + innerR * Math.sin(rad)).toFixed(2)),
      x2: Number((cx + outerR * Math.cos(rad)).toFixed(2)),
      y2: Number((cy + outerR * Math.sin(rad)).toFixed(2)),
    });
  }

  return ticks;
}

export const OPTICAL_DIAL_TICKS: readonly OpticalDialTick[] =
  buildOpticalDialTicks();

/**
 * Computes signed calorie and macro gram deltas between a target training day
 * and a reference day (defaults to `upper` baseline).
 */
export function computeTrainingDayDelta(
  dayId: TrainingDayId,
  baselineDayId: TrainingDayId = DEFAULT_TRAINING_DAY,
): Readonly<{
  caloriesDelta: number;
  proteinDeltaG: number;
  carbsDeltaG: number;
  fatsDeltaG: number;
}> {
  const current = TRAINING_DAY_PROFILES[dayId];
  const baseline = TRAINING_DAY_PROFILES[baselineDayId];

  return {
    caloriesDelta: current.calories - baseline.calories,
    proteinDeltaG: current.proteinG - baseline.proteinG,
    carbsDeltaG: current.carbsG - baseline.carbsG,
    fatsDeltaG: current.fatsG - baseline.fatsG,
  };
}

/**
 * Computes the restrained `+/- 8 deg` optical lens-detent rotation offset for
 * inactive bowl layers relative to the active day index.
 */
export function computeBowlLensRotation(
  bowlDayId: TrainingDayId,
  activeDayId: TrainingDayId,
): number {
  const bowlIndex = TRAINING_DAY_IDS.indexOf(bowlDayId);
  const activeIndex = TRAINING_DAY_IDS.indexOf(activeDayId);
  if (bowlIndex === activeIndex) return 0;
  return bowlIndex > activeIndex
    ? OPTICAL_LENS_DETENT_DEG
    : -OPTICAL_LENS_DETENT_DEG;
}

export function formatCalories(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  return safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatMacroGrams(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  return `${safe}G`;
}

export function formatSignedKcalDelta(delta: number): string {
  if (!Number.isFinite(delta) || Math.round(delta) === 0) return "0 KCAL";
  const rounded = Math.round(delta);
  const sign = rounded > 0 ? "+" : "-";
  return `${sign}${formatCalories(Math.abs(rounded))} KCAL`;
}

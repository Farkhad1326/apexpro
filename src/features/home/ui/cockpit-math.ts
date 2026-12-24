export {
  calculateSessionTelemetry,
  calculateSetTelemetry,
  formatTelemetryNumber,
  TELEMETRY_LIMITS,
  type CockpitSetEntry,
  type SessionTelemetrySummary,
  type SetTelemetry,
} from "@/features/home/ui/cockpit-telemetry";

export const COCKPIT_LIMITS = {
  minWeightKg: 0,
  maxWeightKg: 400,
  weightStepKg: 2.5,
  minReps: 1,
  maxReps: 30,
  repStep: 1,
  maxSets: 6,
  defaultRestSeconds: 90,
  restIncrementSeconds: 15,
  maxRestSeconds: 600,
} as const;

export type CockpitExerciseKey = "bench" | "squat" | "pullup";

export type CockpitSet = Readonly<{
  id: string;
  weightKg: number;
  reps: number;
  logged: boolean;
}>;

export type CockpitExerciseBaseline = Readonly<{
  previousVolumeKg: number;
  previousBest1RM: number;
}>;

export type CockpitExerciseSeed = Readonly<{
  id: CockpitExerciseKey;
  code: "01" | "02" | "03";
  isAddedLoad: boolean;
  baseline: CockpitExerciseBaseline;
  defaultSets: readonly CockpitSet[];
}>;

export type CockpitSetBar = Readonly<{
  id: string;
  index: number;
  volumeKg: number;
  normalizedIntensity: number;
  logged: boolean;
}>;

export type CockpitExerciseMetrics = Readonly<{
  completedSets: number;
  totalSets: number;
  completionRatio: number;
  loggedVolumeKg: number;
  bestEst1RM: number;
  isProjected1RM: boolean;
  volumeDeltaKg: number | null;
  setBars: readonly CockpitSetBar[];
}>;

export const DEFAULT_COCKPIT_EXERCISES: readonly CockpitExerciseSeed[] = [
  {
    id: "bench",
    code: "01",
    isAddedLoad: false,
    baseline: {
      previousVolumeKg: 1400,
      previousBest1RM: 125,
    },
    defaultSets: [
      { id: "bench-1", weightKg: 100, reps: 8, logged: true },
      { id: "bench-2", weightKg: 105, reps: 6, logged: false },
      { id: "bench-3", weightKg: 110, reps: 4, logged: false },
    ],
  },
  {
    id: "squat",
    code: "02",
    isAddedLoad: false,
    baseline: {
      previousVolumeKg: 1120,
      previousBest1RM: 128,
    },
    defaultSets: [
      { id: "squat-1", weightKg: 100, reps: 6, logged: true },
      { id: "squat-2", weightKg: 110, reps: 5, logged: false },
      { id: "squat-3", weightKg: 120, reps: 3, logged: false },
    ],
  },
  {
    id: "pullup",
    code: "03",
    isAddedLoad: true,
    baseline: {
      previousVolumeKg: 230,
      previousBest1RM: 24,
    },
    defaultSets: [
      { id: "pullup-1", weightKg: 15, reps: 8, logged: true },
      { id: "pullup-2", weightKg: 20, reps: 6, logged: false },
      { id: "pullup-3", weightKg: 25, reps: 5, logged: false },
    ],
  },
];

function roundOneDecimal(value: number): number {
  const rounded = Math.round(value * 10) / 10;
  return rounded === 0 ? 0 : rounded;
}

/**
 * Clamps working load into [0, 400] kg snapped to calibrated 2.5 kg plate increments.
 */
export function clampWeightKg(value: number): number {
  if (!Number.isFinite(value)) {
    return COCKPIT_LIMITS.minWeightKg;
  }
  const bounded = Math.min(
    COCKPIT_LIMITS.maxWeightKg,
    Math.max(COCKPIT_LIMITS.minWeightKg, value),
  );
  const snapped =
    Math.round(bounded / COCKPIT_LIMITS.weightStepKg) *
    COCKPIT_LIMITS.weightStepKg;
  const clamped = Math.min(
    COCKPIT_LIMITS.maxWeightKg,
    Math.max(COCKPIT_LIMITS.minWeightKg, snapped),
  );
  return roundOneDecimal(clamped);
}

/**
 * Clamps repetitions into [1, 30] in integer increments of 1.
 */
export function clampReps(value: number): number {
  if (!Number.isFinite(value)) {
    return COCKPIT_LIMITS.minReps;
  }
  const rounded = Math.round(value);
  return Math.min(
    COCKPIT_LIMITS.maxReps,
    Math.max(COCKPIT_LIMITS.minReps, rounded),
  );
}

/**
 * Epley 1RM estimation: returns exact load for reps <= 1, 0 for invalid or
 * non-positive inputs, and weightKg * (1 + reps / 30) rounded to 1 decimal.
 */
export function calculateEpley1RM(weightKg: number, reps: number): number {
  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(reps) ||
    weightKg <= 0 ||
    reps <= 0
  ) {
    return 0;
  }
  if (reps <= 1) {
    return roundOneDecimal(weightKg);
  }
  return roundOneDecimal(weightKg * (1 + reps / 30));
}

/**
 * Formats rest duration seconds into zero-padded MM:SS tabular clock display.
 */
export function formatRestClock(seconds: number): string {
  const safeSeconds = Number.isFinite(seconds)
    ? Math.max(0, Math.floor(seconds))
    : 0;
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

/**
 * Computes real-time exercise telemetry: completed set count, completion ratio,
 * logged session volume, Epley 1RM (with working-set projection when 0 sets
 * are logged), previous-session overload delta, and normalized SVG sparkline bars.
 */
export function calculateExerciseMetrics(
  sets: readonly CockpitSet[],
  previousBaseline: CockpitExerciseBaseline,
): CockpitExerciseMetrics {
  const totalSets = sets.length;
  if (totalSets === 0) {
    return {
      completedSets: 0,
      totalSets: 0,
      completionRatio: 0,
      loggedVolumeKg: 0,
      bestEst1RM: 0,
      isProjected1RM: false,
      volumeDeltaKg: null,
      setBars: [],
    };
  }

  const sanitized = sets.map((set, index) => {
    const weightKg = clampWeightKg(set.weightKg);
    const reps = clampReps(set.reps);
    const volumeKg = roundOneDecimal(weightKg * reps);
    const est1RM = calculateEpley1RM(weightKg, reps);
    return {
      id: set.id,
      index: index + 1,
      logged: set.logged,
      volumeKg,
      est1RM,
    };
  });

  const loggedEntries = sanitized.filter((entry) => entry.logged);
  const completedSets = loggedEntries.length;
  const completionRatio = completedSets / totalSets;

  const loggedVolumeKg = roundOneDecimal(
    loggedEntries.reduce((total, entry) => total + entry.volumeKg, 0),
  );

  const isProjected1RM = completedSets === 0;
  const oneRmSource = isProjected1RM ? sanitized : loggedEntries;
  let bestEst1RM = 0;
  for (const entry of oneRmSource) {
    if (entry.est1RM > bestEst1RM) {
      bestEst1RM = entry.est1RM;
    }
  }

  const volumeDeltaKg =
    completedSets > 0 && Number.isFinite(previousBaseline.previousVolumeKg)
      ? roundOneDecimal(loggedVolumeKg - previousBaseline.previousVolumeKg)
      : null;

  let maxSetVolume = 0;
  for (const entry of sanitized) {
    if (entry.volumeKg > maxSetVolume) {
      maxSetVolume = entry.volumeKg;
    }
  }

  const setBars: CockpitSetBar[] = sanitized.map((entry) => ({
    id: entry.id,
    index: entry.index,
    volumeKg: entry.volumeKg,
    normalizedIntensity:
      maxSetVolume > 0
        ? Math.min(1, Math.max(0, entry.volumeKg / maxSetVolume))
        : 0,
    logged: entry.logged,
  }));

  return {
    completedSets,
    totalSets,
    completionRatio,
    loggedVolumeKg,
    bestEst1RM: roundOneDecimal(bestEst1RM),
    isProjected1RM,
    volumeDeltaKg,
    setBars,
  };
}

/**
 * Creates an unlogged follow-up set cloning the last working set's load and reps.
 */
export function createNextSet(
  exerciseId: CockpitExerciseKey,
  existingSets: readonly CockpitSet[],
  sequence: number,
): CockpitSet {
  const lastSet = existingSets[existingSets.length - 1];
  return {
    id: `${exerciseId}-set-${sequence}`,
    weightKg: clampWeightKg(lastSet?.weightKg ?? 100),
    reps: clampReps(lastSet?.reps ?? 6),
    logged: false,
  };
}

export function formatCockpitNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const rounded = roundOneDecimal(value);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatSignedDeltaKg(deltaKg: number, unitKg: string): string {
  const rounded = roundOneDecimal(deltaKg);
  if (rounded > 0) {
    return `+${formatCockpitNumber(rounded)} ${unitKg}`;
  }
  if (rounded < 0) {
    return `-${formatCockpitNumber(Math.abs(rounded))} ${unitKg}`;
  }
  return `0 ${unitKg}`;
}

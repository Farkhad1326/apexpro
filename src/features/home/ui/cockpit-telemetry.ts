export const TELEMETRY_LIMITS = {
  minLoadKg: 0,
  maxLoadKg: 500,
  loadStepKg: 2.5,
  minReps: 1,
  maxReps: 20,
  defaultLoadKg: 100,
  defaultReps: 8,
} as const;

export type SetTelemetry = Readonly<{
  loadKg: number;
  reps: number;
  volumeKg: number;
  estimatedOneRmKg: number;
}>;

export type CockpitSetEntry = Readonly<{
  id: string;
  loadKg: number;
  reps: number;
  logged: boolean;
}>;

export type SessionTelemetrySummary = Readonly<{
  loggedSetsCount: number;
  totalSetsCount: number;
  progressRatio: number;
  sessionVolumeKg: number;
  peakOneRmKg: number;
}>;

/**
 * Pure Epley 1RM & set volume calculation with deterministic clamping.
 * Epley formula: 1RM = load * (1 + reps / 30), exact load for 1 rep.
 */
export function calculateSetTelemetry(
  rawLoadKg: number,
  rawReps: number,
): SetTelemetry {
  const safeLoad = Number.isFinite(rawLoadKg)
    ? Math.min(
        TELEMETRY_LIMITS.maxLoadKg,
        Math.max(TELEMETRY_LIMITS.minLoadKg, rawLoadKg),
      )
    : TELEMETRY_LIMITS.defaultLoadKg;
  const loadKg = Math.round(safeLoad * 2) / 2;

  const safeReps = Number.isFinite(rawReps)
    ? Math.min(
        TELEMETRY_LIMITS.maxReps,
        Math.max(TELEMETRY_LIMITS.minReps, Math.round(rawReps)),
      )
    : TELEMETRY_LIMITS.defaultReps;

  const volumeKg = Math.round(loadKg * safeReps * 10) / 10;
  const estimatedOneRmKg =
    safeReps === 1
      ? loadKg
      : Math.round(loadKg * (1 + safeReps / 30) * 10) / 10;

  return {
    loadKg,
    reps: safeReps,
    volumeKg,
    estimatedOneRmKg,
  };
}

/**
 * Aggregates live Session Volume (kg) and Peak Estimated 1RM across sets
 * in the active Cockpit preview exercise. When zero sets are marked logged,
 * falls back cleanly to the first set's projected volume & 1RM so readouts
 * remain immediately informative while adjusting steppers.
 */
export function calculateSessionTelemetry(
  sets: readonly CockpitSetEntry[],
): SessionTelemetrySummary {
  const totalSetsCount = sets.length;
  if (totalSetsCount === 0) {
    return {
      loggedSetsCount: 0,
      totalSetsCount: 0,
      progressRatio: 0,
      sessionVolumeKg: 0,
      peakOneRmKg: 0,
    };
  }

  const loggedSets = sets.filter((entry) => entry.logged);
  const loggedSetsCount = loggedSets.length;
  const activePool = loggedSetsCount > 0 ? loggedSets : [sets[0]!];

  let sessionVolumeKg = 0;
  let peakOneRmKg = 0;
  for (const entry of activePool) {
    const metrics = calculateSetTelemetry(entry.loadKg, entry.reps);
    sessionVolumeKg += metrics.volumeKg;
    if (metrics.estimatedOneRmKg > peakOneRmKg) {
      peakOneRmKg = metrics.estimatedOneRmKg;
    }
  }

  return {
    loggedSetsCount,
    totalSetsCount,
    progressRatio: loggedSetsCount / totalSetsCount,
    sessionVolumeKg: Math.round(sessionVolumeKg * 10) / 10,
    peakOneRmKg: Math.round(peakOneRmKg * 10) / 10,
  };
}

export function formatTelemetryNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

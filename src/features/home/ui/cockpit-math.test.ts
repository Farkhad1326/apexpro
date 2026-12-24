import { describe, expect, it } from "vitest";
import {
  calculateEpley1RM,
  calculateExerciseMetrics,
  calculateSetTelemetry,
  clampReps,
  clampWeightKg,
  COCKPIT_LIMITS,
  createNextSet,
  DEFAULT_COCKPIT_EXERCISES,
  formatCockpitNumber,
  formatRestClock,
  formatSignedDeltaKg,
} from "@/features/home/ui/cockpit-math";

describe("cockpit-math pure telemetry and overload calculations", () => {
  it("computes Epley 1RM accurately across standard loads, 1RM singles, and invalid inputs", () => {
    expect(calculateEpley1RM(100, 8)).toBe(126.7);
    expect(calculateEpley1RM(100, 15)).toBe(150);
    expect(calculateEpley1RM(142.5, 1)).toBe(142.5);
    expect(calculateEpley1RM(85, 0.5)).toBe(85);
    expect(calculateEpley1RM(0, 8)).toBe(0);
    expect(calculateEpley1RM(-20, 5)).toBe(0);
    expect(calculateEpley1RM(100, 0)).toBe(0);
    expect(calculateEpley1RM(100, -4)).toBe(0);
    expect(calculateEpley1RM(Number.NaN, 8)).toBe(0);
    expect(calculateEpley1RM(100, Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("clamps weight strictly to [0, 400] kg snapped to 2.5 kg increments", () => {
    expect(clampWeightKg(-15)).toBe(0);
    expect(clampWeightKg(0)).toBe(0);
    expect(clampWeightKg(101.2)).toBe(100);
    expect(clampWeightKg(101.3)).toBe(102.5);
    expect(clampWeightKg(102.5)).toBe(102.5);
    expect(clampWeightKg(400)).toBe(400);
    expect(clampWeightKg(650)).toBe(400);
    expect(clampWeightKg(Number.NaN)).toBe(COCKPIT_LIMITS.minWeightKg);
    expect(clampWeightKg(Number.POSITIVE_INFINITY)).toBe(
      COCKPIT_LIMITS.minWeightKg,
    );
  });

  it("clamps reps strictly to integer [1, 30] bounds", () => {
    expect(clampReps(-10)).toBe(1);
    expect(clampReps(0)).toBe(1);
    expect(clampReps(1)).toBe(1);
    expect(clampReps(7.6)).toBe(8);
    expect(clampReps(30)).toBe(30);
    expect(clampReps(99)).toBe(30);
    expect(clampReps(Number.NaN)).toBe(COCKPIT_LIMITS.minReps);
    expect(clampReps(Number.NEGATIVE_INFINITY)).toBe(COCKPIT_LIMITS.minReps);
  });

  it("formats rest timer seconds into zero-padded MM:SS display", () => {
    expect(formatRestClock(90)).toBe("01:30");
    expect(formatRestClock(105)).toBe("01:45");
    expect(formatRestClock(0)).toBe("00:00");
    expect(formatRestClock(5)).toBe("00:05");
    expect(formatRestClock(600)).toBe("10:00");
    expect(formatRestClock(89.9)).toBe("01:29");
    expect(formatRestClock(-12)).toBe("00:00");
    expect(formatRestClock(Number.NaN)).toBe("00:00");
  });

  it("calculates live exercise metrics, positive/negative overload delta, and normalized SVG bar intensities", () => {
    const benchSeed = DEFAULT_COCKPIT_EXERCISES.find((e) => e.id === "bench")!;
    const initial = calculateExerciseMetrics(
      benchSeed.defaultSets,
      benchSeed.baseline,
    );

    expect(initial.completedSets).toBe(1);
    expect(initial.totalSets).toBe(3);
    expect(initial.completionRatio).toBeCloseTo(1 / 3, 6);
    expect(initial.loggedVolumeKg).toBe(800);
    expect(initial.bestEst1RM).toBe(126.7);
    expect(initial.isProjected1RM).toBe(false);
    expect(initial.volumeDeltaKg).toBe(-600);
    expect(initial.setBars).toHaveLength(3);
    expect(initial.setBars[0]).toEqual({
      id: "bench-1",
      index: 1,
      volumeKg: 800,
      normalizedIntensity: 1,
      logged: true,
    });
    expect(initial.setBars[1]?.normalizedIntensity).toBeCloseTo(630 / 800, 6);
    expect(initial.setBars[2]?.normalizedIntensity).toBeCloseTo(440 / 800, 6);

    // Logging Set 2 crosses the 1400 kg baseline into positive overload (+30 kg)
    const twoLogged = benchSeed.defaultSets.map((set, idx) =>
      idx <= 1 ? { ...set, logged: true } : set,
    );
    const overload = calculateExerciseMetrics(twoLogged, benchSeed.baseline);
    expect(overload.completedSets).toBe(2);
    expect(overload.loggedVolumeKg).toBe(1430);
    expect(overload.volumeDeltaKg).toBe(30);
    expect(overload.bestEst1RM).toBe(126.7);
    expect(overload.isProjected1RM).toBe(false);
  });

  it("projects 1RM from heaviest working set and returns null delta when 0 sets are logged", () => {
    const squatSeed = DEFAULT_COCKPIT_EXERCISES.find((e) => e.id === "squat")!;
    const unloggedSets = squatSeed.defaultSets.map((set) => ({
      ...set,
      logged: false,
    }));

    const metrics = calculateExerciseMetrics(unloggedSets, squatSeed.baseline);
    expect(metrics.completedSets).toBe(0);
    expect(metrics.totalSets).toBe(3);
    expect(metrics.completionRatio).toBe(0);
    expect(metrics.loggedVolumeKg).toBe(0);
    expect(metrics.volumeDeltaKg).toBeNull();
    expect(metrics.isProjected1RM).toBe(true);
    // 120 kg x 3 reps -> 132 kg projected 1RM (highest of 120, 128.3, 132)
    expect(metrics.bestEst1RM).toBe(132);

    const empty = calculateExerciseMetrics([], squatSeed.baseline);
    expect(empty).toEqual({
      completedSets: 0,
      totalSets: 0,
      completionRatio: 0,
      loggedVolumeKg: 0,
      bestEst1RM: 0,
      isProjected1RM: false,
      volumeDeltaKg: null,
      setBars: [],
    });
  });

  it("defines bench, squat, and pullup default seeds, clones sets safely, and preserves calculateSetTelemetry re-export", () => {
    expect(DEFAULT_COCKPIT_EXERCISES.map((item) => item.id)).toEqual([
      "bench",
      "squat",
      "pullup",
    ]);
    const pullupSeed = DEFAULT_COCKPIT_EXERCISES[2]!;
    expect(pullupSeed.isAddedLoad).toBe(true);

    const cloned = createNextSet("pullup", pullupSeed.defaultSets, 4);
    expect(cloned).toEqual({
      id: "pullup-set-4",
      weightKg: 25,
      reps: 5,
      logged: false,
    });

    expect(formatCockpitNumber(126.7)).toBe("126.7");
    expect(formatCockpitNumber(800)).toBe("800");
    expect(formatSignedDeltaKg(30, "kg")).toBe("+30 kg");
    expect(formatSignedDeltaKg(-600, "kg")).toBe("-600 kg");
    expect(formatSignedDeltaKg(0, "kg")).toBe("0 kg");

    // Backward-compatible re-export remains functional
    expect(calculateSetTelemetry(100, 8).estimatedOneRmKg).toBe(126.7);
  });
});

import type { Plan, Prescription } from "@/features/programs/domain/contracts";

export type FlagshipObjective = NonNullable<Plan["objective"]>;

export type FlagshipTemplateExercise = Readonly<{
  exerciseSlug: string;
  prescription: Prescription;
}>;

export type FlagshipTemplateDay = Readonly<{
  name: string;
  nameAz: string;
  exercises: readonly FlagshipTemplateExercise[];
}>;

export type FlagshipTemplate = Readonly<{
  slug: string;
  title: string;
  description: string;
  objective: FlagshipObjective;
  provenance: string;
  translations: Plan["translations"];
  days: readonly FlagshipTemplateDay[];
}>;

export function repPrescription(
  sets: number,
  repsMin: number,
  repsMax: number,
  restSeconds: number,
  targetRir: number,
): Prescription {
  return {
    sets,
    repsMin,
    repsMax,
    durationSeconds: null,
    distanceMeters: null,
    load: null,
    assistance: null,
    loadUnit: null,
    restSeconds,
    targetRir,
  };
}

export function durationPrescription(
  sets: number,
  durationSeconds: number,
  restSeconds: number,
): Prescription {
  return {
    sets,
    repsMin: null,
    repsMax: null,
    durationSeconds,
    distanceMeters: null,
    load: null,
    assistance: null,
    loadUnit: null,
    restSeconds,
    targetRir: null,
  };
}

export function distanceDurationPrescription(
  sets: number,
  distanceMeters: number,
  durationSeconds: number,
  restSeconds: number,
): Prescription {
  return {
    sets,
    repsMin: null,
    repsMax: null,
    durationSeconds,
    distanceMeters,
    load: null,
    assistance: null,
    loadUnit: null,
    restSeconds,
    targetRir: null,
  };
}

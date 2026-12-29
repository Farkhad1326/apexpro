import type { ExerciseInput } from "@/features/exercises/domain/catalog";

export const atlasMuscleCodes = [
  "quadriceps",
  "gluteus-maximus",
  "hamstrings",
  "abdominals",
  "spinal-extensors",
  "pectoralis-major",
  "triceps-brachii",
  "anterior-deltoid",
  "latissimus-dorsi",
  "biceps-brachii",
  "scapular-retractors",
  "lateral-deltoid",
  "posterior-deltoid",
  "upper-trapezius",
  "forearms",
  "calves",
  "hip-adductors",
  "gluteus-medius",
  "obliques",
] as const;

export type AtlasMuscleCode = (typeof atlasMuscleCodes)[number];

export const atlasEquipmentCodes = [
  "dumbbell",
  "kettlebell",
  "pull-up-bar",
  "resistance-band",
  "mat",
  "barbell",
  "ez-bar",
  "weight-bench",
  "squat-rack",
  "cable-machine",
  "machine",
  "smith-machine",
  "dip-bars",
] as const;

export type AtlasEquipmentCode = (typeof atlasEquipmentCodes)[number];

export type AtlasTranslationInput = {
  name: string;
  description: string;
  instructions: string[];
  cautions: string;
};

export type AtlasExerciseSpec = {
  code: string;
  tracking: ExerciseInput["tracking"];
  resistance: ExerciseInput["resistance"];
  movement: ExerciseInput["movement"];
  mechanics: ExerciseInput["mechanics"];
  laterality: ExerciseInput["laterality"];
  muscles: Array<{ code: AtlasMuscleCode; role: "primary" | "secondary" }>;
  equipment?: AtlasEquipmentCode[][];
  optionalEquipment?: AtlasEquipmentCode[];
  sources: string[];
  provenance: string;
  translations: {
    az: AtlasTranslationInput;
    en: AtlasTranslationInput;
  };
};

export const ATLAS_PROVENANCE_BASE =
  "APEXPRO Exercise Atlas v2 bilingual reference entry. Original Azerbaijani and English coaching text synthesized from peer-reviewed strength and conditioning guidelines for practical gym execution and joint-safe load management.";

export function defineAtlasExercise(spec: AtlasExerciseSpec): ExerciseInput {
  return {
    code: spec.code,
    slug: spec.code,
    tracking: spec.tracking,
    resistance: spec.resistance,
    movement: spec.movement,
    mechanics: spec.mechanics,
    laterality: spec.laterality,
    muscles: spec.muscles.map((muscle) => ({
      code: muscle.code,
      role: muscle.role,
    })),
    equipment: (spec.equipment ?? []).map((config) => [...config]),
    optionalEquipment: [...(spec.optionalEquipment ?? [])],
    provenance: spec.provenance,
    sources: [...spec.sources],
    editorialApproved: true,
    translations: {
      az: { ...spec.translations.az, approved: true },
      en: { ...spec.translations.en, approved: true },
    },
  };
}

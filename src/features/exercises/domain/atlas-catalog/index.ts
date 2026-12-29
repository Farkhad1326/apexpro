import type { ExerciseInput } from "@/features/exercises/domain/catalog";
import { armsExercises } from "@/features/exercises/domain/atlas-catalog/arms";
import { backExercises } from "@/features/exercises/domain/atlas-catalog/back";
import { chestExercises } from "@/features/exercises/domain/atlas-catalog/chest";
import { coreExercises } from "@/features/exercises/domain/atlas-catalog/core";
import { legsExercises } from "@/features/exercises/domain/atlas-catalog/legs";
import { shouldersExercises } from "@/features/exercises/domain/atlas-catalog/shoulders";

export {
  armsExercises,
  backExercises,
  chestExercises,
  coreExercises,
  legsExercises,
  shouldersExercises,
};
export {
  atlasEquipmentCodes,
  atlasMuscleCodes,
  type AtlasEquipmentCode,
  type AtlasMuscleCode,
} from "@/features/exercises/domain/atlas-catalog/taxonomy";

export const atlasExercises: readonly ExerciseInput[] = [
  ...chestExercises,
  ...backExercises,
  ...legsExercises,
  ...shouldersExercises,
  ...armsExercises,
  ...coreExercises,
];

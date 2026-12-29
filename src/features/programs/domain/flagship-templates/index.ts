import { fullBodyStrength3x } from "@/features/programs/domain/flagship-templates/full-body-strength-3x";
import { minimalEquipmentFoundations3x } from "@/features/programs/domain/flagship-templates/minimal-equipment-foundations-3x";
import { pushPullLegs6x } from "@/features/programs/domain/flagship-templates/push-pull-legs-6x";
import type { FlagshipTemplate } from "@/features/programs/domain/flagship-templates/types";
import { upperLowerHypertrophy4x } from "@/features/programs/domain/flagship-templates/upper-lower-hypertrophy-4x";

export {
  fullBodyStrength3x,
  minimalEquipmentFoundations3x,
  pushPullLegs6x,
  upperLowerHypertrophy4x,
};

export {
  distanceDurationPrescription,
  durationPrescription,
  repPrescription,
  type FlagshipObjective,
  type FlagshipTemplate,
  type FlagshipTemplateDay,
  type FlagshipTemplateExercise,
} from "@/features/programs/domain/flagship-templates/types";

export const flagshipTemplates: readonly FlagshipTemplate[] = [
  fullBodyStrength3x,
  upperLowerHypertrophy4x,
  pushPullLegs6x,
  minimalEquipmentFoundations3x,
];

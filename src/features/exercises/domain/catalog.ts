import { z } from "zod";
import { sourceReferenceSchema } from "@/features/exercises/domain/source-reference";

export const trackingModes = [
  "reps",
  "load_reps",
  "assisted_reps",
  "duration",
  "distance_duration",
] as const;
export const resistanceModes = [
  "bodyweight",
  "external",
  "assisted",
  "none",
] as const;
export const movementPatterns = [
  "squat",
  "hinge",
  "push",
  "pull",
  "trunk",
  "locomotion",
  "mobility",
] as const;
export const mechanics = [
  "multi_joint",
  "single_joint",
  "isometric",
  "cyclic",
  "mobility",
] as const;
export const lateralities = [
  "bilateral",
  "unilateral",
  "alternating",
  "not_applicable",
] as const;
export const codeSchema = z
  .string()
  .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/)
  .max(80);
const translationSchema = z.strictObject({
  name: z.string().trim().max(160),
  description: z.string().trim().max(2000),
  instructions: z.array(z.string().trim().min(1).max(1000)).max(20),
  cautions: z.string().trim().max(2000),
  approved: z.boolean(),
});
export const exerciseInputSchema = z
  .strictObject({
    code: codeSchema,
    slug: codeSchema,
    tracking: z.enum(trackingModes),
    resistance: z.enum(resistanceModes),
    movement: z.enum(movementPatterns),
    mechanics: z.enum(mechanics),
    laterality: z.enum(lateralities),
    translations: z.strictObject({
      az: translationSchema,
      en: translationSchema,
    }),
    muscles: z
      .array(
        z.strictObject({
          code: codeSchema,
          role: z.enum(["primary", "secondary"]),
        }),
      )
      .max(20),
    // All items in a configuration are required together; configurations are alternatives.
    equipment: z.array(z.array(codeSchema).min(1).max(12)).max(6),
    optionalEquipment: z.array(codeSchema).max(12),
    provenance: z.string().trim().max(4000),
    sources: z.array(sourceReferenceSchema).max(12),
    editorialApproved: z.boolean(),
  })
  .superRefine((value, ctx) => {
    const duplicate = (items: string[]) => new Set(items).size !== items.length;
    if (
      duplicate(value.muscles.map((m) => m.code)) ||
      duplicate(value.optionalEquipment) ||
      value.equipment.some(duplicate) ||
      duplicate(value.equipment.map((items) => [...items].sort().join(",")))
    )
      ctx.addIssue({
        code: "custom",
        path: ["muscles"],
        message: "Duplicate relationships",
      });
    if (
      value.optionalEquipment.some((code) =>
        value.equipment.some((items) => items.includes(code)),
      )
    )
      ctx.addIssue({
        code: "custom",
        path: ["optionalEquipment"],
        message: "Required and optional equipment overlap",
      });
  });
export type ExerciseInput = z.infer<typeof exerciseInputSchema>;
export const publicationIssues = [
  "translations",
  "muscles",
  "equipment",
  "tracking",
  "provenance",
  "editorial",
] as const;
export type PublicationIssue = (typeof publicationIssues)[number];
export function validatePublication(input: ExerciseInput): PublicationIssue[] {
  const issues: PublicationIssue[] = [];
  if (
    Object.values(input.translations).some(
      (t) =>
        !t.approved ||
        !t.name ||
        !t.description ||
        t.instructions.length < 2 ||
        !t.cautions,
    )
  )
    issues.push("translations");
  if (!input.muscles.some((m) => m.role === "primary")) issues.push("muscles");
  if (
    ["external", "assisted"].includes(input.resistance) &&
    !input.equipment.length
  )
    issues.push("equipment");
  if (
    (input.tracking === "load_reps" && input.resistance !== "external") ||
    (input.tracking === "assisted_reps" && input.resistance !== "assisted") ||
    (input.resistance === "assisted" && input.tracking !== "assisted_reps")
  )
    issues.push("tracking");
  if (!input.provenance || !input.sources.length) issues.push("provenance");
  if (!input.editorialApproved) issues.push("editorial");
  return issues;
}
export const searchSchema = z.object({
  q: z.string().trim().max(100).default(""),
  muscle: codeSchema.or(z.literal("")).default(""),
  equipment: codeSchema.or(z.literal("")).default(""),
  tracking: z.enum(trackingModes).or(z.literal("")).default(""),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});
export type CatalogSearch = z.infer<typeof searchSchema>;
export const pageSize = 12;
export function emptyExercise(): ExerciseInput {
  const text = {
    name: "",
    description: "",
    instructions: [],
    cautions: "",
    approved: false,
  };
  return {
    code: "",
    slug: "",
    tracking: "reps",
    resistance: "bodyweight",
    movement: "squat",
    mechanics: "multi_joint",
    laterality: "bilateral",
    translations: { az: { ...text }, en: { ...text } },
    muscles: [],
    equipment: [],
    optionalEquipment: [],
    provenance: "",
    sources: [],
    editorialApproved: false,
  };
}

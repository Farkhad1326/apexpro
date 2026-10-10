import { z } from "zod";
import { trackingModes } from "@/features/exercises/domain/catalog";

export const objectives = [
  "strength",
  "hypertrophy",
  "general_fitness",
  "endurance",
] as const;
const optionalNumber = (max: number, integer = false) =>
  (integer ? z.number().int() : z.number()).min(0).max(max).nullable();
export const prescriptionSchema = z
  .strictObject({
    sets: z.number().int().min(1).max(50).nullable(),
    repsMin: z.number().int().min(1).max(1000).nullable(),
    repsMax: z.number().int().min(1).max(1000).nullable(),
    durationSeconds: z.number().int().min(1).max(86400).nullable(),
    distanceMeters: z.number().min(0.1).max(1000000).nullable(),
    load: optionalNumber(2000),
    assistance: optionalNumber(2000),
    loadUnit: z.enum(["kg", "lb"]).nullable(),
    restSeconds: optionalNumber(3600, true),
    targetRir: optionalNumber(10, true),
  })
  .superRefine((p, ctx) => {
    if (
      (p.repsMin === null) !== (p.repsMax === null) ||
      (p.repsMin !== null && p.repsMax !== null && p.repsMin > p.repsMax)
    )
      ctx.addIssue({
        code: "custom",
        path: ["repsMax"],
        message: "Invalid repetition range",
      });
    if (
      (p.load !== null || p.assistance !== null) !== (p.loadUnit !== null) ||
      (p.load !== null && p.assistance !== null)
    )
      ctx.addIssue({
        code: "custom",
        path: ["loadUnit"],
        message: "Invalid load contract",
      });
  });
export type Prescription = z.infer<typeof prescriptionSchema>;
export type Tracking = (typeof trackingModes)[number];
export function compatible(p: Prescription, tracking: Tracking) {
  const repetitions = ["reps", "load_reps", "assisted_reps"].includes(tracking);
  return (
    (repetitions ||
      (p.repsMin === null && p.repsMax === null && p.targetRir === null)) &&
    (!repetitions ||
      (p.durationSeconds === null && p.distanceMeters === null)) &&
    (tracking === "load_reps" || p.load === null) &&
    (tracking === "assisted_reps" || p.assistance === null) &&
    (tracking === "distance_duration" || p.distanceMeters === null)
  );
}
export function complete(p: Prescription, tracking: Tracking) {
  return (
    compatible(p, tracking) &&
    p.sets !== null &&
    (["reps", "load_reps", "assisted_reps"].includes(tracking)
      ? p.repsMin !== null
      : p.durationSeconds !== null) &&
    (tracking !== "distance_duration" || p.distanceMeters !== null)
  );
}
export const emptyPrescription = (): Prescription => ({
  sets: null,
  repsMin: null,
  repsMax: null,
  durationSeconds: null,
  distanceMeters: null,
  load: null,
  assistance: null,
  loadUnit: null,
  restSeconds: null,
  targetRir: null,
});
const text = (max: number) => z.string().trim().max(max);
const editorialText = z.strictObject({
  name: text(160),
  description: text(4000),
  audience: text(2000),
  limitations: text(2000),
  reviewNotes: text(4000),
});
export const planSchema = z
  .strictObject({
    title: text(160).min(1),
    description: text(4000),
    objective: z.enum(objectives).nullable(),
    translations: z.strictObject({ az: editorialText, en: editorialText }),
    provenance: text(4000),
    days: z
      .array(
        z.strictObject({
          id: z.uuid(),
          name: text(160).min(1),
          nameAz: text(160),
          exercises: z
            .array(
              z.strictObject({
                id: z.uuid(),
                exerciseId: z.uuid(),
                prescription: prescriptionSchema,
              }),
            )
            .max(50),
        }),
      )
      .max(14),
  })
  .superRefine((p, ctx) => {
    const ids = [
      ...p.days.map((d) => d.id),
      ...p.days.flatMap((d) => d.exercises.map((e) => e.id)),
    ];
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({
        code: "custom",
        path: ["days"],
        message: "Duplicate identities",
      });
    if (p.days.reduce((n, d) => n + d.exercises.length, 0) > 200)
      ctx.addIssue({
        code: "custom",
        path: ["days"],
        message: "Plan too large",
      });
  });
export type Plan = z.infer<typeof planSchema>;
export type ExerciseSnapshot = {
  exerciseId: string;
  version: number;
  tracking: Tracking;
  names: { az: string; en: string };
};
export type StoredPlan = Plan & {
  snapshots: Record<string, ExerciseSnapshot>;
  availability: Record<string, boolean>;
};
export function planInput(plan: Plan): Plan {
  return {
    title: plan.title,
    description: plan.description,
    objective: plan.objective,
    translations: plan.translations,
    provenance: plan.provenance,
    days: plan.days,
  };
}
export const targetSchema = z.strictObject({
  id: z.uuid(),
  version: z.number().int().min(1).max(2147483646),
});
export const searchSchema = z.object({
  q: text(100).default(""),
  objective: z.enum(objectives).or(z.literal("")).default(""),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});
export const emptyPlan = (): Plan => {
  const t = {
    name: "",
    description: "",
    audience: "",
    limitations: "",
    reviewNotes: "",
  };
  return {
    title: "",
    description: "",
    objective: null,
    translations: { az: { ...t }, en: { ...t } },
    provenance: "",
    days: [],
  };
};
export function publicationIssues(plan: StoredPlan): string[] {
  const issues: string[] = [];
  if (!plan.objective || plan.provenance.length < 40) issues.push("metadata");
  if (
    Object.values(plan.translations).some(
      (t) =>
        !t.name ||
        t.description.length < 40 ||
        t.audience.length < 20 ||
        t.limitations.length < 20 ||
        t.reviewNotes.length < 80,
    )
  )
    issues.push("translations");
  if (
    !plan.days.length ||
    plan.days.some((d) => !d.nameAz || !d.exercises.length)
  )
    issues.push("days");
  if (
    plan.days.some((d) =>
      d.exercises.some(
        (e) =>
          !plan.availability[e.id] ||
          !plan.snapshots[e.id] ||
          !complete(e.prescription, plan.snapshots[e.id]!.tracking),
      ),
    )
  )
    issues.push("exercises");
  return issues;
}
export function independentCopy(
  plan: StoredPlan,
  uuid: () => string,
): StoredPlan {
  const snapshots: StoredPlan["snapshots"] = {};
  const availability: StoredPlan["availability"] = {};
  const days = plan.days.map((d) => ({
    ...d,
    id: uuid(),
    exercises: d.exercises.map((e) => {
      const id = uuid();
      snapshots[id] = structuredClone(plan.snapshots[e.id]!);
      availability[id] = plan.availability[e.id] ?? false;
      return { ...structuredClone(e), id };
    }),
  }));
  return { ...structuredClone(plan), days, snapshots, availability };
}

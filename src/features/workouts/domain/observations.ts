import { z } from "zod";
import type { Tracking } from "@/features/programs/domain/contracts";

/** Exact decimal transport. Reject excess lexical precision before normalization. */
export function decimal(maximum: number) {
  return z
    .string()
    .max(32)
    .trim()
    .regex(/^[0-9]+(?:[.,][0-9]{1,6})?$/)
    .transform((value) => {
      const [whole, fraction = ""] = value.replace(",", ".").split(".");
      const integer = whole!.replace(/^0+(?=\d)/, "");
      const tail = fraction.replace(/0+$/, "");
      return tail ? `${integer}.${tail}` : integer;
    })
    .refine((value) => {
      const [whole, fraction = ""] = value.split(".");
      return (
        BigInt(whole!) * 1000000n + BigInt(fraction.padEnd(6, "0")) <=
        BigInt(maximum) * 1000000n
      );
    });
}
export const observationSchema = z.strictObject({
  status: z.enum(["PENDING", "COMPLETED", "SKIPPED"]),
  reps: z.number().int().min(0).max(1000).nullable(),
  load: decimal(2000).nullable(),
  assistance: decimal(2000).nullable(),
  loadUnit: z.enum(["kg", "lb"]).nullable(),
  durationSeconds: z.number().int().min(1).max(86400).nullable(),
  distanceMeters: decimal(1000000).nullable(),
});
export type Observation = z.infer<typeof observationSchema>;
export const exerciseSetsSchema = z
  .array(
    observationSchema.extend({
      setOrdinal: z.number().int().min(1).max(50),
    }),
  )
  .min(1)
  .max(50)
  .superRefine((sets, ctx) => {
    if (new Set(sets.map((s) => s.setOrdinal)).size !== sets.length)
      ctx.addIssue({ code: "custom", message: "Duplicate set ordinal" });
  })
  .transform((sets) => sets.sort((a, b) => a.setOrdinal - b.setOrdinal));
export type ExerciseSet = z.infer<typeof exerciseSetsSchema>[number];

/** The frozen database tracking mode is authoritative, never request input. */
export function validObservation(
  value: Observation,
  tracking: Tracking,
): boolean {
  const required =
    value.status !== "COMPLETED"
      ? []
      : {
          reps: ["reps"],
          load_reps: ["reps", "load", "loadUnit"],
          assisted_reps: ["reps", "assistance", "loadUnit"],
          duration: ["durationSeconds"],
          distance_duration: ["distanceMeters", "durationSeconds"],
        }[tracking];
  return (
    [
      "reps",
      "load",
      "assistance",
      "loadUnit",
      "durationSeconds",
      "distanceMeters",
    ] as const
  ).every((key) =>
    required.includes(key) ? value[key] !== null : value[key] === null,
  );
}
export function canonicalObservation(value: Observation) {
  return [
    value.status,
    value.reps,
    value.load,
    value.assistance,
    value.loadUnit,
    value.durationSeconds,
    value.distanceMeters,
  ];
}

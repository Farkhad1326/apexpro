import { z } from "zod";

export const objectives = [
  "strength",
  "hypertrophy",
  "general_fitness",
  "endurance",
] as const;
export const experiences = ["beginner", "intermediate", "advanced"] as const;
export const environments = ["home", "gym", "outdoors", "mixed"] as const;
export const measurementTypes = [
  "weight",
  "height",
  "waist",
  "chest",
  "hip",
  "upper_arm",
  "thigh",
  "body_fat",
] as const;
export type MeasurementType = (typeof measurementTypes)[number];
export const methods = ["unspecified", "bia", "skinfold", "dexa"] as const;
export const profileSchema = z.strictObject({
  objective: z.enum(objectives).nullable(),
  experience: z.enum(experiences).nullable(),
  weeklyFrequency: z.number().int().min(1).max(7).nullable(),
  sessionMinutes: z.number().int().min(10).max(240).nullable(),
  environment: z.enum(environments).nullable(),
  units: z.enum(["metric", "imperial"]),
  equipment: z
    .array(z.string().regex(/^[a-z][a-z0-9-]{0,79}$/))
    .max(100)
    .refine((items) => new Set(items).size === items.length),
});
export type ProfileInput = z.infer<typeof profileSchema>;
export const emptyProfile: ProfileInput = {
  objective: null,
  experience: null,
  weeklyFrequency: null,
  sessionMinutes: null,
  environment: null,
  units: "metric",
  equipment: [],
};
export const targetSchema = z.strictObject({
  id: z.uuid(),
  version: z.number().int().positive(),
});
export const bounds: Record<MeasurementType, readonly [number, number]> = {
  weight: [1, 700],
  height: [30, 280],
  waist: [10, 350],
  chest: [10, 350],
  hip: [10, 350],
  upper_arm: [5, 150],
  thigh: [5, 200],
  body_fat: [1, 75],
};
export function canonicalUnit(type: MeasurementType) {
  return type === "weight" ? "kg" : type === "body_fat" ? "%" : "cm";
}
const decimal = z.string().regex(/^(?:0|[1-9]\d{0,5})(?:\.\d{1,6})?$/);
function micros(value: string): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole!) * 1000000n + BigInt(fraction.padEnd(6, "0"));
}
function fixed(value: bigint): string {
  return `${value / 1000000n}.${String(value % 1000000n).padStart(6, "0")}`;
}
function rounded(value: bigint, numerator: bigint, denominator: bigint) {
  return (value * numerator + denominator / 2n) / denominator;
}
/** Exact rational factors, rounded once to one millionth of the canonical unit. */
export function toCanonical(
  value: string,
  unit: "kg" | "lb" | "cm" | "in" | "%",
) {
  const n = micros(decimal.parse(value));
  return fixed(
    unit === "lb"
      ? rounded(n, 45359237n, 100000000n)
      : unit === "in"
        ? rounded(n, 254n, 100n)
        : n,
  );
}
export function displayMeasurement(
  value: string,
  type: MeasurementType,
  units: "metric" | "imperial",
) {
  const n = micros(decimal.parse(value));
  const imperial = units === "imperial" && type !== "body_fat";
  const converted = imperial
    ? type === "weight"
      ? rounded(n, 100000000n, 45359237n)
      : rounded(n, 100n, 254n)
    : n;
  return {
    value: fixed(converted),
    unit: imperial ? (type === "weight" ? "lb" : "in") : canonicalUnit(type),
  };
}
/** Explicit UTC minute/second ISO input; dates cannot normalize invalid calendar days. */
export const observationTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?Z$/)
  .refine((value) => {
    const date = new Date(value);
    return (
      Number.isFinite(date.getTime()) &&
      date.toISOString().slice(0, 16) === value.slice(0, 16) &&
      date.getTime() >= Date.UTC(1900, 0, 1) &&
      date.getTime() <= Date.now()
    );
  });
export const measurementSchema = z
  .strictObject({
    type: z.enum(measurementTypes),
    value: decimal,
    unit: z.enum(["kg", "lb", "cm", "in", "%"]),
    observedAt: observationTime,
    method: z.enum(methods),
  })
  .superRefine((input, ctx) => {
    const allowed =
      input.type === "weight"
        ? ["kg", "lb"]
        : input.type === "body_fat"
          ? ["%"]
          : ["cm", "in"];
    if (!allowed.includes(input.unit))
      ctx.addIssue({ code: "custom", path: ["unit"], message: "invalid" });
    if (input.type !== "body_fat" && input.method !== "unspecified")
      ctx.addIssue({ code: "custom", path: ["method"], message: "invalid" });
    if (!decimal.safeParse(input.value).success) return;
    const value = Number(toCanonical(input.value, input.unit));
    const [min, max] = bounds[input.type];
    if (value < min || value > max)
      ctx.addIssue({ code: "custom", path: ["value"], message: "invalid" });
  });
export type MeasurementInput = z.infer<typeof measurementSchema>;
export type Observation = {
  id: string;
  type: MeasurementType;
  value: string;
  unit: string;
  method: (typeof methods)[number];
  observedAt: string;
  createdAt: string;
  updatedAt: string;
  version: number;
};
export type Profile = ProfileInput & { version: number };

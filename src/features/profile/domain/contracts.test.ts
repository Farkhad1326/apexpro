import { describe, expect, it } from "vitest";
import {
  bounds,
  displayMeasurement,
  emptyProfile,
  measurementSchema,
  observationTime,
  profileSchema,
  toCanonical,
} from "@/features/profile/domain/contracts";
const measurement = {
  type: "weight",
  value: "80",
  unit: "kg",
  method: "unspecified",
  observedAt: "2020-05-02T10:00:00Z",
};
describe("private fitness contracts", () => {
  it("allows a fully unspecified profile without inventing equipment", () => {
    expect(profileSchema.parse(emptyProfile).equipment).toEqual([]);
    expect(
      profileSchema.parse({ ...emptyProfile, environment: "gym" }).equipment,
    ).toEqual([]);
  });
  it.each([
    { weeklyFrequency: 0 },
    { weeklyFrequency: 8 },
    { sessionMinutes: 9 },
    { sessionMinutes: 241 },
    { equipment: ["dumbbell", "dumbbell"] },
    { equipment: ["../owner"] },
    { userId: "forged" },
    { objective: "optimal_program" },
  ])("rejects invalid profile fields %j", (input) => {
    expect(profileSchema.safeParse({ ...emptyProfile, ...input }).success).toBe(
      false,
    );
  });
  it("uses exact rational conversion and fixed canonical precision", () => {
    expect(toCanonical("100", "lb")).toBe("45.359237");
    expect(toCanonical("1", "in")).toBe("2.540000");
    expect(toCanonical("0.000001", "lb")).toBe("0.000000");
    expect(displayMeasurement("45.359237", "weight", "imperial")).toEqual({
      value: "100.000000",
      unit: "lb",
    });
    expect(displayMeasurement("2.540000", "waist", "imperial")).toEqual({
      value: "1.000000",
      unit: "in",
    });
  });
  it("round trips conversions within one canonical millionth without display persistence", () => {
    for (const value of ["1", "73.123456", "700"]) {
      const shown = displayMeasurement(value, "weight", "imperial");
      expect(
        Math.abs(Number(toCanonical(shown.value, "lb")) - Number(value)),
      ).toBeLessThanOrEqual(0.0000011);
    }
  });
  it.each([
    "NaN",
    "Infinity",
    "-2",
    "0",
    "700.000001",
    "1e2",
    "80.1234567",
    "80,2",
    "",
  ])("rejects weight input %s without throwing", (value) => {
    expect(measurementSchema.safeParse({ ...measurement, value }).success).toBe(
      false,
    );
  });
  it.each(Object.entries(bounds))(
    "validates both %s endpoints and unit",
    (type, [min, max]) => {
      const unit = type === "weight" ? "kg" : type === "body_fat" ? "%" : "cm";
      for (const value of [min, max])
        expect(
          measurementSchema.safeParse({
            ...measurement,
            type,
            unit,
            value: String(value),
          }).success,
        ).toBe(true);
      expect(
        measurementSchema.safeParse({
          ...measurement,
          type,
          unit,
          value: String(max + 1),
        }).success,
      ).toBe(false);
    },
  );
  it("rejects incompatible units, forged ownership and unjustified methods", () => {
    for (const input of [
      { unit: "cm" },
      { method: "bia" },
      { type: "bmi" },
      { userId: "forged" },
    ])
      expect(
        measurementSchema.safeParse({ ...measurement, ...input }).success,
      ).toBe(false);
    expect(
      measurementSchema.safeParse({
        ...measurement,
        type: "body_fat",
        value: "20",
        unit: "%",
        method: "dexa",
      }).success,
    ).toBe(true);
  });
  it.each([
    "2025-02-30T10:00Z",
    "2025-01-01",
    "2025-01-01T10:00+04:00",
    "1899-01-01T10:00Z",
    "2099-01-01T10:00Z",
    "2025-01-01T25:00Z",
  ])("rejects ambiguous, normalized or out-of-policy time %s", (value) =>
    expect(observationTime.safeParse(value).success).toBe(false),
  );
  it("accepts explicit UTC minute and second precision", () => {
    expect(observationTime.safeParse("2020-02-29T10:00Z").success).toBe(true);
    expect(observationTime.safeParse("2020-02-29T10:00:59Z").success).toBe(
      true,
    );
  });
  it.each(["1", "12", "123", "100", "120"])(
    "preserves UTC fractional seconds .%s",
    (fraction) => {
      const value = `2020-02-29T10:00:59.${fraction}Z`;
      const parsed = observationTime.parse(value);
      expect(new Date(parsed).toISOString()).toBe(
        `2020-02-29T10:00:59.${fraction.padEnd(3, "0")}Z`,
      );
    },
  );
  it.each([
    "2020-02-29T10:00:59.1234Z",
    "2020-02-29T10:00:59.Z",
    "2020-02-29T10:00:60.1Z",
  ])("rejects invalid fractional timestamp %s", (value) => {
    expect(observationTime.safeParse(value).success).toBe(false);
  });
});

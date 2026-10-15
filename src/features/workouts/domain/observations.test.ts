import { expect, it } from "vitest";
import {
  decimal,
  exerciseSetsSchema,
  observationSchema,
  validObservation,
  type Observation,
} from "@/features/workouts/domain/observations";
const empty: Observation = {
  status: "PENDING",
  reps: null,
  load: null,
  assistance: null,
  loadUnit: null,
  durationSeconds: null,
  distanceMeters: null,
};
const modes = {
  reps: { reps: 0 },
  load_reps: { reps: 1000, load: "2000", loadUnit: "kg" },
  assisted_reps: { reps: 0, assistance: "0", loadUnit: "lb" },
  duration: { durationSeconds: 86400 },
  distance_duration: { distanceMeters: "0", durationSeconds: 1 },
} as const;
for (const [tracking, fields] of Object.entries(modes)) {
  it(`validates required/forbidden observations and zero/null semantics for ${tracking}`, () => {
    const mode = tracking as keyof typeof modes;
    const value = observationSchema.parse({
      ...empty,
      status: "COMPLETED",
      ...fields,
    });
    expect(validObservation(value, mode)).toBe(true);
    for (const key of Object.keys(fields))
      expect(validObservation({ ...value, [key]: null }, mode)).toBe(false);
    for (const key of [
      "reps",
      "load",
      "assistance",
      "loadUnit",
      "durationSeconds",
      "distanceMeters",
    ] as const) {
      if (!(key in fields))
        expect(
          validObservation(
            {
              ...value,
              [key]:
                key === "loadUnit"
                  ? "kg"
                  : key === "reps" || key === "durationSeconds"
                    ? 1
                    : "1",
            },
            mode,
          ),
        ).toBe(false);
    }
    for (const status of ["PENDING", "SKIPPED"] as const) {
      expect(validObservation({ ...empty, status }, mode)).toBe(true);
      expect(validObservation({ ...value, status }, mode)).toBe(false);
    }
  });
}
it.each([
  "NaN",
  "Infinity",
  "-Infinity",
  "1e3",
  "1,000.5",
  "1.000,5",
  "1.0000000",
  "1.1234567",
  "",
  " ",
  ".5",
  "-1",
  "+1",
  "2000.000001",
  2000,
  NaN,
  Infinity,
])("rejects malformed/out-of-bound exact load %j", (value) => {
  expect(decimal(2000).safeParse(value).success).toBe(false);
});
it("normalizes decimal spelling without floating-point conversion or precision loss", () => {
  for (const [raw, value] of [
    ["0001,230000", "1.23"],
    ["0.000001", "0.000001"],
    ["1999.999999", "1999.999999"],
    ["0000.000000", "0"],
    ["1000000.000000", "1000000"],
  ])
    expect(decimal(1000000).parse(raw)).toBe(value);
  expect(decimal(1000000).safeParse("1000000.000001").success).toBe(false);
});
it("rejects noninteger/range-invalid attempts, unknown fields, and duplicate ordinals", () => {
  for (const change of [
    { reps: -1 },
    { reps: 1001 },
    { reps: 0.1 },
    { reps: NaN },
    { reps: "0" },
    { durationSeconds: 0 },
    { durationSeconds: 86401 },
    { loadUnit: "stone" },
    { ownerId: "foreign" },
  ])
    expect(observationSchema.safeParse({ ...empty, ...change }).success).toBe(
      false,
    );
  for (const sets of [
    [],
    [{ ...empty, setOrdinal: 0 }],
    [{ ...empty, setOrdinal: 51 }],
    [
      { ...empty, setOrdinal: 1 },
      { ...empty, setOrdinal: 1 },
    ],
    Array.from({ length: 51 }, (_, i) => ({ ...empty, setOrdinal: i + 1 })),
  ])
    expect(exerciseSetsSchema.safeParse(sets).success).toBe(false);
  expect(
    exerciseSetsSchema
      .parse([
        { ...empty, setOrdinal: 2 },
        { ...empty, setOrdinal: 1 },
      ])
      .map((s) => s.setOrdinal),
  ).toEqual([1, 2]);
});

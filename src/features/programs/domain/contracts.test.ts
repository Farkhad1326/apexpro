import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  compatible,
  complete,
  emptyPlan,
  emptyPrescription,
  independentCopy,
  planSchema,
  prescriptionSchema,
  publicationIssues,
  type StoredPlan,
} from "@/features/programs/domain/contracts";
describe("planned training contracts", () => {
  it("allows incomplete drafts without treating them as ready", () => {
    expect(
      planSchema.safeParse({ ...emptyPlan(), title: "Draft" }).success,
    ).toBe(true);
    expect(complete(emptyPrescription(), "reps")).toBe(false);
    expect(
      publicationIssues({ ...emptyPlan(), snapshots: {}, availability: {} }),
    ).toEqual(["metadata", "translations", "days"]);
  });
  it.each([
    { sets: -1 },
    { sets: 0 },
    { sets: 1.5 },
    { repsMin: 10, repsMax: 5 },
    { repsMin: 5 },
    { durationSeconds: 0 },
    { distanceMeters: Infinity },
    { load: NaN },
    { load: 10 },
    { load: 10, assistance: 5, loadUnit: "kg" },
    { load: 10, loadUnit: "oz" },
    { targetRir: 11 },
  ])("rejects invalid prescription %j", (value) => {
    expect(
      prescriptionSchema.safeParse({ ...emptyPrescription(), ...value })
        .success,
    ).toBe(false);
  });
  it.each(["reps", "load_reps", "assisted_reps"] as const)(
    "supports explicit repetition targets for %s",
    (mode) => {
      const p = {
        ...emptyPrescription(),
        sets: 3,
        repsMin: 6,
        repsMax: 10,
        targetRir: 2,
        restSeconds: 90,
      };
      expect(complete(p, mode)).toBe(true);
      expect(compatible({ ...p, durationSeconds: 20 }, mode)).toBe(false);
    },
  );
  it("separates duration, distance, assistance and added load", () => {
    expect(
      complete(
        { ...emptyPrescription(), sets: 1, durationSeconds: 30 },
        "duration",
      ),
    ).toBe(true);
    expect(
      complete(
        { ...emptyPrescription(), sets: 1, durationSeconds: 30 },
        "distance_duration",
      ),
    ).toBe(false);
    expect(
      compatible(
        { ...emptyPrescription(), load: 10, loadUnit: "kg" },
        "assisted_reps",
      ),
    ).toBe(false);
    expect(
      compatible(
        { ...emptyPrescription(), assistance: 10, loadUnit: "kg" },
        "load_reps",
      ),
    ).toBe(false);
  });
  it("rejects duplicate nested identities", () => {
    const id = randomUUID();
    expect(
      planSchema.safeParse({
        ...emptyPlan(),
        title: "Plan",
        days: [
          {
            id,
            name: "A",
            nameAz: "",
            exercises: [
              {
                id,
                exerciseId: randomUUID(),
                prescription: emptyPrescription(),
              },
            ],
          },
        ],
      }).success,
    ).toBe(false);
  });
  it("copies independent nested identities and keeps canonical provenance", () => {
    const id = randomUUID(),
      eid = randomUUID();
    const plan: StoredPlan = {
      ...emptyPlan(),
      title: "Original",
      days: [
        {
          id: randomUUID(),
          name: "A",
          nameAz: "",
          exercises: [
            { id, exerciseId: eid, prescription: emptyPrescription() },
          ],
        },
      ],
      snapshots: {
        [id]: {
          exerciseId: eid,
          version: 3,
          tracking: "reps",
          names: { az: "Ad", en: "Name" },
        },
      },
      availability: { [id]: true },
    };
    const copy = independentCopy(plan, randomUUID);
    const entry = copy.days[0]!.exercises[0]!;
    expect(entry.id).not.toBe(id);
    expect(copy.days[0]!.id).not.toBe(plan.days[0]!.id);
    expect(copy.snapshots[entry.id]?.version).toBe(3);
    expect(entry.exerciseId).toBe(eid);
    entry.prescription.sets = 4;
    expect(plan.days[0]!.exercises[0]!.prescription.sets).toBeNull();
  });
});

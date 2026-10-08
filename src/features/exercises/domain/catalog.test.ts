import { describe, expect, it } from "vitest";
import {
  emptyExercise,
  exerciseInputSchema,
  searchSchema,
  validatePublication,
} from "@/features/exercises/domain/catalog";
import { initialExercises } from "@/features/exercises/domain/initial-content";

const reviewed = () => {
  const input = structuredClone(initialExercises[0]!);
  input.editorialApproved = true;
  input.translations.az.approved = input.translations.en.approved = true;
  return input;
};
describe("exercise publication", () => {
  it("allows incomplete drafts but rejects uncontrolled mass assignment", () => {
    expect(
      exerciseInputSchema.safeParse({
        ...emptyExercise(),
        code: "draft",
        slug: "draft",
      }).success,
    ).toBe(true);
    expect(
      exerciseInputSchema.safeParse({
        ...reviewed(),
        status: "published",
        reviewedBy: "attacker",
      }).success,
    ).toBe(false);
  });
  it("requires both approved locales and editorial accountability", () => {
    expect(validatePublication(reviewed())).toEqual([]);
    const input = reviewed();
    input.translations.az.approved = false;
    input.editorialApproved = false;
    expect(validatePublication(input)).toEqual(["translations", "editorial"]);
  });
  it.each(["name", "description", "cautions"] as const)(
    "rejects incomplete localized %s",
    (field) => {
      const input = reviewed();
      input.translations.en[field] = "";
      expect(validatePublication(input)).toContain("translations");
    },
  );
  it("requires meaningful instructions, primary muscles and provenance", () => {
    const input = reviewed();
    input.translations.az.instructions = ["One step"];
    input.muscles = [];
    input.provenance = "";
    expect(validatePublication(input)).toEqual([
      "translations",
      "muscles",
      "provenance",
    ]);
  });
  it("keeps load and assistance conventions distinct", () => {
    const input = reviewed();
    input.tracking = "assisted_reps";
    expect(validatePublication(input)).toContain("tracking");
    input.resistance = "assisted";
    expect(validatePublication(input)).toContain("equipment");
    input.equipment = [["pull-up-bar", "resistance-band"]];
    expect(validatePublication(input)).toEqual([]);
  });
  it("models AND configurations and OR alternatives without duplicate roles", () => {
    expect(
      exerciseInputSchema.safeParse({
        ...reviewed(),
        equipment: [["dumbbell"], ["kettlebell"]],
      }).success,
    ).toBe(true);
    expect(
      exerciseInputSchema.safeParse({
        ...reviewed(),
        equipment: [["dumbbell", "dumbbell"]],
      }).success,
    ).toBe(false);
    expect(
      exerciseInputSchema.safeParse({
        ...reviewed(),
        muscles: [
          { code: "quadriceps", role: "primary" },
          { code: "quadriceps", role: "secondary" },
        ],
      }).success,
    ).toBe(false);
    expect(
      exerciseInputSchema.safeParse({
        ...reviewed(),
        equipment: [["mat"]],
        optionalEquipment: ["mat"],
      }).success,
    ).toBe(false);
  });
  it("rejects dangerous or unbounded content", () => {
    expect(
      exerciseInputSchema.safeParse({
        ...reviewed(),
        sources: ["javascript:alert(1)"],
      }).success,
    ).toBe(false);
    expect(
      exerciseInputSchema.safeParse({ ...reviewed(), code: "../exercise" })
        .success,
    ).toBe(false);
    expect(
      exerciseInputSchema.safeParse({
        ...reviewed(),
        translations: {
          ...reviewed().translations,
          en: { ...reviewed().translations.en, instructions: [""] },
        },
      }).success,
    ).toBe(false);
  });
  it("keeps all six editorial candidates valid and unpublished pending human review", () => {
    expect(initialExercises).toHaveLength(6);
    for (const input of initialExercises) {
      expect(exerciseInputSchema.safeParse(input).success).toBe(true);
      expect(validatePublication(input)).toEqual(["translations", "editorial"]);
    }
  });
});
describe("bounded catalog search", () => {
  it.each([
    { page: "0" },
    { page: "10001" },
    { page: "1.5" },
    { q: "x".repeat(101) },
    { muscle: "../quad" },
    { tracking: "fake" },
    { q: ["x", "y"] },
  ])("rejects invalid parameters %j", (raw) =>
    expect(searchSchema.safeParse(raw).success).toBe(false),
  );
  it("defaults the first page and preserves literal search text", () => {
    expect(searchSchema.parse({})).toEqual({
      q: "",
      muscle: "",
      equipment: "",
      tracking: "",
      page: 1,
    });
    expect(searchSchema.parse({ q: "%_" }).q).toBe("%_");
  });
});

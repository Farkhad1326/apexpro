import { describe, expect, it } from "vitest";
import {
  exerciseInputSchema,
  validatePublication,
} from "@/features/exercises/domain/catalog";
import { initialExercises } from "@/features/exercises/domain/initial-content";
import { sourceReferenceSchema } from "@/features/exercises/domain/source-reference";
import {
  armsExercises,
  atlasEquipmentCodes,
  atlasExercises,
  atlasMuscleCodes,
  backExercises,
  chestExercises,
  coreExercises,
  legsExercises,
  shouldersExercises,
} from "@/features/exercises/domain/atlas-catalog";

function normalizeAz(value: string) {
  return value.replaceAll("I", "ı").replaceAll("İ", "i").toLowerCase();
}

describe("exercise atlas v2 catalog", () => {
  it("contains exactly 54 movements distributed across the 6 category modules", () => {
    expect(chestExercises).toHaveLength(8);
    expect(backExercises).toHaveLength(10);
    expect(legsExercises).toHaveLength(12);
    expect(shouldersExercises).toHaveLength(7);
    expect(armsExercises).toHaveLength(9);
    expect(coreExercises).toHaveLength(8);
    expect(atlasExercises).toHaveLength(54);
  });

  it("defines canonical 19-muscle and 13-equipment taxonomies without duplicates", () => {
    expect(atlasMuscleCodes).toHaveLength(19);
    expect(new Set(atlasMuscleCodes).size).toBe(19);
    expect(atlasEquipmentCodes).toHaveLength(13);
    expect(new Set(atlasEquipmentCodes).size).toBe(13);
  });

  it("passes exerciseInputSchema and full publication readiness for every movement", () => {
    const validMuscles = new Set<string>(atlasMuscleCodes);
    const validEquipment = new Set<string>(atlasEquipmentCodes);

    for (const item of atlasExercises) {
      expect(item.code).toBe(item.slug);
      expect(
        exerciseInputSchema.safeParse(item).success,
        `Schema failed for ${item.code}`,
      ).toBe(true);
      expect(
        validatePublication(item),
        `Publication issues for ${item.code}`,
      ).toEqual([]);

      for (const locale of ["az", "en"] as const) {
        const translation = item.translations[locale];
        expect(translation.approved).toBe(true);
        expect(translation.name.trim().length).toBeGreaterThan(0);
        expect(translation.description.trim().length).toBeGreaterThan(0);
        expect(translation.instructions.length).toBeGreaterThanOrEqual(2);
        expect(translation.instructions.length).toBeLessThanOrEqual(20);
        for (const step of translation.instructions) {
          expect(step.trim().length).toBeGreaterThan(0);
        }
        expect(translation.cautions.trim().length).toBeGreaterThan(0);
      }

      expect(item.provenance.trim().length).toBeGreaterThan(0);
      expect(item.sources.length).toBeGreaterThanOrEqual(1);
      for (const source of item.sources) {
        expect(sourceReferenceSchema.safeParse(source).success).toBe(true);
      }

      expect(item.muscles.some((m) => m.role === "primary")).toBe(true);
      for (const muscle of item.muscles) {
        expect(
          validMuscles.has(muscle.code),
          `Unknown muscle ${muscle.code} in ${item.code}`,
        ).toBe(true);
      }

      const requiredCodes = new Set<string>();
      for (const config of item.equipment) {
        expect(config.length).toBeGreaterThanOrEqual(1);
        for (const code of config) {
          expect(
            validEquipment.has(code),
            `Unknown equipment ${code} in ${item.code}`,
          ).toBe(true);
          requiredCodes.add(code);
        }
      }

      for (const code of item.optionalEquipment) {
        expect(
          validEquipment.has(code),
          `Unknown optional equipment ${code} in ${item.code}`,
        ).toBe(true);
        expect(requiredCodes.has(code)).toBe(false);
      }

      if (item.resistance === "external" || item.resistance === "assisted") {
        expect(item.equipment.length).toBeGreaterThanOrEqual(1);
      }
      if (item.tracking === "load_reps") {
        expect(item.resistance).toBe("external");
      }
      if (item.tracking === "assisted_reps") {
        expect(item.resistance).toBe("assisted");
      }
      if (item.resistance === "assisted") {
        expect(item.tracking).toBe("assisted_reps");
      }
    }
  });

  it("has zero duplicate codes, slugs, EN names, or AZ names", () => {
    const codes = atlasExercises.map((item) => item.code);
    const slugs = atlasExercises.map((item) => item.slug);
    const enNames = atlasExercises.map((item) =>
      item.translations.en.name.trim().toLowerCase(),
    );
    const azNames = atlasExercises.map((item) =>
      normalizeAz(item.translations.az.name.trim()),
    );

    expect(new Set(codes).size).toBe(54);
    expect(new Set(slugs).size).toBe(54);
    expect(new Set(enNames).size).toBe(54);
    expect(new Set(azNames).size).toBe(54);
  });

  it("accounts for all 6 initial-content slugs while keeping initialExercises at length 6", () => {
    expect(initialExercises).toHaveLength(6);
    const atlasSlugs = new Set(atlasExercises.map((item) => item.slug));
    for (const candidate of initialExercises) {
      expect(
        atlasSlugs.has(candidate.slug),
        `Missing initial-content slug ${candidate.slug} in atlasExercises`,
      ).toBe(true);
    }
  });
});

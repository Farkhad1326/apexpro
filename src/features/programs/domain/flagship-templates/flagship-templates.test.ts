import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { atlasExercises } from "@/features/exercises/domain/atlas-catalog";
import { codeSchema } from "@/features/exercises/domain/catalog";
import {
  compatible,
  complete,
  objectives,
  planSchema,
  prescriptionSchema,
  publicationIssues,
  type StoredPlan,
} from "@/features/programs/domain/contracts";
import {
  flagshipTemplates,
  fullBodyStrength3x,
  minimalEquipmentFoundations3x,
  pushPullLegs6x,
  upperLowerHypertrophy4x,
} from "@/features/programs/domain/flagship-templates";

function utf16TrimmedLength(value: string): number {
  return value.trim().length;
}

describe("flagship bilingual program templates", () => {
  const atlasBySlug = new Map(atlasExercises.map((item) => [item.slug, item]));

  it("exports exactly 4 unique flagship templates with expected slugs, objectives, and day counts", () => {
    expect(flagshipTemplates).toHaveLength(4);
    expect(flagshipTemplates).toEqual([
      fullBodyStrength3x,
      upperLowerHypertrophy4x,
      pushPullLegs6x,
      minimalEquipmentFoundations3x,
    ]);

    const slugs = flagshipTemplates.map((template) => template.slug);
    expect(new Set(slugs).size).toBe(4);
    expect(slugs).toEqual([
      "apexpro-full-body-strength-3x",
      "apexpro-upper-lower-hypertrophy-4x",
      "apexpro-push-pull-legs-6x",
      "apexpro-minimal-foundations-3x",
    ]);

    const validObjectives = new Set<string>(objectives);
    for (const template of flagshipTemplates) {
      expect(codeSchema.safeParse(template.slug).success).toBe(true);
      expect(template.slug.length).toBeLessThanOrEqual(80);
      expect(validObjectives.has(template.objective)).toBe(true);
    }

    expect(fullBodyStrength3x.days).toHaveLength(3);
    expect(upperLowerHypertrophy4x.days).toHaveLength(4);
    expect(pushPullLegs6x.days).toHaveLength(6);
    expect(minimalEquipmentFoundations3x.days).toHaveLength(3);

    const enNames = flagshipTemplates.map((t) =>
      t.translations.en.name.trim().toLowerCase(),
    );
    const azNames = flagshipTemplates.map((t) =>
      t.translations.az.name.trim().toLowerCase(),
    );
    expect(new Set(enNames).size).toBe(4);
    expect(new Set(azNames).size).toBe(4);
  });

  it("satisfies every 0014_program_integrity UTF-16 length and structural invariant", () => {
    for (const template of flagshipTemplates) {
      expect(
        utf16TrimmedLength(template.title),
        `title length for ${template.slug}`,
      ).toBeGreaterThanOrEqual(1);
      expect(utf16TrimmedLength(template.title)).toBeLessThanOrEqual(160);

      expect(
        utf16TrimmedLength(template.description),
        `description length for ${template.slug}`,
      ).toBeGreaterThanOrEqual(40);
      expect(utf16TrimmedLength(template.description)).toBeLessThanOrEqual(
        4000,
      );

      expect(
        utf16TrimmedLength(template.provenance),
        `provenance length for ${template.slug}`,
      ).toBeGreaterThanOrEqual(40);
      expect(utf16TrimmedLength(template.provenance)).toBeLessThanOrEqual(4000);

      for (const locale of ["az", "en"] as const) {
        const copy = template.translations[locale];

        expect(
          utf16TrimmedLength(copy.name),
          `${template.slug}.${locale}.name`,
        ).toBeGreaterThanOrEqual(1);
        expect(utf16TrimmedLength(copy.name)).toBeLessThanOrEqual(160);

        expect(
          utf16TrimmedLength(copy.description),
          `${template.slug}.${locale}.description`,
        ).toBeGreaterThanOrEqual(40);
        expect(utf16TrimmedLength(copy.description)).toBeLessThanOrEqual(4000);

        expect(
          utf16TrimmedLength(copy.audience),
          `${template.slug}.${locale}.audience`,
        ).toBeGreaterThanOrEqual(20);
        expect(utf16TrimmedLength(copy.audience)).toBeLessThanOrEqual(2000);

        expect(
          utf16TrimmedLength(copy.limitations),
          `${template.slug}.${locale}.limitations`,
        ).toBeGreaterThanOrEqual(20);
        expect(utf16TrimmedLength(copy.limitations)).toBeLessThanOrEqual(2000);

        expect(
          utf16TrimmedLength(copy.reviewNotes),
          `${template.slug}.${locale}.reviewNotes`,
        ).toBeGreaterThanOrEqual(80);
        expect(utf16TrimmedLength(copy.reviewNotes)).toBeLessThanOrEqual(4000);
      }

      expect(template.days.length).toBeGreaterThanOrEqual(1);
      expect(template.days.length).toBeLessThanOrEqual(14);

      let totalExercises = 0;
      for (const day of template.days) {
        expect(
          utf16TrimmedLength(day.name),
          `${template.slug} day.name`,
        ).toBeGreaterThanOrEqual(1);
        expect(utf16TrimmedLength(day.name)).toBeLessThanOrEqual(160);

        expect(
          utf16TrimmedLength(day.nameAz),
          `${template.slug} day.nameAz`,
        ).toBeGreaterThanOrEqual(1);
        expect(utf16TrimmedLength(day.nameAz)).toBeLessThanOrEqual(160);

        expect(day.exercises.length).toBeGreaterThanOrEqual(1);
        expect(day.exercises.length).toBeLessThanOrEqual(50);
        totalExercises += day.exercises.length;
      }

      expect(totalExercises).toBeLessThanOrEqual(200);
    }
  });

  it("references only valid 54-atlas slugs with tracking-exact universal prescriptions and passes publication checks", () => {
    expect(atlasExercises).toHaveLength(54);
    const observedTrackingModes = new Set<string>();

    for (const template of flagshipTemplates) {
      const snapshots: StoredPlan["snapshots"] = {};
      const availability: StoredPlan["availability"] = {};

      const days = template.days.map((day) => ({
        id: randomUUID(),
        name: day.name,
        nameAz: day.nameAz,
        exercises: day.exercises.map((entry) => {
          const atlasItem = atlasBySlug.get(entry.exerciseSlug);
          expect(
            atlasItem,
            `Unknown atlas slug ${entry.exerciseSlug} in ${template.slug}`,
          ).toBeDefined();

          const tracking = atlasItem!.tracking;
          observedTrackingModes.add(tracking);

          const p = entry.prescription;
          expect(
            prescriptionSchema.safeParse(p).success,
            `Invalid prescription schema for ${template.slug}/${entry.exerciseSlug}`,
          ).toBe(true);
          expect(
            compatible(p, tracking),
            `Incompatible prescription for ${template.slug}/${entry.exerciseSlug} (${tracking})`,
          ).toBe(true);
          expect(
            complete(p, tracking),
            `Incomplete prescription for ${template.slug}/${entry.exerciseSlug} (${tracking})`,
          ).toBe(true);

          // Universal templates leave user-specific weights unset.
          expect(p.load).toBeNull();
          expect(p.assistance).toBeNull();
          expect(p.loadUnit).toBeNull();

          if (
            tracking === "load_reps" ||
            tracking === "reps" ||
            tracking === "assisted_reps"
          ) {
            expect(p.sets).not.toBeNull();
            expect(p.repsMin).not.toBeNull();
            expect(p.repsMax).not.toBeNull();
            expect(p.repsMin!).toBeLessThanOrEqual(p.repsMax!);
            expect(p.durationSeconds).toBeNull();
            expect(p.distanceMeters).toBeNull();
          } else if (tracking === "duration") {
            expect(p.sets).not.toBeNull();
            expect(p.durationSeconds).not.toBeNull();
            expect(p.repsMin).toBeNull();
            expect(p.repsMax).toBeNull();
            expect(p.targetRir).toBeNull();
            expect(p.distanceMeters).toBeNull();
          } else if (tracking === "distance_duration") {
            expect(p.sets).not.toBeNull();
            expect(p.durationSeconds).not.toBeNull();
            expect(p.distanceMeters).not.toBeNull();
            expect(p.repsMin).toBeNull();
            expect(p.repsMax).toBeNull();
            expect(p.targetRir).toBeNull();
          }

          const entryId = randomUUID();
          const exerciseId = randomUUID();
          snapshots[entryId] = {
            exerciseId,
            version: 1,
            tracking,
            names: {
              az: atlasItem!.translations.az.name,
              en: atlasItem!.translations.en.name,
            },
          };
          availability[entryId] = true;

          return {
            id: entryId,
            exerciseId,
            prescription: p,
          };
        }),
      }));

      const candidatePlan = {
        title: template.title,
        description: template.description,
        objective: template.objective,
        translations: template.translations,
        provenance: template.provenance,
        days,
      };

      const parsed = planSchema.safeParse(candidatePlan);
      expect(parsed.success, `planSchema failed for ${template.slug}`).toBe(
        true,
      );

      expect(
        publicationIssues({
          ...parsed.data!,
          snapshots,
          availability,
        }),
        `publicationIssues failed for ${template.slug}`,
      ).toEqual([]);
    }

    expect(observedTrackingModes).toEqual(
      new Set([
        "load_reps",
        "reps",
        "assisted_reps",
        "duration",
        "distance_duration",
      ]),
    );
  });
});

import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ATLAS_BODY_ASSETS,
  ATLAS_EQUIPMENT_ASSETS,
  ATLAS_MOVEMENT_ASSETS,
  getEquipmentAssetPath,
  getMovementAssetPath,
} from "@/features/exercises/domain/atlas-assets";
import {
  atlasEquipmentCodes,
  atlasExercises,
} from "@/features/exercises/domain/atlas-catalog";

const PUBLIC_DIR = path.resolve(process.cwd(), "public");
const ATLAS_DIR = path.join(PUBLIC_DIR, "atlas");
const MAX_MOVEMENT_BYTES = 250 * 1024;
const MAX_EQUIPMENT_BYTES = 120 * 1024;

function resolvePublicAsset(assetPath: string): string {
  expect(assetPath.startsWith("/atlas/")).toBe(true);
  expect(assetPath.endsWith(".webp")).toBe(true);
  return path.join(PUBLIC_DIR, assetPath.slice(1));
}

function assertValidWebpFile(filePath: string): number {
  expect(fs.existsSync(filePath), `Missing asset file: ${filePath}`).toBe(true);
  const stat = fs.statSync(filePath);
  expect(stat.size, `Empty asset file: ${filePath}`).toBeGreaterThan(12);

  const header = Buffer.alloc(12);
  const fd = fs.openSync(filePath, "r");
  try {
    fs.readSync(fd, header, 0, 12, 0);
  } finally {
    fs.closeSync(fd);
  }

  expect(header.toString("ascii", 0, 4)).toBe("RIFF");
  expect(header.toString("ascii", 8, 12)).toBe("WEBP");
  return stat.size;
}

function listFilesRecursively(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursively(fullPath));
    } else if (entry.isFile()) {
      const relative = path
        .relative(PUBLIC_DIR, fullPath)
        .split(path.sep)
        .join("/");
      results.push(`/${relative}`);
    }
  }
  return results.sort();
}

describe("atlas-assets manifest", () => {
  it("resolves front and back body WebP assets on disk", () => {
    expect(ATLAS_BODY_ASSETS.front).toBe("/atlas/body/body-front.webp");
    expect(ATLAS_BODY_ASSETS.back).toBe("/atlas/body/body-back.webp");

    assertValidWebpFile(resolvePublicAsset(ATLAS_BODY_ASSETS.front));
    assertValidWebpFile(resolvePublicAsset(ATLAS_BODY_ASSETS.back));
  });

  it("maps every catalog exercise to an existing optimized movement WebP (<= 250 KB)", () => {
    expect(atlasExercises).toHaveLength(54);
    expect(Object.keys(ATLAS_MOVEMENT_ASSETS)).toHaveLength(54);

    for (const exercise of atlasExercises) {
      const assetPath = getMovementAssetPath(exercise.slug);
      expect(
        assetPath,
        `Missing movement asset mapping for slug: ${exercise.slug}`,
      ).toBe(`/atlas/movements/${exercise.slug}.webp`);

      const size = assertValidWebpFile(resolvePublicAsset(assetPath!));
      expect(
        size,
        `Movement asset exceeds 250 KB: ${assetPath} (${size} bytes)`,
      ).toBeLessThanOrEqual(MAX_MOVEMENT_BYTES);
    }

    expect(getMovementAssetPath("non-existent-slug")).toBeNull();
    expect(getMovementAssetPath("toString")).toBeNull();
  });

  it("maps every canonical equipment code to an existing optimized equipment WebP (<= 120 KB)", () => {
    expect(atlasEquipmentCodes).toHaveLength(13);
    expect(Object.keys(ATLAS_EQUIPMENT_ASSETS)).toHaveLength(13);

    for (const code of atlasEquipmentCodes) {
      const assetPath = getEquipmentAssetPath(code);
      expect(
        assetPath,
        `Missing equipment asset mapping for code: ${code}`,
      ).toBe(`/atlas/equipment/${code}.webp`);

      const size = assertValidWebpFile(resolvePublicAsset(assetPath!));
      expect(
        size,
        `Equipment asset exceeds 120 KB: ${assetPath} (${size} bytes)`,
      ).toBeLessThanOrEqual(MAX_EQUIPMENT_BYTES);
    }

    expect(getEquipmentAssetPath("non-existent-equipment")).toBeNull();
    expect(getEquipmentAssetPath("constructor")).toBeNull();
  });

  it("has zero orphaned or unreferenced files inside public/atlas/", () => {
    const onDisk = listFilesRecursively(ATLAS_DIR);
    const manifestAssets = [
      ...Object.values(ATLAS_BODY_ASSETS),
      ...Object.values(ATLAS_MOVEMENT_ASSETS),
      ...Object.values(ATLAS_EQUIPMENT_ASSETS),
    ].sort();

    expect(manifestAssets).toHaveLength(69);
    expect(onDisk).toEqual(manifestAssets);
  });
});

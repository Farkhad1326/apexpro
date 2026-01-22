import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";

/**
 * ✅ CONFIG (öz yolunla uyğun olmalıdır)
 */
const PRODUCTS_JS_PATH = path.resolve("src/client/features/store/data/products.js");
const ASSETS_DIR = path.resolve("public/assets/store/products");

/**
 * ✅ MODE
 * DRY_RUN=1 -> heç nə rename etmir, sadəcə preview verir
 * HEURISTIC=1 -> ambiguous hallarda yaxın ID ilə seçib rename edir
 */
const DRY_RUN = process.env.DRY_RUN === "1";
const HEURISTIC = process.env.HEURISTIC === "1";

const exists = (p) => fs.existsSync(p);

const readDirFolders = (dir) => {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((x) => x.isDirectory())
      .map((x) => x.name);
  } catch {
    return [];
  }
};

const getSlugBase = (slug = "") => String(slug).replace(/-p\d+$/i, "");

const extractPidNum = (s = "") => {
  const m = String(s).match(/-p(\d+)$/i);
  return m ? Number(m[1]) : null;
};

const isCandidateFolder = (folderName, base) => {
  return folderName.startsWith(base + "-p") && /-p\d+$/i.test(folderName);
};

async function main() {
  if (!exists(PRODUCTS_JS_PATH)) {
    console.log("❌ products.js tapılmadı:", PRODUCTS_JS_PATH);
    console.log("➡️ PRODUCTS_JS_PATH yolunu düzgün et");
    return;
  }

  if (!exists(ASSETS_DIR)) {
    console.log("❌ assets qovluğu tapılmadı:", ASSETS_DIR);
    return;
  }

  // ✅ products import (default və named export dəstəklənir)
  const mod = await import(pathToFileURL(PRODUCTS_JS_PATH));
  const products = mod.products ?? mod.default ?? [];

  if (!Array.isArray(products) || products.length === 0) {
    console.log("❌ products array boşdur və ya tapılmadı.");
    return;
  }

  // ✅ məhsullardan gözlənilən folder adları (slug-lar)
  const expectedSet = new Set(products.map((p) => String(p?.slug ?? "").trim()).filter(Boolean));

  let folders = readDirFolders(ASSETS_DIR);

  console.log("✅ Products:", products.length);
  console.log("✅ Existing folders:", folders.length);
  console.log("✅ DRY_RUN:", DRY_RUN);
  console.log("✅ HEURISTIC:", HEURISTIC);
  console.log("--------------------------------------------------");

  let fixed = 0;
  let skipped = 0;
  let ambiguous = 0;
  let missing = 0;

  for (const p of products) {
    const expectedSlug = String(p?.slug ?? "").trim();
    if (!expectedSlug) continue;

    const expectedPath = path.join(ASSETS_DIR, expectedSlug);

    // ✅ artıq düzdirsə keç
    if (exists(expectedPath)) {
      skipped++;
      continue;
    }

    const base = getSlugBase(expectedSlug);

    // candidates: base ilə başlayan bütün folderlər
    const candidatesAll = folders.filter((f) => isCandidateFolder(f, base));

    if (candidatesAll.length === 0) {
      console.log(`❌ Missing folder for: ${expectedSlug}`);
      missing++;
      continue;
    }

    /**
     * ✅ GOLD RULE:
     * Əgər candidate folder adı products datasında slug kimi varsa,
     * ona toxunmaq olmaz (çünki başqa məhsul onu istifadə edir).
     */
    const orphanCandidates = candidatesAll.filter((c) => !expectedSet.has(c));

    if (orphanCandidates.length === 1) {
      const fromName = orphanCandidates[0];
      const fromPath = path.join(ASSETS_DIR, fromName);

      if (!exists(fromPath)) {
        console.log(`⚠️ Candidate yoxdur (artıq rename olub): ${fromName}`);
        ambiguous++;
        continue;
      }

      if (DRY_RUN) {
        console.log(`🟡 [DRY] rename: ${fromName} -> ${expectedSlug}`);
      } else {
        try {
          fs.renameSync(fromPath, expectedPath);
          console.log(`✅ Renamed: ${fromName}  ->  ${expectedSlug}`);

          // folders list update
          folders = folders.map((x) => (x === fromName ? expectedSlug : x));
          fixed++;
        } catch (err) {
          console.log(`❌ FAILED rename: ${fromName} -> ${expectedSlug}`);
          console.log("   Reason:", err?.message);
          ambiguous++;
        }
      }

      continue;
    }

    // orphanCandidates çoxdursa
    if (orphanCandidates.length > 1) {
      if (HEURISTIC) {
        const expectedNum = extractPidNum(expectedSlug);
        const pick = orphanCandidates
          .map((c) => ({
            name: c,
            num: extractPidNum(c),
            diff: expectedNum != null && extractPidNum(c) != null ? Math.abs(extractPidNum(c) - expectedNum) : 999999,
          }))
          .sort((a, b) => a.diff - b.diff)[0]?.name;

        if (pick) {
          const fromPath = path.join(ASSETS_DIR, pick);

          if (!exists(fromPath)) {
            console.log(`⚠️ Heuristic candidate yoxdur: ${pick}`);
            ambiguous++;
            continue;
          }

          if (DRY_RUN) {
            console.log(`🟡 [DRY][HEUR] rename: ${pick} -> ${expectedSlug}`);
          } else {
            try {
              fs.renameSync(fromPath, expectedPath);
              console.log(`✅ [HEUR] Renamed: ${pick}  ->  ${expectedSlug}`);

              folders = folders.map((x) => (x === pick ? expectedSlug : x));
              fixed++;
            } catch (err) {
              console.log(`❌ FAILED [HEUR] rename: ${pick} -> ${expectedSlug}`);
              console.log("   Reason:", err?.message);
              ambiguous++;
            }
          }

          continue;
        }
      }

      console.log(`⚠️ Could not auto-fix for: ${expectedSlug}`);
      console.log("   orphan candidates:", orphanCandidates.join(", "));
      ambiguous++;
      continue;
    }

    // orphanCandidates 0-dırsa: hamısı məhsul tərəfindən istifadə olunur
    console.log(`⚠️ Locked candidates for: ${expectedSlug}`);
    console.log("   candidates are used by dataset:", candidatesAll.join(", "));
    ambiguous++;
  }

  console.log("--------------------------------------------------");
  console.log("✅ Fixed:", fixed);
  console.log("⏭️ Skipped:", skipped);
  console.log("⚠️ Ambiguous:", ambiguous);
  console.log("❌ Missing:", missing);
}

main();

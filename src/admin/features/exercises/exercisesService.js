/* src/admin/features/exercises/exercisesService.js
   Exercises DB (LocalStorage) — single source of truth
*/

export const EXERCISES_LS_KEY = "apexpro.db.exercises.v1";
const LEGACY_KEYS = [];

function isBrowser() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function nowISO() {
  return new Date().toISOString();
}

function safeJsonParse(str) {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}

function safeRead(key) {
  if (!isBrowser()) return null;
  const raw = window.localStorage.getItem(key);
  if (!raw) return null;
  return safeJsonParse(raw);
}

function safeWrite(key, value) {
  if (!isBrowser()) return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function safeRemove(key) {
  if (!isBrowser()) return;
  window.localStorage.removeItem(key);
}

function normalizeString(v, fallback = "") {
  if (typeof v === "string") return v;
  if (v === null || v === undefined) return fallback;
  return String(v);
}

function coerceArray(v) {
  return Array.isArray(v) ? v : [];
}

function slugify(input) {
  const s = normalizeString(input).trim().toLowerCase();
  if (!s) return "";
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-+/g, "-");
}

function makeId(prefix = "ex") {
  const t = Date.now().toString(36);
  const r = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${t}_${r}`;
}

function ensureUniqueSlug(desired, items, ignoreId = null) {
  let base = slugify(desired);
  if (!base) base = "exercise";

  const taken = new Set(
    (items || [])
      .filter((x) => (ignoreId ? x.id !== ignoreId : true))
      .map((x) => x.slug)
      .filter(Boolean)
  );

  if (!taken.has(base)) return base;

  let i = 2;
  while (taken.has(`${base}-${i}`)) i += 1;
  return `${base}-${i}`;
}

/** ---- Normalization ---- **/

export function normalizeExercise(raw, { existing = null, all = [] } = {}) {
  const r = raw || {};
  const prev = existing || {};

  // accept both client dataset & admin shape
  const name = normalizeString(r.name ?? prev.name, "Untitled Exercise");

  // id: client dataset has string id; keep it if present
  const incomingId = normalizeString(r.id ?? prev.id, "");
  const id = incomingId || makeId("ex");

  const wantedSlug = r.slug ?? prev.slug ?? name;
  const slug = ensureUniqueSlug(wantedSlug, all, id);

  // Map fields
  const muscleGroup = normalizeString(r.muscleGroup ?? r.target ?? prev.muscleGroup ?? prev.target, "");
  const bodyPart = normalizeString(r.bodyPart ?? prev.bodyPart, "");
  const equipment = normalizeString(r.equipment ?? prev.equipment, "");
  const level = normalizeString(r.level ?? r.difficulty ?? prev.level ?? prev.difficulty, "");

  const mechanics = normalizeString(r.mechanics ?? prev.mechanics, "");
  const force = normalizeString(r.force ?? prev.force, "");

  const secondaryMuscles = coerceArray(r.secondaryMuscles ?? prev.secondaryMuscles).map((x) =>
    normalizeString(x).trim()
  ).filter(Boolean);

  const instructions = coerceArray(r.instructions ?? prev.instructions).map((x) =>
    normalizeString(x).trim()
  ).filter(Boolean);

  const tips = coerceArray(r.tips ?? prev.tips).map((x) =>
    normalizeString(x).trim()
  ).filter(Boolean);

  const image = normalizeString(r.image ?? r.media?.image ?? prev.image ?? prev.media?.image, "");

  const createdAt = normalizeString(prev.createdAt ?? r.createdAt, "") || nowISO();
  const updatedAt = nowISO();
  const isArchived = Boolean(r.isArchived ?? prev.isArchived ?? false);

  return {
    id,
    name,
    slug,
    muscleGroup,
    bodyPart,
    equipment,
    level,
    mechanics,
    force,
    secondaryMuscles,
    instructions,
    tips,
    image,
    createdAt,
    updatedAt,
    isArchived,
  };
}

/** ---- Storage helpers ---- **/

function getDefaultSeedExercises() {
  const t = nowISO();
  return [
    {
      id: "push_up",
      name: "Push Up",
      bodyPart: "upper body",
      target: "chest",
      equipment: "body weight",
      difficulty: "beginner",
      mechanics: "",
      force: "",
      secondaryMuscles: ["triceps", "shoulders"],
      instructions: ["Start in a plank.", "Lower chest to floor.", "Press back up."],
      tips: ["Keep core tight."],
      image: "",
      createdAt: t,
      updatedAt: t,
      isArchived: false,
    },
  ];
}

function readExercisesRaw() {
  const raw = safeRead(EXERCISES_LS_KEY);
  if (!raw) return null;
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object" && Array.isArray(raw.items)) return raw.items;
  return null;
}

function writeExercises(items) {
  safeWrite(EXERCISES_LS_KEY, items);
}

function normalizeAll(rawItems) {
  const arr = coerceArray(rawItems);
  const out = [];
  for (const item of arr) {
    out.push(normalizeExercise(item, { existing: null, all: out }));
  }

  // dedupe by id (prefer newest)
  const byId = new Map();
  for (const ex of out) {
    const prev = byId.get(ex.id);
    if (!prev) byId.set(ex.id, ex);
    else {
      const a = Date.parse(prev.updatedAt || prev.createdAt || "");
      const b = Date.parse(ex.updatedAt || ex.createdAt || "");
      byId.set(ex.id, b >= a ? ex : prev);
    }
  }

  // re-run to ensure unique slugs
  const final = [];
  for (const ex of Array.from(byId.values())) {
    final.push(normalizeExercise(ex, { existing: null, all: final }));
  }

  final.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  return final;
}

function mergeLegacyIfAny() {
  if (!LEGACY_KEYS.length) return;

  const current = readExercisesRaw();
  const base = Array.isArray(current) ? current : [];

  let changed = false;
  let merged = [...base];

  for (const key of LEGACY_KEYS) {
    const legacy = safeRead(key);
    const legacyItems = Array.isArray(legacy) ? legacy : legacy?.items;
    if (Array.isArray(legacyItems) && legacyItems.length) {
      merged = merged.concat(legacyItems);
      changed = true;
      safeRemove(key);
    }
  }

  if (!changed) return;

  writeExercises(normalizeAll(merged));
}

function ensureSeeded(seedOverride = null) {
  mergeLegacyIfAny();

  const existing = readExercisesRaw();
  if (Array.isArray(existing) && existing.length) {
    const normalized = normalizeAll(existing);
    writeExercises(normalized);
    return normalized;
  }

  const seed = Array.isArray(seedOverride) && seedOverride.length ? seedOverride : getDefaultSeedExercises();
  const normalized = normalizeAll(seed);
  writeExercises(normalized);
  return normalized;
}

/** ---- Public API (UI imports must match) ---- **/

export function listExercises({ q = "", filters = {}, includeArchived = false } = {}) {
  const all = ensureSeeded();
  const query = normalizeString(q).trim().toLowerCase();
  let items = all;

  if (!includeArchived) items = items.filter((x) => !x.isArchived);

  const f = filters && typeof filters === "object" ? filters : {};
  const bodyPart = normalizeString(f.bodyPart, "").trim().toLowerCase();
  const muscleGroup = normalizeString(f.muscleGroup, "").trim().toLowerCase();
  const equipment = normalizeString(f.equipment, "").trim().toLowerCase();
  const level = normalizeString(f.level, "").trim().toLowerCase();

  if (bodyPart) items = items.filter((x) => normalizeString(x.bodyPart).toLowerCase() === bodyPart);
  if (muscleGroup) items = items.filter((x) => normalizeString(x.muscleGroup).toLowerCase() === muscleGroup);
  if (equipment) items = items.filter((x) => normalizeString(x.equipment).toLowerCase() === equipment);
  if (level) items = items.filter((x) => normalizeString(x.level).toLowerCase() === level);

  if (query) {
    items = items.filter((x) => {
      const hay = [
        x.name,
        x.slug,
        x.id,
        x.bodyPart,
        x.muscleGroup,
        x.equipment,
        x.level,
        x.mechanics,
        x.force,
        ...coerceArray(x.secondaryMuscles),
        ...coerceArray(x.instructions),
        ...coerceArray(x.tips),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return hay.includes(query);
    });
  }

  items = [...items].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  return { items, total: items.length };
}

export function getExerciseById(id) {
  const all = ensureSeeded();
  const key = normalizeString(id);
  return all.find((x) => x.id === key) || null;
}

export function upsertExercise(payload) {
  const all = ensureSeeded();
  const incoming = payload || {};
  const id = normalizeString(incoming.id);

  const idx = id ? all.findIndex((x) => x.id === id) : -1;
  const existing = idx >= 0 ? all[idx] : null;

  const normalized = normalizeExercise(incoming, { existing, all });

  const next = [...all];
  if (idx >= 0) {
    normalized.createdAt = existing?.createdAt || normalized.createdAt;
    next[idx] = normalized;
  } else {
    next.unshift(normalized);
  }

  writeExercises(normalizeAll(next));
  return normalized;
}

export function archiveExercise(id) {
  const all = ensureSeeded();
  const key = normalizeString(id);
  const idx = all.findIndex((x) => x.id === key);
  if (idx < 0) return null;

  const next = [...all];
  next[idx] = { ...next[idx], isArchived: true, updatedAt: nowISO() };
  writeExercises(normalizeAll(next));
  return next[idx];
}

export function restoreExercise(id) {
  const all = ensureSeeded();
  const key = normalizeString(id);
  const idx = all.findIndex((x) => x.id === key);
  if (idx < 0) return null;

  const next = [...all];
  next[idx] = { ...next[idx], isArchived: false, updatedAt: nowISO() };
  writeExercises(normalizeAll(next));
  return next[idx];
}

export function resetExercises(seedOverride = null) {
  const seed = Array.isArray(seedOverride) && seedOverride.length ? seedOverride : getDefaultSeedExercises();
  const normalized = normalizeAll(seed);
  writeExercises(normalized);
  return normalized;
}

export function ensureExercisesSeeded(seedOverride = null) {
  return ensureSeeded(seedOverride);
}

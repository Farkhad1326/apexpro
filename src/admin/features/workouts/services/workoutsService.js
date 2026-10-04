/* src/admin/features/workouts/workoutsService.js
   Workouts DB (LocalStorage) — single source of truth
*/

export const WORKOUTS_LS_KEY = "apexpro.db.workouts.v1";

// (İstəsən sonradan əlavə legacy key-lər bura yazarıq)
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

function normalizeNumber(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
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

function makeId(prefix = "w") {
  const t = Date.now().toString(36);
  const r = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${t}_${r}`;
}

function stripHtml(html) {
  const s = normalizeString(html);
  return s.replace(/<[^>]*>/g, " ");
}

function ensureUniqueSlug(desired, items, ignoreId = null) {
  let base = slugify(desired);
  if (!base) base = "workout";

  const taken = new Set(
    (items || [])
      .filter((w) => (ignoreId ? w.id !== ignoreId : true))
      .map((w) => w.slug)
      .filter(Boolean)
  );

  if (!taken.has(base)) return base;

  let i = 2;
  while (taken.has(`${base}-${i}`)) i += 1;
  return `${base}-${i}`;
}

function coerceArray(v) {
  return Array.isArray(v) ? v : [];
}

/** ---- Normalization & Migration ---- **/

export function normalizeWorkout(raw, { existing = null, all = [] } = {}) {
  // Accept both:
  // - client dataset shape (days/goal/level on root)
  // - admin v1 shape (meta object)
  const r = raw || {};
  const prev = existing || {};

  const title = normalizeString(r.title ?? r.name ?? prev.title ?? prev.name, "Untitled Workout");
  const wantedSlug = r.slug ?? prev.slug ?? title;

  const metaFromRoot = {
    days: r.days,
    goal: r.goal,
    muscle: r.muscle,
    equipment: r.equipment,
    level: r.level,
    author: r.author,
    rating: r.rating,
    reviews: r.reviews,
  };

  const incomingMeta = r.meta && typeof r.meta === "object" ? r.meta : null;

  const meta = {
    days: normalizeNumber(incomingMeta?.days ?? metaFromRoot.days ?? prev.meta?.days ?? prev.days, 0),
    goal: normalizeString(incomingMeta?.goal ?? metaFromRoot.goal ?? prev.meta?.goal ?? prev.goal, ""),
    muscle: normalizeString(incomingMeta?.muscle ?? metaFromRoot.muscle ?? prev.meta?.muscle ?? prev.muscle, ""),
    equipment: normalizeString(
      incomingMeta?.equipment ?? metaFromRoot.equipment ?? prev.meta?.equipment ?? prev.equipment,
      ""
    ),
    level: normalizeString(incomingMeta?.level ?? metaFromRoot.level ?? prev.meta?.level ?? prev.level, ""),
    author: normalizeString(incomingMeta?.author ?? metaFromRoot.author ?? prev.meta?.author ?? prev.author, ""),
    rating: normalizeNumber(incomingMeta?.rating ?? metaFromRoot.rating ?? prev.meta?.rating ?? prev.rating, 0),
    reviews: normalizeNumber(incomingMeta?.reviews ?? metaFromRoot.reviews ?? prev.meta?.reviews ?? prev.reviews, 0),
  };

  const descriptionHtml = normalizeString(
    r.descriptionHtml ?? r.description ?? prev.descriptionHtml ?? prev.description,
    ""
  );

  const scheduleRaw = coerceArray(r.schedule ?? prev.schedule);
  const schedule = scheduleRaw.map((ph, idx) => {
    const phase = ph || {};
    const exercisesRaw = coerceArray(phase.exercises);
    return {
      phaseName: normalizeString(phase.phaseName, `Phase ${idx + 1}`),
      duration: normalizeString(phase.duration, ""),
      exercises: exercisesRaw.map((ex) => {
        const e = ex || {};
        return {
          id: normalizeString(e.id, makeId("ex")),
          name: normalizeString(e.name, ""),
          image: normalizeString(e.image, ""),
          sets: e.sets ?? "",
          reps: normalizeString(e.reps, ""),
          note: normalizeString(e.note, ""),
          // future-proof (v2): link to Exercises DB
          exerciseRefId: e.exerciseRefId ?? null,
        };
      }),
    };
  });

  const id = normalizeString(r.id ?? prev.id, "");
  const createdAt = normalizeString(prev.createdAt ?? r.createdAt, "") || nowISO();
  const updatedAt = nowISO();

  const isArchived = Boolean(r.isArchived ?? prev.isArchived ?? false);

  // images
  const image = normalizeString(r.image ?? prev.image, "");
  const thumbnail = normalizeString(r.thumbnail ?? prev.thumbnail, "");

  // slug uniqueness across all
  const finalId = id || makeId("w");
  const slug = ensureUniqueSlug(wantedSlug, all, finalId);

  return {
    id: finalId,
    title,
    slug,
    image,
    thumbnail,
    meta,
    descriptionHtml,
    schedule,
    createdAt,
    updatedAt,
    isArchived,
  };
}

function getDefaultSeedWorkouts() {
  // Minimal safe seed (dataset import etmədən 0 compile risk).
  // Sonrakı mərhələdə AdminWorkouts page-də “resetWorkouts(workouts)” ilə sənin dataset-i seed edəcəyik.
  const t = nowISO();
  return [
    {
      id: "w_seed_1",
      title: "Demo Workout",
      slug: "demo-workout",
      image: "",
      thumbnail: "",
      meta: {
        days: 14,
        goal: "strength",
        muscle: "full body",
        equipment: "mixed",
        level: "beginner",
        author: "system",
        rating: 0,
        reviews: 0,
      },
      descriptionHtml: "<p>Seed demo workout. Replace with real dataset seed.</p>",
      schedule: [
        {
          phaseName: "Phase 1",
          duration: "Week 1–2",
          exercises: [
            { id: "101", name: "Push Up", image: "", sets: 3, reps: "10–12", note: "" },
            { id: "102", name: "Bodyweight Squat", image: "", sets: 3, reps: "12–15", note: "" },
          ],
        },
      ],
      createdAt: t,
      updatedAt: t,
      isArchived: false,
    },
  ];
}

function readWorkoutsRaw() {
  const raw = safeRead(WORKOUTS_LS_KEY);
  if (!raw) return null;

  // allow both array and {items: []}
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object" && Array.isArray(raw.items)) return raw.items;

  return null;
}

function writeWorkouts(items) {
  safeWrite(WORKOUTS_LS_KEY, items);
}

function mergeLegacyIfAny() {
  if (!LEGACY_KEYS.length) return;

  const current = readWorkoutsRaw();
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

  // normalize + dedupe by slug
  const normalized = normalizeAll(merged);
  writeWorkouts(normalized);
}

function normalizeAll(rawItems) {
  const arr = coerceArray(rawItems);
  const pass1 = [];

  // First pass: normalize without slug collision knowledge
  for (const item of arr) {
    pass1.push(normalizeWorkout(item, { existing: null, all: pass1 }));
  }

  // Dedupe by slug (keep most recently updated)
  const bySlug = new Map();
  for (const w of pass1) {
    const key = w.slug || w.id;
    const prev = bySlug.get(key);
    if (!prev) {
      bySlug.set(key, w);
    } else {
      const a = Date.parse(prev.updatedAt || prev.createdAt || "");
      const b = Date.parse(w.updatedAt || w.createdAt || "");
      bySlug.set(key, b >= a ? w : prev);
    }
  }

  // Re-run normalization to guarantee unique slugs after dedupe
  const final = [];
  for (const w of Array.from(bySlug.values())) {
    final.push(normalizeWorkout(w, { existing: null, all: final }));
  }

  // sort newest first
  final.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  return final;
}

function ensureSeeded(seedOverride = null) {
  mergeLegacyIfAny();

  const existing = readWorkoutsRaw();
  if (Array.isArray(existing) && existing.length) {
    // also normalize quietly if schema drifted
    const normalized = normalizeAll(existing);
    writeWorkouts(normalized);
    return normalized;
  }

  const seed = Array.isArray(seedOverride) && seedOverride.length ? seedOverride : getDefaultSeedWorkouts();
  const normalized = normalizeAll(seed);
  writeWorkouts(normalized);
  return normalized;
}

/** ---- Public API (UI imports MUST match these names) ---- **/

export function listWorkouts({ q = "", filters = {}, includeArchived = false } = {}) {
  const all = ensureSeeded();
  const query = normalizeString(q).trim().toLowerCase();

  let items = all;

  if (!includeArchived) {
    items = items.filter((w) => !w.isArchived);
  }

  // filters
  const f = filters && typeof filters === "object" ? filters : {};
  const goal = normalizeString(f.goal, "").trim().toLowerCase();
  const level = normalizeString(f.level, "").trim().toLowerCase();
  const equipment = normalizeString(f.equipment, "").trim().toLowerCase();
  const muscle = normalizeString(f.muscle, "").trim().toLowerCase();
  const daysMin = f.daysMin !== undefined ? Number(f.daysMin) : null;
  const daysMax = f.daysMax !== undefined ? Number(f.daysMax) : null;

  if (goal) items = items.filter((w) => normalizeString(w.meta?.goal).toLowerCase() === goal);
  if (level) items = items.filter((w) => normalizeString(w.meta?.level).toLowerCase() === level);
  if (equipment) items = items.filter((w) => normalizeString(w.meta?.equipment).toLowerCase() === equipment);
  if (muscle) items = items.filter((w) => normalizeString(w.meta?.muscle).toLowerCase() === muscle);

  if (Number.isFinite(daysMin)) items = items.filter((w) => normalizeNumber(w.meta?.days, 0) >= daysMin);
  if (Number.isFinite(daysMax)) items = items.filter((w) => normalizeNumber(w.meta?.days, 0) <= daysMax);

  // search
  if (query) {
    items = items.filter((w) => {
      const hay = [
        w.title,
        w.slug,
        w.meta?.goal,
        w.meta?.level,
        w.meta?.equipment,
        w.meta?.muscle,
        w.meta?.author,
        stripHtml(w.descriptionHtml),
        // schedule exercise names for search
        ...coerceArray(w.schedule).flatMap((ph) => coerceArray(ph.exercises).map((ex) => ex?.name)),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return hay.includes(query);
    });
  }

  // newest first
  items = [...items].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  return { items, total: items.length };
}

export function getWorkoutById(id) {
  const all = ensureSeeded();
  const key = normalizeString(id);
  return all.find((w) => w.id === key) || null;
}

export function upsertWorkout(payload) {
  const all = ensureSeeded();
  const incoming = payload || {};
  const id = normalizeString(incoming.id);

  const idx = id ? all.findIndex((w) => w.id === id) : -1;
  const existing = idx >= 0 ? all[idx] : null;

  const normalized = normalizeWorkout(incoming, { existing, all });

  const next = [...all];
  if (idx >= 0) {
    // preserve createdAt if missing
    normalized.createdAt = existing?.createdAt || normalized.createdAt;
    next[idx] = normalized;
  } else {
    next.unshift(normalized);
  }

  writeWorkouts(normalizeAll(next));
  return normalized;
}

export function archiveWorkout(id) {
  const all = ensureSeeded();
  const key = normalizeString(id);
  const idx = all.findIndex((w) => w.id === key);
  if (idx < 0) return null;

  const next = [...all];
  next[idx] = { ...next[idx], isArchived: true, updatedAt: nowISO() };

  writeWorkouts(normalizeAll(next));
  return next[idx];
}

export function restoreWorkout(id) {
  const all = ensureSeeded();
  const key = normalizeString(id);
  const idx = all.findIndex((w) => w.id === key);
  if (idx < 0) return null;

  const next = [...all];
  next[idx] = { ...next[idx], isArchived: false, updatedAt: nowISO() };

  writeWorkouts(normalizeAll(next));
  return next[idx];
}

export function resetWorkouts(seedOverride = null) {
  const seed = Array.isArray(seedOverride) && seedOverride.length ? seedOverride : getDefaultSeedWorkouts();
  const normalized = normalizeAll(seed);
  writeWorkouts(normalized);
  return normalized;
}

// Optional: called from UI once to ensure LS seeded (and allow passing dataset later)
export function ensureWorkoutsSeeded(seedOverride = null) {
  return ensureSeeded(seedOverride);
}

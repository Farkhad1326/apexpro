// src/admin/features/faq/faqService.js
// FAQ DB (LocalStorage) — single source of truth (Admin UI imports must match these exports)

export const FAQ_LS_KEY = "apexpro.content.faq.v1";
const LEGACY_KEYS = []; // e.g. ["apexpro.content.faq.v0"] if needed later

const DEFAULT_SEED = [
  {
    id: "faq_1",
    question: "How do I reset my password?",
    answer: "Go to the Auth page and use the 'Forgot password' flow.",
    category: "Account",
    order: 10,
    isPublished: true,
    isArchived: false,
  },
  {
    id: "faq_2",
    question: "Where can I find workouts?",
    answer: "Use the Workouts page to browse programs and open details.",
    category: "Workouts",
    order: 20,
    isPublished: true,
    isArchived: false,
  },
];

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

function coerceArray(v) {
  return Array.isArray(v) ? v : [];
}

function makeId(prefix = "faq") {
  const t = Date.now().toString(36);
  const r = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${t}_${r}`;
}

export function normalizeFaqItem(raw, { existing = null } = {}) {
  const r = raw || {};
  const prev = existing || {};

  const incomingId = normalizeString(r.id ?? prev.id, "");
  const id = incomingId || makeId("faq");

  const question = normalizeString(r.question ?? prev.question, "").trim();
  const answer = normalizeString(r.answer ?? prev.answer, "").trim();
  const category = normalizeString(r.category ?? prev.category, "").trim();

  const order = normalizeNumber(r.order ?? prev.order, 0);

  const isPublished = Boolean(r.isPublished ?? prev.isPublished ?? true);
  const isArchived = Boolean(r.isArchived ?? prev.isArchived ?? false);

  const createdAt = normalizeString(prev.createdAt ?? r.createdAt, "") || nowISO();
  const updatedAt = nowISO();

  return {
    id,
    question: question || "Untitled question",
    answer,
    category,
    order,
    isPublished,
    createdAt,
    updatedAt,
    isArchived,
  };
}

function readRaw() {
  const raw = safeRead(FAQ_LS_KEY);
  if (!raw) return null;
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object" && Array.isArray(raw.items)) return raw.items;
  return null;
}

function writeAll(items) {
  safeWrite(FAQ_LS_KEY, items);
}

function normalizeAll(rawItems) {
  const arr = coerceArray(rawItems);
  const out = [];

  for (const item of arr) {
    out.push(normalizeFaqItem(item, { existing: null }));
  }

  // dedupe by id (keep the newest by updatedAt/createdAt)
  const byId = new Map();
  for (const x of out) {
    const prev = byId.get(x.id);
    if (!prev) byId.set(x.id, x);
    else {
      const a = Date.parse(prev.updatedAt || prev.createdAt || "");
      const b = Date.parse(x.updatedAt || x.createdAt || "");
      byId.set(x.id, b >= a ? x : prev);
    }
  }

  const final = Array.from(byId.values());

  // stable sort: published first, then order asc, then updated desc
  final.sort((a, b) => {
    if (a.isArchived !== b.isArchived) return a.isArchived ? 1 : -1;
    if (a.isPublished !== b.isPublished) return a.isPublished ? -1 : 1;
    if (a.order !== b.order) return a.order - b.order;
    return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
  });

  return final;
}

function mergeLegacyIfAny() {
  if (!LEGACY_KEYS.length) return;

  const current = readRaw();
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

  if (changed) writeAll(normalizeAll(merged));
}

function ensureSeeded(seedOverride = null) {
  mergeLegacyIfAny();

  const existing = readRaw();
  if (Array.isArray(existing) && existing.length) {
    const normalized = normalizeAll(existing);
    writeAll(normalized);
    return normalized;
  }

  const seed = Array.isArray(seedOverride) ? seedOverride : DEFAULT_SEED;
  const normalized = normalizeAll(seed);
  writeAll(normalized);
  return normalized;
}

// ✅ Admin page will call this with client seed if available
export function ensureFaqSeeded(seedOverride = null) {
  return ensureSeeded(seedOverride);
}

export function listFaqItems({ q = "", filters = {}, includeArchived = false } = {}) {
  const all = ensureSeeded();
  const query = normalizeString(q).trim().toLowerCase();

  let items = all;
  if (!includeArchived) items = items.filter((x) => !x.isArchived);

  const f = filters && typeof filters === "object" ? filters : {};
  const category = normalizeString(f.category, "").trim().toLowerCase();
  const published = f.published; // true/false/undefined

  if (category) {
    items = items.filter((x) => normalizeString(x.category).toLowerCase() === category);
  }
  if (typeof published === "boolean") {
    items = items.filter((x) => x.isPublished === published);
  }

  if (query) {
    items = items.filter((x) => {
      const hay = [x.id, x.question, x.answer, x.category]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(query);
    });
  }

  // keep the same sort logic as normalizeAll
  items = normalizeAll(items);

  return { items, total: items.length };
}

export function getFaqById(id) {
  const all = ensureSeeded();
  const key = normalizeString(id);
  return all.find((x) => x.id === key) || null;
}

export function upsertFaq(payload) {
  const all = ensureSeeded();
  const incoming = payload || {};
  const id = normalizeString(incoming.id);

  const idx = id ? all.findIndex((x) => x.id === id) : -1;
  const existing = idx >= 0 ? all[idx] : null;

  const normalized = normalizeFaqItem(incoming, { existing });

  const next = [...all];
  if (idx >= 0) {
    normalized.createdAt = existing?.createdAt || normalized.createdAt;
    next[idx] = normalized;
  } else {
    next.unshift(normalized);
  }

  writeAll(normalizeAll(next));
  return normalized;
}

export function archiveFaq(id) {
  const all = ensureSeeded();
  const key = normalizeString(id);
  const idx = all.findIndex((x) => x.id === key);
  if (idx < 0) return null;

  const next = [...all];
  next[idx] = { ...next[idx], isArchived: true, updatedAt: nowISO() };
  writeAll(normalizeAll(next));
  return next[idx];
}

export function restoreFaq(id) {
  const all = ensureSeeded();
  const key = normalizeString(id);
  const idx = all.findIndex((x) => x.id === key);
  if (idx < 0) return null;

  const next = [...all];
  next[idx] = { ...next[idx], isArchived: false, updatedAt: nowISO() };
  writeAll(normalizeAll(next));
  return next[idx];
}

export function resetFaq(seedOverride = null) {
  const seed = Array.isArray(seedOverride) ? seedOverride : DEFAULT_SEED;
  const normalized = normalizeAll(seed);
  writeAll(normalized);
  return normalized;
}

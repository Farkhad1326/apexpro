// src/admin/features/blog/blogService.js
// Blog Posts DB (LocalStorage) — single source of truth (Admin UI imports must match these exports)

export const BLOG_POSTS_LS_KEY = "apexpro.content.blogposts.v1";
const LEGACY_KEYS = []; // e.g. ["apexpro.content.blog.v0"] if needed later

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

function makeId(prefix = "bp") {
  const t = Date.now().toString(36);
  const r = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${t}_${r}`;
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

function ensureUniqueSlug(desired, items, ignoreId = null) {
  let base = slugify(desired);
  if (!base) base = "post";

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

// Parses "03 JAN 2026" -> ISO (best-effort)
function parsePublishedLabelToISO(label) {
  const s = normalizeString(label).trim();
  if (!s) return null;

  const m = s.match(/^(\d{1,2})\s+([A-Z]{3})\s+(\d{4})$/);
  if (!m) return null;

  const day = Number(m[1]);
  const mon = m[2];
  const year = Number(m[3]);

  const months = {
    JAN: 0,
    FEB: 1,
    MAR: 2,
    APR: 3,
    MAY: 4,
    JUN: 5,
    JUL: 6,
    AUG: 7,
    SEP: 8,
    OCT: 9,
    NOV: 10,
    DEC: 11,
  };

  if (!Number.isFinite(day) || !Number.isFinite(year) || months[mon] === undefined) return null;

  // Set to noon UTC to avoid timezone date shifting
  const d = new Date(Date.UTC(year, months[mon], day, 12, 0, 0));
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export function normalizeBlogPost(raw, { existing = null, all = [] } = {}) {
  const r = raw || {};
  const prev = existing || {};

  const incomingId = normalizeString(r.id ?? prev.id, "");
  const id = incomingId || makeId("bp");

  const title = normalizeString(r.title ?? prev.title, "Untitled Post");
  const excerpt = normalizeString(r.excerpt ?? prev.excerpt, "");
  const category = normalizeString(r.category ?? prev.category, "");
  const author = normalizeString(r.author ?? prev.author, "");
  const readTime = normalizeString(r.readTime ?? prev.readTime, "");

  // Seed uses: image + content (HTML). We normalize to imageUrl + contentHtml.
  const imageUrl = normalizeString(
    r.imageUrl ?? r.image ?? prev.imageUrl ?? prev.image,
    ""
  );
  const contentHtml = normalizeString(
    r.contentHtml ?? r.content ?? prev.contentHtml ?? prev.content,
    ""
  );

  // Published date handling (keep original label for UI)
  const publishedLabel = normalizeString(
    r.publishedLabel ?? r.date ?? prev.publishedLabel ?? prev.date,
    ""
  );
  const publishedAt =
    normalizeString(r.publishedAt ?? prev.publishedAt, "") ||
    parsePublishedLabelToISO(publishedLabel) ||
    null;

  // status: if explicitly set use it; else infer from publishedAt/label
  const statusRaw = normalizeString(r.status ?? prev.status, "");
  const status =
    statusRaw === "draft" || statusRaw === "published"
      ? statusRaw
      : publishedAt || publishedLabel
      ? "published"
      : "draft";

  const wantedSlug = r.slug ?? prev.slug ?? title ?? id;
  const slug = ensureUniqueSlug(wantedSlug, all, id);

  const createdAt = normalizeString(prev.createdAt ?? r.createdAt, "") || nowISO();
  const updatedAt = nowISO();
  const isArchived = Boolean(r.isArchived ?? prev.isArchived ?? false);

  return {
    id,
    title,
    slug,
    excerpt,
    category,
    author,
    readTime,
    imageUrl,
    contentHtml,
    status,
    publishedLabel,
    publishedAt,
    createdAt,
    updatedAt,
    isArchived,
  };
}

function readRawPosts() {
  const raw = safeRead(BLOG_POSTS_LS_KEY);
  if (!raw) return null;
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object" && Array.isArray(raw.items)) return raw.items;
  return null;
}

function writePosts(items) {
  safeWrite(BLOG_POSTS_LS_KEY, items);
}

function normalizeAll(rawItems) {
  const arr = coerceArray(rawItems);
  const out = [];
  for (const item of arr) {
    out.push(normalizeBlogPost(item, { existing: null, all: out }));
  }

  // dedupe by id
  const byId = new Map();
  for (const p of out) {
    const prev = byId.get(p.id);
    if (!prev) byId.set(p.id, p);
    else {
      const a = Date.parse(prev.updatedAt || prev.createdAt || "");
      const b = Date.parse(p.updatedAt || p.createdAt || "");
      byId.set(p.id, b >= a ? p : prev);
    }
  }

  // re-run to ensure unique slugs after dedupe
  const final = [];
  for (const p of Array.from(byId.values())) {
    final.push(normalizeBlogPost(p, { existing: null, all: final }));
  }

  final.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  return final;
}

function mergeLegacyIfAny() {
  if (!LEGACY_KEYS.length) return;

  const current = readRawPosts();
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
  writePosts(normalizeAll(merged));
}

function ensureSeeded(seedOverride = null) {
  mergeLegacyIfAny();

  const existing = readRawPosts();
  if (Array.isArray(existing) && existing.length) {
    const normalized = normalizeAll(existing);
    writePosts(normalized);
    return normalized;
  }

  const seed = Array.isArray(seedOverride) ? seedOverride : [];
  const normalized = normalizeAll(seed);
  writePosts(normalized);
  return normalized;
}

// ✅ UI will call this with seed array (e.g., blogData)
export function ensureBlogPostsSeeded(seedOverride = null) {
  return ensureSeeded(seedOverride);
}

export function listBlogPosts({ q = "", filters = {}, includeArchived = false } = {}) {
  const all = ensureSeeded();
  const query = normalizeString(q).trim().toLowerCase();
  let items = all;

  if (!includeArchived) items = items.filter((x) => !x.isArchived);

  const f = filters && typeof filters === "object" ? filters : {};
  const category = normalizeString(f.category, "").trim().toLowerCase();
  const status = normalizeString(f.status, "").trim().toLowerCase();

  if (category) items = items.filter((x) => normalizeString(x.category).toLowerCase() === category);
  if (status) items = items.filter((x) => normalizeString(x.status).toLowerCase() === status);

  if (query) {
    items = items.filter((x) => {
      const hay = [
        x.title,
        x.slug,
        x.id,
        x.excerpt,
        x.category,
        x.author,
        x.readTime,
        x.publishedLabel,
        x.status,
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

export function getBlogPostById(id) {
  const all = ensureSeeded();
  const key = normalizeString(id);
  return all.find((x) => x.id === key) || null;
}

export function upsertBlogPost(payload) {
  const all = ensureSeeded();
  const incoming = payload || {};
  const id = normalizeString(incoming.id);

  const idx = id ? all.findIndex((x) => x.id === id) : -1;
  const existing = idx >= 0 ? all[idx] : null;

  const normalized = normalizeBlogPost(incoming, { existing, all });

  const next = [...all];
  if (idx >= 0) {
    normalized.createdAt = existing?.createdAt || normalized.createdAt;
    next[idx] = normalized;
  } else {
    next.unshift(normalized);
  }

  writePosts(normalizeAll(next));
  return normalized;
}

export function archiveBlogPost(id) {
  const all = ensureSeeded();
  const key = normalizeString(id);
  const idx = all.findIndex((x) => x.id === key);
  if (idx < 0) return null;

  const next = [...all];
  next[idx] = { ...next[idx], isArchived: true, updatedAt: nowISO() };
  writePosts(normalizeAll(next));
  return next[idx];
}

export function restoreBlogPost(id) {
  const all = ensureSeeded();
  const key = normalizeString(id);
  const idx = all.findIndex((x) => x.id === key);
  if (idx < 0) return null;

  const next = [...all];
  next[idx] = { ...next[idx], isArchived: false, updatedAt: nowISO() };
  writePosts(normalizeAll(next));
  return next[idx];
}

export function resetBlogPosts(seedOverride = null) {
  const seed = Array.isArray(seedOverride) ? seedOverride : [];
  const normalized = normalizeAll(seed);
  writePosts(normalized);
  return normalized;
}

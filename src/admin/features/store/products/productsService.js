// src/admin/features/store/products/productsService.js

import productsSeed from "@/client/features/store/data/products.js";

const LS_PRODUCTS_KEY = "apexpro.store.products.v1";

const safeStr = (v) => String(v ?? "").trim();
const toNum = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const slugify = (v) => {
  const s = safeStr(v).toLowerCase();
  if (!s) return "";
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
};

const readLS = () => {
  try {
    const raw = localStorage.getItem(LS_PRODUCTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const writeLS = (arr) => {
  try {
    localStorage.setItem(LS_PRODUCTS_KEY, JSON.stringify(arr));
  } catch {}
};

const normalizeProduct = (p) => {
  const id = safeStr(p?.id);
  const name = safeStr(p?.name || p?.title);
  const title = safeStr(p?.title || p?.name);

  // slug boşdursa name/title-dan çıxarırıq (seed üçün də faydalıdır)
  const slug = slugify(p?.slug || name || title);

  return {
    ...p,
    id,
    slug,
    name,
    title,
    brand: safeStr(p?.brand),
    category: safeStr(p?.category),
    price: toNum(p?.price, 0),
    compareAtPrice:
      p?.compareAtPrice === null || p?.compareAtPrice === undefined
        ? null
        : toNum(p?.compareAtPrice, 0),
    stock: toNum(p?.stock, 0),
    isFeatured: Boolean(p?.isFeatured),
    isBestseller: Boolean(p?.isBestseller),
    isNew: Boolean(p?.isNew),
    isArchived: Boolean(p?.isArchived),
    createdAt: p?.createdAt || new Date().toISOString(),
    updatedAt: p?.updatedAt || new Date().toISOString(),
  };
};

const ensureSeed = () => {
  const existing = readLS();
  if (existing && existing.length) return existing.map(normalizeProduct);

  const seeded = (Array.isArray(productsSeed) ? productsSeed : []).map((p) =>
    normalizeProduct({ ...p, isArchived: Boolean(p?.isArchived) })
  );

  writeLS(seeded);
  return seeded;
};

const getAll = () => {
  const ls = readLS();
  const list = ls && ls.length ? ls : ensureSeed();
  return list.map(normalizeProduct);
};

const commit = (list) => {
  const normalized = (list || []).map(normalizeProduct);
  writeLS(normalized);
  return normalized;
};

const sameId = (a, b) => String(a ?? "") === String(b ?? "");

const slugExists = (list, slug, ignoreId = null) => {
  const s = slugify(slug);
  if (!s) return false;
  return list.some((p) => {
    if (ignoreId != null && sameId(p.id, ignoreId)) return false;
    return slugify(p.slug) === s;
  });
};

// toqquşma varsa -2, -3 ... əlavə edir (MVP tələbinə uyğun: unique slug təmin edir)
const generateUniqueSlug = (list, desiredSlug, ignoreId = null) => {
  const base = slugify(desiredSlug);
  if (!base) return "";

  if (!slugExists(list, base, ignoreId)) return base;

  let i = 2;
  while (i < 10_000) {
    const candidate = `${base}-${i}`;
    if (!slugExists(list, candidate, ignoreId)) return candidate;
    i += 1;
  }
  // ekstremal halda yenə də base qaytarırıq (practically unreachable)
  return base;
};

// -----------------------------
// Public API
// -----------------------------
export const listProducts = ({ includeArchived = true } = {}) => {
  const all = getAll();
  return includeArchived ? all : all.filter((p) => !p.isArchived);
};

export const getProductById = (id) => {
  const all = getAll();
  return all.find((p) => sameId(p.id, id)) || null;
};

export const upsertProduct = (payload) => {
  const all = getAll();

  const incoming = normalizeProduct(payload);

  // enforce name/title
  const name = safeStr(incoming.name || incoming.title);
  const title = safeStr(incoming.title || incoming.name);

  if (!name && !title) {
    throw new Error("Name/Title is required.");
  }

  const isEdit = Boolean(safeStr(incoming.id));
  if (isEdit) {
    const idx = all.findIndex((p) => sameId(p.id, incoming.id));
    if (idx === -1) throw new Error("Product not found.");

    const prev = all[idx];

    // Edit: slug boşdursa əvvəlkini saxla
    const desiredSlug = safeStr(payload?.slug)
      ? payload.slug
      : prev.slug || name || title;

    const slug = generateUniqueSlug(all, desiredSlug, prev.id);
    if (!slug) throw new Error("Slug is required.");

    const updated = {
      ...prev,
      ...incoming,
      name,
      title,
      slug,
      updatedAt: new Date().toISOString(),
    };

    const next = [...all];
    next[idx] = normalizeProduct(updated);
    commit(next);
    return next[idx];
  }

  // Create: slug boşdursa name/title-dan çıxar
  const desiredSlug = safeStr(payload?.slug) || name || title;
  const slug = generateUniqueSlug(all, desiredSlug, null);
  if (!slug) throw new Error("Slug is required.");

  const created = normalizeProduct({
    ...incoming,
    id: `p_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
    name,
    title,
    slug,
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const next = [created, ...all];
  commit(next);
  return created;
};

export const archiveProduct = (id) => {
  const all = getAll();
  const idx = all.findIndex((p) => sameId(p.id, id));
  if (idx === -1) throw new Error("Product not found.");

  const next = [...all];
  next[idx] = normalizeProduct({
    ...next[idx],
    isArchived: true,
    updatedAt: new Date().toISOString(),
  });

  commit(next);
  return next[idx];
};

export const restoreProduct = (id) => {
  const all = getAll();
  const idx = all.findIndex((p) => sameId(p.id, id));
  if (idx === -1) throw new Error("Product not found.");

  const next = [...all];
  next[idx] = normalizeProduct({
    ...next[idx],
    isArchived: false,
    updatedAt: new Date().toISOString(),
  });

  commit(next);
  return next[idx];
};

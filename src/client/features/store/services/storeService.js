// client/features/store/model/storeService.js
/**
 * ✅ StoreService (self-healing canonical LS)
 * - Products: LocalStorage canonical (apexpro.store.products.v1)
 * - Reviews: LocalStorage canonical (apexpro.store.reviews.v1)
 *   - ALWAYS merges: seed(base file) + legacy + current LS
 *   - Fixes "extra-only LS" issue after refresh
 *   - Fixes boolean strings: "false"/"true" for isHidden/verified
 */

import productsDefault, { products as productsNamed } from "@/client/features/store/data/products";
import reviewsDefault, { reviews as reviewsNamed } from "@/client/features/store/data/reviews";

// -----------------------------
// Safe sources (supports default or named export)
// -----------------------------
const RAW_PRODUCTS = Array.isArray(productsNamed)
  ? productsNamed
  : Array.isArray(productsDefault)
    ? productsDefault
    : [];

const RAW_REVIEWS = Array.isArray(reviewsNamed)
  ? reviewsNamed
  : Array.isArray(reviewsDefault)
    ? reviewsDefault
    : [];

// -----------------------------
// LocalStorage keys
// -----------------------------
const LS_PRODUCTS_KEY = "apexpro.store.products.v1";

// ✅ Canonical reviews key
const LS_REVIEWS_KEY = "apexpro.store.reviews.v1";

// ✅ Legacy reviews key (migrate -> delete)
const LEGACY_REVIEWS_KEY = "apex_store_extra_reviews_v1";

// -----------------------------
// Helpers
// -----------------------------
const isBrowser = () => typeof window !== "undefined";

const safeStr = (v) => String(v ?? "");

const toBool = (v, fallback = false) => {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    if (["true", "1", "yes", "y", "on"].includes(s)) return true;
    if (["false", "0", "no", "n", "off", ""].includes(s)) return false;
  }
  return fallback;
};

const normalizeText = (v) => {
  return safeStr(v)
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const readLSRaw = (key) => {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const writeLS = (key, value) => {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
};

const removeLS = (key) => {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
};

const safeNum = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const safeISO = (v) => {
  const d = new Date(v ?? "");
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
};

// -----------------------------
// PRODUCTS (canonical LS)
// -----------------------------
const normalizeProduct = (p) => {
  const images =
    Array.isArray(p?.images) && p.images.length
      ? p.images
      : p?.image
        ? [p.image]
        : [];

  const tags =
    Array.isArray(p?.tags)
      ? p.tags
      : typeof p?.tags === "string"
        ? [p.tags]
        : [];

  const normalizedTags = tags.map((t) => safeStr(t).trim()).filter(Boolean);

  const categoryLabel = safeStr(p?.category ?? "Other").trim() || "Other";
  const title = p?.title ?? p?.name ?? "Untitled Product";

  const compareAtPrice = p?.compareAtPrice ?? p?.oldPrice ?? null;
  const discountPrice = p?.discountPrice ?? null;
  const price = safeNum(p?.price ?? 0);

  const buildSearchIndex = (pp) => {
    const metaKeywords = Array.isArray(pp?.metaKeywords) ? pp.metaKeywords : [];
    const parts = [
      pp?.title,
      pp?.name,
      pp?.brand,
      pp?.category,
      pp?.subCategory,
      pp?.shortDescription,
      pp?.fullDescription,
      ...(pp?.tags || []),
      ...metaKeywords,
    ];
    return normalizeText(parts.filter(Boolean).join(" "));
  };

  return {
    ...p,
    id: safeStr(p?.id ?? "").trim(),
    slug: safeStr(p?.slug ?? "").trim(),
    title,
    brand: p?.brand ?? "ApexPro",
    category: categoryLabel,
    subCategory: safeStr(p?.subCategory ?? "").trim(),
    currency: p?.currency ?? "USD",

    compareAtPrice: compareAtPrice != null ? Number(compareAtPrice) : null,
    oldPrice: compareAtPrice != null ? Number(compareAtPrice) : null,
    discountPrice: discountPrice != null ? Number(discountPrice) : null,

    price,
    images,
    image: images?.[0] ?? null,
    tags: normalizedTags,

    _categoryKey: normalizeText(categoryLabel),
    _tagKeys: normalizedTags.map(normalizeText),
    _searchIndex: buildSearchIndex({
      ...p,
      title,
      category: categoryLabel,
      tags: normalizedTags,
    }),
  };
};

const ensureProductsSeed = () => {
  const raw = readLSRaw(LS_PRODUCTS_KEY);
  const ls = Array.isArray(raw) ? raw : null;
  if (ls && ls.length) return ls.map(normalizeProduct);

  const seeded = RAW_PRODUCTS.map((p) => normalizeProduct(p));
  writeLS(LS_PRODUCTS_KEY, seeded);
  return seeded;
};

const getAllProductsLS = () => {
  const raw = readLSRaw(LS_PRODUCTS_KEY);
  const ls = Array.isArray(raw) ? raw : null;
  const list = ls && ls.length ? ls : ensureProductsSeed();
  return list.map(normalizeProduct);
};

// -----------------------------
// REVIEWS (canonical LS, self-healing)
// -----------------------------
const clampRating = (r) => {
  const n = Math.round(Number(r ?? 0));
  if (!Number.isFinite(n)) return 5;
  return Math.min(5, Math.max(1, n));
};

const normalizeReview = (r, idx = 0, source = "seed") => {
  const productId = safeStr(r?.productId ?? "").trim();

  const id =
    safeStr(r?.id ?? "").trim() || `seed_${productId || "unknown"}_${idx}`;

  // ✅ UI expects: reviewerName + body + verifiedPurchase
  const reviewerName = safeStr(
    r?.reviewerName ?? r?.userName ?? r?.name ?? "Anonymous"
  ).trim();

  const body = safeStr(r?.body ?? r?.comment ?? "").trim();

  const verifiedPurchase = toBool(
    r?.verifiedPurchase ?? r?.verified,
    false
  );

  const createdAt = safeISO(r?.createdAt ?? r?.date ?? new Date().toISOString());
  const updatedAt = safeISO(r?.updatedAt ?? createdAt);

  const isHidden = toBool(r?.isHidden, false);

  // ✅ Keep backward-compatible aliases too (if other code uses them)
  const userName = reviewerName;
  const comment = body;
  const verified = verifiedPurchase;

  const title = safeStr(r?.title ?? r?.headline ?? "").trim();

  return {
    id,
    productId,
    rating: clampRating(r?.rating ?? 5),
    title,

    // ✅ canonical fields for UI
    reviewerName,
    body,
    verifiedPurchase,

    createdAt,
    updatedAt,

    // moderation / admin compat
    isHidden,

    // backward compat aliases
    userName,
    comment,
    verified,

    source: safeStr(r?.source ?? source).trim() || source,
  };
};
const mergeById = (...lists) => {
  const map = new Map();
  lists.forEach((arr) => {
    (Array.isArray(arr) ? arr : []).forEach((x) => {
      const id = safeStr(x?.id).trim();
      if (!id) return;
      map.set(id, x);
    });
  });
  return Array.from(map.values());
};

const ensureReviewsCanonical = () => {
  // 0) Seed normalized (base dataset always exists logically)
  const seed = RAW_REVIEWS.map((r, i) => normalizeReview(r, i, "seed"));

  // 1) Current LS (might be "extra-only")
  const rawLS = readLSRaw(LS_REVIEWS_KEY);
  const lsList = Array.isArray(rawLS) ? rawLS : [];
  const lsNorm = lsList.map((r, i) => normalizeReview(r, i, r?.source || "ls"));

  // 2) Legacy merge (if exists)
  const rawLegacy = readLSRaw(LEGACY_REVIEWS_KEY);
  const legacyList = Array.isArray(rawLegacy) ? rawLegacy : [];
  const legacyNorm = legacyList.map((r, i) => normalizeReview(r, i, "legacy"));

  // 3) Merge order: seed -> legacy -> ls (LS wins)
  const merged = mergeById(seed, legacyNorm, lsNorm);

  // 4) Decide if we should write back (self-heal)
  const seedIds = new Set(seed.map((x) => x.id));
  const mergedIds = new Set(merged.map((x) => x.id));

  // if any seed review is missing => LS is "extra-only" or corrupted => repair
  const missingSeed = Array.from(seedIds).some((id) => !mergedIds.has(id));

  // detect boolean corruption in raw LS (e.g., "false" string)
  const hasBadBooleans = lsList.some(
    (r) =>
      (r?.isHidden != null && typeof r.isHidden !== "boolean") ||
      (r?.verified != null && typeof r.verified !== "boolean") ||
      (r?.verifiedPurchase != null && typeof r.verifiedPurchase !== "boolean")
  );

  const hadLegacy = legacyList.length > 0;

  // If LS is missing/invalid OR legacy exists OR seed missing OR booleans corrupted => write back canonical
  const shouldWrite =
    !Array.isArray(rawLS) || hadLegacy || missingSeed || hasBadBooleans;

  if (shouldWrite) {
    writeLS(LS_REVIEWS_KEY, merged);
    if (hadLegacy) removeLS(LEGACY_REVIEWS_KEY);
  }

  return merged;
};

const getAllReviewsLS = () => ensureReviewsCanonical();

const writeAllReviewsLS = (list) => {
  const normalized = (Array.isArray(list) ? list : []).map((r, i) =>
    normalizeReview(r, i, r?.source || "ls")
  );

  // also keep seed present (self-heal even on writes)
  const seed = RAW_REVIEWS.map((r, i) => normalizeReview(r, i, "seed"));
  const merged = mergeById(seed, normalized);

  writeLS(LS_REVIEWS_KEY, merged);
  return merged;
};

// -----------------------------
// Facets (categories/tags) - products LS-dən
// -----------------------------
export const getCategories = () => {
  const ALL_PRODUCTS = getAllProductsLS();
  const map = new Map();
  ALL_PRODUCTS.forEach((p) => {
    const key = p._categoryKey;
    if (!key) return;
    if (!map.has(key)) map.set(key, p.category);
  });

  return Array.from(map.values()).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  );
};

export const getTags = () => {
  const ALL_PRODUCTS = getAllProductsLS();
  const map = new Map();
  ALL_PRODUCTS.forEach((p) => {
    (p.tags || []).forEach((t) => {
      const key = normalizeText(t);
      if (!key) return;
      if (!map.has(key)) map.set(key, t);
    });
  });

  return Array.from(map.values()).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  );
};

// -----------------------------
// Reviews public API (store)
// -----------------------------
export const getReviewsForProduct = (productId) => {
  const pid = safeStr(productId ?? "").trim();
  if (!pid) return [];

  const all = getAllReviewsLS();

  // ✅ hidden olanları store-da göstərmirik
  const list = all.filter(
    (r) => safeStr(r.productId).trim() === pid && r.isHidden !== true
  );

  // newest first
  return list.sort((a, b) => {
    const da = new Date(a.createdAt || 0).getTime();
    const db = new Date(b.createdAt || 0).getTime();
    return db - da;
  });
};

export const addReview = (productId, review) => {
  const pid = safeStr(productId ?? "").trim();
  if (!pid) return;

  const prev = getAllReviewsLS();

  const genId = () => {
    try {
      if (isBrowser() && window.crypto?.randomUUID)
        return `rev_${window.crypto.randomUUID()}`;
    } catch { }
    return `rev_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
  };

  const reviewerName = safeStr(
    review?.reviewerName ?? review?.userName ?? review?.name ?? "Anonymous"
  ).trim();

  const body = safeStr(review?.body ?? review?.comment ?? "").trim();

  const verifiedPurchase = toBool(
    review?.verifiedPurchase ?? review?.verified,
    true
  );

  const newReview = normalizeReview(
    {
      id: review?.id || genId(),
      productId: pid,
      rating: Number(review?.rating ?? 5),
      title: safeStr(review?.title ?? "").trim(),

      reviewerName,
      body,
      verifiedPurchase,

      createdAt: review?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),

      isHidden: false,
      source: "user",
    },
    0,
    "user"
  );

  writeAllReviewsLS([newReview, ...prev]);
};

export const getRatingSummary = (productId) => {
  const list = getReviewsForProduct(productId);

  if (!list.length) return { average: 0, total: 0 };

  const total = list.length;
  const sum = list.reduce((acc, r) => acc + Number(r.rating || 0), 0);
  const average = Number((sum / total).toFixed(1));
  return { average, total };
};

// -----------------------------
// Products public API (store)
// -----------------------------
export const getAllProducts = () => getAllProductsLS();

export const getProductBySlug = (slug) => {
  const s = safeStr(slug ?? "").trim();
  if (!s) return null;
  const ALL_PRODUCTS = getAllProductsLS();
  return ALL_PRODUCTS.find((p) => p.slug === s) || null;
};

export const getProductById = (id) => {
  const pid = safeStr(id ?? "").trim();
  if (!pid) return null;
  const ALL_PRODUCTS = getAllProductsLS();
  return ALL_PRODUCTS.find((p) => p.id === pid) || null;
};

export const getProducts = ({
  search = "",
  category = "all",
  tag = "all",
  sort = "featured",
} = {}) => {
  const ALL_PRODUCTS = getAllProductsLS();
  const q = normalizeText(search);
  const qTerms = q ? q.split(" ").filter(Boolean) : [];

  let list = [...ALL_PRODUCTS];

  if (qTerms.length) {
    list = list.filter((p) => qTerms.every((t) => p._searchIndex.includes(t)));
  }

  if (category !== "all") {
    const ck = normalizeText(category);
    list = list.filter((p) => p._categoryKey === ck);
  }

  if (tag !== "all") {
    const tk = normalizeText(tag);
    list = list.filter((p) => (p._tagKeys || []).includes(tk));
  }

  const ratingCache = new Map();
  const getLiveRating = (p) => {
    if (ratingCache.has(p.id)) return ratingCache.get(p.id);
    const live = getRatingSummary(p.id).average;
    const val = Number(live || p.rating || 0);
    ratingCache.set(p.id, val);
    return val;
  };

  const getEffectivePrice = (p) => {
    const dp = Number(p.discountPrice ?? 0);
    const base = Number(p.price ?? 0);
    return dp > 0 ? dp : base;
  };

  switch (sort) {
    case "featured":
      list.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
      break;
    case "popular":
      list.sort((a, b) => Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller)));
      break;
    case "rating":
      list.sort((a, b) => getLiveRating(b) - getLiveRating(a));
      break;
    case "price_asc":
      list.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
      break;
    case "price_desc":
      list.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
      break;
    default:
      break;
  }

  return list;
};

// -----------------------------
// Bootstrap (optional but helps on cold start)
// -----------------------------
if (isBrowser()) {
  // ensure seeds exist (products) + reviews canonical repair (seed merge)
  ensureProductsSeed();
  ensureReviewsCanonical();
}

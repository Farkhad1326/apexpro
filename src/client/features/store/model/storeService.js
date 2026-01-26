// client/features/store/model/storeService.js

/**
 * ✅ StoreService (bulletproof + fast)
 * - Works with data/products.js + data/reviews.js
 * - Case-insensitive filters (category/tag)
 * - Search supports: "pre-workout" == "pre workout"
 * - "featured" is SORT (not filter)
 * - "all" works correctly
 * - Normalizes fields (title/name, compareAtPrice/oldPrice, images/image)
 * - Caches rating sort to avoid heavy recompute
 */

import productsDefault, { products as productsNamed } from "../data/products";
import reviewsDefault, { reviews as reviewsNamed } from "../data/reviews";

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

// LocalStorage key for user-added reviews
const LS_REVIEWS_KEY = "apexpro.store.reviews.v1";

// -----------------------------
// Helpers (no external deps)
// -----------------------------
const isBrowser = () => typeof window !== "undefined";

const safeStr = (v) => String(v ?? "");

const normalizeText = (v) => {
  // normalize: lowercase, trim, collapse spaces, convert _/- to space
  return safeStr(v)
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const readLS = (key, fallback) => {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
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

// -----------------------------
// Normalizers (fix schema mismatch issues)
// -----------------------------
const buildSearchIndex = (p) => {
  // include metaKeywords too (datasetində var)
  const metaKeywords = Array.isArray(p?.metaKeywords) ? p.metaKeywords : [];

  const parts = [
    p?.title,
    p?.name,
    p?.brand,
    p?.category,
    p?.subCategory,
    p?.shortDescription,
    p?.fullDescription,
    ...(p?.tags || []),
    ...metaKeywords,
  ];

  return normalizeText(parts.filter(Boolean).join(" "));
};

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

  const normalizedTags = tags
    .map((t) => safeStr(t).trim())
    .filter(Boolean);

  const categoryLabel = safeStr(p?.category ?? "Other").trim() || "Other";

  const title = p?.title ?? p?.name ?? "Untitled Product";

  // pricing (supports compareAtPrice / oldPrice / discountPrice)
  const compareAtPrice = p?.compareAtPrice ?? p?.oldPrice ?? null;
  const discountPrice = p?.discountPrice ?? null;

  const price = Number(p?.price ?? 0);

  return {
    ...p,
    id: safeStr(p?.id ?? ""),
    slug: safeStr(p?.slug ?? ""),
    title,
    brand: p?.brand ?? "ApexPro",

    category: categoryLabel,
    subCategory: safeStr(p?.subCategory ?? ""),
    currency: p?.currency ?? "USD",

    // ✅ keep both for compatibility with UI
    compareAtPrice: compareAtPrice != null ? Number(compareAtPrice) : null,
    oldPrice: compareAtPrice != null ? Number(compareAtPrice) : null,
    discountPrice: discountPrice != null ? Number(discountPrice) : null,

    price,

    images,
    image: images?.[0] ?? null,

    tags: normalizedTags,

    // fast keys
    _categoryKey: normalizeText(categoryLabel),
    _tagKeys: normalizedTags.map(normalizeText),
    _searchIndex: buildSearchIndex({ ...p, title, category: categoryLabel, tags: normalizedTags }),
  };
};

const ALL_PRODUCTS = RAW_PRODUCTS.map(normalizeProduct);

// -----------------------------
// Facets (unique labels)
// NOTE: UI-də sən "All" buttonu özün render edirsən.
// Ona görə service "all" əlavə eləmir -> duplication olmur ✅
// -----------------------------
export const getCategories = () => {
  const map = new Map(); // key -> label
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
  const map = new Map(); // key -> label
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
// Reviews helpers
// -----------------------------
const getStoredReviews = () => {
  const ls = readLS(LS_REVIEWS_KEY, []);
  return Array.isArray(ls) ? ls : [];
};

export const getReviewsForProduct = (productId) => {
  const pid = safeStr(productId ?? "");
  if (!pid) return [];

  const seed = RAW_REVIEWS.filter((r) => safeStr(r.productId) === pid);
  const extra = getStoredReviews().filter((r) => safeStr(r.productId) === pid);

  // newest first
  return [...extra, ...seed].sort((a, b) => {
    const da = new Date(a.createdAt || 0).getTime();
    const db = new Date(b.createdAt || 0).getTime();
    return db - da;
  });
};

export const addReview = (productId, review) => {
  const pid = safeStr(productId ?? "");
  if (!pid) return;

  const prev = getStoredReviews();

  const genId = () => {
    // crypto randomUUID varsa istifadə et, yoxdursa fallback
    try {
      if (isBrowser() && window.crypto?.randomUUID) return `rev_${window.crypto.randomUUID()}`;
    } catch {
      // ignore
    }
    return `rev_${Date.now()}`;
  };

  const newReview = {
    id: review?.id || genId(),
    productId: pid,
    rating: Number(review?.rating ?? 5),
    title: safeStr(review?.title ?? ""),
    comment: safeStr(review?.comment ?? ""),
    userName: safeStr(review?.userName ?? "Anonymous"),
    createdAt: review?.createdAt ?? new Date().toISOString(),
    verified: Boolean(review?.verified ?? true),
  };

  writeLS(LS_REVIEWS_KEY, [newReview, ...prev]);
};

export const getRatingSummary = (productId) => {
  const list = getReviewsForProduct(productId);

  if (!list.length) {
    return { average: 0, total: 0 };
  }

  const total = list.length;
  const sum = list.reduce((acc, r) => acc + Number(r.rating || 0), 0);
  const average = Number((sum / total).toFixed(1));

  return { average, total };
};

// -----------------------------
// Public store API
// -----------------------------
export const getAllProducts = () => ALL_PRODUCTS;

export const getProductBySlug = (slug) => {
  const s = safeStr(slug ?? "");
  if (!s) return null;
  return ALL_PRODUCTS.find((p) => p.slug === s) || null;
};

export const getProductById = (id) => {
  const pid = safeStr(id ?? "");
  if (!pid) return null;
  return ALL_PRODUCTS.find((p) => p.id === pid) || null;
};

/**
 * ✅ MAIN: getProducts
 * NOTE: featured = sort (NOT filtering to only featured)
 */
export const getProducts = ({
  search = "",
  category = "all",
  tag = "all",
  sort = "featured",
} = {}) => {
  const q = normalizeText(search);
  const qTerms = q ? q.split(" ").filter(Boolean) : [];

  let list = [...ALL_PRODUCTS];

  // Search (multi-term: "pre workout" -> must match all words)
  if (qTerms.length) {
    list = list.filter((p) => qTerms.every((t) => p._searchIndex.includes(t)));
  }

  // Category filter (case-insensitive)
  if (category !== "all") {
    const ck = normalizeText(category);
    list = list.filter((p) => p._categoryKey === ck);
  }

  // Tag filter (case-insensitive)
  if (tag !== "all") {
    const tk = normalizeText(tag);
    list = list.filter((p) => (p._tagKeys || []).includes(tk));
  }

  // Sort
  const ratingCache = new Map();
  const getLiveRating = (p) => {
    if (ratingCache.has(p.id)) return ratingCache.get(p.id);
    const live = getRatingSummary(p.id).average;
    const val = Number(live || p.rating || 0);
    ratingCache.set(p.id, val);
    return val;
  };

  const getEffectivePrice = (p) => {
    // discountPrice varsa onu götür (real store logic)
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
      // unknown sort -> do nothing (safe)
      break;
  }

  return list;
};

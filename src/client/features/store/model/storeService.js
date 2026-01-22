// client/features/store/model/storeService.js

/**
 * ✅ StoreService (bulletproof)
 * - Works with data/products.js + data/reviews.js
 * - "featured" is SORT (not filter)
 * - "all" filters correctly
 * - Normalizes fields (title/name, compareAtPrice/oldPrice, images/image)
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
// Small utils (no external deps)
// -----------------------------
const safeLower = (v) => String(v ?? "").toLowerCase().trim();

const readLS = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const writeLS = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
};

// -----------------------------
// Normalizers (fix schema mismatch issues)
// -----------------------------
const normalizeProduct = (p) => {
  const images =
    Array.isArray(p?.images) && p.images.length
      ? p.images
      : p?.image
      ? [p.image]
      : [];

  const tags =
    Array.isArray(p?.tags) ? p.tags : typeof p?.tags === "string" ? [p.tags] : [];

  return {
    ...p,
    id: String(p?.id ?? ""),
    slug: String(p?.slug ?? ""),
    title: p?.title ?? p?.name ?? "Untitled Product",
    brand: p?.brand ?? "ApexPro",
    category: p?.category ?? "Other",
    subCategory: p?.subCategory ?? "",
    currency: p?.currency ?? "USD",

    // ✅ Important: your dataset might use oldPrice
    compareAtPrice: p?.compareAtPrice ?? p?.oldPrice ?? null,

    images,
    tags,

    // optional defaults
    stock: Number(p?.stock ?? 25),
    availability: p?.availability ?? "in_stock",
    isFeatured: Boolean(p?.isFeatured),
    isBestseller: Boolean(p?.isBestseller),
    isNew: Boolean(p?.isNew),
    rating: Number(p?.rating ?? 0),
    reviewCount: Number(p?.reviewCount ?? 0),
  };
};

const ALL_PRODUCTS = RAW_PRODUCTS.map(normalizeProduct);
console.log("ALL_PRODUCTS:", ALL_PRODUCTS.length, ALL_PRODUCTS[0]);


// -----------------------------
// Reviews helpers
// -----------------------------
const getStoredReviews = () => {
  const ls = readLS(LS_REVIEWS_KEY, []);
  return Array.isArray(ls) ? ls : [];
};

export const getReviewsForProduct = (productId) => {
  const pid = String(productId ?? "");
  if (!pid) return [];

  const seed = RAW_REVIEWS.filter((r) => String(r.productId) === pid);
  const extra = getStoredReviews().filter((r) => String(r.productId) === pid);

  // newest first
  return [...extra, ...seed].sort((a, b) => {
    const da = new Date(a.createdAt || 0).getTime();
    const db = new Date(b.createdAt || 0).getTime();
    return db - da;
  });
};

export const addReview = (productId, review) => {
  const pid = String(productId ?? "");
  if (!pid) return;

  const prev = getStoredReviews();
  const newReview = {
    id: review?.id || `rev_${crypto?.randomUUID?.() || Date.now()}`,
    productId: pid,
    rating: Number(review?.rating ?? 5),
    title: review?.title ?? "",
    comment: review?.comment ?? "",
    userName: review?.userName ?? "Anonymous",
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
  const s = String(slug ?? "");
  if (!s) return null;
  return ALL_PRODUCTS.find((p) => p.slug === s) || null;
};

export const getProductById = (id) => {
  const pid = String(id ?? "");
  if (!pid) return null;
  return ALL_PRODUCTS.find((p) => p.id === pid) || null;
};

export const getCategories = () => {
  const set = new Set();
  ALL_PRODUCTS.forEach((p) => set.add(p.category));
  return ["all", ...Array.from(set)];
};

export const getTags = () => {
  const set = new Set();
  ALL_PRODUCTS.forEach((p) => {
    (p.tags || []).forEach((t) => set.add(String(t)));
  });
  return ["all", ...Array.from(set)];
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
  const q = safeLower(search);

  let list = [...ALL_PRODUCTS];

  // Search
  if (q) {
    list = list.filter((p) => {
      const haystack = [
        p.title,
        p.brand,
        p.category,
        p.subCategory,
        p.shortDescription,
        ...(p.tags || []),
      ]
        .map(safeLower)
        .join(" ");

      return haystack.includes(q);
    });
  }

  // Category filter
  if (category !== "all") {
    list = list.filter((p) => p.category === category);
  }

  // Tag filter
  if (tag !== "all") {
    list = list.filter((p) => (p.tags || []).includes(tag));
  }

  // Sort (never filters out everything)
  if (sort === "featured") {
    list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  }

  if (sort === "popular") {
    list.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller));
  }

  if (sort === "rating") {
    // Use live reviews if product.rating is missing
    list.sort((a, b) => {
      const ar = getRatingSummary(a.id).average || a.rating || 0;
      const br = getRatingSummary(b.id).average || b.rating || 0;
      return br - ar;
    });
  }

  if (sort === "price_asc") {
    list.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
  }

  if (sort === "price_desc") {
    list.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
  }

  return list;
};


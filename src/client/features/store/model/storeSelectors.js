import productsData from "@/client/features/store/data/products.js";
import reviewsData from "@/client/features/store/data/reviews.js";

/**
 * ==========================================
 * Store Selectors (PRO Final Version)
 * - UI heç vaxt raw data ilə işləməsin
 * - Backend gələndə yalnız buranı dəyişirik
 * - products.js + reviews.js ayrı saxlanılır
 * ==========================================
 */

const LS_PRODUCTS_KEY = "apexpro.store.products.v1"; // ✅ Admin products source-of-truth
const LS_REVIEWS_KEY = "apexpro.store.reviews.v1";
const LEGACY_LS_REVIEWS_KEY = "apex_store_extra_reviews_v1";

// -----------------------------
// Helpers
// -----------------------------
const safeStr = (v) => String(v ?? "");
const safeLower = (v) => safeStr(v).toLowerCase();
const round1 = (num) => Math.round(num * 10) / 10;

const clampRating = (n) => {
  const x = Number(n);
  if (Number.isNaN(x)) return 5;
  return Math.min(5, Math.max(1, x));
};

const buildProductImagePaths = (slug, count = 4) => {
  const images = [];
  const max = Math.max(3, Math.min(6, count));
  for (let i = 1; i <= max; i++) {
    images.push(`/assets/store/products/${slug}/${i}.webp`);
  }
  return images;
};

const calcRatingFromReviews = (reviews = []) => {
  if (!reviews.length) return { rating: 0, reviewCount: 0 };

  const avg =
    reviews.reduce((sum, r) => sum + Number(r?.rating || 0), 0) /
    reviews.length;

  return { rating: round1(avg), reviewCount: reviews.length };
};

const deriveAvailability = (stock) => {
  const n = Number(stock ?? 0);
  if (n <= 0) return "out_of_stock";
  if (n <= 5) return "low_stock";
  return "in_stock";
};

const normalizeReview = (r) => {
  const productId = safeStr(r?.productId);
  return {
    id:
      safeStr(r?.id) ||
      `lr_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    productId,
    reviewerName: safeStr(r?.reviewerName || r?.userName || "Anonymous"),
    rating: clampRating(r?.rating ?? 5),
    title: safeStr(r?.title || "Great product"),
    body: safeStr(r?.body || r?.comment || ""),
    verifiedPurchase: Boolean(r?.verifiedPurchase ?? r?.verified ?? false),
    createdAt: r?.createdAt || new Date().toISOString(),
  };
};

const uniqById = (arr) => {
  const seen = new Set();
  const out = [];
  for (const x of arr) {
    const id = safeStr(x?.id);
    if (!id) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(x);
  }
  return out;
};

const readReviewsLS = (key) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeReviewsLS = (key, reviews) => {
  try {
    localStorage.setItem(key, JSON.stringify(reviews));
  } catch {}
};

const removeLS = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {}
};

/**
 * ✅ Products LS reader (admin writes here)
 */
const readProductsLS = () => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LS_PRODUCTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const getProductsSource = () => {
  const ls = readProductsLS();
  if (ls && ls.length) return ls;
  return Array.isArray(productsData) ? productsData : [];
};

/**
 * ✅ Legacy migration (reviews):
 * - əvvəl NEW key oxu
 * - legacy varsa: merge et, NEW-ə yaz, legacy-ni sil
 */
const getExtraReviewsFromLS = () => {
  if (typeof window === "undefined") return [];

  const current = readReviewsLS(LS_REVIEWS_KEY).map(normalizeReview);
  const legacy = readReviewsLS(LEGACY_LS_REVIEWS_KEY).map(normalizeReview);

  if (!legacy.length) return current;

  const merged = uniqById([...legacy, ...current]);

  writeReviewsLS(LS_REVIEWS_KEY, merged);
  removeLS(LEGACY_LS_REVIEWS_KEY);

  return merged;
};

const saveExtraReviewsToLS = (reviews) => {
  if (typeof window === "undefined") return;
  writeReviewsLS(LS_REVIEWS_KEY, (reviews || []).map(normalizeReview));
};

// -----------------------------
// In-memory Index (FAST)
// -----------------------------
let _cache = null;

const buildIndex = () => {
  const products = getProductsSource(); // ✅ LS products first, fallback products.js
  const baseReviews = (Array.isArray(reviewsData) ? reviewsData : []).map(
    normalizeReview
  );

  const extraReviews =
    typeof window !== "undefined" ? getExtraReviewsFromLS() : [];

  const allReviews = [...baseReviews, ...extraReviews];

  // reviewsByProductId
  const reviewsByProductId = new Map();
  for (const r of allReviews) {
    const pid = safeStr(r?.productId);
    if (!pid) continue;
    const arr = reviewsByProductId.get(pid) || [];
    arr.push(r);
    reviewsByProductId.set(pid, arr);
  }

  // productsById & productsBySlug
  const productsById = new Map();
  const productsBySlug = new Map();
  for (const p of products) {
    const id = safeStr(p?.id);
    if (id) productsById.set(id, p);

    const slug = safeStr(p?.slug);
    if (slug) productsBySlug.set(slug, p);
  }

  const currency = products[0]?.currency || "USD";

  _cache = {
    currency,
    products,
    baseReviews,
    extraReviews,
    allReviews,
    reviewsByProductId,
    productsById,
    productsBySlug,
  };
};

const ensureCache = () => {
  if (!_cache) buildIndex();
  return _cache;
};

const refreshCache = () => {
  _cache = null;
  ensureCache();
};

// -----------------------------
// Raw exports (if needed)
// -----------------------------
export const getAllProductsRaw = () => {
  const { products } = ensureCache();
  return products;
};

export const getAllReviewsRaw = () => {
  const { baseReviews } = ensureCache();
  return baseReviews;
};

export const getAllReviews = () => {
  const { allReviews } = ensureCache();
  return allReviews;
};

export const getStoreCurrency = () => {
  const { currency } = ensureCache();
  return currency;
};

// -----------------------------
// Normalizer (single truth)
// -----------------------------
export const normalizeProduct = (product) => {
  if (!product) return null;

  const { reviewsByProductId, currency: storeCurrency } = ensureCache();

  const id = safeStr(product.id);
  const slug = safeStr(product.slug);

  const productReviews = reviewsByProductId.get(id) || [];
  const { rating, reviewCount } = calcRatingFromReviews(productReviews);

  const stock = Number(product.stock ?? 0);
  const availability = deriveAvailability(stock);

  const images =
    Array.isArray(product.images) && product.images.length >= 3
      ? product.images
      : buildProductImagePaths(slug, 4);

  const price = Number(product.price ?? 0);

  const compareAtPrice =
    typeof product.compareAtPrice === "number" && product.compareAtPrice > price
      ? product.compareAtPrice
      : product.compareAtPrice && Number(product.compareAtPrice) > price
      ? Number(product.compareAtPrice)
      : null;

  return {
    ...product,
    id,
    slug,
    title: product.title ?? product.name ?? "",
    name: product.name ?? product.title ?? "",
    price,
    compareAtPrice,
    currency: product.currency || storeCurrency,
    stock,
    availability,
    images,
    rating,
    reviewCount,
    reviews: productReviews,
  };
};

// -----------------------------
// Selectors
// -----------------------------
export const getAllProducts = () => {
  const { products } = ensureCache();
  return products
    .filter((p) => !p?.isArchived) // ✅ public store hidden
    .map(normalizeProduct);
};

export const getProductById = (id) => {
  const { productsById } = ensureCache();
  const p = productsById.get(safeStr(id));
  if (!p || p?.isArchived) return null; // ✅ archived blocked
  return normalizeProduct(p);
};

export const getProductBySlug = (slug) => {
  const { productsBySlug } = ensureCache();
  const p = productsBySlug.get(safeStr(slug));
  if (!p || p?.isArchived) return null; // ✅ archived blocked
  return normalizeProduct(p);
};

export const getProductsByCategory = (category) => {
  const c = safeLower(category);
  return getAllProducts().filter((p) => safeLower(p.category) === c);
};

export const getFeaturedProducts = (limit = 8) => {
  const all = getAllProducts();

  const featured = all.filter((p) => p.isFeatured === true);
  if (featured.length) return featured.slice(0, limit);

  const fallback = all.filter((p) => p.isBestseller || p.isNew);
  return (fallback.length ? fallback : all).slice(0, limit);
};

export const searchProducts = (query) => {
  const q = safeLower(query).trim();
  if (!q) return getAllProducts();

  return getAllProducts().filter((p) => {
    const hay = [
      p.title,
      p.name,
      p.brand,
      p.category,
      ...(p.tags || []),
      p.shortDescription,
      p.metaTitle,
      p.metaDescription,
      ...(p.metaKeywords || []),
    ]
      .filter(Boolean)
      .join(" ");

    return safeLower(hay).includes(q);
  });
};

/**
 * Sort options (UI + service ilə uyumlu):
 * - "featured"
 * - "popular"
 * - "rating"
 * - "price_asc"
 * - "price_desc"
 * (Back-compat: "rating_desc" -> "rating")
 */
export const sortProducts = (products, mode = "featured") => {
  const list = [...(products || [])];

  switch (mode) {
    case "price_asc":
      return list.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));

    case "price_desc":
      return list.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));

    case "rating":
    case "rating_desc":
      return list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

    case "popular":
      return list.sort((a, b) => {
        const score = (p) => {
          let s = 0;
          if (p.isBestseller) s += 100;
          if (p.isFeatured) s += 30;
          if (p.isNew) s += 10;
          s += (p.rating ?? 0) * 2;
          s += Math.min(p.reviewCount ?? 0, 50) * 0.3;
          return s;
        };
        return score(b) - score(a);
      });

    case "featured":
    default:
      return list.sort((a, b) => {
        const score = (p) => {
          let s = 0;
          if (p.isFeatured) s += 50;
          if (p.isBestseller) s += 30;
          if (p.isNew) s += 15;
          s += (p.rating ?? 0) * 2;
          s += Math.min(p.reviewCount ?? 0, 50) * 0.2;
          return s;
        };
        return score(b) - score(a);
      });
  }
};

export const getCategories = () => {
  const { products } = ensureCache();
  const set = new Set(products.map((p) => p.category).filter(Boolean));
  return Array.from(set).sort((a, b) => a.localeCompare(b));
};

export const getBrands = () => {
  const { products } = ensureCache();
  const set = new Set(products.map((p) => p.brand).filter(Boolean));
  return Array.from(set).sort((a, b) => a.localeCompare(b));
};

export const getReviewsByProductId = (productId) => {
  const { reviewsByProductId } = ensureCache();
  return reviewsByProductId.get(safeStr(productId)) || [];
};

// -----------------------------
// Reviews mutations (LocalStorage only)
// -----------------------------
export const addReviewToProduct = (productId, reviewPayload) => {
  const pid = safeStr(productId);
  if (!pid) throw new Error("productId is required");

  const extra = typeof window !== "undefined" ? getExtraReviewsFromLS() : [];

  const newReview = normalizeReview({
    id: `lr_${Date.now()}`,
    productId: pid,
    reviewerName: reviewPayload?.reviewerName || "Anonymous",
    rating: reviewPayload?.rating ?? 5,
    title: reviewPayload?.title || "Great product",
    body: reviewPayload?.body || "",
    verifiedPurchase: !!reviewPayload?.verifiedPurchase,
    createdAt: new Date().toISOString(),
  });

  const updated = [newReview, ...extra];
  saveExtraReviewsToLS(updated);

  refreshCache();
  return newReview;
};

export const clearExtraReviews = () => {
  removeLS(LS_REVIEWS_KEY);
  removeLS(LEGACY_LS_REVIEWS_KEY);
  refreshCache();
};

// -----------------------------
// Optional: cross-tab sync (storage event)
// -----------------------------
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e?.key === LS_PRODUCTS_KEY || e?.key === LS_REVIEWS_KEY) {
      refreshCache();
    }
  });
}

import productsData from "../data/products.js";
import reviewsData from "../data/reviews.js";

/**
 * ==========================================
 * Store Selectors (PRO Final Version)
 * - UI heç vaxt raw data ilə işləməsin
 * - Sabah backend gələndə yalnız buranı dəyişirik
 * - products.json + reviews.json ayrı saxlanılır
 * ==========================================
 */

const LS_REVIEWS_KEY = "apex_store_extra_reviews_v1";

// -----------------------------
// Helpers
// -----------------------------
const safeLower = (v) => String(v || "").toLowerCase();
const round1 = (num) => Math.round(num * 10) / 10;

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
    reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length;

  return { rating: round1(avg), reviewCount: reviews.length };
};

const deriveAvailability = (stock) => {
  const n = Number(stock ?? 0);
  if (n <= 0) return "out_of_stock";
  if (n <= 5) return "low_stock";
  return "in_stock";
};

const getExtraReviewsFromLS = () => {
  try {
    const raw = localStorage.getItem(LS_REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveExtraReviewsToLS = (reviews) => {
  try {
    localStorage.setItem(LS_REVIEWS_KEY, JSON.stringify(reviews));
  } catch {}
};

// -----------------------------
// In-memory Index (FAST)
// -----------------------------
let _cache = null;

const buildIndex = () => {
  const products = Array.isArray(productsData) ? productsData : [];
  const baseReviews = Array.isArray(reviewsData) ? reviewsData : [];

  // localStorage reviews (extra)
  const extraReviews =
    typeof window !== "undefined" ? getExtraReviewsFromLS() : [];

  const allReviews = [...baseReviews, ...extraReviews];

  // reviewsByProductId
  const reviewsByProductId = new Map();
  for (const r of allReviews) {
    const pid = r?.productId;
    if (!pid) continue;
    const arr = reviewsByProductId.get(pid) || [];
    arr.push(r);
    reviewsByProductId.set(pid, arr);
  }

  // productsById & productsBySlug
  const productsById = new Map();
  const productsBySlug = new Map();
  for (const p of products) {
    if (p?.id) productsById.set(p.id, p);
    if (p?.slug) productsBySlug.set(p.slug, p);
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

  const {
    reviewsByProductId,
    currency: storeCurrency,
  } = ensureCache();

  const productReviews = reviewsByProductId.get(product.id) || [];
  const { rating, reviewCount } = calcRatingFromReviews(productReviews);

  const stock = Number(product.stock ?? 0);
  const availability = deriveAvailability(stock);

  // images fallback
  const images =
    Array.isArray(product.images) && product.images.length >= 3
      ? product.images
      : buildProductImagePaths(product.slug, 4);

  // compareAtPrice sanity
  const price = Number(product.price ?? 0);
  const compareAtPrice =
    typeof product.compareAtPrice === "number" && product.compareAtPrice > price
      ? product.compareAtPrice
      : product.compareAtPrice && Number(product.compareAtPrice) > price
      ? Number(product.compareAtPrice)
      : null;

  return {
    ...product,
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
  return products.map(normalizeProduct);
};

export const getProductById = (id) => {
  const { productsById } = ensureCache();
  return normalizeProduct(productsById.get(id));
};

export const getProductBySlug = (slug) => {
  const { productsBySlug } = ensureCache();
  return normalizeProduct(productsBySlug.get(slug));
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
 * Sort options:
 * - "featured"
 * - "price_asc"
 * - "price_desc"
 * - "rating_desc"
 * - "newest"
 */
export const sortProducts = (products, mode = "featured") => {
  const list = [...(products || [])];

  switch (mode) {
    case "price_asc":
      return list.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));

    case "price_desc":
      return list.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));

    case "rating_desc":
      return list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

    case "newest":
      return list.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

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
  return reviewsByProductId.get(productId) || [];
};

// -----------------------------
// Reviews mutations (LocalStorage only)
// -----------------------------
export const addReviewToProduct = (productId, reviewPayload) => {
  if (!productId) throw new Error("productId is required");

  const extra = typeof window !== "undefined" ? getExtraReviewsFromLS() : [];

  const newReview = {
    id: `lr_${Date.now()}`,
    productId,
    reviewerName: reviewPayload?.reviewerName || "Anonymous",
    rating: Math.min(5, Math.max(1, Number(reviewPayload?.rating || 5))),
    title: reviewPayload?.title || "Great product",
    body: reviewPayload?.body || "",
    verifiedPurchase: !!reviewPayload?.verifiedPurchase,
    createdAt: new Date().toISOString(),
  };

  const updated = [newReview, ...extra];
  saveExtraReviewsToLS(updated);

  // cache refresh so UI instantly updates
  refreshCache();

  return newReview;
};

/**
 * Optional utility:
 * - If you need to reset extra local reviews in development
 */
export const clearExtraReviews = () => {
  try {
    localStorage.removeItem(LS_REVIEWS_KEY);
  } catch {}
  refreshCache();
};

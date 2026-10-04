// src/admin/features/store/reviews/reviewsService.js

import {
  getProductById as getAdminProductById,
  listProducts,
} from "@/admin/features/store/products/services/productsService";

// ✅ client seed faylında export adı RAW_REVIEWS yox, "reviews"-dur
import { reviews as RAW_REVIEWS } from "@/client/features/store/data/reviews.js";

const LS_REVIEWS_KEY = "apexpro.store.reviews.v1";
const LEGACY_REVIEWS_KEY = "apex_store_extra_reviews_v1";

// -----------------------------
// Constants (UI-friendly)
// -----------------------------
export const REVIEW_VISIBILITY = ["public", "hidden"];
export const REVIEW_STATUSES = REVIEW_VISIBILITY; // bəzi UI-lər STATUS gözləyir

// -----------------------------
// Utils
// -----------------------------
const isBrowser = () => typeof window !== "undefined";

const safeStr = (v) => String(v ?? "").trim();

const toNum = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const clampRating = (r) => {
  const n = Math.round(toNum(r, 0));
  if (n < 1) return 1;
  if (n > 5) return 5;
  return n;
};

const nowIso = () => new Date().toISOString();

const genId = () => {
  // mümkün qədər stabil, amma sadə
  const rand = Math.random().toString(16).slice(2, 10).toUpperCase();
  return `REV_${rand}`;
};

const readKey = (key) => {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const writeKey = (key, arr) => {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(arr));
  } catch {
    // ignore
  }
};

// -----------------------------
// Normalizer (DO NOT BREAK CLIENT)
// -----------------------------
const normalizeReview = (r) => {
  const id = safeStr(r?.id) || genId();

  const productId = safeStr(r?.productId ?? r?.product?.id);

  const product = productId ? getAdminProductById(productId) : null;

  // Review text mapping (client uses "comment", seed uses "body")
  const body =
    safeStr(r?.body) ||
    safeStr(r?.comment) ||
    safeStr(r?.text) ||
    safeStr(r?.message);

  // Reviewer name mapping (seed uses reviewerName, client uses userName)
  const reviewerName =
    safeStr(r?.reviewerName) ||
    safeStr(r?.userName) ||
    safeStr(r?.name) ||
    safeStr(r?.reviewer?.name) ||
    "Guest";

  const reviewerEmail =
    safeStr(r?.reviewerEmail) ||
    safeStr(r?.email) ||
    safeStr(r?.reviewer?.email) ||
    "";

  const reviewerPhone =
    safeStr(r?.phone) || safeStr(r?.reviewer?.phone) || "";

  const rating = clampRating(r?.rating ?? r?.stars);

  const title = safeStr(r?.title) || "—";

  const createdAt = r?.createdAt || r?.date || nowIso();
  const updatedAt = r?.updatedAt || createdAt;

  // Visibility mapping
  // - UI bəzən "visibility" gözləyir
  // - bəzən "isHidden"
  const visibilityRaw = safeStr(r?.visibility);
  const visibility =
    visibilityRaw ||
    (r?.isHidden === true ? "hidden" : "") ||
    "public";

  // Admin reply mapping (keep both "reply" and "adminReply")
  const existingReply =
    r?.adminReply ||
    r?.reply ||
    (typeof r?.replyText === "string"
      ? { text: r.replyText, at: r.replyAt || null, by: r.replyBy || null }
      : null);

  const adminReply =
    existingReply && typeof existingReply === "object"
      ? {
          text: safeStr(existingReply.text),
          at: existingReply.at || null,
          by: safeStr(existingReply.by) || null,
        }
      : null;

  // Product snapshot (history-safe)
  const productTitleSnapshot =
    safeStr(r?.productTitleSnapshot) ||
    safeStr(r?.productTitle) ||
    safeStr(product?.title) ||
    safeStr(product?.name) ||
    "Unknown product";

  const productImageSnapshot =
    safeStr(r?.productImageSnapshot) ||
    safeStr(r?.productImage) ||
    safeStr(product?.images?.[0]) ||
    safeStr(product?.image) ||
    "";

  const productSlugSnapshot =
    safeStr(r?.productSlugSnapshot) ||
    safeStr(r?.productSlug) ||
    safeStr(product?.slug) ||
    "";

  // Verified mapping (client uses verified, seed uses verifiedPurchase)
  const verifiedPurchase =
    typeof r?.verifiedPurchase === "boolean"
      ? r.verifiedPurchase
      : Boolean(r?.verified);

  const verified =
    typeof r?.verified === "boolean" ? r.verified : Boolean(verifiedPurchase);

  // ✅ IMPORTANT: spread original fields so client doesn't break
  return {
    ...r,

    id,
    productId,

    rating,
    title,

    // keep both styles for client + seed
    body,
    comment: r?.comment ?? body,

    reviewerName,
    userName: r?.userName ?? reviewerName,

    reviewerEmail,
    email: r?.email ?? reviewerEmail,

    phone: r?.phone ?? reviewerPhone,

    verifiedPurchase,
    verified,

    createdAt,
    updatedAt,

    visibility,
    isHidden: visibility === "hidden",

    adminReply,
    reply: adminReply,

    productTitleSnapshot,
    productImageSnapshot,
    productSlugSnapshot,

    productSnapshot: {
      id: productId || "",
      title: productTitleSnapshot,
      image: productImageSnapshot,
      slug: productSlugSnapshot,
    },
  };
};

const commit = (list) => {
  const normalized = (list || []).map(normalizeReview);
  writeKey(LS_REVIEWS_KEY, normalized);
  return normalized;
};

// -----------------------------
// Migration + Seed
// -----------------------------
const migrateLegacy = () => {
  if (!isBrowser()) return;

  const legacy = readKey(LEGACY_REVIEWS_KEY) || [];
  if (!legacy.length) return;

  const current = readKey(LS_REVIEWS_KEY) || [];
  const map = new Map();

  // current first
  for (const r of current) {
    const nr = normalizeReview(r);
    map.set(nr.id, nr);
  }

  // merge legacy
  for (const r of legacy) {
    const nr = normalizeReview(r);
    if (!map.has(nr.id)) map.set(nr.id, nr);
  }

  const merged = Array.from(map.values());
  writeKey(LS_REVIEWS_KEY, merged);

  // delete legacy
  try {
    window.localStorage.removeItem(LEGACY_REVIEWS_KEY);
  } catch {
    // ignore
  }
};

const seedIfEmpty = () => {
  const current = readKey(LS_REVIEWS_KEY);
  if (current && current.length) return current.map(normalizeReview);

  // seed from RAW_REVIEWS if exists, otherwise minimal seed from products
  const seeds = Array.isArray(RAW_REVIEWS) ? RAW_REVIEWS : [];
  let list = [];

  if (seeds.length) {
    list = seeds.map((r) =>
      normalizeReview({
        ...r,
        // seed-lərdə id yoxdursa yarat
        id: r?.id || genId(),
        visibility: "public",
      })
    );
  } else {
    const products = listProducts({ includeArchived: false }) || [];
    if (products.length) {
      list = [
        normalizeReview({
          id: genId(),
          productId: products[0].id,
          rating: 5,
          title: "Great product",
          comment: "Auto-seeded review",
          userName: "Guest",
          verified: false,
          visibility: "public",
          createdAt: nowIso(),
        }),
      ];
    }
  }

  writeKey(LS_REVIEWS_KEY, list);
  return list;
};

const getAll = () => {
  migrateLegacy();
  const list = seedIfEmpty();
  return list.map(normalizeReview);
};

// -----------------------------
// Public API (what UI imports)
// -----------------------------
export const listReviews = ({
  q = "",
  visibility = "all",
  productId = "all",
} = {}) => {
  const all = getAll();

  const query = safeStr(q).toLowerCase();

  let list = all;

  if (visibility !== "all") {
    list = list.filter((r) => safeStr(r.visibility) === visibility);
  }

  if (productId !== "all") {
    list = list.filter((r) => safeStr(r.productId) === safeStr(productId));
  }

  if (query) {
    list = list.filter((r) => {
      const hay = `${r.title} ${r.body} ${r.comment} ${r.reviewerName} ${r.userName} ${r.productTitleSnapshot}`.toLowerCase();
      return hay.includes(query);
    });
  }

  // newest first
  list.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return list;
};

export const getReviewById = (id) => {
  const all = getAll();
  return all.find((r) => safeStr(r.id) === safeStr(id)) || null;
};

export const upsertReview = (review) => {
  const all = getAll();
  const incoming = normalizeReview({
    ...review,
    id: safeStr(review?.id) || genId(),
    updatedAt: nowIso(),
    createdAt: review?.createdAt || nowIso(),
  });

  const idx = all.findIndex((r) => safeStr(r.id) === safeStr(incoming.id));
  const next = [...all];

  if (idx === -1) next.unshift(incoming);
  else next[idx] = incoming;

  commit(next);
  return incoming;
};

// alias (bəzi UI-lər updateReview çağırır)
export const updateReview = (id, patch = {}) => {
  const all = getAll();
  const idx = all.findIndex((r) => safeStr(r.id) === safeStr(id));
  if (idx === -1) throw new Error("Review not found.");

  const next = [...all];
  next[idx] = normalizeReview({
    ...next[idx],
    ...patch,
    id: next[idx].id,
    updatedAt: nowIso(),
  });

  commit(next);
  return next[idx];
};

// ✅ AdminReviews.jsx bunu import edir deyə MÜTLƏQ export olmalıdır
export const deleteReview = (id) => {
  const all = getAll();
  const next = all.filter((r) => safeStr(r.id) !== safeStr(id));
  commit(next);
  return true;
};

// ✅ AdminReviews.jsx bunu import edir deyə MÜTLƏQ export olmalıdır
export const setReviewVisibility = (id, visibility) => {
  const v = safeStr(visibility);
  if (!REVIEW_VISIBILITY.includes(v)) {
    throw new Error(`Invalid visibility: ${v}`);
  }
  return updateReview(id, { visibility: v, isHidden: v === "hidden" });
};

// ✅ AdminReviews.jsx bunu import edir deyə MÜTLƏQ export olmalıdır
export const replyToReview = (id, text, by = "admin") => {
  const t = safeStr(text);
  if (!t) return getReviewById(id);

  return updateReview(id, {
    adminReply: { text: t, at: nowIso(), by: safeStr(by) || "admin" },
    reply: { text: t, at: nowIso(), by: safeStr(by) || "admin" },
  });
};

export const resetReviews = () => {
  writeKey(LS_REVIEWS_KEY, []);
  return getAll();
};

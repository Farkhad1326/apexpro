// client/features/store/lib/helpers.js

// ----------------------------
// Class merge (lightweight)
// ----------------------------
export const cx = (...classes) => classes.filter(Boolean).join(" ");

// ----------------------------
// Money / Price utils
// ----------------------------
export const formatPrice = (value, currency = "USD", locale = "en-US") => {
  const amount = Number(value);

  if (Number.isNaN(amount)) return `$0`;

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    // fallback if Intl fails
    return `${currency} ${amount.toFixed(2)}`;
  }
};

export const calcDiscountPercent = (price, compareAtPrice) => {
  const p = Number(price);
  const c = Number(compareAtPrice);

  if (Number.isNaN(p) || Number.isNaN(c) || c <= 0 || p <= 0) return 0;
  if (p >= c) return 0;

  return Math.round(((c - p) / c) * 100);
};

// ----------------------------
// Image helpers
// Your product images look like:
// "/assets/store/products/...../1.webp"
// ----------------------------
const FALLBACK_IMAGE =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900">
    <defs>
      <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#0b0b0f"/>
        <stop offset="1" stop-color="#15151d"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <circle cx="920" cy="250" r="220" fill="rgba(212,244,88,0.12)"/>
    <text x="70" y="120" fill="rgba(255,255,255,0.85)" font-size="48" font-family="Arial" font-weight="700">
      ApexPro
    </text>
    <text x="70" y="180" fill="rgba(255,255,255,0.35)" font-size="22" font-family="Arial">
      Premium Store
    </text>
    <rect x="70" y="240" width="520" height="22" rx="11" fill="rgba(255,255,255,0.08)"/>
    <rect x="70" y="280" width="420" height="22" rx="11" fill="rgba(255,255,255,0.06)"/>
    <rect x="70" y="320" width="360" height="22" rx="11" fill="rgba(255,255,255,0.05)"/>
  </svg>
`);

export const normalizeImageUrl = (src) => {
  if (!src) return FALLBACK_IMAGE;

  // absolute http(s)
  if (src.startsWith("http://") || src.startsWith("https://")) return src;

  // already relative to root like "/assets/..."
  if (src.startsWith("/")) return src;

  // any other string -> make it root-relative
  return `/${src}`;
};

export const getPrimaryImage = (product) => {
  const first = product?.images?.[0];
  return normalizeImageUrl(first);
};

// ----------------------------
// Local Storage (safe)
// ----------------------------
export const safeParseJSON = (raw, fallback) => {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

export const readStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return safeParseJSON(raw, fallback);
  } catch {
    return fallback;
  }
};

export const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

// ----------------------------
// Rating helpers
// ----------------------------
export const clamp = (num, min, max) => Math.min(Math.max(num, min), max);

export const getStarsArray = (rating, max = 5) => {
  const r = clamp(Number(rating) || 0, 0, max);
  const full = Math.floor(r);
  const half = r - full >= 0.5 ? 1 : 0;
  const empty = max - full - half;

  return {
    full,
    half,
    empty,
  };
};

// ----------------------------
// IDs (for new reviews, etc.)
// ----------------------------
export const uid = (prefix = "id") => {
  const rand = Math.random().toString(16).slice(2);
  const time = Date.now().toString(16);
  return `${prefix}_${time}_${rand}`;
};

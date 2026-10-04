// src/admin/features/orders/ordersService.js

import {
  listProducts,
  getProductById as getAdminProductById,
} from "@/admin/features/store/products/services/productsService";

const LS_ORDERS_KEY = "apexpro.store.orders.v1";

// -----------------------------
// Constants (UI expects these)
// -----------------------------
export const PAYMENT_STATUSES = ["unpaid", "authorized", "paid", "refunded", "voided"];
export const FULFILLMENT_STATUSES = [
  "unfulfilled",
  "processing",
  "fulfilled",
  "shipped",
  "delivered",
  "cancelled",
];

// Some UI files were importing ORDER_STATUSES
export const ORDER_STATUSES = FULFILLMENT_STATUSES;

// -----------------------------
// Helpers
// -----------------------------
const safeStr = (v) => String(v ?? "").trim();

const toNum = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const nowIso = () => new Date().toISOString();
const isBrowser = () => typeof window !== "undefined";

const readLS = () => {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(LS_ORDERS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const writeLS = (arr) => {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(LS_ORDERS_KEY, JSON.stringify(arr));
  } catch {
    // ignore
  }
};

const genId = () => {
  const rand = Math.random().toString(16).slice(2, 10).toUpperCase();
  return `ORDER_${rand}`;
};

const clampQty = (q) => {
  const n = Math.floor(toNum(q, 1));
  return n < 1 ? 1 : n;
};

const pickFirstNonEmpty = (...vals) => {
  for (const v of vals) {
    const s = safeStr(v);
    if (s) return s;
  }
  return "";
};

const pickFirstFinite = (...vals) => {
  for (const v of vals) {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
};

const dollarsToCents = (dollars) => Math.round(Number(dollars || 0) * 100);

const formatAddressText = (a) => {
  if (!a) return "";
  const line1 = safeStr(a.address1 || a.line1);
  const line2 = safeStr(a.address2 || a.line2);
  const city = safeStr(a.city);
  const postal = safeStr(a.postalCode || a.zip);
  const country = safeStr(a.country);

  const cityLine = [postal, city].filter(Boolean).join(" ");
  return [line1, line2, cityLine, country].filter(Boolean).join("\n");
};

const normalizeAddress = (raw) => {
  if (!raw || typeof raw !== "object") return null;

  // Checkout.jsx shape:
  // { fullName, email, phone, address1, address2, city, postalCode, country, notes }
  // Also accept alt keys:
  // { name, line1, line2, zip, note, ... }

  const fullName = pickFirstNonEmpty(raw.fullName, raw.name, raw.full_name);
  const email = pickFirstNonEmpty(raw.email);
  const phone = pickFirstNonEmpty(raw.phone);

  const address1 = pickFirstNonEmpty(raw.address1, raw.line1, raw.addressLine1, raw.street1);
  const address2 = pickFirstNonEmpty(raw.address2, raw.line2, raw.addressLine2, raw.street2);
  const city = pickFirstNonEmpty(raw.city, raw.town);
  const postalCode = pickFirstNonEmpty(raw.postalCode, raw.zip, raw.postcode);
  const country = pickFirstNonEmpty(raw.country);

  const notes = pickFirstNonEmpty(raw.notes, raw.note, raw.customerNote);

  const normalized = {
    fullName,
    email,
    phone,
    address1,
    address2,
    city,
    postalCode,
    country,
    notes,
  };

  // If everything empty -> treat as null
  const hasAny = Object.values(normalized).some((x) => safeStr(x));
  return hasAny ? normalized : null;
};

// -----------------------------
// Normalizers (compat + UI aliases)
// -----------------------------
const normalizeItem = (it) => {
  const productId = safeStr(it?.productId ?? it?.product?.id ?? it?.id);
  const product = productId ? getAdminProductById(productId) : null;

  const qty = clampQty(it?.qty ?? it?.quantity ?? it?.count ?? 1);

  const titleSnapshot = pickFirstNonEmpty(
    it?.titleSnapshot,
    it?.title,
    it?.name,
    it?.productTitle,
    it?.productName,
    product?.title,
    product?.name,
    "Unknown product"
  );

  const imageSnapshot = pickFirstNonEmpty(
    it?.imageSnapshot,
    it?.image,
    it?.imageUrl,
    it?.thumbnail,
    product?.images?.[0],
    product?.image
  );

  const slugSnapshot = pickFirstNonEmpty(it?.slugSnapshot, it?.slug, product?.slug);

  // unit cents
  const unitCents =
    pickFirstFinite(
      it?.unitPriceCentsSnapshot,
      it?.unitPriceCents,
      it?.priceCents,
      it?.unit_price_cents
    ) ??
    (() => {
      // dollar fields
      const dollars =
        pickFirstFinite(it?.unitPrice, it?.price, it?.unitPriceAmount, it?.unit_price) ??
        (product ? toNum(product.price, 0) : 0);

      return dollarsToCents(dollars);
    })();

  // line cents
  const lineCents =
    pickFirstFinite(it?.lineTotalCentsSnapshot, it?.lineTotalCents, it?.lineTotal) ??
    unitCents * qty;

  return {
    productId,
    qty,

    // Snapshots (history-safe)
    titleSnapshot,
    imageSnapshot,
    slugSnapshot,
    unitPriceCentsSnapshot: Number(unitCents || 0),
    lineTotalCentsSnapshot: Number(lineCents || 0),

    // Aliases (UI can use either)
    title: titleSnapshot,
    name: titleSnapshot,
    image: imageSnapshot,
    slug: slugSnapshot,
    unitPriceCents: Number(unitCents || 0),
    lineTotalCents: Number(lineCents || 0),
    unitPrice: Number(unitCents || 0) / 100,
    lineTotal: Number(lineCents || 0) / 100,
  };
};

const normalizeOrder = (o) => {
  // ✅ Preserve unknown fields so we don't lose checkout data on commit()
  const base = (o && typeof o === "object") ? o : {};

  const rawItems = Array.isArray(base.items)
    ? base.items
    : Array.isArray(base.lineItems)
    ? base.lineItems
    : [];

  const items = rawItems.map(normalizeItem);

  const itemsCount = items.length;
  const itemsQty = items.reduce((acc, it) => acc + clampQty(it.qty), 0);

  const computedSubtotalCents = items.reduce(
    (acc, it) => acc + Number(it.lineTotalCentsSnapshot || 0),
    0
  );

  // Accept both { money: { ...Cents } } and { totals: { subtotal, total } } (Checkout uses totals dollars)
  const subtotalCents =
    pickFirstFinite(base?.money?.subtotalCents, base?.subtotalCents) ??
    (base?.totals?.subtotal != null ? dollarsToCents(base.totals.subtotal) : null) ??
    computedSubtotalCents;

  const shippingCents =
    pickFirstFinite(base?.money?.shippingCents, base?.shippingCents) ??
    (base?.totals?.shipping != null ? dollarsToCents(base.totals.shipping) : 0);

  const taxCents =
    pickFirstFinite(base?.money?.taxCents, base?.taxCents) ??
    (base?.totals?.tax != null ? dollarsToCents(base.totals.tax) : 0);

  const discountCents =
    pickFirstFinite(base?.money?.discountCents, base?.discountCents) ??
    (base?.totals?.discount != null ? dollarsToCents(base.totals.discount) : 0);

  const computedTotalCents = Math.max(
    0,
    Number(subtotalCents || 0) +
      Number(shippingCents || 0) +
      Number(taxCents || 0) -
      Number(discountCents || 0)
  );

  const totalCents =
    pickFirstFinite(base?.money?.totalCents, base?.totalCents) ??
    (base?.totals?.total != null ? dollarsToCents(base.totals.total) : null) ??
    computedTotalCents;

  // ✅ Address + Note (Checkout/OrderConfirmation data)
  const shippingAddress = normalizeAddress(
    base?.shippingAddress ??
      base?.shipping ??
      base?.deliveryAddress ??
      base?.address
  );

  const billingAddress = normalizeAddress(
    base?.billingAddress ??
      base?.billing ??
      base?.payment?.billingAddress
  );

  const customerNote = pickFirstNonEmpty(
    base?.customerNote,
    base?.note,
    base?.notes,
    shippingAddress?.notes
  );

  const shippingAddressText = formatAddressText(shippingAddress);

  // ✅ Customer name: prefer customer.fullName (Checkout), then customer.name, then shippingAddress.fullName...
  const customerName = pickFirstNonEmpty(
    base?.customer?.name,
    base?.customer?.fullName,
    base?.customer?.full_name,
    base?.customerName,
    base?.customerFullName,
    shippingAddress?.fullName
  );

  const customerEmail = pickFirstNonEmpty(
    base?.customer?.email,
    base?.email,
    shippingAddress?.email
  );

  const customerPhone = pickFirstNonEmpty(
    base?.customer?.phone,
    base?.phone,
    shippingAddress?.phone
  );

  const paymentStatus = pickFirstNonEmpty(base?.payment?.status, "unpaid");
  const fulfillmentStatus = pickFirstNonEmpty(base?.fulfillment?.status, base?.status, "unfulfilled");

  return {
    ...base, // preserve checkout/orderConfirmation payload
    id: safeStr(base?.id) || genId(),
    orderNumber: pickFirstNonEmpty(base?.orderNumber, base?.number, "100001"),
    createdAt: base?.createdAt || nowIso(),
    updatedAt: base?.updatedAt || nowIso(),

    customer: {
      ...(base?.customer || {}),
      userId: safeStr(base?.customer?.userId ?? base?.userId),
      name: customerName || "Guest",
      email: customerEmail,
      phone: customerPhone,
    },

    shippingAddress,
    billingAddress,
    customerNote,
    shippingAddressText,

    items,
    itemsCount,
    itemsQty,

    money: {
      currency: pickFirstNonEmpty(base?.money?.currency, base?.totals?.currency, "USD"),
      subtotalCents: Number(subtotalCents || 0),
      shippingCents: Number(shippingCents || 0),
      discountCents: Number(discountCents || 0),
      taxCents: Number(taxCents || 0),
      totalCents: Number(totalCents || 0),
    },

    // convenience aliases
    totalCents: Number(totalCents || 0),
    status: fulfillmentStatus,

    payment: {
      ...(base?.payment || {}),
      status: paymentStatus,
      method: pickFirstNonEmpty(base?.payment?.method, "manual"),
      paidAt: base?.payment?.paidAt ?? null,
    },

    fulfillment: {
      ...(base?.fulfillment || {}),
      status: fulfillmentStatus,
      trackingNumber: safeStr(base?.fulfillment?.trackingNumber),
      carrier: safeStr(base?.fulfillment?.carrier),
      shippedAt: base?.fulfillment?.shippedAt ?? null,
      deliveredAt: base?.fulfillment?.deliveredAt ?? null,
    },

    internal: {
      ...(base?.internal || {}),
      notes: Array.isArray(base?.internal?.notes) ? base.internal.notes : [],
    },

    events: Array.isArray(base?.events) ? base.events : [],
  };
};

const commit = (list) => {
  const normalized = (list || []).map(normalizeOrder);
  writeLS(normalized);
  return normalized;
};

// -----------------------------
// Seed (demo data, real-like)
// -----------------------------
const seedOrders = () => {
  const products = listProducts({ includeArchived: false });
  if (!products.length) return [];

  const customers = [
    { fullName: "Apex Admin", email: "admin@apexpro.local", userId: "u_admin", phone: "0500000000" },
    { fullName: "John Carter", email: "john.carter@example.com", userId: "u_john", phone: "+1 202 555 0172" },
    { fullName: "Sarah Connor", email: "sarah.connor@example.com", userId: "u_sarah", phone: "+1 202 555 0119" },
  ];

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const makeOne = () => {
    const c = pick(customers);
    const itemsCount = Math.max(1, Math.floor(Math.random() * 3));
    const chosen = [...products].sort(() => Math.random() - 0.5).slice(0, itemsCount);

    const items = chosen.map((p) => {
      const qty = Math.max(1, Math.floor(Math.random() * 3));
      const unitPriceCents = Math.round(Number(p.price || 0) * 100);

      return {
        productId: p.id,
        qty,
        titleSnapshot: p.title || p.name,
        imageSnapshot: p.images?.[0] || p.image || "",
        slugSnapshot: p.slug || "",
        unitPriceCentsSnapshot: unitPriceCents,
        lineTotalCentsSnapshot: unitPriceCents * qty,
      };
    });

    const subtotalCents = items.reduce((a, it) => a + it.lineTotalCentsSnapshot, 0);

    const id = genId();
    return {
      id,
      orderNumber: `${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      customer: { fullName: c.fullName, email: c.email, phone: c.phone, userId: c.userId },
      shippingAddress: {
        fullName: c.fullName,
        email: c.email,
        phone: c.phone,
        address1: "5th Avenue 101",
        address2: "Apt 12",
        city: "New York",
        postalCode: "10001",
        country: "US",
        notes: "Leave at the door.",
      },
      customerNote: "Leave at the door.",
      items,
      money: {
        currency: "USD",
        subtotalCents,
        shippingCents: 0,
        taxCents: 0,
        discountCents: 0,
        totalCents: subtotalCents,
      },
      payment: { status: "unpaid", method: "manual", paidAt: null },
      fulfillment: { status: "unfulfilled", trackingNumber: "", carrier: "" },
      internal: { notes: [] },
      events: [{ type: "created", at: nowIso() }],
    };
  };

  return [makeOne()];
};

const ensureSeed = () => {
  const existing = readLS();
  if (existing && existing.length) return existing.map(normalizeOrder);

  const seeded = seedOrders().map(normalizeOrder);
  writeLS(seeded);
  return seeded;
};

const getAll = () => {
  const ls = readLS();
  const list = ls && ls.length ? ls : ensureSeed();
  return list.map(normalizeOrder);
};

// -----------------------------
// Public API
// -----------------------------
export const listOrders = ({ status = "all", q = "" } = {}) => {
  const all = getAll();

  const query = safeStr(q).toLowerCase();
  let list = all;

  if (status && status !== "all") {
    list = list.filter((o) => safeStr(o.fulfillment?.status) === status);
  }

  if (query) {
    list = list.filter((o) => {
      const hay = `${o.orderNumber} ${o.customer?.email} ${o.customer?.name}`.toLowerCase();
      return hay.includes(query);
    });
  }

  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return list;
};

export const getOrderById = (id) => {
  const all = getAll();
  return all.find((o) => safeStr(o.id) === safeStr(id)) || null;
};

// UI compat
export const setOrderStatus = (id, nextStatus) => setFulfillmentStatus(id, nextStatus);

export const setPaymentStatus = (id, nextStatus) => {
  const all = getAll();
  const idx = all.findIndex((o) => safeStr(o.id) === safeStr(id));
  if (idx === -1) throw new Error("Order not found.");

  const ns = safeStr(nextStatus);
  const next = [...all];
  next[idx] = normalizeOrder({
    ...next[idx],
    updatedAt: nowIso(),
    payment: { ...(next[idx].payment || {}), status: ns, paidAt: ns === "paid" ? nowIso() : null },
    events: [...(next[idx].events || []), { type: "payment_status", to: ns, at: nowIso() }],
  });

  commit(next);
  return next[idx];
};

export const setFulfillmentStatus = (id, nextStatus) => {
  const all = getAll();
  const idx = all.findIndex((o) => safeStr(o.id) === safeStr(id));
  if (idx === -1) throw new Error("Order not found.");

  const ns = safeStr(nextStatus);
  const next = [...all];

  next[idx] = normalizeOrder({
    ...next[idx],
    updatedAt: nowIso(),
    fulfillment: { ...(next[idx].fulfillment || {}), status: ns },
    events: [...(next[idx].events || []), { type: "fulfillment_status", to: ns, at: nowIso() }],
  });

  commit(next);
  return next[idx];
};

export const updateTracking = (id, { trackingNumber = "", carrier = "" } = {}) => {
  const all = getAll();
  const idx = all.findIndex((o) => safeStr(o.id) === safeStr(id));
  if (idx === -1) throw new Error("Order not found.");

  const next = [...all];
  next[idx] = normalizeOrder({
    ...next[idx],
    updatedAt: nowIso(),
    fulfillment: {
      ...(next[idx].fulfillment || {}),
      trackingNumber: safeStr(trackingNumber),
      carrier: safeStr(carrier),
      shippedAt: next[idx].fulfillment?.shippedAt ?? null,
      deliveredAt: next[idx].fulfillment?.deliveredAt ?? null,
    },
    events: [...(next[idx].events || []), { type: "tracking_updated", at: nowIso() }],
  });

  commit(next);
  return next[idx];
};

export const addOrderNote = (id, note) => {
  const all = getAll();
  const idx = all.findIndex((o) => safeStr(o.id) === safeStr(id));
  if (idx === -1) throw new Error("Order not found.");

  const n = safeStr(note);
  if (!n) return all[idx];

  const next = [...all];
  const prevNotes = Array.isArray(next[idx].internal?.notes) ? next[idx].internal.notes : [];

  next[idx] = normalizeOrder({
    ...next[idx],
    updatedAt: nowIso(),
    internal: { ...(next[idx].internal || {}), notes: [{ text: n, at: nowIso() }, ...prevNotes] },
    events: [...(next[idx].events || []), { type: "note_added", at: nowIso() }],
  });

  commit(next);
  return next[idx];
};

export const resetOrders = () => {
  writeLS([]);
  return ensureSeed();
};


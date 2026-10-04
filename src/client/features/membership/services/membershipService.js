// src/client/features/membership/model/membershipService.js

import {
  MEMBERSHIP_LS_KEY,
  MEMBERSHIP_STATUS,
  ELITE_TIER,
  ELITE_PLAN_ID,
  PLANS,
  DEFAULT_MEMBERSHIP,
  normalizeEmail,
  nowISO,
  addMonthsISO,
  addYearsISO,
} from "@/client/features/membership/model/membership.constants";

// -----------------------------
// Safe storage helpers
// -----------------------------
function safeJsonParse(str, fallback) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

function readStore() {
  if (typeof window === "undefined") return {};
  const raw = localStorage.getItem(MEMBERSHIP_LS_KEY);
  const parsed = raw ? safeJsonParse(raw, {}) : {};
  return parsed && typeof parsed === "object" ? parsed : {};
}

function writeStore(store) {
  if (typeof window === "undefined") return;
  localStorage.setItem(MEMBERSHIP_LS_KEY, JSON.stringify(store));
}

function getPlan(planId) {
  const id = planId || ELITE_PLAN_ID;
  return PLANS?.[id] || PLANS?.[ELITE_PLAN_ID] || null;
}

// -----------------------------
// Tier helpers (elite / tactical / free)
// -----------------------------
function normTier(v) {
  const t = String(v || "").trim().toLowerCase();
  return t || null;
}

function inferTier(plan, planId) {
  // 1) if plan has explicit tier -> use it
  const fromPlan = normTier(plan?.tier);
  if (fromPlan) return fromPlan;

  // 2) infer from ids
  const id = String(plan?.id || planId || "").toLowerCase();
  if (id.includes("tactical")) return "tactical";
  if (id.includes("elite")) return "elite";
  if (id.includes("free")) return "free";

  // 3) fallback to ELITE_TIER constant (usually "elite")
  return normTier(ELITE_TIER) || "elite";
}

function buildActiveRecord(email, planId) {
  const plan = getPlan(planId);
  const now = nowISO();

  // plan interval
  const interval = plan?.interval || "month";

  const currentPeriodStart = now;
  const currentPeriodEnd =
    interval === "year" ? addYearsISO(now, 1) : addMonthsISO(now, 1);

  const tier = inferTier(plan, planId);
  const eliteTier = normTier(ELITE_TIER) || "elite";
  const isElite = tier === eliteTier;

  return {
    ...DEFAULT_MEMBERSHIP,
    email,
    status: MEMBERSHIP_STATUS.ACTIVE,
    planId: plan?.id || planId || ELITE_PLAN_ID,

    // ✅ FIX: tier/isElite plan-a görə
    tier,
    isElite,

    startedAt: now,
    currentPeriodStart,
    currentPeriodEnd,

    canceledAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

function buildCanceledRecord(prev, email) {
  const now = nowISO();
  return {
    ...DEFAULT_MEMBERSHIP,
    ...(prev && typeof prev === "object" ? prev : {}),
    email,
    status: MEMBERSHIP_STATUS.CANCELED,

    // canceled -> no access
    isElite: false,

    // keep last tier/planId for UI display
    tier: prev?.tier || null,
    planId: prev?.planId || null,

    canceledAt: now,
    updatedAt: now,
    createdAt: prev?.createdAt || now,
  };
}

// -----------------------------
// Public API
// -----------------------------
export function getMembership(email) {
  const e = normalizeEmail(email);
  if (!e) return null;
  const store = readStore();
  return store[e] || null;
}

export function readMembership(email) {
  return getMembership(email);
}

export function getMembershipByEmail(email) {
  return getMembership(email);
}

/**
 * True if user has ACTIVE elite membership.
 * (tactical active -> false; çünki bu yalnız ELITE üçündür)
 */
export function isElite(email) {
  const m = getMembership(email);
  if (!m) return false;
  return m.status === MEMBERSHIP_STATUS.ACTIVE && m.isElite === true;
}

/**
 * Convenience: active membership (elite OR tactical)
 */
export function hasActiveMembership(email) {
  const m = getMembership(email);
  if (!m) return false;
  return m.status === MEMBERSHIP_STATUS.ACTIVE;
}

/**
 * Convenience: active tier ("elite" | "tactical" | "free")
 */
export function getActiveTier(email) {
  const m = getMembership(email);
  if (!m) return "free";
  if (m.status !== MEMBERSHIP_STATUS.ACTIVE) return "free";
  return normTier(m.tier) || "free";
}

/**
 * Upgrade/purchase (writes to LocalStorage).
 * Supports:
 * - upgrade(email, planId)
 * - upgrade({ email, planId })
 */
export function upgrade(arg1, arg2) {
  const email =
    typeof arg1 === "object" && arg1 ? normalizeEmail(arg1.email) : normalizeEmail(arg1);

  const planId = typeof arg1 === "object" && arg1 ? arg1.planId : arg2;

  if (!email) return null;

  const store = readStore();
  const next = buildActiveRecord(email, planId);

  // preserve createdAt if already existed
  const prev = store[email];
  if (prev?.createdAt) next.createdAt = prev.createdAt;

  store[email] = next;
  writeStore(store);

  return next;
}

/**
 * Cancel membership (writes to LocalStorage).
 * Supports:
 * - cancel(email)
 * - cancel({ email })
 */
export function cancel(arg) {
  const email =
    typeof arg === "object" && arg ? normalizeEmail(arg.email) : normalizeEmail(arg);

  if (!email) return null;

  const store = readStore();
  const prev = store[email] || null;

  const next = buildCanceledRecord(prev, email);
  store[email] = next;
  writeStore(store);

  return next;
}

// Backward/alternate names (adapter-friendly)
export const upgradeToElite = upgrade;
export const subscribeElite = upgrade;
export const purchaseElite = upgrade;

export const cancelElite = cancel;
export const unsubscribe = cancel;

export default {
  getMembership,
  readMembership,
  getMembershipByEmail,
  isElite,
  hasActiveMembership,
  getActiveTier,
  upgrade,
  upgradeToElite,
  subscribeElite,
  purchaseElite,
  cancel,
  cancelElite,
  unsubscribe,
};
// src/client/features/membership/model/membership.constants.js

// ✅ Canonical LocalStorage key (membership records live here)
export const MEMBERSHIP_LS_KEY = "apexpro.memberships.v1";

// ✅ Backward-compat aliases (əvvəlki import adları partlamasın)
export const MEMBERSHIPS_KEY = MEMBERSHIP_LS_KEY;
export const MEMBERSHIP_KEY = MEMBERSHIP_LS_KEY;
export const MEMBERSHIP_STORAGE_KEY = MEMBERSHIP_LS_KEY;

// Membership status values
export const MEMBERSHIP_STATUS = {
  ACTIVE: "active",
  CANCELED: "canceled",
};

// Tier name
export const ELITE_TIER = "ELITE";

// Plan IDs
export const PLAN_IDS = {
  ELITE_MONTHLY: "elite_monthly",
  ELITE_YEARLY: "elite_yearly",
};

// Default elite plan (UI-də default seçiləcək)
export const ELITE_PLAN_ID = PLAN_IDS.ELITE_MONTHLY;

// Plan metadata
export const PLANS = {
  [PLAN_IDS.ELITE_MONTHLY]: {
    id: PLAN_IDS.ELITE_MONTHLY,
    tier: ELITE_TIER,
    name: "Elite",
    interval: "month",
    priceCents: 1999,
    currency: "USD",
  },
  [PLAN_IDS.ELITE_YEARLY]: {
    id: PLAN_IDS.ELITE_YEARLY,
    tier: ELITE_TIER,
    name: "Elite",
    interval: "year",
    priceCents: 19900,
    currency: "USD",
  },
};

// Default record template (membershipService bunu istifadə edə bilər)
export const DEFAULT_MEMBERSHIP = {
  email: "",
  status: MEMBERSHIP_STATUS.CANCELED,
  planId: null,
  tier: null,
  isElite: false,

  startedAt: null,
  currentPeriodStart: null,
  currentPeriodEnd: null,
  canceledAt: null,

  createdAt: null,
  updatedAt: null,
};

// Helpers
export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function nowISO() {
  return new Date().toISOString();
}

// Date helpers for “realistic” subscription periods
export function addMonthsISO(iso, months) {
  const d = new Date(iso);
  d.setMonth(d.getMonth() + Number(months || 0));
  return d.toISOString();
}

export function addYearsISO(iso, years) {
  const d = new Date(iso);
  d.setFullYear(d.getFullYear() + Number(years || 0));
  return d.toISOString();
}

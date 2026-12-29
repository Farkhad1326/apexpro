export type PricingTierId = "base" | "athlete" | "coach";

export type BillingCadence = "monthly" | "annual";

export type PricingModuleId =
  "atlas" | "builder" | "nutrition" | "vault" | "coachSync";

export type ModuleAccessLevel = "full" | "baseline" | "locked";

export const PRICING_TIER_IDS: readonly PricingTierId[] = [
  "base",
  "athlete",
  "coach",
] as const;

export const BILLING_CADENCES: readonly BillingCadence[] = [
  "monthly",
  "annual",
] as const;

export const PRICING_MODULE_IDS: readonly PricingModuleId[] = [
  "atlas",
  "builder",
  "nutrition",
  "vault",
  "coachSync",
] as const;

export const DEFAULT_PRICING_TIER_ID: PricingTierId = "athlete";
export const DEFAULT_BILLING_CADENCE: BillingCadence = "annual";

/** Centralized pricing parameters — edit here to adjust tier pricing cleanly. */
export const PRICING_CURRENCY_SYMBOL = "$";
export const ATHLETE_MONTHLY_PRICE_USD = 19;
export const ANNUAL_DISCOUNT_PERCENT = 25;

/** Morph & shockwave choreography timings (ms). */
export const MORPH_TRANSITION_DURATION_MS = 720;
export const CADENCE_SHOCKWAVE_DURATION_MS = 920;

/** Adaptive GPU particle budgets tuned for locked 60fps across device classes. */
export const DESKTOP_PARTICLE_COUNT = 20000;
export const TABLET_PARTICLE_COUNT = 16000;
export const MOBILE_PARTICLE_COUNT = 11000;

export type PricingTierKind = "free" | "paid" | "custom";

export type PricingTierSpec = Readonly<{
  id: PricingTierId;
  index: "01" | "02" | "03";
  kind: PricingTierKind;
  monthlyPriceUsd: number | null;
  annualDiscountPercent: number;
  /** Peak elevation targets `[0..1]` for the 5 module columns in Resting Capacity Mode. */
  peakAmplitudes: readonly [number, number, number, number, number];
  /** Whether this tier materializes the elevated Coach ↔ Athlete parallel sync-plane. */
  hasUpperSyncPlane: boolean;
}>;

export type PricingModuleSpec = Readonly<{
  id: PricingModuleId;
  index: "01" | "02" | "03" | "04" | "05";
  columnIndex: 0 | 1 | 2 | 3 | 4;
  /** Horizontal center percentage (0..100) matching the 5-column strip & WebGL peak X. */
  columnAnchorPercent: number;
  /** Minimum tier required for full kinetic unlock of this module. */
  requiredTierId: PricingTierId;
}>;

const BASE_TIER: PricingTierSpec = {
  id: "base",
  index: "01",
  kind: "free",
  monthlyPriceUsd: 0,
  annualDiscountPercent: 0,
  peakAmplitudes: [0.56, 0.04, 0.04, 0.34, 0.03],
  hasUpperSyncPlane: false,
};

const ATHLETE_TIER: PricingTierSpec = {
  id: "athlete",
  index: "02",
  kind: "paid",
  monthlyPriceUsd: ATHLETE_MONTHLY_PRICE_USD,
  annualDiscountPercent: ANNUAL_DISCOUNT_PERCENT,
  peakAmplitudes: [0.8, 0.9, 0.85, 0.94, 0.05],
  hasUpperSyncPlane: false,
};

const COACH_TIER: PricingTierSpec = {
  id: "coach",
  index: "03",
  kind: "custom",
  monthlyPriceUsd: null,
  annualDiscountPercent: 0,
  peakAmplitudes: [0.84, 0.92, 0.9, 0.95, 0.98],
  hasUpperSyncPlane: true,
};

export const PRICING_TIERS: readonly PricingTierSpec[] = [
  BASE_TIER,
  ATHLETE_TIER,
  COACH_TIER,
] as const;

export const PRICING_TIER_MAP: Readonly<
  Record<PricingTierId, PricingTierSpec>
> = {
  base: BASE_TIER,
  athlete: ATHLETE_TIER,
  coach: COACH_TIER,
};

const ATLAS_MODULE: PricingModuleSpec = {
  id: "atlas",
  index: "01",
  columnIndex: 0,
  columnAnchorPercent: 10,
  requiredTierId: "base",
};

const BUILDER_MODULE: PricingModuleSpec = {
  id: "builder",
  index: "02",
  columnIndex: 1,
  columnAnchorPercent: 30,
  requiredTierId: "athlete",
};

const NUTRITION_MODULE: PricingModuleSpec = {
  id: "nutrition",
  index: "03",
  columnIndex: 2,
  columnAnchorPercent: 50,
  requiredTierId: "athlete",
};

const VAULT_MODULE: PricingModuleSpec = {
  id: "vault",
  index: "04",
  columnIndex: 3,
  columnAnchorPercent: 70,
  requiredTierId: "athlete",
};

const COACH_SYNC_MODULE: PricingModuleSpec = {
  id: "coachSync",
  index: "05",
  columnIndex: 4,
  columnAnchorPercent: 90,
  requiredTierId: "coach",
};

export const PRICING_MODULES: readonly PricingModuleSpec[] = [
  ATLAS_MODULE,
  BUILDER_MODULE,
  NUTRITION_MODULE,
  VAULT_MODULE,
  COACH_SYNC_MODULE,
] as const;

export const PRICING_MODULE_MAP: Readonly<
  Record<PricingModuleId, PricingModuleSpec>
> = {
  atlas: ATLAS_MODULE,
  builder: BUILDER_MODULE,
  nutrition: NUTRITION_MODULE,
  vault: VAULT_MODULE,
  coachSync: COACH_SYNC_MODULE,
};

/**
 * Deterministic 3 × 5 capability access matrix:
 * - `base`: `01 ATLAS` is unlocked (`full`), `04 PR VAULT` provides baseline
 *   logging (`baseline`), while `02`, `03`, `05` are `locked` (hoverable for
 *   ghosted 3D preview).
 * - `athlete`: `01`–`04` are fully unlocked (`full`), `05 COACH SYNC` is `locked`.
 * - `coach`: all 5 modules are fully unlocked (`full`).
 */
export const MODULE_ACCESS_MATRIX: Readonly<
  Record<PricingTierId, Readonly<Record<PricingModuleId, ModuleAccessLevel>>>
> = {
  base: {
    atlas: "full",
    builder: "locked",
    nutrition: "locked",
    vault: "baseline",
    coachSync: "locked",
  },
  athlete: {
    atlas: "full",
    builder: "full",
    nutrition: "full",
    vault: "full",
    coachSync: "locked",
  },
  coach: {
    atlas: "full",
    builder: "full",
    nutrition: "full",
    vault: "full",
    coachSync: "full",
  },
};

export type ResolvedTierPricing = Readonly<{
  tierId: PricingTierId;
  kind: PricingTierKind;
  cadence: BillingCadence;
  displayedMonthlyUsd: number | null;
  regularMonthlyUsd: number | null;
  annualTotalUsd: number | null;
  annualSavingsUsd: number;
  discountPercent: number;
  isDiscounted: boolean;
}>;

export function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function lerpScalar(a: number, b: number, t: number): number {
  const safeA = Number.isFinite(a) ? a : 0;
  const safeB = Number.isFinite(b) ? b : safeA;
  return safeA + (safeB - safeA) * clampUnit(t);
}

/**
 * Smooth critically-damped cubic ease-out (`1 - (1 - t)^3`) matching Apple
 * motion curves for GPU particle morph interpolation.
 */
export function easeOutCubic(t: number): number {
  const u = clampUnit(t);
  const inv = 1 - u;
  return 1 - inv * inv * inv;
}

/**
 * Resolves the exact capability access level (`full | baseline | locked`)
 * of a module under the currently selected tier.
 */
export function resolveModuleAccess(
  tierId: PricingTierId,
  moduleId: PricingModuleId,
): ModuleAccessLevel {
  return MODULE_ACCESS_MATRIX[tierId][moduleId];
}

/**
 * Returns true when a module is active in the selected tier (either `full` or
 * `baseline`), false when strictly `locked`.
 */
export function isModuleAvailableInTier(
  tierId: PricingTierId,
  moduleId: PricingModuleId,
): boolean {
  return resolveModuleAccess(tierId, moduleId) !== "locked";
}

/**
 * Maps module access level to the GPU luminance lock scalar (`uLockState`):
 * - `full`     -> `1.0`  (crisp titanium + `#C8FF00` kinetic filaments)
 * - `baseline` -> `0.55` (cold titanium-silver baseline, zero overstated lime)
 * - `locked`   -> `0.0`  (ghosted matte graphite wireframe, zero `#C8FF00`)
 */
export function accessLevelToGpuLockState(access: ModuleAccessLevel): number {
  if (access === "full") return 1;
  if (access === "baseline") return 0.55;
  return 0;
}

/**
 * Computes the rounded monthly equivalent price when billed annually
 * (`$19 * (1 - 0.25) = $14.25 -> $14`).
 */
export function calculateAnnualMonthlyPrice(
  monthlyPriceUsd: number,
  discountPercent = ANNUAL_DISCOUNT_PERCENT,
): number {
  if (!Number.isFinite(monthlyPriceUsd) || monthlyPriceUsd <= 0) return 0;
  const safeDiscount = Number.isFinite(discountPercent)
    ? Math.min(90, Math.max(0, discountPercent))
    : 0;
  return Math.round(monthlyPriceUsd * (1 - safeDiscount / 100));
}

export function calculateAnnualTotalUsd(annualMonthlyUsd: number): number {
  if (!Number.isFinite(annualMonthlyUsd) || annualMonthlyUsd <= 0) return 0;
  return Math.round(annualMonthlyUsd * 12);
}

export function calculateAnnualSavingsUsd(
  monthlyPriceUsd: number,
  discountPercent = ANNUAL_DISCOUNT_PERCENT,
): number {
  if (!Number.isFinite(monthlyPriceUsd) || monthlyPriceUsd <= 0) return 0;
  const discountedMonthly = calculateAnnualMonthlyPrice(
    monthlyPriceUsd,
    discountPercent,
  );
  return Math.max(0, Math.round((monthlyPriceUsd - discountedMonthly) * 12));
}

export function resolveTierPricing(
  tierId: PricingTierId,
  cadence: BillingCadence,
): ResolvedTierPricing {
  const spec = PRICING_TIER_MAP[tierId];

  if (spec.kind === "custom" || spec.monthlyPriceUsd === null) {
    return {
      tierId,
      kind: "custom",
      cadence,
      displayedMonthlyUsd: null,
      regularMonthlyUsd: null,
      annualTotalUsd: null,
      annualSavingsUsd: 0,
      discountPercent: 0,
      isDiscounted: false,
    };
  }

  if (spec.kind === "free" || spec.monthlyPriceUsd === 0) {
    return {
      tierId,
      kind: "free",
      cadence,
      displayedMonthlyUsd: 0,
      regularMonthlyUsd: 0,
      annualTotalUsd: 0,
      annualSavingsUsd: 0,
      discountPercent: 0,
      isDiscounted: false,
    };
  }

  const annualMonthly = calculateAnnualMonthlyPrice(
    spec.monthlyPriceUsd,
    spec.annualDiscountPercent,
  );
  const annualTotal = calculateAnnualTotalUsd(annualMonthly);
  const annualSavings = calculateAnnualSavingsUsd(
    spec.monthlyPriceUsd,
    spec.annualDiscountPercent,
  );
  const isDiscounted = cadence === "annual" && spec.annualDiscountPercent > 0;

  return {
    tierId,
    kind: "paid",
    cadence,
    displayedMonthlyUsd: isDiscounted ? annualMonthly : spec.monthlyPriceUsd,
    regularMonthlyUsd: spec.monthlyPriceUsd,
    annualTotalUsd: annualTotal,
    annualSavingsUsd: annualSavings,
    discountPercent: spec.annualDiscountPercent,
    isDiscounted,
  };
}

export function formatUsdAmount(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) {
    return `${PRICING_CURRENCY_SYMBOL}0`;
  }
  return `${PRICING_CURRENCY_SYMBOL}${Math.round(amount)}`;
}

export function resolvePricingParticleCount(viewportWidth: number): number {
  if (!Number.isFinite(viewportWidth) || viewportWidth < 768) {
    return MOBILE_PARTICLE_COUNT;
  }
  if (viewportWidth < 1024) {
    return TABLET_PARTICLE_COUNT;
  }
  return DESKTOP_PARTICLE_COUNT;
}

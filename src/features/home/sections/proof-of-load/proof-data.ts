import type { VisualAssetId } from "@/lib/visual-assets";

export const PROOF_PROFILE_IDS = [
  "profile-01",
  "profile-02",
  "profile-03",
] as const;

export type ProofProfileId = (typeof PROOF_PROFILE_IDS)[number];

export type ProofProfileSpec = Readonly<{
  id: ProofProfileId;
  index: "01" | "02" | "03";
  weeks: number;
  sessions: number;
  bodyWeightStartKg: number;
  bodyWeightEndKg: number;
  primaryLiftCode: "SQUAT" | "RDL" | "DEADLIFT";
  primaryStartKg: number;
  primaryEndKg: number;
  secondaryLiftCode: "BENCH" | "HIP THRUST" | "PULL-UP";
  secondaryStartKg: number;
  secondaryEndKg: number;
  secondaryUsesAddedSign: boolean;
  beforeAssetId: VisualAssetId;
  afterAssetId: VisualAssetId;
}>;

const PROFILE_01: ProofProfileSpec = {
  id: "profile-01",
  index: "01",
  weeks: 16,
  sessions: 48,
  bodyWeightStartKg: 74,
  bodyWeightEndKg: 80,
  primaryLiftCode: "SQUAT",
  primaryStartKg: 95,
  primaryEndKg: 130,
  secondaryLiftCode: "BENCH",
  secondaryStartKg: 75,
  secondaryEndKg: 105,
  secondaryUsesAddedSign: false,
  beforeAssetId: "proofBlock01Before",
  afterAssetId: "proofBlock01After",
};

const PROFILE_02: ProofProfileSpec = {
  id: "profile-02",
  index: "02",
  weeks: 12,
  sessions: 36,
  bodyWeightStartKg: 63,
  bodyWeightEndKg: 58,
  primaryLiftCode: "RDL",
  primaryStartKg: 45,
  primaryEndKg: 80,
  secondaryLiftCode: "HIP THRUST",
  secondaryStartKg: 60,
  secondaryEndKg: 110,
  secondaryUsesAddedSign: false,
  beforeAssetId: "proofBlock02Before",
  afterAssetId: "proofBlock02After",
};

const PROFILE_03: ProofProfileSpec = {
  id: "profile-03",
  index: "03",
  weeks: 16,
  sessions: 52,
  bodyWeightStartKg: 89,
  bodyWeightEndKg: 79,
  primaryLiftCode: "DEADLIFT",
  primaryStartKg: 120,
  primaryEndKg: 165,
  secondaryLiftCode: "PULL-UP",
  secondaryStartKg: 0,
  secondaryEndKg: 15,
  secondaryUsesAddedSign: true,
  beforeAssetId: "proofBlock03Before",
  afterAssetId: "proofBlock03After",
};

export const PROOF_PROFILES: readonly [
  ProofProfileSpec,
  ProofProfileSpec,
  ProofProfileSpec,
] = [PROFILE_01, PROFILE_02, PROFILE_03] as const;

export const PROOF_PROFILE_MAP: Readonly<
  Record<ProofProfileId, ProofProfileSpec>
> = {
  "profile-01": PROFILE_01,
  "profile-02": PROFILE_02,
  "profile-03": PROFILE_03,
};

export const DEFAULT_PROOF_PROFILE_ID: ProofProfileId = "profile-01";

/** Vertical laser bounds in normalized portrait UV space (0 = top, 1 = bottom). */
export const SCAN_Y_MIN = 0.06;
export const SCAN_Y_MAX = 0.94;

/** Calm continuous idle optical breathing bounds prior to user interaction. */
export const IDLE_SCAN_Y_MIN = 0.25;
export const IDLE_SCAN_Y_MAX = 0.72;

/** Initial SSR & pre-hydration reconstruction progress (64% solidified). */
export const DEFAULT_RECONSTRUCTION_PROGRESS = 0.64;

/** Duration (ms) of the 3D GPU particle dissolve & magnetic reassembly morph. */
export const DISSOLVE_DURATION_MS = 850;

/** GPU particle budgets scaled cleanly by viewport capability. */
export const DESKTOP_LIDAR_PARTICLE_BUDGET = 12000;
export const MOBILE_LIDAR_PARTICLE_BUDGET = 4800;

/** Interleaved floats per particle: [nx, ny, luminance, depth, seed]. */
export const LIDAR_PARTICLE_STRIDE_FLOATS = 5;

const IDLE_BREATH_OMEGA_RAD_PER_SEC = 0.58;
const IDLE_BREATH_MID = (IDLE_SCAN_Y_MIN + IDLE_SCAN_Y_MAX) / 2;
const IDLE_BREATH_AMP = (IDLE_SCAN_Y_MAX - IDLE_SCAN_Y_MIN) / 2;
const INITIAL_SCAN_Y =
  SCAN_Y_MIN + DEFAULT_RECONSTRUCTION_PROGRESS * (SCAN_Y_MAX - SCAN_Y_MIN);
const IDLE_BREATH_PHASE_OFFSET = Math.asin(
  Math.min(
    1,
    Math.max(-1, (INITIAL_SCAN_Y - IDLE_BREATH_MID) / IDLE_BREATH_AMP),
  ),
);

export type ReconstructionMetrics = Readonly<{
  progress: number;
  percent: number;
  scanY: number;
  week: number;
  sessions: number;
  bodyWeightKg: number;
  primaryKg: number;
  secondaryKg: number;
}>;

export type DissolvePhaseState = Readonly<{
  /** Cubic ease-in-out morph coordinate in [0, 1]. */
  morph: number;
  /** Peak kinetic dispersion envelope in [0, 1], peaking at morph = 0.5. */
  burst: number;
  /** True once past midpoint (morph >= 0.5) so incoming surface textures bind cleanly. */
  showIncomingTextures: boolean;
  /** Surface opacity factor in [0, 1]; hits exact 0 across the midpoint handoff window. */
  surfaceVisibility: number;
  /** True while morph is actively animating between 0 and 1. */
  active: boolean;
}>;

export type SampledParticleCloud = Readonly<{
  data: Float32Array;
  count: number;
}>;

function smoothstepRange(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function clampReconstructionProgress(progress: number): number {
  if (!Number.isFinite(progress)) return 0;
  return Math.min(1, Math.max(0, progress));
}

export function clampScanY(scanY: number): number {
  if (!Number.isFinite(scanY)) return INITIAL_SCAN_Y;
  return Math.min(SCAN_Y_MAX, Math.max(SCAN_Y_MIN, scanY));
}

export function progressToScanY(progress: number): number {
  const p = clampReconstructionProgress(progress);
  return SCAN_Y_MIN + p * (SCAN_Y_MAX - SCAN_Y_MIN);
}

export function scanYToProgress(scanY: number): number {
  const safeY = clampScanY(scanY);
  return clampReconstructionProgress(
    (safeY - SCAN_Y_MIN) / (SCAN_Y_MAX - SCAN_Y_MIN),
  );
}

export function resolveLidarParticleBudget(viewportWidth: number): number {
  if (!Number.isFinite(viewportWidth) || viewportWidth < 768) {
    return MOBILE_LIDAR_PARTICLE_BUDGET;
  }
  return DESKTOP_LIDAR_PARTICLE_BUDGET;
}

/**
 * Monotonically interpolates all athlete block metrics across reconstruction
 * progress in [0, 1] (0 = Week 01 raw Lidar baseline, 1 = Week 12/16 solid
 * reconstructed reality). Clamps NaN and out-of-range inputs safely.
 */
export function interpolateReconstructionMetrics(
  profile: ProofProfileSpec,
  progress: number,
): ReconstructionMetrics {
  const p = clampReconstructionProgress(progress);
  const lerp = (start: number, end: number): number =>
    start + (end - start) * p;

  const week = Math.max(
    1,
    Math.min(profile.weeks, Math.round(lerp(1, profile.weeks))),
  );
  const sessions = Math.max(
    0,
    Math.min(profile.sessions, Math.round(lerp(0, profile.sessions))),
  );
  const bodyWeightKg = Math.round(
    lerp(profile.bodyWeightStartKg, profile.bodyWeightEndKg),
  );
  const primaryKg = Math.round(
    lerp(profile.primaryStartKg, profile.primaryEndKg),
  );
  const secondaryKg = Math.round(
    lerp(profile.secondaryStartKg, profile.secondaryEndKg),
  );

  return {
    progress: p,
    percent: Math.round(p * 100),
    scanY: progressToScanY(p),
    week,
    sessions,
    bodyWeightKg,
    primaryKg,
    secondaryKg,
  };
}

/**
 * Evaluates the calm continuous optical breathing scan plane prior to pointer,
 * touch, or keyboard interaction. Strictly bounded inside [0.25, 0.72] and
 * phase-aligned to the initial SSR scan elevation at t = 0.
 */
export function computeIdleScanY(elapsedSec: number): number {
  const safeTime = Number.isFinite(elapsedSec) ? elapsedSec : 0;
  const raw =
    IDLE_BREATH_MID +
    Math.sin(
      safeTime * IDLE_BREATH_OMEGA_RAD_PER_SEC + IDLE_BREATH_PHASE_OFFSET,
    ) *
      IDLE_BREATH_AMP;
  return Math.min(IDLE_SCAN_Y_MAX, Math.max(IDLE_SCAN_Y_MIN, raw));
}

/**
 * Evaluates the 850ms 3D GPU particle dissolve & magnetic reassembly morph
 * between athlete profiles. Guarantees surface visibility drops to exact 0
 * around the midpoint (morph = 0.5) for a zero-flicker GPU texture handoff.
 */
export function computeDissolvePhase(
  elapsedMs: number,
  durationMs = DISSOLVE_DURATION_MS,
): DissolvePhaseState {
  const safeDuration =
    Number.isFinite(durationMs) && durationMs > 0
      ? durationMs
      : DISSOLVE_DURATION_MS;
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) {
    return {
      morph: 0,
      burst: 0,
      showIncomingTextures: false,
      surfaceVisibility: 1,
      active: false,
    };
  }

  const raw = Math.min(1, Math.max(0, elapsedMs / safeDuration));
  if (raw >= 1) {
    return {
      morph: 1,
      burst: 0,
      showIncomingTextures: true,
      surfaceVisibility: 1,
      active: false,
    };
  }

  const morph =
    raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
  const burst = Math.pow(Math.max(0, Math.sin(morph * Math.PI)), 1.15);
  const showIncomingTextures = morph >= 0.5;
  const surfaceVisibility = showIncomingTextures
    ? smoothstepRange(0.54, 0.94, morph)
    : 1 - smoothstepRange(0.06, 0.46, morph);

  return {
    morph,
    burst,
    showIncomingTextures,
    surfaceVisibility,
    active: true,
  };
}

/**
 * Deterministic luminance-weighted silhouette sampler packing real athlete
 * pixels into an interleaved Float32Array VBO ([nx, ny, luminance, depth, seed]).
 * Spatially sorts output particles by vertical band then horizontal coordinate
 * so 3D particle dissolve & magnetic reassembly morphs coherently head-to-head
 * and torso-to-torso between profiles.
 */
export function sampleSilhouetteParticles(
  rgbaPixels: Uint8ClampedArray,
  width: number,
  height: number,
  targetCount: number,
  seedInit = 0x51c7a93d,
): SampledParticleCloud {
  if (width <= 0 || height <= 0 || targetCount <= 0) {
    return { data: new Float32Array(0), count: 0 };
  }

  const safeTarget = Math.floor(targetCount);
  const stride = width >= 320 ? 2 : 1;
  const candX: number[] = [];
  const candY: number[] = [];
  const candLum: number[] = [];
  const candWeight: number[] = [];

  for (let y = 0; y < height; y += stride) {
    const ny = y / height;
    // Exclude hard outer framing borders and soften waist bottom transition
    if (ny < 0.05 || ny > 0.97) continue;
    const bottomSoft = ny > 0.8 ? Math.max(0.15, (0.98 - ny) / 0.18) : 1;

    for (let x = 0; x < width; x += stride) {
      const nx = x / width;
      if (nx < 0.1 || nx > 0.9) continue;

      const idx = (y * width + x) * 4;
      const r = (rgbaPixels[idx] ?? 0) / 255;
      const g = (rgbaPixels[idx + 1] ?? 0) / 255;
      const b = (rgbaPixels[idx + 2] ?? 0) / 255;
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      if (luma <= 0.06) continue;

      // Local horizontal contrast boosts collarbone, delt, chest & silhouette rims
      const rightIdx = (y * width + Math.min(width - 1, x + stride)) * 4;
      const rLuma =
        (0.2126 * (rgbaPixels[rightIdx] ?? 0) +
          0.7152 * (rgbaPixels[rightIdx + 1] ?? 0) +
          0.0722 * (rgbaPixels[rightIdx + 2] ?? 0)) /
        255;
      const edgeBoost = Math.min(0.45, Math.abs(luma - rLuma) * 2.2);
      const weight = Math.min(
        1,
        (Math.pow(luma, 0.75) + edgeBoost) * bottomSoft,
      );

      candX.push(x);
      candY.push(y);
      candLum.push(luma);
      candWeight.push(weight);
    }
  }

  const totalCandidates = candX.length;
  if (totalCandidates === 0) {
    return { data: new Float32Array(0), count: 0 };
  }

  // Deterministic Mulberry32 PRNG
  let state = seedInit | 0;
  const nextRand = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  type RawParticle = {
    nx: number;
    ny: number;
    lum: number;
    depth: number;
    seed: number;
    sortKey: number;
  };

  const particles: RawParticle[] = [];
  const maxAttempts = safeTarget * 10;
  let attempts = 0;

  while (particles.length < safeTarget && attempts < maxAttempts) {
    attempts += 1;
    const pick = Math.floor(nextRand() * totalCandidates);
    const weight = candWeight[pick] ?? 0;
    if (nextRand() > weight) continue;

    const jitterX = (nextRand() - 0.5) * stride;
    const jitterY = (nextRand() - 0.5) * stride;
    const nx = Math.min(
      0.985,
      Math.max(0.015, ((candX[pick] ?? 0) + jitterX) / width),
    );
    const ny = Math.min(
      0.985,
      Math.max(0.015, ((candY[pick] ?? 0) + jitterY) / height),
    );
    const lum = Math.min(1, Math.max(0, candLum[pick] ?? 0));

    // Cylindrical torso & head depth curvature combined with highlight relief
    const torsoCurve = Math.max(0, 1 - Math.pow((nx - 0.5) / 0.3, 2));
    const depth = Math.min(1, torsoCurve * 0.56 + lum * 0.44);
    const seed = nextRand();

    // Spatial band sorting aligns head->head, shoulders->shoulders during morph
    const band = Math.floor(ny * 28);
    const sortKey = band * 10 + nx;

    particles.push({ nx, ny, lum, depth, seed, sortKey });
  }

  // Pad deterministically if sparse input produced fewer than safeTarget particles
  if (particles.length > 0 && particles.length < safeTarget) {
    const baseLen = particles.length;
    while (particles.length < safeTarget) {
      const src = particles[particles.length % baseLen]!;
      const nx = Math.min(
        0.985,
        Math.max(0.015, src.nx + (nextRand() - 0.5) * 0.006),
      );
      const ny = Math.min(
        0.985,
        Math.max(0.015, src.ny + (nextRand() - 0.5) * 0.006),
      );
      const band = Math.floor(ny * 28);
      particles.push({
        nx,
        ny,
        lum: src.lum,
        depth: src.depth,
        seed: nextRand(),
        sortKey: band * 10 + nx,
      });
    }
  }

  particles.sort((a, b) => a.sortKey - b.sortKey);

  const count = particles.length;
  const out = new Float32Array(count * LIDAR_PARTICLE_STRIDE_FLOATS);
  for (let i = 0; i < count; i += 1) {
    const p = particles[i]!;
    const base = i * LIDAR_PARTICLE_STRIDE_FLOATS;
    out[base] = p.nx;
    out[base + 1] = p.ny;
    out[base + 2] = p.lum;
    out[base + 3] = p.depth;
    out[base + 4] = p.seed;
  }

  return { data: out, count };
}

export function formatWeekNumber(week: number): string {
  const safe = Number.isFinite(week) ? Math.max(1, Math.round(week)) : 1;
  return safe < 10 ? `0${safe}` : `${safe}`;
}

export function formatSecondaryLiftKg(
  kg: number,
  usesAddedSign: boolean,
): string {
  const rounded = Number.isFinite(kg) ? Math.round(kg) : 0;
  if (usesAddedSign && rounded > 0) {
    return `+${rounded}`;
  }
  return `${rounded}`;
}

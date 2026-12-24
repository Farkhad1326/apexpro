export const MUSCLE_ZONE_IDS = [
  "chest",
  "upperBack",
  "arms",
  "core",
  "quads",
] as const;

export type MuscleZoneId = (typeof MUSCLE_ZONE_IDS)[number];

export const PRIMARY_CALLOUT_ZONES = [
  "chest",
  "upperBack",
  "quads",
] as const satisfies readonly MuscleZoneId[];

export const MUSCLE_ZONE_INDEX: Readonly<Record<MuscleZoneId, number>> = {
  chest: 0,
  upperBack: 1,
  arms: 2,
  core: 3,
  quads: 4,
};

export const TRAINING_MODE_IDS = [
  "fullBody",
  "upperLower",
  "strengthPeak",
  "custom",
] as const;

export type TrainingModeId = (typeof TRAINING_MODE_IDS)[number];

export const DEFAULT_TRAINING_MODE: TrainingModeId = "upperLower";

export const TRAINING_MODE_CODES: Readonly<Record<TrainingModeId, string>> = {
  fullBody: "01",
  upperLower: "02",
  strengthPeak: "03",
  custom: "04",
};

export const ANATOMY_SET_LIMITS = {
  min: 0,
  max: 24,
  step: 2,
  referencePeak: 18,
} as const;

export const ANATOMY_PLATE_ASPECT = 840 / 1120;

export type ZoneEllipse = Readonly<{
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number;
  weight: number;
  inner: number;
}>;

export type NormalizedPoint = Readonly<{
  x: number;
  y: number;
}>;

/**
 * Pixel-calibrated, tightly bounded bilateral anatomical muscle masks measured
 * directly against `public/visuals/training/anatomy-base.webp` (840x1120,
 * center-of-mass X = 0.5007). Coordinates live in normalized plate space
 * [0..1, 0..1] (top-left origin) and mirror the GLSL ES 1.00 fragment shader
 * masks identically.
 */
export const ANATOMY_ZONE_REGIONS: Readonly<
  Record<MuscleZoneId, readonly ZoneEllipse[]>
> = {
  chest: [
    // Bilateral pectoralis major fans (angled along anatomical deltopectoral & inframammary sweep)
    {
      cx: 0.416,
      cy: 0.282,
      rx: 0.088,
      ry: 0.062,
      rot: -0.12,
      weight: 1.0,
      inner: 0.46,
    },
    {
      cx: 0.584,
      cy: 0.282,
      rx: 0.088,
      ry: 0.062,
      rot: 0.12,
      weight: 1.0,
      inner: 0.46,
    },
  ],
  upperBack: [
    // Bilateral latissimus dorsi & serratus V-taper flanks tucked beneath armpits
    {
      cx: 0.364,
      cy: 0.378,
      rx: 0.036,
      ry: 0.066,
      rot: 0.3,
      weight: 1.0,
      inner: 0.42,
    },
    {
      cx: 0.636,
      cy: 0.378,
      rx: 0.036,
      ry: 0.066,
      rot: -0.3,
      weight: 1.0,
      inner: 0.42,
    },
    // Subtle upper trapezius ridge strictly above clavicle and outside neck column
    {
      cx: 0.402,
      cy: 0.176,
      rx: 0.056,
      ry: 0.022,
      rot: 0.43,
      weight: 0.52,
      inner: 0.35,
    },
    {
      cx: 0.598,
      cy: 0.176,
      rx: 0.056,
      ry: 0.022,
      rot: -0.43,
      weight: 0.52,
      inner: 0.35,
    },
  ],
  arms: [
    // Bilateral biceps & brachialis (angled outward down the upper arm axis)
    {
      cx: 0.264,
      cy: 0.368,
      rx: 0.042,
      ry: 0.074,
      rot: -0.36,
      weight: 1.0,
      inner: 0.44,
    },
    {
      cx: 0.736,
      cy: 0.368,
      rx: 0.042,
      ry: 0.074,
      rot: 0.36,
      weight: 1.0,
      inner: 0.44,
    },
    // Bilateral forearm flexors & brachioradialis
    {
      cx: 0.208,
      cy: 0.494,
      rx: 0.038,
      ry: 0.074,
      rot: -0.34,
      weight: 0.92,
      inner: 0.42,
    },
    {
      cx: 0.792,
      cy: 0.494,
      rx: 0.038,
      ry: 0.074,
      rot: 0.34,
      weight: 0.92,
      inner: 0.42,
    },
  ],
  core: [
    // Strictly central rectus abdominis six-pack column
    {
      cx: 0.5,
      cy: 0.456,
      rx: 0.07,
      ry: 0.114,
      rot: 0,
      weight: 1.0,
      inner: 0.52,
    },
  ],
  quads: [
    // Bilateral angled thigh sweeps (rectus femoris & vastus lateralis)
    {
      cx: 0.396,
      cy: 0.708,
      rx: 0.068,
      ry: 0.136,
      rot: 0.1,
      weight: 1.0,
      inner: 0.48,
    },
    {
      cx: 0.604,
      cy: 0.708,
      rx: 0.068,
      ry: 0.136,
      rot: -0.1,
      weight: 1.0,
      inner: 0.48,
    },
    // Bilateral vastus medialis teardrops above the knees
    {
      cx: 0.436,
      cy: 0.768,
      rx: 0.038,
      ry: 0.064,
      rot: 0.06,
      weight: 0.94,
      inner: 0.45,
    },
    {
      cx: 0.564,
      cy: 0.768,
      rx: 0.038,
      ry: 0.064,
      rot: -0.06,
      weight: 0.94,
      inner: 0.45,
    },
  ],
};

/**
 * Negative exclusion capsules preventing lime bleed across anatomical seams
 * (deltoid caps & pelvis/groin triangle).
 */
const DELTOID_EXCLUSIONS: readonly ZoneEllipse[] = [
  {
    cx: 0.292,
    cy: 0.256,
    rx: 0.058,
    ry: 0.066,
    rot: 0.24,
    weight: 1.0,
    inner: 0.35,
  },
  {
    cx: 0.708,
    cy: 0.256,
    rx: 0.058,
    ry: 0.066,
    rot: -0.24,
    weight: 1.0,
    inner: 0.35,
  },
];

const GROIN_EXCLUSION: ZoneEllipse = {
  cx: 0.5,
  cy: 0.598,
  rx: 0.082,
  ry: 0.068,
  rot: 0,
  weight: 1.0,
  inner: 0.32,
};

/**
 * Exact normalized anchor dots on the 840x1120 plate for the 1px Swiss
 * leader-line callouts and interactive selection indicators.
 */
export const ANATOMY_ZONE_ANCHORS: Readonly<
  Record<MuscleZoneId, NormalizedPoint>
> = {
  chest: { x: 0.416, y: 0.282 },
  upperBack: { x: 0.636, y: 0.376 },
  arms: { x: 0.264, y: 0.368 },
  core: { x: 0.5, y: 0.456 },
  quads: { x: 0.604, y: 0.715 },
};

export type ZoneSetsMap = Readonly<Record<MuscleZoneId, number>>;

export const PROGRAM_ZONE_SETS: Readonly<Record<TrainingModeId, ZoneSetsMap>> =
  {
    fullBody: {
      chest: 10,
      upperBack: 12,
      arms: 8,
      core: 10,
      quads: 12,
    },
    upperLower: {
      chest: 14,
      upperBack: 12,
      arms: 0,
      core: 0,
      quads: 16,
    },
    strengthPeak: {
      chest: 16,
      upperBack: 16,
      arms: 0,
      core: 0,
      quads: 20,
    },
    custom: {
      chest: 14,
      upperBack: 12,
      arms: 8,
      core: 6,
      quads: 16,
    },
  };

export const EXERCISE_IDS = [
  "barbellBench",
  "inclineDbPress",
  "weightedDip",
  "weightedPullup",
  "chestSupportedRow",
  "pendlayRow",
  "backSquat",
  "hackSquat",
  "bulgarianSplitSquat",
  "inclineCurl",
  "overheadTriceps",
  "hammerCurl",
  "hangingLegRaise",
  "abWheelRollout",
  "cableWoodchop",
] as const;

export type ExerciseId = (typeof EXERCISE_IDS)[number];

export type ExercisePrescription = Readonly<{
  id: ExerciseId;
  scheme: string;
}>;

export const ZONE_EXERCISE_POOLS: Readonly<
  Record<MuscleZoneId, readonly ExercisePrescription[]>
> = {
  chest: [
    { id: "barbellBench", scheme: "4×6" },
    { id: "inclineDbPress", scheme: "3×10" },
    { id: "weightedDip", scheme: "3×8" },
  ],
  upperBack: [
    { id: "weightedPullup", scheme: "4×6" },
    { id: "chestSupportedRow", scheme: "4×8" },
    { id: "pendlayRow", scheme: "3×8" },
  ],
  arms: [
    { id: "inclineCurl", scheme: "3×10" },
    { id: "overheadTriceps", scheme: "3×12" },
    { id: "hammerCurl", scheme: "3×10" },
  ],
  core: [
    { id: "hangingLegRaise", scheme: "3×12" },
    { id: "abWheelRollout", scheme: "3×10" },
    { id: "cableWoodchop", scheme: "3×12" },
  ],
  quads: [
    { id: "backSquat", scheme: "4×5" },
    { id: "hackSquat", scheme: "3×10" },
    { id: "bulgarianSplitSquat", scheme: "3×8" },
  ],
};

export type ZoneLoadTuple = readonly [number, number, number, number, number];

export function clampZoneSets(value: number): number {
  if (!Number.isFinite(value)) return ANATOMY_SET_LIMITS.min;
  const rounded = Math.round(value);
  return Math.min(
    ANATOMY_SET_LIMITS.max,
    Math.max(ANATOMY_SET_LIMITS.min, rounded),
  );
}

export function adjustZoneSets(current: number, delta: number): number {
  if (!Number.isFinite(delta)) return clampZoneSets(current);
  return clampZoneSets(current + delta);
}

/**
 * Perceptual volume-to-luminance curve mapping 0..24 weekly sets to [0, 1].
 * Keeps zero/low maintenance volume titanium-white while igniting primary
 * working volumes (10..24 sets) smoothly into radiant Kinetic Lime.
 */
export function normalizeZoneIntensity(sets: number): number {
  const clamped = clampZoneSets(sets);
  if (clamped <= 0) return 0;
  if (clamped <= 4) return Number(((clamped / 4) * 0.08).toFixed(4));
  const linear = (clamped - 4) / (ANATOMY_SET_LIMITS.referencePeak - 4);
  const curved = 0.08 + Math.pow(Math.min(1, linear), 0.85) * 0.84;
  const overdrive =
    clamped > ANATOMY_SET_LIMITS.referencePeak
      ? ((clamped - ANATOMY_SET_LIMITS.referencePeak) /
          (ANATOMY_SET_LIMITS.max - ANATOMY_SET_LIMITS.referencePeak)) *
        0.08
      : 0;
  return Number(Math.min(1, curved + overdrive).toFixed(4));
}

export function computeZoneLoadVector(setsByZone: ZoneSetsMap): ZoneLoadTuple {
  return [
    normalizeZoneIntensity(setsByZone.chest),
    normalizeZoneIntensity(setsByZone.upperBack),
    normalizeZoneIntensity(setsByZone.arms),
    normalizeZoneIntensity(setsByZone.core),
    normalizeZoneIntensity(setsByZone.quads),
  ];
}

export function getVisibleExercisesForZone(
  zone: MuscleZoneId,
  cycleOffset: number,
): readonly [ExercisePrescription, ExercisePrescription] {
  const pool = ZONE_EXERCISE_POOLS[zone];
  const len = pool.length;
  const safeOffset = Number.isFinite(cycleOffset)
    ? ((Math.trunc(cycleOffset) % len) + len) % len
    : 0;
  const first = pool[safeOffset] ?? pool[0]!;
  const second = pool[(safeOffset + 1) % len] ?? pool[1]!;
  return [first, second];
}

export function cycleZoneExerciseOffset(
  zone: MuscleZoneId,
  currentOffset: number,
): number {
  const len = ZONE_EXERCISE_POOLS[zone].length;
  const safeCurrent = Number.isFinite(currentOffset)
    ? Math.trunc(currentOffset)
    : 0;
  return (((safeCurrent + 1) % len) + len) % len;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const span = edge1 - edge0;
  if (span === 0) return x < edge0 ? 0 : 1;
  const t = Math.min(1, Math.max(0, (x - edge0) / span));
  return t * t * (3 - 2 * t);
}

/**
 * Bounded rotated ellipse with steep smoothstep edge falloff that terminates
 * at exact 0.0 outside `dist >= 1.0` (zero infinite Gaussian spillover).
 */
export function evaluateZoneEllipseWeight(
  nx: number,
  ny: number,
  ellipse: ZoneEllipse,
): number {
  if (!Number.isFinite(nx) || !Number.isFinite(ny)) return 0;
  const dx = nx - ellipse.cx;
  const dy = ny - ellipse.cy;
  const cos = Math.cos(ellipse.rot);
  const sin = Math.sin(ellipse.rot);
  const ex = (dx * cos - dy * sin) / ellipse.rx;
  const ey = (dx * sin + dy * cos) / ellipse.ry;
  const dist = Math.hypot(ex, ey);
  if (dist >= 1) return 0;
  return (1 - smoothstep(ellipse.inner, 1, dist)) * ellipse.weight;
}

function maxEllipseWeight(
  nx: number,
  ny: number,
  list: readonly ZoneEllipse[],
): number {
  let best = 0;
  for (const ellipse of list) {
    const w = evaluateZoneEllipseWeight(nx, ny, ellipse);
    if (w > best) best = w;
  }
  return best;
}

/**
 * Evaluates all 5 tightened bilateral muscle-zone masks WITH explicit negative
 * exclusion channels (sternal midline split, clavicle ceiling, deltoid groove,
 * arm-torso gap, center-abs column, groin triangle, and knee floor).
 * Mirrors `FIBER_FRAGMENT_SHADER_SOURCE` mathematically.
 */
export function evaluateAnatomyZoneWeights(
  nx: number,
  ny: number,
): Readonly<Record<MuscleZoneId, number>> {
  if (!Number.isFinite(nx) || !Number.isFinite(ny)) {
    return { chest: 0, upperBack: 0, arms: 0, core: 0, quads: 0 };
  }

  const absX = Math.abs(nx - 0.5);
  const deltoidMask = maxEllipseWeight(nx, ny, DELTOID_EXCLUSIONS);
  const deltoidCut = 1 - deltoidMask;

  // 1. CHEST: Bilateral pectoralis major lobes with sternal split + hard neck/deltoid/abs exclusions
  const rawChest = maxEllipseWeight(nx, ny, ANATOMY_ZONE_REGIONS.chest);
  const sternumSplit = smoothstep(0.004, 0.022, absX);
  const clavicleCut = smoothstep(0.214, 0.236, ny);
  const absFloorCut = 1 - smoothstep(0.324, 0.348, ny);
  const chest =
    rawChest * sternumSplit * clavicleCut * absFloorCut * deltoidCut;

  // 2. ARMS: Bilateral upper-arm & forearm capsules with hard torso + deltoid exclusions
  const rawArms = maxEllipseWeight(nx, ny, ANATOMY_ZONE_REGIONS.arms);
  const armTorsoCut = smoothstep(0.178, 0.202, absX);
  const armTopCut = smoothstep(0.285, 0.312, ny);
  const arms = rawArms * armTorsoCut * armTopCut * deltoidCut;

  // 3. UPPER BACK: Bilateral latissimus dorsi flanks + subtle upper-trapezius edge
  //    Hard exclusion of deltoids, biceps, forearms, pectorals, and center abs
  const latRegions = ANATOMY_ZONE_REGIONS.upperBack.slice(0, 2);
  const trapRegions = ANATOMY_ZONE_REGIONS.upperBack.slice(2);
  const rawLats = maxEllipseWeight(nx, ny, latRegions);
  const latInnerCut = smoothstep(0.088, 0.114, absX);
  const latOuterCut = 1 - smoothstep(0.162, 0.184, absX);
  const latChestCut = 1 - chest * 0.96;
  const latMask =
    rawLats * latInnerCut * latOuterCut * deltoidCut * (1 - arms) * latChestCut;

  const rawTraps = maxEllipseWeight(nx, ny, trapRegions);
  const trapNeckCut = smoothstep(0.048, 0.072, absX);
  const trapBottomCut = 1 - smoothstep(0.192, 0.208, ny);
  const trapMask = rawTraps * trapNeckCut * trapBottomCut * deltoidCut;
  const upperBack = Math.max(latMask, trapMask);

  // 4. CORE: Strictly central rectus abdominis column with hard chest/flank/groin exclusions
  const rawCore = maxEllipseWeight(nx, ny, ANATOMY_ZONE_REGIONS.core);
  const coreTopCut = smoothstep(0.338, 0.358, ny);
  const coreSideCut = 1 - smoothstep(0.068, 0.092, absX);
  const coreBottomCut = 1 - smoothstep(0.556, 0.582, ny);
  const core = rawCore * coreTopCut * coreSideCut * coreBottomCut;

  // 5. QUADS: Bilateral angled thigh capsules + vastus medialis with groin & knee exclusions
  const rawQuads = maxEllipseWeight(nx, ny, ANATOMY_ZONE_REGIONS.quads);
  const innerThighCut = smoothstep(0.022, 0.044, absX);
  const groinCut = 1 - evaluateZoneEllipseWeight(nx, ny, GROIN_EXCLUSION);
  const hipTopCut = smoothstep(0.562, 0.596, ny);
  const kneeFloorCut = 1 - smoothstep(0.808, 0.852, ny);
  const quads = rawQuads * innerThighCut * groinCut * hipTopCut * kneeFloorCut;

  return { chest, upperBack, arms, core, quads };
}

const ZONE_HIT_THRESHOLD = 0.18;

/**
 * Pure normalized [0..1, 0..1] pointer hit-test against calibrated muscle
 * regions on `anatomy-base.webp`. Returns `null` outside anatomical zones.
 */
export function hitTestMuscleZone(nx: number, ny: number): MuscleZoneId | null {
  if (
    !Number.isFinite(nx) ||
    !Number.isFinite(ny) ||
    nx < 0.08 ||
    nx > 0.92 ||
    ny < 0.1 ||
    ny > 0.93
  ) {
    return null;
  }

  const weights = evaluateAnatomyZoneWeights(nx, ny);
  let bestZone: MuscleZoneId | null = null;
  let bestWeight = ZONE_HIT_THRESHOLD;

  for (const zone of MUSCLE_ZONE_IDS) {
    const score = weights[zone];
    if (score > bestWeight) {
      bestWeight = score;
      bestZone = zone;
    }
  }

  return bestZone;
}

/**
 * Maps a normalized plate pixel to both its dominant muscle-zone index (0..4)
 * and its calibrated excluded mask weight [0..1] for precision GPU particle
 * shading, or `{ zoneId: -1, weight: 0 }` for neutral titanium anatomy.
 */
export function classifyPixelToZoneWithWeight(
  nx: number,
  ny: number,
): Readonly<{ zoneId: number; weight: number }> {
  if (
    !Number.isFinite(nx) ||
    !Number.isFinite(ny) ||
    nx < 0.08 ||
    nx > 0.92 ||
    ny < 0.1 ||
    ny > 0.93
  ) {
    return { zoneId: -1, weight: 0 };
  }

  const weights = evaluateAnatomyZoneWeights(nx, ny);
  let bestZone: MuscleZoneId | null = null;
  let bestWeight = ZONE_HIT_THRESHOLD;

  for (const zone of MUSCLE_ZONE_IDS) {
    const score = weights[zone];
    if (score > bestWeight) {
      bestWeight = score;
      bestZone = zone;
    }
  }

  if (bestZone === null) {
    return { zoneId: -1, weight: 0 };
  }

  return { zoneId: MUSCLE_ZONE_INDEX[bestZone], weight: bestWeight };
}

/**
 * Maps a normalized plate pixel to its dominant muscle-zone index (0..4) for
 * GPU particle attribute assignment, or -1 for neutral titanium regions (neck,
 * clavicles, deltoids, pelvis, knees).
 */
export function classifyPixelToZoneIndex(nx: number, ny: number): number {
  return classifyPixelToZoneWithWeight(nx, ny).zoneId;
}

/**
 * Maps pointer coordinates inside a container box to normalized [0..1, 0..1]
 * coordinates on the `contain`-fitted 3:4 anatomical plate.
 */
export function mapContainerPointToPlateUv(
  clientX: number,
  clientY: number,
  rect: Readonly<{ left: number; top: number; width: number; height: number }>,
  plateAspect = ANATOMY_PLATE_ASPECT,
): NormalizedPoint | null {
  if (rect.width <= 0 || rect.height <= 0 || plateAspect <= 0) return null;
  const containerAspect = rect.width / rect.height;
  let drawWidth = rect.width;
  let drawHeight = rect.height;
  let offsetX = 0;
  let offsetY = 0;

  if (containerAspect > plateAspect) {
    drawHeight = rect.height;
    drawWidth = drawHeight * plateAspect;
    offsetX = (rect.width - drawWidth) * 0.5;
  } else {
    drawWidth = rect.width;
    drawHeight = drawWidth / plateAspect;
    offsetY = (rect.height - drawHeight) * 0.5;
  }

  const nx = (clientX - rect.left - offsetX) / drawWidth;
  const ny = (clientY - rect.top - offsetY) / drawHeight;
  if (!Number.isFinite(nx) || !Number.isFinite(ny)) return null;
  return { x: nx, y: ny };
}

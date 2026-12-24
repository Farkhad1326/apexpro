export const CABINET_PLATE_WIDTH = 1600;
export const CABINET_PLATE_HEIGHT = 900;
export const CABINET_PLATE_ASPECT = CABINET_PLATE_WIDTH / CABINET_PLATE_HEIGHT;

export const CABINET_MODE_IDS = ["nutrition", "prVault", "coachSync"] as const;
export type CabinetModeId = (typeof CABINET_MODE_IDS)[number];

export const DEFAULT_CABINET_MODE: CabinetModeId = "nutrition";

export const CABINET_MODE_CODES: Readonly<Record<CabinetModeId, string>> = {
  nutrition: "01",
  prVault: "02",
  coachSync: "03",
};

export const LOAD_TIER_IDS = ["recovery", "upper", "legs"] as const;
export type LoadTierId = (typeof LOAD_TIER_IDS)[number];

export const DEFAULT_LOAD_TIER: LoadTierId = "upper";

export const CABINET_HOTSPOT_IDS = [
  "steak",
  "broccolini",
  "avocado",
  "carafe",
] as const;
export type CabinetHotspotId = (typeof CABINET_HOTSPOT_IDS)[number];

export type CabinetHotspotMacroKind =
  "protein" | "carbs" | "fats" | "hydration";

export type NormalizedPoint = Readonly<{
  x: number;
  y: number;
}>;

export const CABINET_BOWL_CENTER: NormalizedPoint = {
  x: 0.65,
  y: 0.52,
};

export const CABINET_BOWL_RADIUS_Y = 0.365;

export type CabinetHotspot = Readonly<{
  id: CabinetHotspotId;
  kind: CabinetHotspotMacroKind;
  x: number;
  y: number;
  /** Callout endpoint offset in stage-normalized coordinates relative to anchor. */
  calloutDx: number;
  calloutDy: number;
  align: "start" | "end";
  /** Quiet resting anchors visible even before pointer engagement. */
  quietAnchor: boolean;
}>;

/**
 * Calibrated normalized [0..1, 0..1] plate coordinates verified directly
 * against `public/visuals/cabinet/nutrition-ritual.webp` (1600x900).
 */
export const CABINET_HOTSPOTS: readonly CabinetHotspot[] = [
  {
    id: "steak",
    kind: "protein",
    x: 0.66,
    y: 0.53,
    calloutDx: -0.21,
    calloutDy: -0.27,
    align: "end",
    quietAnchor: true,
  },
  {
    id: "broccolini",
    kind: "carbs",
    x: 0.56,
    y: 0.51,
    calloutDx: -0.15,
    calloutDy: 0.25,
    align: "end",
    quietAnchor: false,
  },
  {
    id: "avocado",
    kind: "fats",
    x: 0.74,
    y: 0.66,
    calloutDx: 0.14,
    calloutDy: 0.12,
    align: "start",
    quietAnchor: false,
  },
  {
    id: "carafe",
    kind: "hydration",
    x: 0.89,
    y: 0.2,
    calloutDx: -0.16,
    calloutDy: -0.05,
    align: "end",
    quietAnchor: true,
  },
] as const;

export const CABINET_HOTSPOT_MAP: Readonly<
  Record<CabinetHotspotId, CabinetHotspot>
> = {
  steak: CABINET_HOTSPOTS[0]!,
  broccolini: CABINET_HOTSPOTS[1]!,
  avocado: CABINET_HOTSPOTS[2]!,
  carafe: CABINET_HOTSPOTS[3]!,
};

export type LoadTierProfile = Readonly<{
  id: LoadTierId;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  /** Subtle steam buoyancy & energy scalar passed into the GLSL shader. */
  loadIntensity: number;
  /** Physical rotation applied to the Leica segmented aperture ring (degrees). */
  apertureRotationDeg: number;
  /** Meal-level calibrated hotspot values shown on magnetic plate callouts. */
  plateValues: Readonly<{
    steakProteinG: number;
    broccoliniCarbsG: number;
    avocadoFatsG: number;
    carafeLiters: string;
    creatineG: number;
  }>;
}>;

export const LOAD_TIER_PROFILES: Readonly<Record<LoadTierId, LoadTierProfile>> =
  {
    recovery: {
      id: "recovery",
      calories: 2250,
      proteinG: 170,
      carbsG: 215,
      fatsG: 78,
      loadIntensity: 0.68,
      apertureRotationDeg: -26,
      plateValues: {
        steakProteinG: 42,
        broccoliniCarbsG: 48,
        avocadoFatsG: 22,
        carafeLiters: "2.8L",
        creatineG: 5,
      },
    },
    upper: {
      id: "upper",
      calories: 2650,
      proteinG: 185,
      carbsG: 295,
      fatsG: 74,
      loadIntensity: 0.85,
      apertureRotationDeg: 0,
      plateValues: {
        steakProteinG: 48,
        broccoliniCarbsG: 65,
        avocadoFatsG: 18,
        carafeLiters: "3.2L",
        creatineG: 5,
      },
    },
    legs: {
      id: "legs",
      calories: 3100,
      proteinG: 205,
      carbsG: 390,
      fatsG: 76,
      loadIntensity: 1.05,
      apertureRotationDeg: 28,
      plateValues: {
        steakProteinG: 56,
        broccoliniCarbsG: 88,
        avocadoFatsG: 16,
        carafeLiters: "3.8L",
        creatineG: 5,
      },
    },
  };

export type ApertureArcKey = "protein" | "carbs" | "fats";

export type ApertureArcSegment = Readonly<{
  key: ApertureArcKey;
  ratio: number;
  grams: number;
  startDeg: number;
  endDeg: number;
  sweepDeg: number;
  stroke: string;
}>;

export type ApertureArcCalibration = Readonly<{
  tier: LoadTierId;
  calories: number;
  rotationDeg: number;
  proteinRatio: number;
  carbsRatio: number;
  fatsRatio: number;
  segments: readonly [
    ApertureArcSegment,
    ApertureArcSegment,
    ApertureArcSegment,
  ];
}>;

const APERTURE_GAP_DEG = 5;

/**
 * Pure Leica aperture calibration engine. Converts a training load tier's macro
 * energy split (4 kcal/g protein & carbs, 9 kcal/g fats) into normalized ratios
 * summing strictly to 1.0 and 3 proportional circular SVG arc spans.
 */
export function computeApertureArcs(tier: LoadTierId): ApertureArcCalibration {
  const profile = LOAD_TIER_PROFILES[tier];
  const proteinKcal = profile.proteinG * 4;
  const carbsKcal = profile.carbsG * 4;
  const fatsKcal = profile.fatsG * 9;
  const totalKcal = proteinKcal + carbsKcal + fatsKcal;

  const proteinRatio = proteinKcal / totalKcal;
  const carbsRatio = carbsKcal / totalKcal;
  const fatsRatio = 1 - proteinRatio - carbsRatio;

  const usableDeg = 360 - APERTURE_GAP_DEG * 3;
  const proteinSweep = usableDeg * proteinRatio;
  const carbsSweep = usableDeg * carbsRatio;
  const fatsSweep = usableDeg * fatsRatio;

  const baseStart = -90 + profile.apertureRotationDeg;
  const proteinStart = baseStart;
  const proteinEnd = proteinStart + proteinSweep;

  const carbsStart = proteinEnd + APERTURE_GAP_DEG;
  const carbsEnd = carbsStart + carbsSweep;

  const fatsStart = carbsEnd + APERTURE_GAP_DEG;
  const fatsEnd = fatsStart + fatsSweep;

  return {
    tier,
    calories: profile.calories,
    rotationDeg: profile.apertureRotationDeg,
    proteinRatio,
    carbsRatio,
    fatsRatio,
    segments: [
      {
        key: "protein",
        ratio: proteinRatio,
        grams: profile.proteinG,
        startDeg: proteinStart,
        endDeg: proteinEnd,
        sweepDeg: proteinSweep,
        stroke: "#C8FF00",
      },
      {
        key: "carbs",
        ratio: carbsRatio,
        grams: profile.carbsG,
        startDeg: carbsStart,
        endDeg: carbsEnd,
        sweepDeg: carbsSweep,
        stroke: "#F3F4EF",
      },
      {
        key: "fats",
        ratio: fatsRatio,
        grams: profile.fatsG,
        startDeg: fatsStart,
        endDeg: fatsEnd,
        sweepDeg: fatsSweep,
        stroke: "#6B707A",
      },
    ],
  };
}

/**
 * Finds the nearest calibrated plate ingredient hotspot within `maxDist` in
 * normalized [0..1, 0..1] image coordinates, or returns `null` outside range.
 */
export function findNearestHotspot(
  x: number,
  y: number,
  maxDist = 0.14,
): CabinetHotspot | null {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(maxDist) ||
    maxDist < 0
  ) {
    return null;
  }

  let closest: CabinetHotspot | null = null;
  let bestDist = maxDist;

  for (const hotspot of CABINET_HOTSPOTS) {
    const dx = x - hotspot.x;
    const dy = y - hotspot.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= bestDist) {
      bestDist = dist;
      closest = hotspot;
    }
  }

  return closest;
}

export type PrWeekTelemetry = Readonly<{
  weekIndex: number;
  weekNumber: number;
  weekCode: string;
  normalizedX: number;
  /** Normalized progression curve height [0..1] shared between GLSL & SVG. */
  curveProgress: number;
  squatKg: number;
  rdlKg: number;
  deltaKg: number;
  consistencyDone: number;
  consistencyTotal: number;
}>;

export const PR_WEEK_SERIES: readonly PrWeekTelemetry[] = [
  {
    weekIndex: 0,
    weekNumber: 1,
    weekCode: "WK 01",
    normalizedX: 0 / 7,
    curveProgress: 0.0,
    squatKg: 142.5,
    rdlKg: 155.0,
    deltaKg: 0.0,
    consistencyDone: 4,
    consistencyTotal: 7,
  },
  {
    weekIndex: 1,
    weekNumber: 2,
    weekCode: "WK 02",
    normalizedX: 1 / 7,
    curveProgress: 0.14,
    squatKg: 145.0,
    rdlKg: 157.5,
    deltaKg: 2.5,
    consistencyDone: 5,
    consistencyTotal: 7,
  },
  {
    weekIndex: 2,
    weekNumber: 3,
    weekCode: "WK 03",
    normalizedX: 2 / 7,
    curveProgress: 0.29,
    squatKg: 147.5,
    rdlKg: 160.0,
    deltaKg: 5.0,
    consistencyDone: 5,
    consistencyTotal: 7,
  },
  {
    weekIndex: 3,
    weekNumber: 4,
    weekCode: "WK 04",
    normalizedX: 3 / 7,
    curveProgress: 0.43,
    squatKg: 150.0,
    rdlKg: 162.5,
    deltaKg: 7.5,
    consistencyDone: 4,
    consistencyTotal: 7,
  },
  {
    weekIndex: 4,
    weekNumber: 5,
    weekCode: "WK 05",
    normalizedX: 4 / 7,
    curveProgress: 0.58,
    squatKg: 152.5,
    rdlKg: 165.0,
    deltaKg: 10.0,
    consistencyDone: 5,
    consistencyTotal: 7,
  },
  {
    weekIndex: 5,
    weekNumber: 6,
    weekCode: "WK 06",
    normalizedX: 5 / 7,
    curveProgress: 0.72,
    squatKg: 155.0,
    rdlKg: 167.5,
    deltaKg: 12.5,
    consistencyDone: 6,
    consistencyTotal: 7,
  },
  {
    weekIndex: 6,
    weekNumber: 7,
    weekCode: "WK 07",
    normalizedX: 6 / 7,
    curveProgress: 0.86,
    squatKg: 157.5,
    rdlKg: 170.0,
    deltaKg: 15.0,
    consistencyDone: 5,
    consistencyTotal: 7,
  },
  {
    weekIndex: 7,
    weekNumber: 8,
    weekCode: "WK 08",
    normalizedX: 7 / 7,
    curveProgress: 1.0,
    squatKg: 160.0,
    rdlKg: 172.5,
    deltaKg: 17.5,
    consistencyDone: 5,
    consistencyTotal: 7,
  },
] as const;

export const PR_VAULT_STAGE_BOUNDS = {
  leftX: 0.43,
  rightX: 0.93,
  bottomY: 0.72,
  topY: 0.25,
} as const;

export const PR_VAULT_COMPACT_BOUNDS = {
  leftX: 0.1,
  rightX: 0.9,
  bottomY: 0.76,
  topY: 0.24,
} as const;

/**
 * Evaluates the 8-week progressive-overload curve from normalized cursor X
 * (`[0..1]`), clamping out-of-range or non-finite inputs cleanly to `WK 01..WK 08`.
 */
export function evaluatePrWeek(normalizedX: number): PrWeekTelemetry {
  if (!Number.isFinite(normalizedX)) {
    return PR_WEEK_SERIES[PR_WEEK_SERIES.length - 1]!;
  }
  const clamped = Math.min(1, Math.max(0, normalizedX));
  const index = Math.min(
    PR_WEEK_SERIES.length - 1,
    Math.max(0, Math.round(clamped * (PR_WEEK_SERIES.length - 1))),
  );
  return PR_WEEK_SERIES[index]!;
}

/**
 * Shared progressive-overload height curve in `[0..1]` matching the GLSL shader
 * `prCurveValue(t)` identically so the SVG crosshair and WebGL laser stay locked.
 */
export function evaluatePrCurveHeight(t: number): number {
  const x = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 1;
  const base = Math.pow(x, 0.94);
  const wave = Math.sin(x * Math.PI * 2.0) * 0.038 * (1 - x * 0.45);
  return Math.min(1, Math.max(0, base + wave));
}

export const MAGNETIC_ATHLETE_BASE: NormalizedPoint = {
  x: 0.56,
  y: 0.36,
};

export const MAGNETIC_COACH_BASE: NormalizedPoint = {
  x: 0.8,
  y: 0.64,
};

export const MAGNETIC_GAP_CENTER: NormalizedPoint = {
  x: (MAGNETIC_ATHLETE_BASE.x + MAGNETIC_COACH_BASE.x) * 0.5,
  y: (MAGNETIC_ATHLETE_BASE.y + MAGNETIC_COACH_BASE.y) * 0.5,
};

export const MAGNETIC_COMPACT_ATHLETE_BASE: NormalizedPoint = {
  x: 0.3,
  y: 0.38,
};

export const MAGNETIC_COMPACT_COACH_BASE: NormalizedPoint = {
  x: 0.7,
  y: 0.62,
};

export const MAGNETIC_COMPACT_GAP_CENTER: NormalizedPoint = {
  x: 0.5,
  y: 0.5,
};

/**
 * Computes normalized `[0, 1]` magnetic coupling lock strength between the
 * Athlete Load and Coach Programming nodes. Peaks strictly at `gapCenter`
 * (`1.0`) and smoothly decays radially to `0` away from the coupling axis.
 */
export function computeMagneticLock(
  pointerX: number,
  pointerY: number,
  gapCenter: NormalizedPoint = MAGNETIC_GAP_CENTER,
): number {
  if (!Number.isFinite(pointerX) || !Number.isFinite(pointerY)) {
    return 0;
  }
  const dx = (pointerX - gapCenter.x) * 1.15;
  const dy = pointerY - gapCenter.y;
  const distSq = dx * dx + dy * dy;
  const strength = Math.exp(-distSq * 14.5);
  return Math.min(1, Math.max(0, strength));
}

export function computeMagneticNodePositions(
  lockStrength: number,
  compact = false,
): Readonly<{
  athlete: NormalizedPoint;
  coach: NormalizedPoint;
  midpoint: NormalizedPoint;
}> {
  const safeLock = Number.isFinite(lockStrength)
    ? Math.min(1, Math.max(0, lockStrength))
    : 0;
  const baseA = compact ? MAGNETIC_COMPACT_ATHLETE_BASE : MAGNETIC_ATHLETE_BASE;
  const baseB = compact ? MAGNETIC_COMPACT_COACH_BASE : MAGNETIC_COACH_BASE;
  const midX = (baseA.x + baseB.x) * 0.5;
  const midY = (baseA.y + baseB.y) * 0.5;
  const pull = safeLock * 0.22;

  return {
    athlete: {
      x: baseA.x + (midX - baseA.x) * pull,
      y: baseA.y + (midY - baseA.y) * pull,
    },
    coach: {
      x: baseB.x + (midX - baseB.x) * pull,
      y: baseB.y + (midY - baseB.y) * pull,
    },
    midpoint: { x: midX, y: midY },
  };
}

export type CabinetCoverTransform = Readonly<{
  uvScaleX: number;
  uvScaleY: number;
  uvOffsetX: number;
  uvOffsetY: number;
}>;

/**
 * Shared stage-to-image UV transform used identically by the WebGL2/WebGL1
 * fragment shader, calibrated SVG Leica HUD, and pointer hotspot hit-testing.
 * - On ultrawide stages (`stageAspect >= 16/9`): preserves 100% of vertical
 *   bowl and carafe framing and extends pure obsidian void seamlessly to the left.
 * - On narrower stages (`stageAspect < 16/9`): anchors right (`anchorX`) so the
 *   ceramic bowl and smoked-glass carafe stay completely inside the viewport.
 */
export function computeCabinetCoverTransform(
  stageWidth: number,
  stageHeight: number,
  compact = false,
  plateAspect = CABINET_PLATE_ASPECT,
): CabinetCoverTransform {
  if (
    !Number.isFinite(stageWidth) ||
    !Number.isFinite(stageHeight) ||
    stageWidth <= 0 ||
    stageHeight <= 0
  ) {
    return { uvScaleX: 1, uvScaleY: 1, uvOffsetX: 0, uvOffsetY: 0 };
  }

  const stageAspect = stageWidth / stageHeight;

  if (compact) {
    const uvScaleY = 0.96;
    const uvScaleX = (uvScaleY * stageAspect) / plateAspect;
    const uvOffsetX = Math.max(0, 1 - uvScaleX);
    const uvOffsetY = (1 - uvScaleY) * 0.5;
    return { uvScaleX, uvScaleY, uvOffsetX, uvOffsetY };
  }

  if (stageAspect >= plateAspect) {
    const uvScaleX = stageAspect / plateAspect;
    return {
      uvScaleX,
      uvScaleY: 1,
      uvOffsetX: 1 - uvScaleX,
      uvOffsetY: 0,
    };
  }

  const uvScaleX = stageAspect / plateAspect;
  const anchorX = 0.82;
  return {
    uvScaleX,
    uvScaleY: 1,
    uvOffsetX: (1 - uvScaleX) * anchorX,
    uvOffsetY: 0,
  };
}

export function mapImageToStage(
  imgX: number,
  imgY: number,
  transform: CabinetCoverTransform,
): NormalizedPoint {
  return {
    x: (imgX - transform.uvOffsetX) / transform.uvScaleX,
    y: (imgY - transform.uvOffsetY) / transform.uvScaleY,
  };
}

export function mapStageToImage(
  stageX: number,
  stageY: number,
  transform: CabinetCoverTransform,
): NormalizedPoint {
  return {
    x: stageX * transform.uvScaleX + transform.uvOffsetX,
    y: stageY * transform.uvScaleY + transform.uvOffsetY,
  };
}

export function getModeTargetWeights(
  mode: CabinetModeId,
): readonly [number, number, number] {
  if (mode === "nutrition") return [1, 0, 0];
  if (mode === "prVault") return [0, 1, 0];
  return [0, 0, 1];
}

export function formatCalories(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatKg(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/**
 * Generates an SVG circular arc path (`M x1 y1 A r r 0 largeArc 1 x2 y2`)
 * in SVG pixel coordinates for the Leica segmented aperture ring.
 */
export function buildApertureArcSvgPath(
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  endDeg: number,
): string {
  const safeR = Math.max(1, radius);
  const startRad = (startDeg * Math.PI) / 180;
  const endRad = (endDeg * Math.PI) / 180;
  const x1 = cx + safeR * Math.cos(startRad);
  const y1 = cy + safeR * Math.sin(startRad);
  const x2 = cx + safeR * Math.cos(endRad);
  const y2 = cy + safeR * Math.sin(endRad);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${safeR.toFixed(2)} ${safeR.toFixed(2)} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

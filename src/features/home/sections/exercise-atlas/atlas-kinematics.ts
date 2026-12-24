export const ATLAS_LIFT_IDS = ["squat", "rdl", "incline", "pullup"] as const;

export type AtlasLiftId = (typeof ATLAS_LIFT_IDS)[number];

export const DEFAULT_ATLAS_LIFT: AtlasLiftId = "squat";

export const ATLAS_LIFT_CODES: Readonly<Record<AtlasLiftId, string>> = {
  squat: "01",
  rdl: "02",
  incline: "03",
  pullup: "04",
};

export const ATLAS_FRAME_COUNT = 36;
export const ATLAS_PEAK_FRAME_INDEX = 17;
export const ATLAS_FRAME_WIDTH = 1280;
export const ATLAS_FRAME_HEIGHT = 720;
export const ATLAS_MIN_DPR = 1;
export const ATLAS_MAX_DPR = 2;

export type AtlasRepPhase = "eccentric" | "depth" | "concentric";

export type NormalizedPoint = Readonly<{
  x: number;
  y: number;
}>;

export type AtlasCalloutRole = "primary" | "synergist" | "tempo";

export type AtlasLeaderSpec = Readonly<{
  role: AtlasCalloutRole;
  anchor: NormalizedPoint;
  elbow: NormalizedPoint;
  end: NormalizedPoint;
  align: "left" | "right";
}>;

export type AtlasJointRig = Readonly<{
  vertexStart: NormalizedPoint;
  vertexPeak: NormalizedPoint;
  rayAStart: NormalizedPoint;
  rayAPeak: NormalizedPoint;
  rayBStart: NormalizedPoint;
  rayBPeak: NormalizedPoint;
  arcRadiusPx: number;
  labelPosition: NormalizedPoint;
}>;

export type AtlasLiftProfile = Readonly<{
  id: AtlasLiftId;
  code: string;
  startPoint: NormalizedPoint;
  peakPoint: NormalizedPoint;
  controlOffsetX: number;
  startAngleDeg: number;
  peakAngleDeg: number;
  eccentricPeakMps: number;
  concentricPeakMps: number;
  concentricFirst: boolean;
  joint: AtlasJointRig;
  callouts: readonly [AtlasLeaderSpec, AtlasLeaderSpec, AtlasLeaderSpec];
}>;

export type LiftKinematicsSnapshot = Readonly<{
  liftId: AtlasLiftId;
  progress: number;
  depthFactor: number;
  frameIndex: number;
  barX: number;
  barY: number;
  barPathProgress: number;
  jointAngleDeg: number;
  velocityMps: number;
  phase: AtlasRepPhase;
  jointVertex: NormalizedPoint;
  jointRayA: NormalizedPoint;
  jointRayB: NormalizedPoint;
}>;

export type AtlasCoverRect = Readonly<{
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}>;

/**
 * Calibrated kinematic profiles verified frame-by-frame against the 1280x720
 * dark-studio sequences under `public/visuals/atlas/{squat,rdl,incline,pullup}/`.
 */
export const ATLAS_LIFT_PROFILES: Readonly<
  Record<AtlasLiftId, AtlasLiftProfile>
> = {
  squat: {
    id: "squat",
    code: "01",
    startPoint: { x: 0.69, y: 0.215 },
    peakPoint: { x: 0.688, y: 0.395 },
    controlOffsetX: -0.011,
    startAngleDeg: 174,
    peakAngleDeg: 92,
    eccentricPeakMps: -0.42,
    concentricPeakMps: 0.84,
    concentricFirst: false,
    joint: {
      vertexStart: { x: 0.654, y: 0.694 },
      vertexPeak: { x: 0.618, y: 0.704 },
      rayAStart: { x: 0.668, y: 0.598 },
      rayAPeak: { x: 0.678, y: 0.656 },
      rayBStart: { x: 0.648, y: 0.818 },
      rayBPeak: { x: 0.646, y: 0.822 },
      arcRadiusPx: 26,
      labelPosition: { x: 0.674, y: 0.794 },
    },
    callouts: [
      {
        role: "primary",
        anchor: { x: 0.616, y: 0.692 },
        elbow: { x: 0.562, y: 0.748 },
        end: { x: 0.532, y: 0.748 },
        align: "right",
      },
      {
        role: "synergist",
        anchor: { x: 0.752, y: 0.625 },
        elbow: { x: 0.806, y: 0.565 },
        end: { x: 0.834, y: 0.565 },
        align: "left",
      },
      {
        role: "tempo",
        anchor: { x: 0.732, y: 0.732 },
        elbow: { x: 0.788, y: 0.782 },
        end: { x: 0.816, y: 0.782 },
        align: "left",
      },
    ],
  },
  rdl: {
    id: "rdl",
    code: "02",
    startPoint: { x: 0.695, y: 0.545 },
    peakPoint: { x: 0.688, y: 0.655 },
    controlOffsetX: -0.007,
    startAngleDeg: 176,
    peakAngleDeg: 104,
    eccentricPeakMps: -0.39,
    concentricPeakMps: 0.78,
    concentricFirst: false,
    joint: {
      vertexStart: { x: 0.734, y: 0.525 },
      vertexPeak: { x: 0.748, y: 0.545 },
      rayAStart: { x: 0.718, y: 0.408 },
      rayAPeak: { x: 0.684, y: 0.442 },
      rayBStart: { x: 0.732, y: 0.662 },
      rayBPeak: { x: 0.736, y: 0.678 },
      arcRadiusPx: 25,
      labelPosition: { x: 0.778, y: 0.602 },
    },
    callouts: [
      {
        role: "primary",
        anchor: { x: 0.646, y: 0.695 },
        elbow: { x: 0.588, y: 0.748 },
        end: { x: 0.558, y: 0.748 },
        align: "right",
      },
      {
        role: "synergist",
        anchor: { x: 0.748, y: 0.528 },
        elbow: { x: 0.804, y: 0.468 },
        end: { x: 0.832, y: 0.468 },
        align: "left",
      },
      {
        role: "tempo",
        anchor: { x: 0.742, y: 0.732 },
        elbow: { x: 0.798, y: 0.784 },
        end: { x: 0.824, y: 0.784 },
        align: "left",
      },
    ],
  },
  incline: {
    id: "incline",
    code: "03",
    startPoint: { x: 0.71, y: 0.235 },
    peakPoint: { x: 0.698, y: 0.39 },
    controlOffsetX: -0.008,
    startAngleDeg: 168,
    peakAngleDeg: 82,
    eccentricPeakMps: -0.36,
    concentricPeakMps: 0.72,
    concentricFirst: false,
    joint: {
      vertexStart: { x: 0.625, y: 0.36 },
      vertexPeak: { x: 0.612, y: 0.505 },
      rayAStart: { x: 0.618, y: 0.258 },
      rayAPeak: { x: 0.614, y: 0.398 },
      rayBStart: { x: 0.664, y: 0.442 },
      rayBPeak: { x: 0.668, y: 0.462 },
      arcRadiusPx: 24,
      labelPosition: { x: 0.558, y: 0.452 },
    },
    callouts: [
      {
        role: "primary",
        anchor: { x: 0.665, y: 0.462 },
        elbow: { x: 0.598, y: 0.532 },
        end: { x: 0.568, y: 0.532 },
        align: "right",
      },
      {
        role: "synergist",
        anchor: { x: 0.794, y: 0.528 },
        elbow: { x: 0.836, y: 0.582 },
        end: { x: 0.858, y: 0.582 },
        align: "left",
      },
      {
        role: "tempo",
        anchor: { x: 0.742, y: 0.68 },
        elbow: { x: 0.796, y: 0.748 },
        end: { x: 0.822, y: 0.748 },
        align: "left",
      },
    ],
  },
  pullup: {
    id: "pullup",
    code: "04",
    startPoint: { x: 0.708, y: 0.345 },
    peakPoint: { x: 0.708, y: 0.225 },
    controlOffsetX: 0.007,
    startAngleDeg: 175,
    peakAngleDeg: 58,
    eccentricPeakMps: -0.44,
    concentricPeakMps: 0.91,
    concentricFirst: true,
    joint: {
      vertexStart: { x: 0.646, y: 0.224 },
      vertexPeak: { x: 0.625, y: 0.226 },
      rayAStart: { x: 0.638, y: 0.118 },
      rayAPeak: { x: 0.635, y: 0.116 },
      rayBStart: { x: 0.682, y: 0.304 },
      rayBPeak: { x: 0.678, y: 0.214 },
      arcRadiusPx: 23,
      labelPosition: { x: 0.574, y: 0.222 },
    },
    callouts: [
      {
        role: "primary",
        anchor: { x: 0.672, y: 0.305 },
        elbow: { x: 0.602, y: 0.362 },
        end: { x: 0.572, y: 0.362 },
        align: "right",
      },
      {
        role: "synergist",
        anchor: { x: 0.782, y: 0.224 },
        elbow: { x: 0.832, y: 0.278 },
        end: { x: 0.858, y: 0.278 },
        align: "left",
      },
      {
        role: "tempo",
        anchor: { x: 0.74, y: 0.548 },
        elbow: { x: 0.796, y: 0.618 },
        end: { x: 0.822, y: 0.618 },
        align: "left",
      },
    ],
  },
};

export function clampAtlasProgress(progress: number): number {
  if (!Number.isFinite(progress)) return 0;
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;
  return progress;
}

export function clampAtlasFrameIndex(frameIndex: number): number {
  if (!Number.isFinite(frameIndex)) return 0;
  const rounded = Math.round(frameIndex);
  if (rounded <= 0) return 0;
  if (rounded >= ATLAS_FRAME_COUNT - 1) return ATLAS_FRAME_COUNT - 1;
  return rounded;
}

export function progressToFrameIndex(progress: number): number {
  const clamped = clampAtlasProgress(progress);
  return clampAtlasFrameIndex(clamped * (ATLAS_FRAME_COUNT - 1));
}

export function getAtlasFrameUrl(
  liftId: AtlasLiftId,
  frameIndex: number,
): string {
  const clamped = clampAtlasFrameIndex(frameIndex);
  const padded = String(clamped + 1).padStart(3, "0");
  return `/visuals/atlas/${liftId}/frame-${padded}.webp`;
}

export function clampAtlasDpr(dpr: number): number {
  if (!Number.isFinite(dpr) || dpr < ATLAS_MIN_DPR) return ATLAS_MIN_DPR;
  if (dpr > ATLAS_MAX_DPR) return ATLAS_MAX_DPR;
  return dpr;
}

export function dampAtlasProgress(
  current: number,
  target: number,
  alpha: number,
): number {
  const safeCurrent = clampAtlasProgress(current);
  const safeTarget = clampAtlasProgress(target);
  if (!Number.isFinite(alpha) || alpha <= 0) return safeCurrent;
  if (alpha >= 1) return safeTarget;
  return clampAtlasProgress(safeCurrent + (safeTarget - safeCurrent) * alpha);
}

/**
 * Computes exact right-anchored cover-fit rectangle matching CSS
 * `object-cover object-right` and SVG `preserveAspectRatio="xMaxYMid slice"`.
 */
export function computeAtlasCoverRect(
  stageWidth: number,
  stageHeight: number,
  sourceWidth = ATLAS_FRAME_WIDTH,
  sourceHeight = ATLAS_FRAME_HEIGHT,
): AtlasCoverRect {
  if (
    !Number.isFinite(stageWidth) ||
    !Number.isFinite(stageHeight) ||
    stageWidth <= 0 ||
    stageHeight <= 0 ||
    sourceWidth <= 0 ||
    sourceHeight <= 0
  ) {
    return { dx: 0, dy: 0, dw: 0, dh: 0 };
  }
  const scale = Math.max(stageWidth / sourceWidth, stageHeight / sourceHeight);
  const dw = sourceWidth * scale;
  const dh = sourceHeight * scale;
  const dx = stageWidth - dw;
  const dy = (stageHeight - dh) / 2;
  return { dx, dy, dw, dh };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPoint(
  a: NormalizedPoint,
  b: NormalizedPoint,
  t: number,
): NormalizedPoint {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
  };
}

function roundTo2(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function getBarPathControlPoint(
  profile: AtlasLiftProfile,
): NormalizedPoint {
  return {
    x:
      (profile.startPoint.x + profile.peakPoint.x) / 2 + profile.controlOffsetX,
    y: (profile.startPoint.y + profile.peakPoint.y) / 2,
  };
}

export function buildBarPathSvg(liftId: AtlasLiftId): string {
  const profile = ATLAS_LIFT_PROFILES[liftId];
  const control = getBarPathControlPoint(profile);
  const sx = (profile.startPoint.x * ATLAS_FRAME_WIDTH).toFixed(1);
  const sy = (profile.startPoint.y * ATLAS_FRAME_HEIGHT).toFixed(1);
  const cx = (control.x * ATLAS_FRAME_WIDTH).toFixed(1);
  const cy = (control.y * ATLAS_FRAME_HEIGHT).toFixed(1);
  const ex = (profile.peakPoint.x * ATLAS_FRAME_WIDTH).toFixed(1);
  const ey = (profile.peakPoint.y * ATLAS_FRAME_HEIGHT).toFixed(1);
  return `M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`;
}

export function evaluateLiftKinematics(
  liftId: AtlasLiftId,
  rawProgress: number,
): LiftKinematicsSnapshot {
  const profile = ATLAS_LIFT_PROFILES[liftId];
  const progress = clampAtlasProgress(rawProgress);

  // Smooth C1 cosine rep envelope: 0 at start/lockout, 1 at exact mid-rep peak (p = 0.5)
  const depthFactor = 0.5 * (1 - Math.cos(2 * Math.PI * progress));
  const control = getBarPathControlPoint(profile);
  const inv = 1 - depthFactor;

  const barX =
    inv * inv * profile.startPoint.x +
    2 * inv * depthFactor * control.x +
    depthFactor * depthFactor * profile.peakPoint.x;
  const barY =
    inv * inv * profile.startPoint.y +
    2 * inv * depthFactor * control.y +
    depthFactor * depthFactor * profile.peakPoint.y;

  const jointAngleDeg = Math.round(
    lerp(profile.startAngleDeg, profile.peakAngleDeg, depthFactor),
  );

  // Signed bar/body velocity in m/s: 0.00 at endpoints & mid-rep pause (p = 0.5)
  const wave = Math.sin(2 * Math.PI * progress);
  const magnitude = Math.abs(wave);
  let velocityMps = 0;

  if (Math.abs(progress - 0.5) > 1e-6 && progress > 0 && progress < 1) {
    if (progress < 0.5) {
      velocityMps = profile.concentricFirst
        ? roundTo2(magnitude * profile.concentricPeakMps)
        : roundTo2(-magnitude * Math.abs(profile.eccentricPeakMps));
    } else {
      velocityMps = profile.concentricFirst
        ? roundTo2(-magnitude * Math.abs(profile.eccentricPeakMps))
        : roundTo2(magnitude * profile.concentricPeakMps);
    }
  }

  let phase: AtlasRepPhase;
  if (Math.abs(progress - 0.5) <= 0.08) {
    phase = "depth";
  } else if (progress < 0.5) {
    phase = profile.concentricFirst ? "concentric" : "eccentric";
  } else {
    phase = profile.concentricFirst ? "eccentric" : "concentric";
  }

  return {
    liftId,
    progress,
    depthFactor,
    frameIndex: progressToFrameIndex(progress),
    barX: clampAtlasProgress(barX),
    barY: clampAtlasProgress(barY),
    barPathProgress: depthFactor,
    jointAngleDeg,
    velocityMps,
    phase,
    jointVertex: lerpPoint(
      profile.joint.vertexStart,
      profile.joint.vertexPeak,
      depthFactor,
    ),
    jointRayA: lerpPoint(
      profile.joint.rayAStart,
      profile.joint.rayAPeak,
      depthFactor,
    ),
    jointRayB: lerpPoint(
      profile.joint.rayBStart,
      profile.joint.rayBPeak,
      depthFactor,
    ),
  };
}

export function buildJointAngleArcPath(
  vertex: NormalizedPoint,
  rayA: NormalizedPoint,
  rayB: NormalizedPoint,
  radiusPx: number,
): string {
  const vx = vertex.x * ATLAS_FRAME_WIDTH;
  const vy = vertex.y * ATLAS_FRAME_HEIGHT;
  const ax = rayA.x * ATLAS_FRAME_WIDTH - vx;
  const ay = rayA.y * ATLAS_FRAME_HEIGHT - vy;
  const bx = rayB.x * ATLAS_FRAME_WIDTH - vx;
  const by = rayB.y * ATLAS_FRAME_HEIGHT - vy;

  const angleA = Math.atan2(ay, ax);
  const angleB = Math.atan2(by, bx);
  let delta = angleB - angleA;
  while (delta <= -Math.PI) delta += Math.PI * 2;
  while (delta > Math.PI) delta -= Math.PI * 2;

  const sweep = delta >= 0 ? 1 : 0;
  const startX = vx + Math.cos(angleA) * radiusPx;
  const startY = vy + Math.sin(angleA) * radiusPx;
  const endX = vx + Math.cos(angleB) * radiusPx;
  const endY = vy + Math.sin(angleB) * radiusPx;

  return `M ${startX.toFixed(1)} ${startY.toFixed(1)} A ${radiusPx.toFixed(1)} ${radiusPx.toFixed(1)} 0 0 ${sweep} ${endX.toFixed(1)} ${endY.toFixed(1)}`;
}

export function formatVelocityReadout(velocityMps: number): string {
  if (!Number.isFinite(velocityMps) || Math.abs(velocityMps) < 0.005) {
    return "0.00 m/s";
  }
  const sign = velocityMps < 0 ? "-" : "";
  return `${sign}${Math.abs(velocityMps).toFixed(2)} m/s`;
}

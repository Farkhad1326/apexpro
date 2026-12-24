import {
  ANATOMY_PLATE_ASPECT,
  classifyPixelToZoneWithWeight,
} from "@/features/home/sections/training-architecture/anatomy-zones";

export const DESKTOP_PARTICLE_BUDGET = 22000;
export const MOBILE_PARTICLE_BUDGET = 8000;
export const PARTICLE_STRIDE_FLOATS = 7;

export type AnatomyWebGLGate = Readonly<{
  prefersReducedMotion: boolean;
  hasWebGL: boolean;
  contextLost?: boolean;
}>;

export function shouldEnableAnatomyWebGL(gate: AnatomyWebGLGate): boolean {
  return !gate.prefersReducedMotion && gate.hasWebGL && !gate.contextLost;
}

export function clampAnatomyDpr(rawDpr: number): number {
  if (!Number.isFinite(rawDpr) || rawDpr <= 1) return 1;
  return Math.min(2, rawDpr);
}

export function computeFitScale(
  canvasWidth: number,
  canvasHeight: number,
  plateAspect = ANATOMY_PLATE_ASPECT,
): readonly [number, number] {
  if (
    !Number.isFinite(canvasWidth) ||
    !Number.isFinite(canvasHeight) ||
    canvasWidth <= 0 ||
    canvasHeight <= 0
  ) {
    return [1, 1];
  }
  const viewportAspect = canvasWidth / canvasHeight;
  if (viewportAspect >= plateAspect) {
    return [plateAspect / viewportAspect, 1];
  }
  return [1, viewportAspect / plateAspect];
}

export function dampValue(
  current: number,
  target: number,
  factor: number,
): number {
  const safeCurrent = Number.isFinite(current) ? current : 0;
  const safeTarget = Number.isFinite(target) ? target : safeCurrent;
  const clampedFactor = Number.isFinite(factor)
    ? Math.min(1, Math.max(0, factor))
    : 0;
  return safeCurrent + (safeTarget - safeCurrent) * clampedFactor;
}

export function resolveParticleBudget(viewportWidth: number): number {
  if (!Number.isFinite(viewportWidth) || viewportWidth < 768) {
    return MOBILE_PARTICLE_BUDGET;
  }
  return DESKTOP_PARTICLE_BUDGET;
}

/**
 * Pass 1 Vertex Shader: 3D perspective-tilted textured anatomy plate matching
 * Pass 2 particle projection identically so illuminated fibers and 3D micro-
 * particles stay locked with zero parallax slip.
 */
export const FIBER_VERTEX_SHADER_SOURCE = `
attribute vec2 aUv;

uniform vec2 uTilt;
uniform vec2 uFitScale;

varying vec2 vUv;

void main() {
  vUv = aUv;

  float px = (aUv.x - 0.5) * 2.0 * 0.75;
  float py = (0.5 - aUv.y) * 2.0;
  float pz = 0.0;

  float cy = cos(uTilt.x);
  float sy = sin(uTilt.x);
  float cx = cos(uTilt.y);
  float sx = sin(uTilt.y);

  // Rotate around Y (yaw), then X (pitch)
  float rx = px * cy + pz * sy;
  float rz1 = -px * sy + pz * cy;
  float ry = py * cx - rz1 * sx;
  float rz = py * sx + rz1 * cx;

  float persp = 2.85 / max(1.2, 2.85 - rz);
  vec2 ndc = vec2((rx / 0.75) * persp * uFitScale.x, ry * persp * uFitScale.y);

  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

/**
 * Pass 1 Fragment Shader: Striation-Preserving Fiber-Locked Illumination.
 * Evaluates tightly bounded smoothstep bilateral muscle masks + explicit
 * negative exclusion channels (sternum split, clavicle ceiling, deltoid groove,
 * arm-torso gap, center abs, groin triangle, knee floor). Preserves razor-sharp
 * charcoal-olive (#161D04) inter-fiber grooves while igniting bright tendon &
 * muscle striations in luminous #C8FF00 with a subtle warm-white ridge core.
 * Emits premultiplied alpha so pure obsidian void stays 100% transparent over
 * the Porsche wind-tunnel chamber while the athlete silhouette occludes cleanly.
 */
export const FIBER_FRAGMENT_SHADER_SOURCE = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D uTexture;
uniform float uTime;
uniform float uZoneLoad[5];
uniform float uHoveredZone;
uniform float uSelectedZone;
uniform vec2 uPointerUv;
uniform float uPointerActive;
uniform vec3 uBrandColor;
uniform vec3 uVoidColor;

varying vec2 vUv;

float zoneEllipse(vec2 uv, vec2 center, vec2 radii, float rot, float inner) {
  vec2 d = uv - center;
  float c = cos(rot);
  float s = sin(rot);
  vec2 r = vec2(d.x * c - d.y * s, d.x * s + d.y * c) / radii;
  float dist = length(r);
  return 1.0 - smoothstep(inner, 1.0, dist);
}

float evalDeltoidExclusion(vec2 uv) {
  float dl = zoneEllipse(uv, vec2(0.292, 0.256), vec2(0.058, 0.066), 0.24, 0.35);
  float dr = zoneEllipse(uv, vec2(0.708, 0.256), vec2(0.058, 0.066), -0.24, 0.35);
  return 1.0 - max(dl, dr);
}

float evalChest(vec2 uv, float absX, float deltoidCut) {
  float l = zoneEllipse(uv, vec2(0.416, 0.282), vec2(0.088, 0.062), -0.12, 0.46);
  float r = zoneEllipse(uv, vec2(0.584, 0.282), vec2(0.088, 0.062), 0.12, 0.46);
  float raw = max(l, r);
  float sternumSplit = smoothstep(0.004, 0.022, absX);
  float clavicleCut = smoothstep(0.214, 0.236, uv.y);
  float absFloorCut = 1.0 - smoothstep(0.324, 0.348, uv.y);
  return raw * sternumSplit * clavicleCut * absFloorCut * deltoidCut;
}

float evalArms(vec2 uv, float absX, float deltoidCut) {
  float bl = zoneEllipse(uv, vec2(0.264, 0.368), vec2(0.042, 0.074), -0.36, 0.44);
  float br = zoneEllipse(uv, vec2(0.736, 0.368), vec2(0.042, 0.074), 0.36, 0.44);
  float fl = zoneEllipse(uv, vec2(0.208, 0.494), vec2(0.038, 0.074), -0.34, 0.42) * 0.92;
  float fr = zoneEllipse(uv, vec2(0.792, 0.494), vec2(0.038, 0.074), 0.34, 0.42) * 0.92;
  float raw = max(max(bl, br), max(fl, fr));
  float armTorsoCut = smoothstep(0.178, 0.202, absX);
  float armTopCut = smoothstep(0.285, 0.312, uv.y);
  return raw * armTorsoCut * armTopCut * deltoidCut;
}

float evalUpperBack(vec2 uv, float absX, float deltoidCut, float chestMask, float armsMask) {
  float ll = zoneEllipse(uv, vec2(0.364, 0.378), vec2(0.036, 0.066), 0.30, 0.42);
  float lr = zoneEllipse(uv, vec2(0.636, 0.378), vec2(0.036, 0.066), -0.30, 0.42);
  float rawLats = max(ll, lr);
  float latInnerCut = smoothstep(0.088, 0.114, absX);
  float latOuterCut = 1.0 - smoothstep(0.162, 0.184, absX);
  float latChestCut = 1.0 - chestMask * 0.96;
  float latMask = rawLats * latInnerCut * latOuterCut * deltoidCut * (1.0 - armsMask) * latChestCut;

  float tl = zoneEllipse(uv, vec2(0.402, 0.176), vec2(0.056, 0.022), 0.43, 0.35) * 0.52;
  float tr = zoneEllipse(uv, vec2(0.598, 0.176), vec2(0.056, 0.022), -0.43, 0.35) * 0.52;
  float rawTraps = max(tl, tr);
  float trapNeckCut = smoothstep(0.048, 0.072, absX);
  float trapBottomCut = 1.0 - smoothstep(0.192, 0.208, uv.y);
  float trapMask = rawTraps * trapNeckCut * trapBottomCut * deltoidCut;

  return max(latMask, trapMask);
}

float evalCore(vec2 uv, float absX) {
  float raw = zoneEllipse(uv, vec2(0.500, 0.456), vec2(0.070, 0.114), 0.0, 0.52);
  float coreTopCut = smoothstep(0.338, 0.358, uv.y);
  float coreSideCut = 1.0 - smoothstep(0.068, 0.092, absX);
  float coreBottomCut = 1.0 - smoothstep(0.556, 0.582, uv.y);
  return raw * coreTopCut * coreSideCut * coreBottomCut;
}

float evalQuads(vec2 uv, float absX) {
  float ql = zoneEllipse(uv, vec2(0.396, 0.708), vec2(0.068, 0.136), 0.10, 0.48);
  float qr = zoneEllipse(uv, vec2(0.604, 0.708), vec2(0.068, 0.136), -0.10, 0.48);
  float ml = zoneEllipse(uv, vec2(0.436, 0.768), vec2(0.038, 0.064), 0.06, 0.45) * 0.94;
  float mr = zoneEllipse(uv, vec2(0.564, 0.768), vec2(0.038, 0.064), -0.06, 0.45) * 0.94;
  float raw = max(max(ql, qr), max(ml, mr));
  float innerThighCut = smoothstep(0.022, 0.044, absX);
  float groinCut = 1.0 - zoneEllipse(uv, vec2(0.500, 0.598), vec2(0.082, 0.068), 0.0, 0.32);
  float hipTopCut = smoothstep(0.562, 0.596, uv.y);
  float kneeFloorCut = 1.0 - smoothstep(0.808, 0.852, uv.y);
  return raw * innerThighCut * groinCut * hipTopCut * kneeFloorCut;
}

float zoneBoost(int idx) {
  float fIdx = float(idx);
  float hover = 1.0 - step(0.4, abs(uHoveredZone - fIdx));
  float selected = 1.0 - step(0.4, abs(uSelectedZone - fIdx));
  return hover * 0.26 + selected * 0.34;
}

void main() {
  float fiberLuma = texture2D(uTexture, vUv).r;

  // Tight neighborhood density used strictly for silhouette occlusion behind
  // interior muscle grooves (keeps open void & arm-torso gap transparent,
  // contributes ZERO green haze).
  vec2 d1 = vec2(0.006, 0.0045);
  vec2 d2 = vec2(0.012, 0.009);
  float densitySum =
    texture2D(uTexture, vUv + vec2(d1.x, 0.0)).r +
    texture2D(uTexture, vUv - vec2(d1.x, 0.0)).r +
    texture2D(uTexture, vUv + vec2(0.0, d1.y)).r +
    texture2D(uTexture, vUv - vec2(0.0, d1.y)).r +
    texture2D(uTexture, vUv + vec2(d2.x, d2.y)).r * 0.65 +
    texture2D(uTexture, vUv - vec2(d2.x, d2.y)).r * 0.65 +
    texture2D(uTexture, vUv + vec2(-d2.x, d2.y)).r * 0.65 +
    texture2D(uTexture, vUv + vec2(d2.x, -d2.y)).r * 0.65;
  float localDensity = max(fiberLuma, densitySum / 6.6);

  float edgeX = smoothstep(0.015, 0.10, vUv.x) * smoothstep(0.985, 0.90, vUv.x);
  float edgeY = smoothstep(0.01, 0.07, vUv.y) * smoothstep(0.99, 0.91, vUv.y);
  float edgeMask = edgeX * edgeY;

  float bodyMask = smoothstep(0.045, 0.175, localDensity) * edgeMask;
  float alpha = clamp(max(bodyMask * 0.96, smoothstep(0.04, 0.20, fiberLuma) * edgeMask), 0.0, 1.0);

  if (alpha < 0.004) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
    return;
  }

  // Strictly zero lime illumination on low-luminance void / deep black crevices
  if (fiberLuma < 0.06) {
    gl_FragColor = vec4(uVoidColor * alpha, alpha);
    return;
  }

  float absX = abs(vUv.x - 0.5);
  float deltoidCut = evalDeltoidExclusion(vUv);

  float wChest = evalChest(vUv, absX, deltoidCut);
  float wArms = evalArms(vUv, absX, deltoidCut);
  float wBack = evalUpperBack(vUv, absX, deltoidCut, wChest, wArms);
  float wCore = evalCore(vUv, absX);
  float wQuads = evalQuads(vUv, absX);

  float hasSelection = step(-0.5, uSelectedZone);
  float dimOther = mix(1.0, 0.72, hasSelection);

  float aChest = wChest * clamp(uZoneLoad[0] * dimOther + zoneBoost(0), 0.0, 1.25);
  float aBack = wBack * clamp(uZoneLoad[1] * dimOther + zoneBoost(1), 0.0, 1.25);
  float aArms = wArms * clamp(uZoneLoad[2] * dimOther + zoneBoost(2), 0.0, 1.25);
  float aCore = wCore * clamp(uZoneLoad[3] * dimOther + zoneBoost(3), 0.0, 1.25);
  float aQuads = wQuads * clamp(uZoneLoad[4] * dimOther + zoneBoost(4), 0.0, 1.25);

  float activeEnergy = max(max(aChest, aBack), max(max(aArms, aCore), aQuads));
  float activeTint = clamp(smoothstep(0.08, 0.88, activeEnergy), 0.0, 1.0);

  // Subtle breathing shimmer locked strictly inside illuminated muscle fibers
  float pulse = 1.0 + 0.045 * sin(uTime * 1.6 + vUv.y * 8.0) * activeTint;

  // Non-linear striation contrast: deep charcoal-olive (#161D04) grooves + crisp luminous #C8FF00 ridges
  float fiberGate = smoothstep(0.06, 0.13, fiberLuma);
  float striation = pow(clamp(fiberLuma, 0.0, 1.0), 1.35);
  float ridgeCore = pow(striation, 2.7);

  vec3 titanium = vec3(0.875, 0.895, 0.915) * (pow(fiberLuma, 1.04) * 0.93);
  vec3 grooveOlive = vec3(0.086, 0.114, 0.016);
  vec3 warmSpecular = vec3(0.96, 1.0, 0.74);

  vec3 ignitedFiber =
    grooveOlive * (1.0 - striation) * 0.78 +
    uBrandColor * (striation * 1.26 * pulse) +
    warmSpecular * (ridgeCore * 0.30);

  vec3 fiberColor = mix(titanium, ignitedFiber, activeTint * 0.94);

  // Gentle cursor proximity illumination along real anatomical fibers
  float pointerDist = length((vUv - uPointerUv) * vec2(0.75, 1.0));
  float pointerGlow = exp(-pointerDist * pointerDist * 58.0) * uPointerActive * 0.18;
  vec3 pointerLift = mix(vec3(0.92, 0.94, 0.96), uBrandColor, activeTint) * (striation * pointerGlow);

  vec3 composed = uVoidColor + (fiberColor + pointerLift) * (fiberGate * edgeMask);
  gl_FragColor = vec4(composed * alpha, alpha);
}
`;

/**
 * Pass 2 Vertex Shader: Calibrated 3D WebGL Micro-Particles (gl.POINTS).
 * Multiplies zone load by exact precomputed `aZoneWeight` (from the tightened
 * bilateral + exclusion masks) so zero stray bright-green dots appear on
 * inactive arms, forearms, neck, deltoids, or abs. Point size stays razor-fine
 * (1.0px-2.1px logical scaled by DPR).
 */
export const PARTICLE_VERTEX_SHADER_SOURCE = `
attribute vec2 aPos;
attribute float aLuminance;
attribute float aZoneId;
attribute float aPhase;
attribute float aDepth;
attribute float aZoneWeight;

uniform float uTime;
uniform float uDpr;
uniform vec2 uTilt;
uniform vec2 uFitScale;
uniform float uZoneLoad[5];
uniform float uHoveredZone;
uniform float uSelectedZone;
uniform vec2 uPointerUv;
uniform float uPointerActive;

varying float vActivation;
varying float vLuminance;
varying float vEdgeMask;

float lookupZoneLoad(float zoneId) {
  if (zoneId < -0.5) return 0.0;
  if (zoneId < 0.5) return uZoneLoad[0];
  if (zoneId < 1.5) return uZoneLoad[1];
  if (zoneId < 2.5) return uZoneLoad[2];
  if (zoneId < 3.5) return uZoneLoad[3];
  return uZoneLoad[4];
}

void main() {
  float baseLoad = lookupZoneLoad(aZoneId);
  float isHovered = step(-0.5, aZoneId) * (1.0 - step(0.4, abs(uHoveredZone - aZoneId)));
  float isSelected = step(-0.5, aZoneId) * (1.0 - step(0.4, abs(uSelectedZone - aZoneId)));
  float hasSelection = step(-0.5, uSelectedZone);
  float dimFactor = mix(1.0, 0.72, hasSelection * (1.0 - isSelected));

  float rawActivation = clamp(baseLoad * dimFactor + isHovered * 0.28 + isSelected * 0.36, 0.0, 1.15);
  float activation = clamp(rawActivation * aZoneWeight, 0.0, 1.0);

  // Subtle organic fiber-flow breathing micro-displacement
  float breathWave = sin(uTime * 1.45 + aPhase + aPos.y * 5.2);
  float microDrift = (0.0009 + activation * 0.0017) * breathWave;

  // Magnetic radial cursor ripple around hovered anatomical region
  vec2 deltaPointer = aPos - uPointerUv;
  vec2 scaledDelta = vec2(deltaPointer.x * 0.75, deltaPointer.y);
  float distPointer = length(scaledDelta);
  float rippleEnv = exp(-distPointer * distPointer * 72.0) * uPointerActive;
  vec2 rippleDir = distPointer > 0.0005 ? (deltaPointer / distPointer) : vec2(0.0, 0.0);
  vec2 rippleOffset = rippleDir * (rippleEnv * 0.0095);

  vec2 uv = aPos + vec2(microDrift * 0.8, microDrift * 0.5) + rippleOffset;

  float px = (uv.x - 0.5) * 2.0 * 0.75;
  float py = (0.5 - uv.y) * 2.0;
  // True 3D anatomical surface curvature relief + subtle ripple Z lift
  float pz = aDepth * 0.145 + activation * 0.028 + rippleEnv * 0.048;

  float cy = cos(uTilt.x);
  float sy = sin(uTilt.x);
  float cx = cos(uTilt.y);
  float sx = sin(uTilt.y);

  float rx = px * cy + pz * sy;
  float rz1 = -px * sy + pz * cy;
  float ry = py * cx - rz1 * sx;
  float rz = py * sx + rz1 * cx;

  float persp = 2.85 / max(1.2, 2.85 - rz);
  vec2 ndc = vec2((rx / 0.75) * persp * uFitScale.x, ry * persp * uFitScale.y);

  gl_Position = vec4(ndc, 0.0, 1.0);

  // Fine calibrated micro-spark sizing: strictly 1.0px-2.1px logical scaled by DPR
  float logicalSize = clamp(1.0 + aLuminance * 0.72 + activation * 0.24 + rippleEnv * 0.14, 1.0, 2.1);
  gl_PointSize = logicalSize * uDpr;

  vActivation = activation;
  vLuminance = aLuminance;
  vEdgeMask = smoothstep(0.02, 0.10, aPos.x)
    * smoothstep(0.98, 0.90, aPos.x)
    * smoothstep(0.02, 0.08, aPos.y)
    * smoothstep(0.98, 0.91, aPos.y);
}
`;

/**
 * Pass 2 Fragment Shader: Delicate high-precision micro-spark point sprites
 * (alpha ~0.28-0.52 modulated by fiber luminance, premultiplied output)
 * enhancing razor-sharp striations without creating hazy blobs.
 */
export const PARTICLE_FRAGMENT_SHADER_SOURCE = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec3 uBrandColor;

varying float vActivation;
varying float vLuminance;
varying float vEdgeMask;

void main() {
  vec2 centered = gl_PointCoord - vec2(0.5);
  float dist = length(centered);
  if (dist > 0.5) discard;

  float softCore = smoothstep(0.5, 0.12, dist);
  float pinpoint = pow(max(0.0, 1.0 - dist * 2.0), 2.4);
  float shape = clamp(softCore * 0.52 + pinpoint * 0.56, 0.0, 1.0);

  float activeMix = smoothstep(0.08, 0.88, vActivation);
  vec3 titanium = vec3(0.918, 0.925, 0.910);
  vec3 ridgeSpark = mix(uBrandColor, vec3(0.96, 1.0, 0.76), pow(vLuminance, 2.4) * 0.28);
  vec3 tint = mix(titanium, ridgeSpark, activeMix);

  // Calibrated restrained alpha (~0.28-0.52 modulated by aLuminance)
  float baseAlpha = 0.28 + vLuminance * 0.24;
  float alpha = clamp(shape * baseAlpha * vEdgeMask, 0.0, 0.52);
  gl_FragColor = vec4(tint * alpha, alpha);
}
`;

/**
 * Deterministic importance-sampler extracting bright anatomical fiber pixels
 * from the monochrome plate into an interleaved Float32Array VBO:
 * [nx, ny, luminance, zoneId, phase, depth, zoneWeight] per particle.
 */
export function sampleAnatomyParticles(
  rgbaPixels: Uint8ClampedArray,
  width: number,
  height: number,
  targetCount: number,
): Readonly<{ data: Float32Array; count: number }> {
  if (width <= 0 || height <= 0 || targetCount <= 0) {
    return { data: new Float32Array(0), count: 0 };
  }

  // Collect candidate bright fiber pixels on a clean stride for fast mount init
  const stride = width >= 420 ? 2 : 1;
  const candidateX: number[] = [];
  const candidateY: number[] = [];
  const candidateLum: number[] = [];

  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const lum = (rgbaPixels[(y * width + x) * 4] ?? 0) / 255;
      if (lum > 0.1) {
        candidateX.push(x);
        candidateY.push(y);
        candidateLum.push(lum);
      }
    }
  }

  const totalCandidates = candidateX.length;
  if (totalCandidates === 0) {
    return { data: new Float32Array(0), count: 0 };
  }

  const count = Math.min(targetCount, totalCandidates * 3);
  const out = new Float32Array(count * PARTICLE_STRIDE_FLOATS);

  // Fast deterministic PRNG (Mulberry32) so particle distribution stays consistent
  let seed = 0x5a7f3c91;
  const nextRand = (): number => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  let written = 0;
  let attempts = 0;
  const maxAttempts = count * 8;

  while (written < count && attempts < maxAttempts) {
    attempts += 1;
    const pick = Math.floor(nextRand() * totalCandidates);
    const lum = candidateLum[pick] ?? 0;

    // Luminance-weighted acceptance concentrates micro-sparks strictly on muscle crests
    if (nextRand() > Math.pow(lum, 0.85)) continue;

    const jitterX = (nextRand() - 0.5) * stride;
    const jitterY = (nextRand() - 0.5) * stride;
    const nx = Math.min(
      0.995,
      Math.max(0.005, ((candidateX[pick] ?? 0) + jitterX) / width),
    );
    const ny = Math.min(
      0.995,
      Math.max(0.005, ((candidateY[pick] ?? 0) + jitterY) / height),
    );

    const classified = classifyPixelToZoneWithWeight(nx, ny);
    const phase = nextRand() * Math.PI * 2;

    // Anatomical cylindrical depth curve + luminance crest height
    const torsoCurve = Math.max(0, 1 - Math.pow((nx - 0.5) / 0.34, 2));
    const depth = Math.min(1, torsoCurve * 0.58 + lum * 0.42);

    const base = written * PARTICLE_STRIDE_FLOATS;
    out[base] = nx;
    out[base + 1] = ny;
    out[base + 2] = lum;
    out[base + 3] = classified.zoneId;
    out[base + 4] = phase;
    out[base + 5] = depth;
    out[base + 6] = classified.weight;
    written += 1;
  }

  return {
    data:
      written === count
        ? out
        : out.subarray(0, written * PARTICLE_STRIDE_FLOATS),
    count: written,
  };
}

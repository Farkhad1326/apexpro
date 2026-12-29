export type PricingWebGLGate = Readonly<{
  prefersReducedMotion: boolean;
  hasWebGL: boolean;
  contextLost?: boolean;
}>;

/**
 * Allows WebGL rendering whenever a context exists and has not been lost.
 * Note: Under `prefers-reduced-motion: reduce`, the canvas draws ONE crisp
 * static snapshot frame per state change (zero continuous `rAF` loop).
 */
export function shouldAnimatePricingWebGL(gate: PricingWebGLGate): boolean {
  return !gate.prefersReducedMotion && gate.hasWebGL && !gate.contextLost;
}

export function clampPricingDpr(rawDpr: number): number {
  if (!Number.isFinite(rawDpr) || rawDpr <= 1) return 1;
  return Math.min(2, rawDpr);
}

export function dampPricingScalar(
  current: number,
  target: number,
  lambda: number,
  dtSec: number,
): number {
  const safeCurrent = Number.isFinite(current) ? current : 0;
  const safeTarget = Number.isFinite(target) ? target : safeCurrent;
  const safeLambda = Number.isFinite(lambda) && lambda > 0 ? lambda : 0;
  const safeDt = Number.isFinite(dtSec) ? Math.min(0.1, Math.max(0, dtSec)) : 0;
  const alpha = 1 - Math.exp(-safeLambda * safeDt);
  return safeCurrent + (safeTarget - safeCurrent) * alpha;
}

/**
 * Dual-Buffer GPU Particle Morph Vertex Shader (GLSL ES 1.00):
 * - Smooth cubic/spring vertex interpolation between `aFromPos` and `aToPos`.
 * - 3D curl-noise vortex swirl (`sin(uMorph * PI)`) lifting particles organically
 *   through space during morph transitions before crystallizing crisply.
 * - Left-to-right `#C8FF00` phase-lock shockwave on `Monthly <-> Annual` toggle.
 * - Cursor magnetic gravity deflection + damped 3D optical parallax tilt + slow
 *   Y-axis inspection rotation in active module sculpture mode.
 * - Aspect-aware projection locking the 5 resting peaks 1:1 beneath the 5-column
 *   command rail while preserving true isotropic 1:1 proportions on all 5 3D
 *   sculptures across both desktop (`1380x480`) and mobile (`375px`).
 * - Optical depth-of-field bokeh sizing modulated by distance from focal plane.
 */
export const PRICING_PARTICLE_VERTEX_SHADER_SOURCE = `
attribute vec3 aFromPos;
attribute float aFromAccent;
attribute vec3 aToPos;
attribute float aToAccent;
attribute vec3 aMeta;

uniform float uTime;
uniform float uDpr;
uniform float uAspect;
uniform float uMorph;
uniform float uSwirlStrength;
uniform float uSculptureMix;
uniform float uLockState;
uniform float uShockwave;
uniform float uShockwaveActive;
uniform vec2 uTilt;
uniform vec2 uPointerNdc;
uniform float uPointerActive;
uniform float uAutoYaw;
uniform float uMotionEnabled;

varying float vAccent;
varying float vAlpha;
varying float vBlur;
varying float vLockState;
varying float vShockBoost;

vec3 computeCurlOffset(vec3 p, float seed, float t) {
  float a = seed * 6.2831853 + t * 1.45;
  float nx = sin(p.y * 3.1 + a) * cos(p.z * 2.7 - a * 0.7);
  float ny = sin(p.z * 3.3 - a * 0.9) * cos(p.x * 2.5 + a);
  float nz = sin(p.x * 2.9 + a * 0.8) * cos(p.y * 3.0 - a * 0.6);
  // Tangential orbital swirl component around Y axis for weighty Leica cohesion
  vec3 tangent = vec3(-p.z, 0.24 * sin(seed * 12.56 + p.x * 2.2), p.x);
  return vec3(nx, ny, nz) * 0.26 + tangent * 0.22;
}

void main() {
  float seed = aMeta.x;
  float sizeBias = aMeta.y;

  // Smoothly interpolate position & structural accent weight directly on GPU
  vec3 pos = mix(aFromPos, aToPos, uMorph);
  float accent = mix(aFromAccent, aToAccent, uMorph);

  // Subtle per-particle stagger inside the vortex transition envelope
  float localMorph = clamp((uMorph - seed * 0.14) / 0.86, 0.0, 1.0);
  float vortexEnv = sin(localMorph * 3.14159265) * uSwirlStrength * uMotionEnabled;
  pos += computeCurlOffset(pos, seed, uTime) * vortexEnv;

  // Calm living micro-breathing strictly damped by motion flag
  float breathPhase = uTime * (0.85 + seed * 0.45) + seed * 6.2831853;
  float restingBreath = (1.0 - uSculptureMix) * 0.010 * sin(breathPhase + pos.x * 1.9);
  float lockedDrift = (1.0 - uLockState) * uSculptureMix * 0.016 * sin(breathPhase * 0.7);
  pos.y += (restingBreath + lockedDrift) * uMotionEnabled;

  // Monthly <-> Annual left-to-right #C8FF00 phase-lock shockwave across resting field
  float shockBoost = 0.0;
  if (uShockwaveActive > 0.005) {
    float waveFrontX = -2.35 + uShockwave * 4.70;
    float distWave = abs(pos.x - waveFrontX);
    float band = exp(-(distWave * distWave) / 0.065) * uShockwaveActive * (1.0 - uSculptureMix);
    pos.y += band * 0.11 * uMotionEnabled;
    shockBoost = band;
  }

  // Separate orientation for resting topography vs centered rotating 3D sculpture
  float yaw = uAutoYaw * uSculptureMix + uTilt.x;
  float pitch = mix(0.32, 0.13, uSculptureMix) + uTilt.y;

  // Apply isotropic sculpture scale vs wide 5-column horizon mapping before rotation
  float focal = 3.25;
  float camDist = 3.92;
  float aspectFit = min(1.0, uAspect / 1.56);
  float topoXStretch = (uAspect * 0.495) / (focal / camDist);
  float xScale = mix(topoXStretch, aspectFit, uSculptureMix);
  float yzScale = mix(1.0, aspectFit, uSculptureMix);

  // Rotate sculpture cleanly in its true isotropic local space first
  float cy = cos(yaw);
  float sy = sin(yaw);
  float cx = cos(pitch);
  float sx = sin(pitch);

  float rx1 = pos.x * cy + pos.z * sy;
  float rz1 = -pos.x * sy + pos.z * cy;
  float ry2 = pos.y * cx - rz1 * sx;
  float rz2 = pos.y * sx + rz1 * cx;

  // Apply horizontal alignment scale after gentle pitch/yaw
  vec3 worldPos = vec3(rx1 * xScale, ry2 * yzScale, rz2 * yzScale);

  // Perspective camera projection
  float denom = max(1.35, camDist - worldPos.z);
  float persp = focal / denom;
  vec2 ndc = vec2((worldPos.x * persp) / max(0.4, uAspect), worldPos.y * persp);

  // Cursor magnetic gravity deflection in screen-aspect metric space
  if (uPointerActive > 0.005 && uMotionEnabled > 0.5) {
    vec2 delta = vec2((ndc.x - uPointerNdc.x) * uAspect, ndc.y - uPointerNdc.y);
    float dist2 = dot(delta, delta);
    float magEnv = exp(-dist2 * 5.8) * uPointerActive;
    float dist = max(0.025, sqrt(dist2));
    vec2 pushDir = delta / dist;
    float deflectAmt = mix(0.052, 0.044, uSculptureMix) * magEnv;
    ndc.x += (pushDir.x * deflectAmt) / max(0.4, uAspect);
    ndc.y += pushDir.y * deflectAmt;
    shockBoost = max(shockBoost, magEnv * 0.24 * uLockState);
  }

  gl_Position = vec4(ndc, 0.0, 1.0);

  // Optical depth-of-field bokeh (razor sharp at z ~= 0, soft circular bokeh at extremes)
  float focalPlaneDist = abs(worldPos.z - 0.08);
  float dofBlur = clamp(focalPlaneDist * 0.72, 0.0, 1.0);

  // Seamless borderless vignette fade into #090A0C (zero visible rectangle edges)
  float edgeX = 1.0 - smoothstep(0.84, 1.01, abs(ndc.x));
  float edgeY = 1.0 - smoothstep(0.80, 1.00, abs(ndc.y));
  float edgeFade = edgeX * edgeY;

  // Depth fog + accent brightness + locked vs unlocked optical grading
  float depthFade = clamp(1.0 - max(0.0, -worldPos.z - 0.15) * 0.42, 0.28, 1.0);
  float unlockedAlpha = (0.20 + accent * 0.74) * depthFade;
  float lockedAlpha = (0.14 + accent * 0.28) * depthFade;
  float gradedAlpha = mix(lockedAlpha, unlockedAlpha, mix(1.0, uLockState, uSculptureMix));

  // Elevate visibility slightly mid-vortex so the morph cloud reads richly in motion
  gradedAlpha = clamp(gradedAlpha + vortexEnv * 0.18 + shockBoost * 0.32, 0.0, 0.96);

  vAccent = clamp(accent + shockBoost * 0.55, 0.0, 1.0);
  vAlpha = gradedAlpha * edgeFade;
  vBlur = dofBlur;
  vLockState = mix(1.0, uLockState, uSculptureMix);
  vShockBoost = shockBoost;

  // Calibrated optical point sizing (pinpoint sharp on focal plane, bokeh wider off-plane)
  float baseSize = mix(1.25, 1.55, accent) * sizeBias;
  float bokehExpand = dofBlur * 1.45;
  float shockExpand = shockBoost * 0.65;
  float logicalSize = clamp(baseSize + bokehExpand + shockExpand, 1.1, 3.6);
  gl_PointSize = vAlpha > 0.008 ? logicalSize * uDpr : 0.0;
}
`;

/**
 * Optical Depth-of-Field Bokeh Fragment Shader (GLSL ES 1.00):
 * - Mandatory `#ifdef GL_FRAGMENT_PRECISION_HIGH` guard for mobile/desktop GPUs.
 * - Renders crisp Leica pinpoint optical cores near the focal plane and soft
 *   circular optical bokeh disks at depth extremes.
 * - Enforces restrained `#C8FF00` kinetic edge energy on unlocked structures and
 *   strictly zero `#C8FF00` false activation on locked graphite ghost previews.
 */
export const PRICING_PARTICLE_FRAGMENT_SHADER_SOURCE = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec3 uBrandColor;

varying float vAccent;
varying float vAlpha;
varying float vBlur;
varying float vLockState;
varying float vShockBoost;

void main() {
  if (vAlpha <= 0.008) discard;

  vec2 centered = gl_PointCoord - vec2(0.5);
  float dist = length(centered);
  if (dist > 0.5) discard;

  // Sharp optical pinpoint near focus, soft Leica circular bokeh off-plane
  float crispCore = pow(max(0.0, 1.0 - dist * 2.0), 2.35);
  float softBokeh = smoothstep(0.5, 0.08, dist);
  float spriteShape = mix(crispCore * 0.62 + softBokeh * 0.44, softBokeh * 0.72, vBlur * 0.75);

  // Calibrated titanium -> #C8FF00 kinetic palette for unlocked geometry
  vec3 dormantGraphite = vec3(0.32, 0.35, 0.41);
  vec3 coldTitanium = vec3(0.84, 0.87, 0.91);
  vec3 kineticLime = mix(uBrandColor, vec3(0.95, 1.0, 0.76), crispCore * 0.24);

  float titaniumMix = smoothstep(0.08, 0.42, vAccent);
  float limeMix = smoothstep(0.58, 0.92, vAccent);

  vec3 unlockedRgb = mix(dormantGraphite, coldTitanium, titaniumMix);
  unlockedRgb = mix(unlockedRgb, kineticLime, limeMix);

  // Baseline tier (0.55) stays cool silver-titanium; locked (0.0) stays ghosted matte graphite
  vec3 baselineRgb = mix(dormantGraphite, coldTitanium, smoothstep(0.08, 0.62, vAccent));
  vec3 lockedRgb = mix(vec3(0.27, 0.30, 0.36), vec3(0.46, 0.50, 0.57), vAccent);

  vec3 finalRgb;
  if (vLockState < 0.35) {
    finalRgb = lockedRgb;
  } else if (vLockState < 0.80) {
    float t = clamp((vLockState - 0.35) / 0.45, 0.0, 1.0);
    finalRgb = mix(lockedRgb, baselineRgb, t);
  } else {
    float t = clamp((vLockState - 0.80) / 0.20, 0.0, 1.0);
    finalRgb = mix(baselineRgb, unlockedRgb, t);
  }

  // Crisp shockwave highlight in resting topography mode
  finalRgb = mix(finalRgb, kineticLime, clamp(vShockBoost * 0.95 * vLockState, 0.0, 0.95));

  // Bokeh particles gently reduce alpha as they expand so background stays airy & unmuddy
  float bokehAttenuation = mix(1.0, 0.58, vBlur);
  float alpha = clamp(spriteShape * vAlpha * bokehAttenuation, 0.0, 0.92);

  // Premultiplied alpha output for clean seamless blending over #090A0C obsidian void
  gl_FragColor = vec4(finalRgb * alpha, alpha);
}
`;

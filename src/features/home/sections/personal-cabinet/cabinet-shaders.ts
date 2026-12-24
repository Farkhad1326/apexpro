export type CabinetWebGLGate = Readonly<{
  prefersReducedMotion: boolean;
  hasWebGL: boolean;
  contextLost?: boolean;
}>;

export function shouldEnableCabinetWebGL(gate: CabinetWebGLGate): boolean {
  return !gate.prefersReducedMotion && gate.hasWebGL && !gate.contextLost;
}

export function clampCabinetDpr(rawDpr: number): number {
  if (!Number.isFinite(rawDpr) || rawDpr <= 1) return 1;
  return Math.min(2, rawDpr);
}

export function dampCabinetScalar(
  current: number,
  target: number,
  lambda: number,
  dtSec: number,
): number {
  const safeCurrent = Number.isFinite(current) ? current : 0;
  const safeTarget = Number.isFinite(target) ? target : safeCurrent;
  const safeDt = Number.isFinite(dtSec) ? Math.min(0.1, Math.max(0, dtSec)) : 0;
  const safeLambda = Number.isFinite(lambda) ? Math.max(0, lambda) : 0;
  const factor = 1 - Math.exp(-safeLambda * safeDt);
  return safeCurrent + (safeTarget - safeCurrent) * factor;
}

/**
 * Full-screen clip-space quad vertex shader emitting top-left-origin stage UVs
 * (`vStageUv = (0,0)` at top-left, `(1,1)` at bottom-right) so WebGL optical
 * math stays 1:1 aligned with DOM pointer coordinates and the SVG HUD layer.
 */
export const CABINET_VERTEX_SHADER_SOURCE = `
attribute vec2 aPos;
varying vec2 vStageUv;

void main() {
  vStageUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Unified 3-Mode Native WebGL2/WebGL1 Fragment Shader (GLSL ES 1.00):
 *  - Mode 01 (uModeWeights.x): Living Nutrition Optical Scanner
 *    * Forged-carbon obsidian monochrome outside the circular Leica lens
 *    * Barrel glass refraction (1.07x magnification) + moody dark-studio color
 *      reveal + restrained ~16% Sobel luminance edge shimmer in #C8FF00 +
 *      1.5px luminous optical rim & catchlight inside the circular lens
 *    * Always-alive pointer-perturbed 2D curl-noise procedural steam above the
 *      warm ceramic bowl, modulated by active training load tier
 *    * Seamless 4-edge obsidian vignette feathering (zero visible rectangle seam)
 *  - Mode 02 (uModeWeights.y): PR & Session Vault (pure procedural GLSL)
 *    * Receding 3D kinetic force topography waves responding to pointer parallax
 *    * Luminous #C8FF00 8-week progressive-overload curve + magnetic cursor beam
 *  - Mode 03 (uModeWeights.z): Coach & Student · Next Phase (pure procedural GLSL)
 *    * Dual-node Porsche-grade concentric obsidian/titanium rings + dipole
 *      magnetic flux lines + gravitation & #C8FF00 magnetic lock coupling beam
 */
export const CABINET_FRAGMENT_SHADER_SOURCE = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D uNutritionTex;
uniform vec2 uResolution;
uniform float uTime;
uniform vec3 uModeWeights;
uniform vec2 uLensPos;
uniform float uLensRadius;
uniform vec2 uPointerPos;
uniform vec2 uPointerVel;
uniform float uLoadIntensity;
uniform vec2 uCoverScale;
uniform vec2 uCoverOffset;
uniform vec2 uBowlStagePos;
uniform float uPrCursorX;
uniform float uMagneticLock;
uniform float uCompact;
uniform vec3 uBrandColor;
uniform vec3 uVoidColor;

varying vec2 vStageUv;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.52;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    sum += amp * valueNoise(p);
    p = rot * p * 2.04 + vec2(13.7, 7.3);
    amp *= 0.5;
  }
  return sum;
}

vec2 curlField(vec2 p) {
  float eps = 0.06;
  float n1 = valueNoise(p + vec2(0.0, eps));
  float n2 = valueNoise(p - vec2(0.0, eps));
  float n3 = valueNoise(p + vec2(eps, 0.0));
  float n4 = valueNoise(p - vec2(eps, 0.0));
  return vec2((n1 - n2) / (2.0 * eps), -(n3 - n4) / (2.0 * eps));
}

float sampleLuma(vec2 uv) {
  vec2 clamped = clamp(uv, vec2(0.0), vec2(1.0));
  vec3 c = texture2D(uNutritionTex, clamped).rgb;
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

vec3 samplePlateSafe(vec2 imgUv) {
  float leftFade = smoothstep(-0.04, 0.05, imgUv.x);
  float rightFade = smoothstep(1.02, 0.96, imgUv.x);
  float topFade = smoothstep(-0.02, 0.04, imgUv.y);
  float bottomFade = smoothstep(1.02, 0.96, imgUv.y);
  float bounds = leftFade * rightFade * topFade * bottomFade;
  vec3 tex = texture2D(uNutritionTex, clamp(imgUv, vec2(0.0), vec2(1.0))).rgb;
  return mix(uVoidColor, tex, bounds);
}

vec3 renderNutritionMode(vec2 stageUv, float aspect) {
  vec2 imgUv = stageUv * uCoverScale + uCoverOffset;
  vec2 delta = (stageUv - uLensPos) * vec2(aspect, 1.0);
  float dist = length(delta);
  float px = 1.0 / max(uResolution.y, 1.0);
  float lensR = max(0.06, uLensRadius);

  // Forged-carbon monochrome outside the Leica optical aperture
  vec3 baseRaw = samplePlateSafe(imgUv);
  float baseLuma = dot(baseRaw, vec3(0.2126, 0.7152, 0.0722));
  float velvetLuma = pow(max(baseLuma, 0.0001), 1.06) * 0.90;
  vec3 monochrome = mix(
    uVoidColor,
    vec3(velvetLuma) * vec3(0.94, 0.97, 1.03),
    smoothstep(0.008, 0.045, baseLuma)
  );

  // Inside circular Leica optical lens: barrel refraction + 1.07x magnification
  float insideMask = 1.0 - smoothstep(lensR - px * 2.2, lensR + px * 1.4, dist);
  vec3 color = monochrome;

  if (insideMask > 0.001) {
    float rn = clamp(dist / lensR, 0.0, 1.0);
    float barrelMag = mix(0.934, 1.0, rn * rn);
    vec2 refractedStageUv = uLensPos + (stageUv - uLensPos) * barrelMag;
    vec2 refractedImgUv = refractedStageUv * uCoverScale + uCoverOffset;

    // Subtle optical glass chromatic dispersion only near the outer lens bevel
    vec2 radialDir = dist > 0.0001 ? normalize(delta) / vec2(aspect, 1.0) : vec2(0.0);
    float chroma = 0.0013 * rn * rn * rn;
    float rCh = samplePlateSafe(refractedImgUv + radialDir * chroma).r;
    float gCh = samplePlateSafe(refractedImgUv).g;
    float bCh = samplePlateSafe(refractedImgUv - radialDir * chroma).b;
    vec3 naturalColor = vec3(rCh, gCh, bCh);

    // Rich dark-studio micro-contrast lift inside optical glass
    float natLuma = dot(naturalColor, vec3(0.2126, 0.7152, 0.0722));
    naturalColor = mix(vec3(natLuma), naturalColor, 1.14);
    naturalColor = pow(max(naturalColor, vec3(0.0001)), vec3(0.96)) * 1.04;

    // 3x3 Sobel luminance contour shimmer in #C8FF00 (~16% restrained blend)
    vec2 stepUv = vec2(1.4 / 1600.0, 1.4 / 900.0);
    float tl = sampleLuma(refractedImgUv + vec2(-stepUv.x, -stepUv.y));
    float tc = sampleLuma(refractedImgUv + vec2(0.0, -stepUv.y));
    float tr = sampleLuma(refractedImgUv + vec2(stepUv.x, -stepUv.y));
    float ml = sampleLuma(refractedImgUv + vec2(-stepUv.x, 0.0));
    float mr = sampleLuma(refractedImgUv + vec2(stepUv.x, 0.0));
    float bl = sampleLuma(refractedImgUv + vec2(-stepUv.x, stepUv.y));
    float bc = sampleLuma(refractedImgUv + vec2(0.0, stepUv.y));
    float br = sampleLuma(refractedImgUv + vec2(stepUv.x, stepUv.y));

    float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
    float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
    float sobel = smoothstep(0.11, 0.34, length(vec2(gx, gy)));
    float validSubject = smoothstep(0.05, 0.14, natLuma);
    vec3 scanned = mix(naturalColor, uBrandColor, sobel * validSubject * 0.16);

    // Subtle spherical optical interior highlight
    float glassDome = (1.0 - rn * rn) * 0.032;
    scanned += vec3(0.92, 0.96, 1.0) * glassDome;

    color = mix(monochrome, scanned, insideMask);
  }

  // Always-alive pointer-perturbed 2D curl-noise procedural steam above the bowl
  vec2 bowlDelta = (stageUv - uBowlStagePos) * vec2(aspect, 1.0);
  // Rise upward (negative stage Y) from the hot center of the seared steak bowl
  float riseY = -bowlDelta.y;
  float plumeVert =
    smoothstep(-0.11, 0.04, riseY) *
    (1.0 - smoothstep(0.12, 0.44, riseY));
  float plumeWidth = mix(0.16, 0.27, clamp((riseY + 0.1) * 1.9, 0.0, 1.0));
  float plumeHoriz = exp(-(bowlDelta.x * bowlDelta.x) / max(0.004, plumeWidth * plumeWidth));
  float plumeEnvelope = plumeVert * plumeHoriz;

  if (plumeEnvelope > 0.002) {
    vec2 pDelta = (stageUv - uPointerPos) * vec2(aspect, 1.0);
    float pointerInfluence = exp(-dot(pDelta, pDelta) * 20.0);
    vec2 clampedVel = clamp(uPointerVel, vec2(-1.6), vec2(1.6));
    vec2 swirl = vec2(-pDelta.y, pDelta.x) * length(clampedVel) * 0.55;
    vec2 advect = (clampedVel * 0.36 + swirl) * pointerInfluence;

    vec2 steamCoord = bowlDelta * vec2(4.4, 3.0) - advect * 2.2;
    steamCoord.y += uTime * 0.34;
    vec2 curl1 = curlField(steamCoord * 0.85 + vec2(uTime * 0.08, -uTime * 0.14));
    vec2 curl2 = curlField(steamCoord * 1.55 - curl1 * 0.42 + vec2(-uTime * 0.06, uTime * 0.18));

    float wispA = fbm(steamCoord + curl1 * 0.46);
    float wispB = fbm(steamCoord * 1.45 + curl2 * 0.34 + vec2(4.1, uTime * 0.22));
    float wisps = smoothstep(0.38, 0.80, wispA * 0.62 + wispB * 0.38);

    // Subtle local parting directly under a fast-moving pointer
    float partWake = 1.0 - pointerInfluence * min(0.45, length(clampedVel) * 0.34);
    float steamAlpha =
      plumeEnvelope * wisps * partWake * clamp(uLoadIntensity, 0.6, 1.15) * 0.145;
    vec3 mistColor = vec3(0.953, 0.957, 0.937);
    color = mix(color, mistColor, clamp(steamAlpha, 0.0, 0.16));
  }

  // Seamless 4-edge vignette feathering into #090A0C Obsidian Carbon
  float leftStart = mix(0.24, 0.0, uCompact);
  float leftEnd = mix(0.46, 0.11, uCompact);
  float edgeLeft = smoothstep(leftStart, leftEnd, stageUv.x);
  float edgeRight = smoothstep(1.0, 0.91, stageUv.x);
  float edgeTop = smoothstep(0.0, 0.09, stageUv.y);
  float edgeBottom = smoothstep(1.0, 0.89, stageUv.y);
  float edgeMask = edgeLeft * edgeRight * edgeTop * edgeBottom;
  color = mix(uVoidColor, color, edgeMask);

  // Razor-sharp 1.5px luminous #C8FF00 Leica optical rim + specular catchlight
  float rimLine = 1.0 - smoothstep(px * 0.75, px * 2.1, abs(dist - lensR));
  float outerHalo = exp(-abs(dist - lensR) * 42.0) * 0.14;
  float angle = atan(delta.y, delta.x);
  float catchlightArc =
    smoothstep(0.45, 0.98, cos(angle + 2.35)) *
    (1.0 - smoothstep(px * 0.9, px * 2.8, abs(dist - (lensR - px * 2.2))));

  // Subtle 4 cardinal Leica optical micro-ticks on the lens bezel
  float tickH =
    (1.0 - smoothstep(px * 0.8, px * 1.8, abs(delta.y))) *
    step(lensR + px * 2.5, abs(delta.x)) *
    (1.0 - step(lensR + px * 9.0, abs(delta.x)));
  float tickV =
    (1.0 - smoothstep(px * 0.8, px * 1.8, abs(delta.x))) *
    step(lensR + px * 2.5, abs(delta.y)) *
    (1.0 - step(lensR + px * 9.0, abs(delta.y)));
  float ticks = max(tickH, tickV) * 0.55;

  color += uBrandColor * (rimLine * 0.92 + outerHalo + ticks);
  color += vec3(0.953, 0.957, 0.937) * catchlightArc * 0.42;

  return color;
}

float prCurveValue(float t) {
  float x = clamp(t, 0.0, 1.0);
  float base = pow(max(x, 0.0001), 0.94);
  float wave = sin(x * 6.2831853) * 0.038 * (1.0 - x * 0.45);
  return clamp(base + wave, 0.0, 1.0);
}

vec3 renderPrVaultMode(vec2 stageUv, float aspect) {
  vec3 color = uVoidColor;
  float px = 1.0 / max(uResolution.y, 1.0);

  float leftX = mix(0.43, 0.10, uCompact);
  float rightX = mix(0.93, 0.90, uCompact);
  float bottomY = mix(0.72, 0.76, uCompact);
  float topY = mix(0.25, 0.24, uCompact);

  // Receding 3D kinetic obsidian force topography reacting to pointer parallax
  vec2 parallax = (uPointerPos - vec2(0.68, 0.50)) * vec2(0.08, 0.05);
  float fieldMask =
    smoothstep(leftX - 0.14, leftX + 0.04, stageUv.x) *
    smoothstep(1.0, rightX + 0.04, stageUv.x) *
    smoothstep(0.06, 0.22, stageUv.y) *
    smoothstep(0.96, 0.78, stageUv.y);

  float depthT = clamp((stageUv.y - 0.12) / 0.84, 0.04, 1.0);
  float perspScale = mix(1.9, 0.72, depthT);
  vec2 topoUv = vec2((stageUv.x - 0.68 + parallax.x) * perspScale * aspect, depthT * 4.2 + parallax.y);
  float waveField =
    sin(topoUv.x * 2.1 + uTime * 0.42) * 0.35 +
    cos(topoUv.y * 2.8 - uTime * 0.30) * 0.35 +
    fbm(topoUv * 1.15 + vec2(uTime * 0.08, 0.0)) * 0.95;

  float contour = abs(fract(waveField * 3.8) - 0.5);
  float contourLine = 1.0 - smoothstep(0.025, 0.08, contour);
  vec3 slateRidge = vec3(0.16, 0.19, 0.24);
  color += slateRidge * contourLine * fieldMask * 0.36;
  color += vec3(0.06, 0.07, 0.09) * smoothstep(0.25, 0.95, waveField) * fieldMask * 0.45;

  // 8-week progressive-overload curve mapped identically to SVG telemetry bounds
  float normX = (stageUv.x - leftX) / max(0.001, rightX - leftX);
  float inChart = step(-0.02, normX) * step(normX, 1.02);

  if (inChart > 0.5) {
    float cNorm = prCurveValue(normX);
    float curveY = mix(bottomY, topY, cNorm);
    float dy = stageUv.y - curveY;

    // Subtle obsidian-lime kinetic glow under the rising progression curve
    float underCurve = smoothstep(-0.002, 0.006, dy) * exp(-max(0.0, dy) * 7.8);
    float chartFade = smoothstep(-0.02, 0.03, normX) * smoothstep(1.02, 0.97, normX);
    color += uBrandColor * underCurve * chartFade * 0.11;

    // Razor-sharp luminous #C8FF00 progression curve beam
    float curveCore = 1.0 - smoothstep(px * 0.9, px * 2.6, abs(dy));
    float curveHalo = exp(-abs(dy) * 58.0) * 0.24;
    color += uBrandColor * (curveCore * 0.95 + curveHalo) * chartFade;

    // 8 week anchor nodes along the curve
    float nearestWeek = floor(clamp(normX, 0.0, 1.0) * 7.0 + 0.5) / 7.0;
    float nodeY = mix(bottomY, topY, prCurveValue(nearestWeek));
    vec2 nodeDelta = vec2((stageUv.x - mix(leftX, rightX, nearestWeek)) * aspect, stageUv.y - nodeY);
    float nodeDot = 1.0 - smoothstep(px * 2.4, px * 4.4, length(nodeDelta));
    color += vec3(0.953, 0.957, 0.937) * nodeDot * 0.42;
  }

  // Magnetic vertical cursor beam locked to uPrCursorX (WK 01..WK 08)
  float clampedCursor = clamp(uPrCursorX, 0.0, 1.0);
  float cursorStageX = mix(leftX, rightX, clampedCursor);
  float cursorCurveY = mix(bottomY, topY, prCurveValue(clampedCursor));
  float cursorBand = smoothstep(topY - 0.10, topY, stageUv.y) * smoothstep(bottomY + 0.12, bottomY, stageUv.y);
  float beamDx = abs(stageUv.x - cursorStageX) * aspect;
  float beamLine = 1.0 - smoothstep(px * 0.65, px * 1.9, beamDx);
  float beamHalo = exp(-beamDx * 44.0) * 0.20;
  color += uBrandColor * (beamLine * 0.72 + beamHalo) * cursorBand;

  // Radiant focal lock point on the progression curve
  vec2 lockDelta = vec2((stageUv.x - cursorStageX) * aspect, stageUv.y - cursorCurveY);
  float lockDist = length(lockDelta);
  float lockCore = 1.0 - smoothstep(px * 3.0, px * 5.2, lockDist);
  float lockRing = 1.0 - smoothstep(px * 0.9, px * 2.2, abs(lockDist - 0.022));
  float lockGlow = exp(-lockDist * 22.0) * 0.34;
  color += uBrandColor * (lockCore + lockRing * 0.8 + lockGlow);

  return color;
}

float concentricNodeRings(vec2 delta, float baseR, float px, float phase) {
  float r = length(delta);
  float angle = atan(delta.y, delta.x);
  float ring1 = 1.0 - smoothstep(px * 0.7, px * 1.9, abs(r - baseR));
  float ring2 = 1.0 - smoothstep(px * 0.6, px * 1.6, abs(r - baseR * 0.68));
  float ring3 = 1.0 - smoothstep(px * 0.6, px * 1.5, abs(r - baseR * 0.36));
  float core = 1.0 - smoothstep(px * 2.8, px * 5.0, r);

  // Machined millimeter vernier ticks around the outer titanium bezel
  float ticksMask =
    step(baseR * 0.88, r) *
    (1.0 - step(baseR * 0.98, r)) *
    smoothstep(0.86, 0.98, cos(angle * 36.0 + phase));

  // Brushed titanium directional rim highlight (top-left studio key light)
  float keyLight = 0.58 + 0.42 * cos(angle + 2.35);
  return (ring1 * 0.85 + ring2 * 0.48 + ring3 * 0.32 + ticksMask * 0.38) * keyLight + core * 0.9;
}

vec3 renderCoachSyncMode(vec2 stageUv, float aspect) {
  vec3 color = uVoidColor;
  float px = 1.0 / max(uResolution.y, 1.0);
  float lock = clamp(uMagneticLock, 0.0, 1.0);

  vec2 baseA = mix(vec2(0.56, 0.36), vec2(0.30, 0.38), uCompact);
  vec2 baseB = mix(vec2(0.80, 0.64), vec2(0.70, 0.62), uCompact);
  vec2 mid = (baseA + baseB) * 0.5;
  float pull = lock * 0.22;

  vec2 nodeA = mix(baseA, mid, pull);
  vec2 nodeB = mix(baseB, mid, pull);

  vec2 p = vec2(stageUv.x * aspect, stageUv.y);
  vec2 a = vec2(nodeA.x * aspect, nodeA.y);
  vec2 b = vec2(nodeB.x * aspect, nodeB.y);
  vec2 m = (a + b) * 0.5;

  // Subtle dipole magnetic flux contours between the Athlete and Coach nodes
  float dA = max(0.02, length(p - a));
  float dB = max(0.02, length(p - b));
  float dipolePotential = (1.0 / dA) - (1.0 / dB);
  float dipoleStream = atan(p.y - a.y, p.x - a.x) - atan(p.y - b.y, p.x - b.x);
  float fluxLines = 1.0 - smoothstep(0.03, 0.09, abs(fract(dipoleStream * 2.546479) - 0.5));
  float equipotential = 1.0 - smoothstep(0.02, 0.06, abs(fract(dipolePotential * 0.42 + uTime * 0.06) - 0.5));
  float chamberFade = exp(-dot(p - m, p - m) * 2.6);

  vec3 titanium = vec3(0.72, 0.76, 0.83);
  color += titanium * fluxLines * chamberFade * (0.09 + lock * 0.08);
  color += vec3(0.35, 0.40, 0.48) * equipotential * chamberFade * 0.06;

  // Dual brushed-obsidian & titanium spatial field discs + concentric rings
  float ringRadius = mix(0.145, 0.185, uCompact);
  float discA = smoothstep(ringRadius * 1.15, 0.0, dA);
  float discB = smoothstep(ringRadius * 1.15, 0.0, dB);
  color += vec3(0.055, 0.062, 0.075) * (discA + discB);

  float ringsA = concentricNodeRings(p - a, ringRadius, px, uTime * 0.14);
  float ringsB = concentricNodeRings(p - b, ringRadius, px, -uTime * 0.14);
  color += mix(titanium, uBrandColor, 0.18 + lock * 0.34) * ringsA * 0.72;
  color += mix(titanium, vec3(0.953, 0.957, 0.937), 0.35) * ringsB * 0.68;

  // Razor-sharp #C8FF00 magnetic coupling beam connecting Athlete <-> Coach
  vec2 ab = b - a;
  float abLen = max(0.001, length(ab));
  vec2 abDir = ab / abLen;
  float proj = clamp(dot(p - a, abDir), 0.0, abLen);
  vec2 closest = a + abDir * proj;
  float beamDist = length(p - closest);
  float alongT = proj / abLen;

  float beamCore = 1.0 - smoothstep(px * 0.75, px * 2.1, beamDist);
  float beamHalo = exp(-beamDist * 38.0) * (0.14 + lock * 0.32);
  float pulse = 0.65 + 0.35 * sin(alongT * 14.0 - uTime * 4.2);
  float endPinch = smoothstep(0.0, 0.08, alongT) * smoothstep(1.0, 0.92, alongT);

  color += uBrandColor * (beamCore * (0.28 + lock * 0.72) + beamHalo * pulse) * endPinch;

  // Central magnetic lock crosshair & optical ring at midpoint
  vec2 dm = p - m;
  float midDist = length(dm);
  float lockR = mix(0.026, 0.038, lock);
  float midRing = 1.0 - smoothstep(px * 0.8, px * 2.0, abs(midDist - lockR));
  float midCrossH =
    (1.0 - smoothstep(px * 0.7, px * 1.6, abs(dm.y))) *
    step(lockR * 0.45, abs(dm.x)) *
    (1.0 - step(lockR * 1.55, abs(dm.x)));
  float midCrossV =
    (1.0 - smoothstep(px * 0.7, px * 1.6, abs(dm.x))) *
    step(lockR * 0.45, abs(dm.y)) *
    (1.0 - step(lockR * 1.55, abs(dm.y)));
  float midGlow = exp(-midDist * 20.0) * (0.12 + lock * 0.34);

  color += uBrandColor * (midRing * (0.35 + lock * 0.65) + max(midCrossH, midCrossV) * (0.3 + lock * 0.6) + midGlow);

  // Seamless left edge feather into #090A0C
  float leftEdge = smoothstep(mix(0.28, 0.0, uCompact), mix(0.44, 0.08, uCompact), stageUv.x);
  return mix(uVoidColor, color, leftEdge);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec3 w = max(uModeWeights, vec3(0.0));
  float wSum = max(0.0001, w.x + w.y + w.z);
  w /= wSum;

  vec3 color = vec3(0.0);

  if (w.x > 0.002) {
    color += renderNutritionMode(vStageUv, aspect) * w.x;
  }
  if (w.y > 0.002) {
    color += renderPrVaultMode(vStageUv, aspect) * w.y;
  }
  if (w.z > 0.002) {
    color += renderCoachSyncMode(vStageUv, aspect) * w.z;
  }

  // Subtle 8-bit dark-shadow dither to eliminate any obsidian gradient banding
  float dither = (hash21(gl_FragCoord.xy + fract(uTime)) - 0.5) * (1.2 / 255.0);
  gl_FragColor = vec4(clamp(color + vec3(dither), vec3(0.0), vec3(1.0)), 1.0);
}
`;

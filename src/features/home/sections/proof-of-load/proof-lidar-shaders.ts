export type LidarWebGLGate = Readonly<{
  prefersReducedMotion: boolean;
  hasWebGL: boolean;
  contextLost?: boolean;
}>;

export function shouldEnableLidarWebGL(gate: LidarWebGLGate): boolean {
  return !gate.prefersReducedMotion && gate.hasWebGL && !gate.contextLost;
}

export function clampLidarDpr(rawDpr: number): number {
  if (!Number.isFinite(rawDpr) || rawDpr <= 1) return 1;
  return Math.min(2, rawDpr);
}

export function dampLidarScalar(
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
 * Computes the athlete portrait placement rectangle in metric viewport
 * coordinates (`[centerX, centerY, halfWidth, halfHeight]` where Y spans
 * `[-1, 1]` and X spans `[-aspect, aspect]`).
 *
 * On desktop (`cssWidth >= 1024`), dynamically centers the athlete inside the
 * open center-right obsidian void between the left typography column and the
 * far-right Leica vernier rail so subject and text never overlap.
 */
export function computeSubjectMetricRect(
  cssWidth: number,
  cssHeight: number,
): readonly [number, number, number, number] {
  const safeW = Number.isFinite(cssWidth) && cssWidth > 0 ? cssWidth : 1280;
  const safeH = Number.isFinite(cssHeight) && cssHeight > 0 ? cssHeight : 800;
  const aspect = safeW / safeH;

  if (safeW >= 1024) {
    // Left column occupies roughly ~34% at 1024px down to ~28% at 1440px+
    const leftReserveRatio = safeW >= 1360 ? 0.31 : 0.37;
    const rightReserveRatio = safeW >= 1360 ? 0.11 : 0.12;
    const voidCenterNorm =
      leftReserveRatio + (1 - leftReserveRatio - rightReserveRatio) * 0.5;
    const centerX = (voidCenterNorm * 2 - 1) * aspect;
    const centerY = -0.02;

    const availableVoidMetricW =
      (1 - leftReserveRatio - rightReserveRatio) * 2 * aspect;
    const maxPortraitHalf = Math.min(0.92, availableVoidMetricW * 0.54);
    const halfSize = Math.max(0.42, maxPortraitHalf);
    return [centerX, centerY, halfSize, halfSize];
  }

  // Mobile & tablet dedicated 1:1 stage: centered cleanly with generous margin
  const halfSize = Math.min(0.96, aspect * 0.96);
  return [0, -0.02, halfSize, halfSize];
}

/**
 * Converts a normalized vertical pointer position over the stage container
 * (`0` = stage top, `1` = stage bottom) into exact portrait UV `scanY` using
 * the active metric subject rectangle so the laser tracks the cursor 1:1.
 */
export function screenRatioYToPortraitUvY(
  screenRatioY: number,
  subjectRect: readonly [number, number, number, number],
): number {
  const safeRatio = Number.isFinite(screenRatioY)
    ? Math.min(1, Math.max(0, screenRatioY))
    : 0.5;
  const centerY = subjectRect[1];
  const halfH = Math.max(0.1, subjectRect[3]);
  const metricY = 1 - 2 * safeRatio;
  const portraitY = (centerY + halfH - metricY) / (2 * halfH);
  return Math.min(0.94, Math.max(0.06, portraitY));
}

/**
 * Pass 1 Vertex Shader: Full-stage screen quad mapping [-1..1] cleanly into
 * the 3D Lidar Reconstruction surface fragment shader.
 */
export const LIDAR_SURFACE_VERTEX_SHADER_SOURCE = `
attribute vec2 aPos;

varying vec2 vScreen;

void main() {
  vScreen = aPos;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Pass 1 Fragment Shader: Dual-State 3D Lidar Reconstruction Chamber.
 * - Real-time 3D perspective plane projection + depth-parallax UV relief
 * - Real-time Sobel + cylindrical pseudo-normal studio cursor relighting
 * - Below laser plane (uv.y > uScanY): Week 01 obsidian & cold-silver 3D Lidar
 *   dot-matrix point-cloud + topographic iso-elevation contour wireframe
 * - Along laser plane (y ~= uScanY): Razor-sharp #C8FF00 optical laser plane
 *   with anatomical intersection crest & tight optical bloom
 * - Above laser plane (uv.y < uScanY): Week 12/16 Nike Lab chiaroscuro studio
 *   photography sculpted by the live 3D cursor key-light
 * - Asymmetric radial + bottom-waist feathering guarantees zero rectangular
 *   canvas edges against the #090A0C obsidian void.
 */
export const LIDAR_SURFACE_FRAGMENT_SHADER_SOURCE = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D uBeforeTex;
uniform sampler2D uAfterTex;
uniform vec2 uResolution;
uniform vec4 uSubjectRect;
uniform float uScanY;
uniform float uTime;
uniform vec2 uTilt;
uniform vec2 uPointerPlane;
uniform float uPointerActive;
uniform float uSurfaceVisibility;
uniform float uDissolveBurst;
uniform vec3 uBrandColor;
uniform vec3 uVoidColor;

varying vec2 vScreen;

float calcLuma(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Inverse 3D plane intersection matching Pass 2 forward perspective tilt identically
vec2 intersectTiltedPortrait(vec2 localMetric, vec2 tilt) {
  float sx = sin(tilt.x);
  float cx = cos(tilt.x);
  float sy = sin(tilt.y);
  float cy = cos(tilt.y);

  vec3 planeN = vec3(-sx * cy, sy, cx * cy);
  vec3 rayO = vec3(0.0, 0.0, 2.85);
  vec3 rayD = normalize(vec3(localMetric.x, localMetric.y, -2.85));

  float denom = dot(rayD, planeN);
  if (abs(denom) < 0.08) {
    return vec2(99.0);
  }

  float hitT = -dot(rayO, planeN) / denom;
  vec3 hit = rayO + rayD * hitT;

  vec3 uAxis = vec3(cx, 0.0, sx);
  vec3 vAxis = vec3(sx * sy, cy, -cx * sy);
  return vec2(dot(hit, uAxis), dot(hit, vAxis));
}

void main() {
  if (uSurfaceVisibility <= 0.002) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float aspect = uResolution.x / max(1.0, uResolution.y);
  vec2 metricCoord = vec2(vScreen.x * aspect, vScreen.y);

  // Transform screen metric position into normalized portrait plane [-1..1]
  vec2 localPlane = vec2(
    (metricCoord.x - uSubjectRect.x) / max(0.1, uSubjectRect.z),
    (metricCoord.y - uSubjectRect.y) / max(0.1, uSubjectRect.w)
  );

  vec2 tilted = intersectTiltedPortrait(localPlane, uTilt);
  vec2 baseUv = vec2(tilted.x * 0.5 + 0.5, 0.5 - tilted.y * 0.5);

  if (baseUv.x <= 0.01 || baseUv.x >= 0.99 || baseUv.y <= 0.01 || baseUv.y >= 0.99) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // Coarse depth probe for genuine 3D parallax displacement across chest/shoulders
  float coarseLuma = max(
    calcLuma(texture2D(uAfterTex, baseUv).rgb),
    calcLuma(texture2D(uBeforeTex, baseUv).rgb)
  );
  float torsoRelief = max(0.0, 1.0 - pow((baseUv.x - 0.5) / 0.31, 2.0));
  float pseudoDepth = clamp(torsoRelief * 0.55 + coarseLuma * 0.45, 0.0, 1.0);

  vec2 uv = clamp(
    baseUv - vec2(uTilt.x, -uTilt.y) * (pseudoDepth * 0.075),
    vec2(0.005),
    vec2(0.995)
  );

  vec3 beforeRgb = texture2D(uBeforeTex, uv).rgb;
  vec3 afterRgb = texture2D(uAfterTex, uv).rgb;
  float beforeLuma = calcLuma(beforeRgb);
  float afterLuma = calcLuma(afterRgb);
  float maxLuma = max(beforeLuma, afterLuma);

  // Multi-tap density probe preserves dark matte apparel inside the silhouette
  // while keeping pure black outer margins 100% transparent over #090A0C.
  vec2 tapWide = vec2(0.024, 0.024);
  float surroundLuma =
    calcLuma(texture2D(uAfterTex, clamp(uv + vec2(tapWide.x, 0.0), 0.005, 0.995)).rgb) +
    calcLuma(texture2D(uAfterTex, clamp(uv - vec2(tapWide.x, 0.0), 0.005, 0.995)).rgb) +
    calcLuma(texture2D(uAfterTex, clamp(uv + vec2(0.0, tapWide.y), 0.005, 0.995)).rgb) +
    calcLuma(texture2D(uAfterTex, clamp(uv - vec2(0.0, tapWide.y), 0.005, 0.995)).rgb);
  float silhouetteDensity = max(maxLuma, surroundLuma * 0.28);

  // Asymmetric optical feathering: zero left/right/top box seams + smooth bottom waist dissolve
  float edgeX = smoothstep(0.06, 0.20, uv.x) * smoothstep(0.94, 0.80, uv.x);
  float edgeTop = smoothstep(0.02, 0.11, uv.y);
  float edgeBottom = smoothstep(0.985, 0.77, uv.y);
  float ellipDist = length((uv - vec2(0.5, 0.48)) * vec2(1.92, 1.84));
  float ellipFade = 1.0 - smoothstep(0.74, 0.99, ellipDist);
  float frameFeather = edgeX * edgeTop * edgeBottom * ellipFade;

  float bodyMask = smoothstep(0.026, 0.125, silhouetteDensity) * frameFeather;
  float subjectPresence = clamp(bodyMask, 0.0, 1.0);

  // Real-time Sobel luminance gradients for sculptural 3D pseudo-normals & Lidar edges
  vec2 texel = vec2(1.0 / 420.0);
  float aL = calcLuma(texture2D(uAfterTex, uv - vec2(texel.x, 0.0)).rgb);
  float aR = calcLuma(texture2D(uAfterTex, uv + vec2(texel.x, 0.0)).rgb);
  float aU = calcLuma(texture2D(uAfterTex, uv - vec2(0.0, texel.y)).rgb);
  float aD = calcLuma(texture2D(uAfterTex, uv + vec2(0.0, texel.y)).rgb);
  float aGx = aR - aL;
  float aGy = aD - aU;

  float bL = calcLuma(texture2D(uBeforeTex, uv - vec2(texel.x, 0.0)).rgb);
  float bR = calcLuma(texture2D(uBeforeTex, uv + vec2(texel.x, 0.0)).rgb);
  float bU = calcLuma(texture2D(uBeforeTex, uv - vec2(0.0, texel.y)).rgb);
  float bD = calcLuma(texture2D(uBeforeTex, uv + vec2(0.0, texel.y)).rgb);
  float bGx = bR - bL;
  float bGy = bD - bU;
  float bSmoothLuma = (beforeLuma * 2.0 + bL + bR + bU + bD) / 6.0;
  float bEdgeMag = clamp(length(vec2(bGx, bGy)) * 5.2, 0.0, 1.0);

  // Live 3D studio key-light driven by pointer position (or calm studio rim when idle)
  vec2 idleLightXY = vec2(0.42 + sin(uTime * 0.45) * 0.12, 0.34 + cos(uTime * 0.38) * 0.08);
  vec2 liveLightXY = mix(idleLightXY, vec2(uPointerPlane.x * 1.25, -uPointerPlane.y * 1.05), uPointerActive);
  vec3 surfacePos = vec3((uv.x - 0.5) * 1.5, (0.5 - uv.y) * 1.5, pseudoDepth * 0.28);
  vec3 lightDir = normalize(vec3(liveLightXY, 0.96) - surfacePos);
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 halfVec = normalize(lightDir + viewDir);

  vec3 afterNormal = normalize(vec3(
    (uv.x - 0.5) * 1.05 - aGx * 2.65,
    (0.46 - uv.y) * 0.45 + aGy * 2.65,
    1.0
  ));

  float wrapDiffuse = clamp(dot(afterNormal, lightDir) * 0.52 + 0.48, 0.0, 1.0);
  float specKey = pow(max(dot(afterNormal, halfVec), 0.0), 22.0);
  float fresnelRim = pow(1.0 - max(afterNormal.z, 0.0), 2.5);

  // --- STATE A: ABOVE LASER PLANE (Week 12/16 Solidified Nike Lab Reality) ---
  vec3 sculptedAfter = max(afterRgb - vec3(0.015), vec3(0.0)) * 1.05;
  // Subtle filmic S-curve micro-contrast preserving natural skin tones
  sculptedAfter = mix(sculptedAfter, sculptedAfter * sculptedAfter * (3.0 - 2.0 * sculptedAfter), 0.22);
  vec3 coldStudioLight = vec3(0.90, 0.94, 1.0);
  vec3 solidLit =
    sculptedAfter * (0.80 + 0.36 * wrapDiffuse) +
    coldStudioLight * (specKey * smoothstep(0.14, 0.72, afterLuma) * (0.16 + 0.16 * uPointerActive)) +
    vec3(0.84, 0.90, 0.96) * (fresnelRim * smoothstep(0.10, 0.60, afterLuma) * 0.14);

  // --- STATE B: BELOW LASER PLANE (Week 01 Raw 3D Lidar Point-Cloud & Topographic Contour) ---
  vec3 lidarNormal = normalize(vec3(
    (uv.x - 0.5) * 1.05 - bGx * 3.1,
    (0.46 - uv.y) * 0.45 + bGy * 3.1,
    1.0
  ));
  float lidarRim = pow(1.0 - max(lidarNormal.z, 0.0), 2.2);
  float lidarDiff = clamp(dot(lidarNormal, lightDir) * 0.5 + 0.5, 0.0, 1.0);

  // Dark sculptural obsidian under-volume keeps human anatomy unmistakable
  vec3 lidarCore = mix(
    uVoidColor,
    vec3(0.10, 0.118, 0.142),
    pow(beforeLuma, 1.1) * (0.36 + 0.18 * lidarDiff)
  );

  // Architectural 118x118 3D Lidar dot-matrix grid
  float gridFreq = 118.0;
  vec2 gridUv = uv * gridFreq;
  vec2 cellCenter = (floor(gridUv) + 0.5) / gridFreq;
  vec2 cellLocal = fract(gridUv) - 0.5;
  float cellLuma = calcLuma(texture2D(uBeforeTex, clamp(cellCenter, 0.005, 0.995)).rgb);
  float dotRadius = 0.12 + cellLuma * 0.24 + bEdgeMag * 0.08;
  float dotMask = 1.0 - smoothstep(dotRadius * 0.52, dotRadius, length(cellLocal));
  float dotEnergy = dotMask * smoothstep(0.075, 0.58, cellLuma) * (0.58 + 0.42 * lidarDiff);

  // Crisp topographic iso-luminance contour bands + Sobel anatomical outline
  float contourFreq = 9.5;
  float contourDist = abs(fract(bSmoothLuma * contourFreq) - 0.5);
  float topoLine = (1.0 - smoothstep(0.03, 0.09, contourDist)) * smoothstep(0.08, 0.42, bSmoothLuma);
  float scanRaster = 0.88 + 0.12 * sin(uv.y * 310.0 + uTime * 2.4);

  vec3 coldSilver = vec3(0.76, 0.82, 0.90);
  vec3 lidarWire =
    coldSilver * (dotEnergy * 0.72 + topoLine * 0.34 + bEdgeMag * 0.62 + lidarRim * beforeLuma * 0.32);

  vec3 lidarComposed = (lidarCore + lidarWire) * scanRaster;

  // --- HORIZONTAL #C8FF00 RECONSTRUCTION LASER PLANE (uv.y ~= uScanY) ---
  // dy > 0 means BELOW laser (Week 01 Lidar), dy < 0 means ABOVE laser (Week 12/16 Solid)
  float dy = uv.y - uScanY;
  float crystalBlend = smoothstep(-0.012, 0.012, dy);

  // Laser proximity pre-ignition right below the beam + micro-crystallization right above
  float preIgnite = exp(-max(0.0, dy) * 26.0) * step(0.0, dy);
  float postCrystallize = exp(-max(0.0, -dy) * 34.0) * step(0.0, -dy);

  vec3 lidarPreLit = lidarComposed + uBrandColor * ((dotEnergy * 0.55 + topoLine * 0.7 + bEdgeMag * 0.95) * preIgnite * 0.78);
  vec3 solidPostLit = solidLit + uBrandColor * (clamp(length(vec2(aGx, aGy)) * 4.5, 0.0, 1.0) * postCrystallize * 0.42);

  vec3 bodyColor = mix(solidPostLit, lidarPreLit, crystalBlend);

  // Luminance-ordered micro-dissolve erosion during 850ms athlete switch morph
  float cellNoise = hash21(floor(uv * 170.0));
  float dissolveGate = smoothstep(
    (1.0 - uSurfaceVisibility) * 1.12 - 0.14,
    (1.0 - uSurfaceVisibility) * 1.12 + 0.14,
    maxLuma * 0.62 + cellNoise * 0.38
  );
  float dissolveRim = (1.0 - dissolveGate) * smoothstep(0.05, 0.55, maxLuma) * uDissolveBurst;
  bodyColor += uBrandColor * (dissolveRim * 0.55);

  float bodyAlpha = subjectPresence * dissolveGate * uSurfaceVisibility;

  // Razor-sharp 1.5px optical laser beam tightly confined to athlete width + subtle feathered wings
  float portraitPxH = max(240.0, uResolution.y * uSubjectRect.w);
  float beamSigmaUv = 1.45 / portraitPxH;
  float beamCore = exp(-(dy * dy) / max(1e-7, 2.0 * beamSigmaUv * beamSigmaUv));
  float beamHalo = exp(-abs(dy) * 44.0);

  // Optical envelope spans silhouette + tight shoulder wings, never colliding with canvas borders
  float wingWindow = (1.0 - smoothstep(0.18, 0.39, abs(uv.x - 0.5))) * edgeTop * edgeBottom;
  float laserPresence = max(subjectPresence, wingWindow * 0.42) * uSurfaceVisibility;

  float hotCrest = smoothstep(0.18, 0.75, maxLuma) * subjectPresence;
  vec3 laserRgb =
    uBrandColor * (beamCore * 1.15 + beamHalo * 0.30) * laserPresence +
    vec3(0.95, 1.0, 0.76) * (beamCore * hotCrest * 0.62 * uSurfaceVisibility);

  float laserAlpha = clamp((beamCore * 0.92 + beamHalo * 0.24) * laserPresence, 0.0, 1.0);

  vec3 finalRgb = bodyColor * bodyAlpha + laserRgb * (1.0 - bodyAlpha * 0.25);
  float finalAlpha = clamp(max(bodyAlpha, laserAlpha), 0.0, 1.0);

  if (finalAlpha < 0.003) {
    gl_FragColor = vec4(0.0);
    return;
  }

  gl_FragColor = vec4(finalRgb, finalAlpha);
}
`;

/**
 * Pass 2 Vertex Shader: Silhouette-Locked GPU Reconstruction Sparks &
 * 3D Athlete-to-Athlete Particle Dissolve / Magnetic Reassembly Morph.
 * Shares the exact same 3D perspective tilt & subject metric rect as Pass 1.
 */
export const LIDAR_PARTICLE_VERTEX_SHADER_SOURCE = `
attribute vec2 aFromPos;
attribute float aFromLum;
attribute float aFromDepth;
attribute vec2 aToPos;
attribute float aToLum;
attribute float aToDepth;
attribute float aSeed;

uniform float uTime;
uniform float uDpr;
uniform vec2 uResolution;
uniform vec4 uSubjectRect;
uniform float uScanY;
uniform vec2 uTilt;
uniform float uMorph;
uniform float uBurst;

varying float vAlpha;
varying float vLimeMix;
varying float vLuminance;

void main() {
  vec2 baseUv = mix(aFromPos, aToPos, uMorph);
  float lum = mix(aFromLum, aToLum, uMorph);
  float depth = mix(aFromDepth, aToDepth, uMorph);

  // Distance to horizontal reconstruction laser plane (dy > 0 = below laser / Lidar)
  float dy = baseUv.y - uScanY;
  float nearLaser = exp(-(dy * dy) / 0.0014);
  float belowLaser = smoothstep(-0.015, 0.025, dy);

  // Subtle upward crystallization curl strictly along the laser beam
  float sparkPhase = fract(uTime * (0.48 + aSeed * 0.55) + aSeed * 7.13);
  float sparkActive = nearLaser * smoothstep(0.10, 0.70, lum) * (1.0 - uBurst * 0.85);
  float curlAngle = aSeed * 6.2831853 + uTime * 1.9 + baseUv.y * 12.0;
  vec2 sparkDrift = vec2(
    cos(curlAngle) * 0.014 * sparkPhase,
    -0.052 * sparkPhase
  ) * sparkActive;

  // Dramatic 3D curl-noise dispersion & magnetic reassembly between profiles
  float swirlA = aSeed * 6.2831853 + baseUv.y * 7.4 + uTime * 2.2;
  float swirlB = aSeed * 19.37 + baseUv.x * 8.1 - uTime * 1.7;
  vec2 radialDir = baseUv - vec2(0.5, 0.46);
  float radialLen = max(0.04, length(radialDir));
  vec2 burstOffset = (
    (radialDir / radialLen) * (0.09 + aSeed * 0.14) +
    vec2(cos(swirlA) * 0.13, sin(swirlB) * 0.11)
  ) * uBurst;

  vec2 uv = baseUv + sparkDrift + burstOffset;

  // Local portrait plane [-1..1] + true 3D depth relief & kinetic Z scatter
  float px = (uv.x - 0.5) * 2.0;
  float py = (0.5 - uv.y) * 2.0;
  float pz =
    depth * 0.16 +
    sparkActive * (0.075 * sparkPhase) +
    uBurst * ((aSeed - 0.35) * 0.58 + sin(swirlA) * 0.18);

  // Exact forward 3D rotation matching Pass 1 intersectTiltedPortrait
  float cx = cos(uTilt.x);
  float sx = sin(uTilt.x);
  float cy = cos(uTilt.y);
  float sy = sin(uTilt.y);

  vec3 uAxis = vec3(cx, 0.0, sx);
  vec3 vAxis = vec3(sx * sy, cy, -cx * sy);
  vec3 nAxis = vec3(-sx * cy, sy, cx * cy);

  vec3 worldPos = uAxis * px + vAxis * py + nAxis * pz;
  float persp = 2.85 / max(1.15, 2.85 - worldPos.z);
  vec2 projectedLocal = worldPos.xy * persp;

  float aspect = uResolution.x / max(1.0, uResolution.y);
  vec2 metricPos = vec2(
    uSubjectRect.x + projectedLocal.x * uSubjectRect.z,
    uSubjectRect.y + projectedLocal.y * uSubjectRect.w
  );
  vec2 ndc = vec2(metricPos.x / max(0.1, aspect), metricPos.y);

  gl_Position = vec4(ndc, 0.0, 1.0);

  // Edge feather keeps particles strictly inside open void margins
  float edgeFeather =
    smoothstep(0.04, 0.16, baseUv.x) *
    smoothstep(0.96, 0.84, baseUv.x) *
    smoothstep(0.02, 0.10, baseUv.y) *
    smoothstep(0.985, 0.78, baseUv.y);

  float lidarAmbientAlpha = belowLaser * (0.16 + lum * 0.24) * (1.0 - uBurst);
  float laserSparkAlpha = sparkActive * (1.0 - sparkPhase) * 0.92;
  float morphAlpha = uBurst * (0.48 + lum * 0.44);

  vAlpha = clamp(max(max(lidarAmbientAlpha, laserSparkAlpha), morphAlpha) * edgeFeather, 0.0, 0.95);

  float morphLime = step(0.62, aSeed) * uBurst;
  vLimeMix = clamp(max(sparkActive * 1.15, morphLime), 0.0, 1.0);
  vLuminance = lum;

  float logicalSize = clamp(
    1.05 + lum * 0.65 + sparkActive * 0.95 + uBurst * 0.75,
    1.05,
    2.75
  );
  gl_PointSize = vAlpha > 0.01 ? logicalSize * uDpr : 0.0;
}
`;

/**
 * Pass 2 Fragment Shader: Precision optical micro-sparks & volumetric Lidar
 * dots (premultiplied alpha output, zero hazy neon blobs).
 */
export const LIDAR_PARTICLE_FRAGMENT_SHADER_SOURCE = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec3 uBrandColor;

varying float vAlpha;
varying float vLimeMix;
varying float vLuminance;

void main() {
  if (vAlpha <= 0.006) discard;

  vec2 centered = gl_PointCoord - vec2(0.5);
  float dist = length(centered);
  if (dist > 0.5) discard;

  float softDisk = smoothstep(0.5, 0.14, dist);
  float hotCore = pow(max(0.0, 1.0 - dist * 2.0), 2.6);
  float shape = clamp(softDisk * 0.54 + hotCore * 0.56, 0.0, 1.0);

  vec3 coldSilver = vec3(0.84, 0.89, 0.94);
  vec3 kineticSpark = mix(uBrandColor, vec3(0.96, 1.0, 0.78), hotCore * 0.42 + vLuminance * 0.16);
  vec3 tint = mix(coldSilver, kineticSpark, vLimeMix);

  float alpha = clamp(shape * vAlpha, 0.0, 0.92);
  gl_FragColor = vec4(tint * alpha, alpha);
}
`;

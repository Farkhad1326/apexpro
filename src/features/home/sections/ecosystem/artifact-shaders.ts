export type ArtifactWebGLGate = Readonly<{
  prefersReducedMotion: boolean;
  hasWebGL: boolean;
  contextLost?: boolean;
}>;

export function shouldEnableArtifactWebGL(gate: ArtifactWebGLGate): boolean {
  return !gate.prefersReducedMotion && gate.hasWebGL && !gate.contextLost;
}

export function clampArtifactDpr(rawDpr: number): number {
  if (!Number.isFinite(rawDpr) || rawDpr <= 1) return 1;
  return Math.min(2, rawDpr);
}

export function dampScalar(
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

export function resolveGhostIndices(
  activeIndex: number,
  nextIndex: number,
  blend: number,
  count: number,
): Readonly<{ leftIndex: number; rightIndex: number }> {
  if (!Number.isFinite(count) || count <= 1) {
    return { leftIndex: 0, rightIndex: 0 };
  }
  const safeCount = Math.floor(count);
  const nearest = blend >= 0.5 ? nextIndex : activeIndex;
  const safeNearest =
    Number.isFinite(nearest) && nearest >= 0
      ? Math.floor(nearest) % safeCount
      : 0;
  return {
    leftIndex: (safeNearest - 1 + safeCount) % safeCount,
    rightIndex: (safeNearest + 1) % safeCount,
  };
}

export const ARTIFACT_VERTEX_SHADER_SOURCE = `
attribute vec2 aPos;

varying vec2 vUv;

void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const ARTIFACT_FRAGMENT_SHADER_SOURCE = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D uCurrTex;
uniform sampler2D uNextTex;
uniform sampler2D uGhostLeftTex;
uniform sampler2D uGhostRightTex;
uniform vec2 uResolution;
uniform float uBlend;
uniform float uVelocity;
uniform float uTransitionPulse;
uniform float uFloatY;
uniform vec2 uTilt;
uniform vec2 uPointer;
uniform float uStageScale;
uniform vec3 uBrandColor;

varying vec2 vUv;

vec4 sampleKeyed(sampler2D tex, vec2 uv, float radialInner, float radialOuter) {
  if (uv.x <= 0.004 || uv.x >= 0.996 || uv.y <= 0.004 || uv.y >= 0.996) {
    return vec4(0.0);
  }
  vec3 rgb = texture2D(tex, uv).rgb;
  float luma = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
  float voidKey = smoothstep(0.035, 0.14, luma);
  float r = length((uv - 0.5) * 2.0);
  float radialFade = 1.0 - smoothstep(radialInner, radialOuter, r);
  float mask = voidKey * radialFade;
  vec3 sculpted = max(rgb - vec3(0.022), vec3(0.0)) * 1.06;
  return vec4(sculpted, mask);
}

vec4 sampleBlurred(sampler2D tex, vec2 uv, float radius, float radialInner, float radialOuter) {
  if (radius <= 0.0005) {
    return sampleKeyed(tex, uv, radialInner, radialOuter);
  }
  vec4 acc = sampleKeyed(tex, uv, radialInner, radialOuter) * 0.34;
  acc += sampleKeyed(tex, uv + vec2(radius, 0.0), radialInner, radialOuter) * 0.165;
  acc += sampleKeyed(tex, uv - vec2(radius, 0.0), radialInner, radialOuter) * 0.165;
  acc += sampleKeyed(tex, uv + vec2(0.0, radius), radialInner, radialOuter) * 0.165;
  acc += sampleKeyed(tex, uv - vec2(0.0, radius), radialInner, radialOuter) * 0.165;
  return acc;
}

vec4 sampleChromatic(sampler2D tex, vec2 uv, vec2 disp, float blurRadius) {
  vec4 base = sampleBlurred(tex, uv, blurRadius, 0.74, 0.96);
  if (length(disp) < 0.0003) {
    return base;
  }
  vec4 rSample = sampleBlurred(tex, uv + disp, blurRadius, 0.74, 0.96);
  vec4 bSample = sampleBlurred(tex, uv - disp, blurRadius, 0.74, 0.96);
  vec3 col = vec3(rSample.r, base.g, bSample.b);
  float alpha = clamp(max(base.a, max(rSample.a, bSample.a) * 0.72), 0.0, 1.0);
  return vec4(col, alpha);
}

vec2 projectTiltedPlane(vec2 p, vec2 tilt) {
  float sx = sin(tilt.x);
  float cx = cos(tilt.x);
  float sy = sin(tilt.y);
  float cy = cos(tilt.y);
  vec3 n = vec3(-sx * cy, sy, cx * cy);
  vec3 ro = vec3(0.0, 0.0, 2.75);
  vec3 rd = normalize(vec3(p.x, p.y, -2.75));
  float denom = dot(rd, n);
  if (abs(denom) < 0.08) {
    return vec2(99.0);
  }
  float hitT = -dot(ro, n) / denom;
  vec3 hit = ro + rd * hitT;
  vec3 uAxis = vec3(cx, 0.0, sx);
  vec3 vAxis = vec3(sx * sy, cy, -cx * sy);
  return vec2(dot(hit, uAxis), dot(hit, vAxis));
}

void main() {
  float aspect = uResolution.x / max(1.0, uResolution.y);
  vec2 screenCoord = (vUv - 0.5) * 2.0;
  vec2 metricCoord = vec2(screenCoord.x * aspect, screenCoord.y);

  float t = clamp(uBlend, 0.0, 1.0);
  float ease = smoothstep(0.0, 1.0, t);
  float midArc = sin(ease * 3.14159265);
  float velMag = clamp(abs(uVelocity), 0.0, 1.0);

  vec3 ghostRgb = vec3(0.0);
  float ghostAlpha = 0.0;
  float ghostSwapFade = smoothstep(0.0, 0.22, abs(t - 0.5));
  float ghostVisibility = ghostSwapFade * smoothstep(0.72, 1.05, aspect);

  if (ghostVisibility > 0.005) {
    float ghostScale = max(0.32, uStageScale * 0.58);
    float orbitX = min(aspect * 0.58, uStageScale * 1.18);
    vec2 oppParallax = -uPointer * vec2(0.06, 0.036);

    vec2 leftPos = (metricCoord - vec2(-orbitX, 0.03) - oppParallax) / ghostScale;
    vec2 leftUv = vec2(leftPos.x * 0.5 + 0.5, 0.5 - leftPos.y * 0.5);
    vec4 gLeft = sampleBlurred(uGhostLeftTex, leftUv, 0.017, 0.68, 0.94);

    vec2 rightPos = (metricCoord - vec2(orbitX, -0.03) - oppParallax) / ghostScale;
    vec2 rightUv = vec2(rightPos.x * 0.5 + 0.5, 0.5 - rightPos.y * 0.5);
    vec4 gRight = sampleBlurred(uGhostRightTex, rightUv, 0.017, 0.68, 0.94);

    float lumaL = dot(gLeft.rgb, vec3(0.299, 0.587, 0.114));
    float lumaR = dot(gRight.rgb, vec3(0.299, 0.587, 0.114));
    float gain = 0.12 * ghostVisibility;

    vec3 leftCol = mix(vec3(lumaL), gLeft.rgb, 0.35) * gain;
    vec3 rightCol = mix(vec3(lumaR), gRight.rgb, 0.35) * gain;
    ghostRgb = leftCol * gLeft.a + rightCol * gRight.a;
    ghostAlpha = clamp((gLeft.a + gRight.a) * gain * 1.15, 0.0, 0.26);
  }

  vec2 focalBase = vec2(metricCoord.x, metricCoord.y - uFloatY) / max(0.35, uStageScale);
  vec2 tilted = projectTiltedPlane(focalBase, uTilt);

  float dispAmount = (0.0065 * midArc + 0.011 * velMag) * clamp(uTransitionPulse + midArc * 0.7, 0.0, 1.0);
  vec2 radialDir = length(tilted) > 0.001 ? normalize(tilted) : vec2(1.0, 0.0);
  vec2 prismVec = radialDir * dispAmount + vec2(uVelocity * 0.0045, 0.0);

  float outScale = 1.0 + ease * 0.17;
  vec2 outPlane = (tilted - vec2(0.0, ease * 0.045)) / outScale;
  vec2 outUv = vec2(outPlane.x * 0.5 + 0.5, 0.5 - outPlane.y * 0.5);
  float outBlur = ease * ease * 0.012;
  vec4 outSample = sampleChromatic(uCurrTex, outUv, prismVec, outBlur);
  float outLuma = dot(outSample.rgb, vec3(0.2126, 0.7152, 0.0722));
  float outDissolve = smoothstep(ease * 0.88 - 0.18, ease * 0.88 + 0.18, outLuma + (1.0 - ease) * 0.45);
  float outWeight = (1.0 - ease) * mix(1.0, outDissolve, smoothstep(0.04, 0.85, ease));

  float inScale = 0.82 + ease * 0.18;
  vec2 inPlane = (tilted + vec2(0.0, (1.0 - ease) * 0.055)) / inScale;
  vec2 inUv = vec2(inPlane.x * 0.5 + 0.5, 0.5 - inPlane.y * 0.5);
  float inBlur = pow(1.0 - ease, 1.65) * 0.015;
  vec4 inSample = sampleChromatic(uNextTex, inUv, -prismVec * 0.85, inBlur);
  float inLuma = dot(inSample.rgb, vec3(0.2126, 0.7152, 0.0722));
  float inFocus = smoothstep((1.0 - ease) * 0.78 - 0.22, (1.0 - ease) * 0.78 + 0.18, inLuma + ease * 0.52);
  float inWeight = ease * mix(inFocus, 1.0, smoothstep(0.35, 0.98, ease));

  vec3 focalRgb = outSample.rgb * (outSample.a * outWeight) + inSample.rgb * (inSample.a * inWeight);
  float focalAlpha = clamp(outSample.a * outWeight + inSample.a * inWeight, 0.0, 1.0);

  if (uTransitionPulse > 0.004) {
    float scanY = mix(-0.62, 0.62, fract(t + 0.12));
    float distLine = abs(tilted.y - scanY);
    float hairline = exp(-distLine * distLine * 16500.0);
    float horizontalWindow = 1.0 - smoothstep(0.52, 0.92, abs(tilted.x));
    float focalLuma = dot(focalRgb, vec3(0.2126, 0.7152, 0.0722));
    float rimGlint = smoothstep(0.18, 0.68, focalLuma) * focalAlpha;
    float sweepBand = exp(-distLine * distLine * 55.0);
    float limeBeam = hairline * horizontalWindow * 0.22 * uTransitionPulse;
    float limeRim = rimGlint * sweepBand * 0.34 * uTransitionPulse;
    focalRgb += uBrandColor * (limeBeam + limeRim);
    focalAlpha = clamp(focalAlpha + limeBeam * 0.65, 0.0, 1.0);
  }

  vec3 composedRgb = focalRgb + ghostRgb * (1.0 - focalAlpha);
  float composedAlpha = clamp(focalAlpha + ghostAlpha * (1.0 - focalAlpha), 0.0, 1.0);

  if (composedAlpha < 0.003) {
    gl_FragColor = vec4(0.0);
    return;
  }

  gl_FragColor = vec4(composedRgb, composedAlpha);
}
`;

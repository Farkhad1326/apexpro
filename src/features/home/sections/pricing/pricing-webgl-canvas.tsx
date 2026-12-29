"use client";

import { useEffect, useRef } from "react";
import {
  accessLevelToGpuLockState,
  CADENCE_SHOCKWAVE_DURATION_MS,
  easeOutCubic,
  MORPH_TRANSITION_DURATION_MS,
  resolveModuleAccess,
  resolvePricingParticleCount,
  type BillingCadence,
  type PricingModuleId,
  type PricingTierId,
} from "@/features/home/sections/pricing/pricing-data";
import {
  buildAllMorphTargets,
  buildParticleMetaBuffer,
  META_STRIDE_FLOATS,
  resolveMorphTargetKey,
  TARGET_STRIDE_FLOATS,
  type MorphTargetKey,
} from "@/features/home/sections/pricing/pricing-morph-targets";
import {
  clampPricingDpr,
  dampPricingScalar,
  PRICING_PARTICLE_FRAGMENT_SHADER_SOURCE,
  PRICING_PARTICLE_VERTEX_SHADER_SOURCE,
  shouldAnimatePricingWebGL,
} from "@/features/home/sections/pricing/pricing-shaders";
import { cn } from "@/lib/utils";

type WebGLContext = WebGL2RenderingContext | WebGLRenderingContext;

export type PricingWebGLCanvasProps = Readonly<{
  tierId: PricingTierId;
  cadence: BillingCadence;
  activeModuleId: PricingModuleId | null;
  shockwaveNonce: number;
  prefersReducedMotion: boolean;
  ariaLabel: string;
  className?: string;
}>;

type ParticleUniforms = Readonly<{
  uTime: WebGLUniformLocation | null;
  uDpr: WebGLUniformLocation | null;
  uAspect: WebGLUniformLocation | null;
  uMorph: WebGLUniformLocation | null;
  uSwirlStrength: WebGLUniformLocation | null;
  uSculptureMix: WebGLUniformLocation | null;
  uLockState: WebGLUniformLocation | null;
  uShockwave: WebGLUniformLocation | null;
  uShockwaveActive: WebGLUniformLocation | null;
  uTilt: WebGLUniformLocation | null;
  uPointerNdc: WebGLUniformLocation | null;
  uPointerActive: WebGLUniformLocation | null;
  uAutoYaw: WebGLUniformLocation | null;
  uMotionEnabled: WebGLUniformLocation | null;
  uBrandColor: WebGLUniformLocation | null;
}>;

type ParticleAttrs = Readonly<{
  fromPos: number;
  fromAccent: number;
  toPos: number;
  toAccent: number;
  meta: number;
}>;

type PricingGLBundle = {
  gl: WebGLContext;
  program: WebGLProgram;
  vertShader: WebGLShader;
  fragShader: WebGLShader;
  uniforms: ParticleUniforms;
  attrs: ParticleAttrs;
  metaBuffer: WebGLBuffer;
  snapshotBuffer: WebGLBuffer;
  targetBuffers: Record<MorphTargetKey, WebGLBuffer>;
  particleCount: number;
};

const DEFAULT_BRAND_RGB: readonly [number, number, number] = [200 / 255, 1, 0];
const MAX_PARALLAX_YAW_RAD = (9.5 * Math.PI) / 180;
const MAX_PARALLAX_PITCH_RAD = (6.0 * Math.PI) / 180;

function parseHexToRgb(
  raw: string,
  fallback: readonly [number, number, number],
): readonly [number, number, number] {
  const cleaned = raw.trim().replace(/^#/, "");
  if (cleaned.length !== 6) return fallback;
  const r = Number.parseInt(cleaned.slice(0, 2), 16);
  const g = Number.parseInt(cleaned.slice(2, 4), 16);
  const b = Number.parseInt(cleaned.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return fallback;
  }
  return [r / 255, g / 255, b / 255];
}

function readBrandRgb(): readonly [number, number, number] {
  if (typeof window === "undefined") return DEFAULT_BRAND_RGB;
  const raw = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue("--brand");
  return parseHexToRgb(raw, DEFAULT_BRAND_RGB);
}

function compileShader(
  gl: WebGLContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function initPricingWebGL(
  canvas: HTMLCanvasElement,
  targetDataMap: Readonly<Record<MorphTargetKey, Float32Array>>,
  metaData: Float32Array,
  particleCount: number,
): PricingGLBundle | null {
  const attrs: WebGLContextAttributes = {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false,
  };

  const gl =
    canvas.getContext("webgl2", attrs) ?? canvas.getContext("webgl", attrs);
  if (!gl) return null;

  const vertShader = compileShader(
    gl,
    gl.VERTEX_SHADER,
    PRICING_PARTICLE_VERTEX_SHADER_SOURCE,
  );
  const fragShader = compileShader(
    gl,
    gl.FRAGMENT_SHADER,
    PRICING_PARTICLE_FRAGMENT_SHADER_SOURCE,
  );
  if (!vertShader || !fragShader) {
    if (vertShader) gl.deleteShader(vertShader);
    if (fragShader) gl.deleteShader(fragShader);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertShader);
    gl.deleteShader(fragShader);
    return null;
  }

  gl.attachShader(program, vertShader);
  gl.attachShader(program, fragShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.detachShader(program, vertShader);
    gl.detachShader(program, fragShader);
    gl.deleteShader(vertShader);
    gl.deleteShader(fragShader);
    gl.deleteProgram(program);
    return null;
  }

  const createdBuffers: WebGLBuffer[] = [];
  const createUploadedBuffer = (
    data: Float32Array,
    usage: number,
  ): WebGLBuffer | null => {
    const buffer = gl.createBuffer();
    if (!buffer) return null;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    createdBuffers.push(buffer);
    return buffer;
  };

  const metaBuffer = createUploadedBuffer(metaData, gl.STATIC_DRAW);
  const snapshotBuffer = createUploadedBuffer(
    new Float32Array(particleCount * TARGET_STRIDE_FLOATS),
    gl.DYNAMIC_DRAW,
  );

  const keys = Object.keys(targetDataMap) as MorphTargetKey[];
  const targetBuffersPartial: Partial<Record<MorphTargetKey, WebGLBuffer>> = {};
  let failed = !metaBuffer || !snapshotBuffer;

  if (!failed) {
    for (const key of keys) {
      const buf = createUploadedBuffer(targetDataMap[key], gl.STATIC_DRAW);
      if (!buf) {
        failed = true;
        break;
      }
      targetBuffersPartial[key] = buf;
    }
  }

  if (failed || !metaBuffer || !snapshotBuffer) {
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    for (const buf of createdBuffers) gl.deleteBuffer(buf);
    gl.detachShader(program, vertShader);
    gl.detachShader(program, fragShader);
    gl.deleteShader(vertShader);
    gl.deleteShader(fragShader);
    gl.deleteProgram(program);
    return null;
  }

  return {
    gl,
    program,
    vertShader,
    fragShader,
    uniforms: {
      uTime: gl.getUniformLocation(program, "uTime"),
      uDpr: gl.getUniformLocation(program, "uDpr"),
      uAspect: gl.getUniformLocation(program, "uAspect"),
      uMorph: gl.getUniformLocation(program, "uMorph"),
      uSwirlStrength: gl.getUniformLocation(program, "uSwirlStrength"),
      uSculptureMix: gl.getUniformLocation(program, "uSculptureMix"),
      uLockState: gl.getUniformLocation(program, "uLockState"),
      uShockwave: gl.getUniformLocation(program, "uShockwave"),
      uShockwaveActive: gl.getUniformLocation(program, "uShockwaveActive"),
      uTilt: gl.getUniformLocation(program, "uTilt"),
      uPointerNdc: gl.getUniformLocation(program, "uPointerNdc"),
      uPointerActive: gl.getUniformLocation(program, "uPointerActive"),
      uAutoYaw: gl.getUniformLocation(program, "uAutoYaw"),
      uMotionEnabled: gl.getUniformLocation(program, "uMotionEnabled"),
      uBrandColor: gl.getUniformLocation(program, "uBrandColor"),
    },
    attrs: {
      fromPos: gl.getAttribLocation(program, "aFromPos"),
      fromAccent: gl.getAttribLocation(program, "aFromAccent"),
      toPos: gl.getAttribLocation(program, "aToPos"),
      toAccent: gl.getAttribLocation(program, "aToAccent"),
      meta: gl.getAttribLocation(program, "aMeta"),
    },
    metaBuffer,
    snapshotBuffer,
    targetBuffers: targetBuffersPartial as Record<MorphTargetKey, WebGLBuffer>,
    particleCount,
  };
}

/**
 * Clean unbind-before-delete GPU resource disposal (zero WebGL leaks).
 */
function disposePricingWebGL(bundle: PricingGLBundle | null): void {
  if (!bundle) return;
  const { gl, attrs } = bundle;
  if (gl.isContextLost()) return;

  const attrIndices = [
    attrs.fromPos,
    attrs.fromAccent,
    attrs.toPos,
    attrs.toAccent,
    attrs.meta,
  ];
  for (const loc of attrIndices) {
    if (loc >= 0) gl.disableVertexAttribArray(loc);
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gl.useProgram(null);

  gl.deleteBuffer(bundle.metaBuffer);
  gl.deleteBuffer(bundle.snapshotBuffer);
  for (const buf of Object.values(bundle.targetBuffers)) {
    gl.deleteBuffer(buf);
  }

  gl.detachShader(bundle.program, bundle.vertShader);
  gl.detachShader(bundle.program, bundle.fragShader);
  gl.deleteShader(bundle.vertShader);
  gl.deleteShader(bundle.fragShader);
  gl.deleteProgram(bundle.program);
}

/**
 * Isolated native WebGL2/WebGL1 GPU Particle & 3D Morph Stage renderer.
 * - Drives 11,000–20,000 dynamic `gl.POINTS` particles with dual-buffer GPU
 *   morphing, 3D curl-noise transition swirl, optical DoF bokeh sprites,
 *   cursor magnetic gravity deflection, and Monthly <-> Annual shockwaves.
 * - Zero external 3D libraries, zero per-frame React re-renders, strict DPR
 *   clamp `[1, 2]`, `ResizeObserver`, `IntersectionObserver` + `visibilitychange`
 *   `rAF` pause, `webglcontextlost`/`webglcontextrestored` recovery, and crisp
 *   static snapshot mode under `prefers-reduced-motion: reduce`.
 */
export function PricingWebGLCanvas({
  tierId,
  cadence,
  activeModuleId,
  shockwaveNonce,
  prefersReducedMotion,
  ariaLabel,
  className,
}: PricingWebGLCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackRef = useRef<SVGSVGElement | null>(null);

  const initialKey = resolveMorphTargetKey(tierId, cadence, activeModuleId);
  const initialSculpture = activeModuleId ? 1 : 0;
  const initialLock = activeModuleId
    ? accessLevelToGpuLockState(resolveModuleAccess(tierId, activeModuleId))
    : 1;

  const stateRef = useRef({
    fromKey: initialKey,
    toKey: initialKey,
    useSnapshotFrom: false,
    morphRaw: 1,
    morphStartMs: -1,
    swirlStrength: 0,
    sculptureMix: initialSculpture,
    targetSculptureMix: initialSculpture,
    lockState: initialLock,
    targetLockState: initialLock,
    shockwaveStartMs: -1,
    lastShockwaveNonce: shockwaveNonce,
    targetPointerX: 0,
    targetPointerY: 0,
    pointerX: 0,
    pointerY: 0,
    targetPointerActive: 0,
    pointerActive: 0,
    tiltX: 0,
    tiltY: 0,
    autoYaw: activeModuleId ? 0.28 : 0,
    prefersReducedMotion,
    syncTarget: null as
      | ((
          nextKey: MorphTargetKey,
          nextSculpture: number,
          nextLock: number,
          fireShockwave: boolean,
        ) => void)
      | null,
  });

  // Forward React state transitions into GPU engine refs (zero per-frame re-renders)
  useEffect(() => {
    const st = stateRef.current;
    st.prefersReducedMotion = prefersReducedMotion;
    const nextKey = resolveMorphTargetKey(tierId, cadence, activeModuleId);
    const nextSculpture = activeModuleId ? 1 : 0;
    const nextLock = activeModuleId
      ? accessLevelToGpuLockState(resolveModuleAccess(tierId, activeModuleId))
      : 1;
    const fireShockwave = shockwaveNonce !== st.lastShockwaveNonce;
    st.lastShockwaveNonce = shockwaveNonce;

    if (st.syncTarget) {
      st.syncTarget(nextKey, nextSculpture, nextLock, fireShockwave);
    } else {
      st.fromKey = nextKey;
      st.toKey = nextKey;
      st.useSnapshotFrom = false;
      st.morphRaw = 1;
      st.sculptureMix = nextSculpture;
      st.targetSculptureMix = nextSculpture;
      st.lockState = nextLock;
      st.targetLockState = nextLock;
    }
  }, [tierId, cadence, activeModuleId, shockwaveNonce, prefersReducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const engineState = stateRef.current;
    if (!container || !canvas) return;

    let disposed = false;
    let contextLost = false;
    let isIntersecting = true;
    let isTabVisible = document.visibilityState !== "hidden";
    let rafId = 0;
    let lastTs = 0;
    let elapsedSec = 0;
    let currentDpr = clampPricingDpr(window.devicePixelRatio || 1);
    let aspect = 2.4;

    const brandRgb = readBrandRgb();
    const particleCount = resolvePricingParticleCount(window.innerWidth);
    const targetDataMap = buildAllMorphTargets(particleCount);
    const metaData = buildParticleMetaBuffer(particleCount);
    const snapshotData = new Float32Array(particleCount * TARGET_STRIDE_FLOATS);

    let bundle = initPricingWebGL(
      canvas,
      targetDataMap,
      metaData,
      particleCount,
    );
    if (!bundle) {
      return;
    }

    const syncCanvasSize = () => {
      if (!bundle || contextLost) return;
      const rect = container.getBoundingClientRect();
      const cssW = Math.max(1, Math.round(rect.width));
      const cssH = Math.max(1, Math.round(rect.height));
      aspect = cssW / cssH;
      currentDpr = clampPricingDpr(window.devicePixelRatio || 1);
      const backingW = Math.max(1, Math.round(cssW * currentDpr));
      const backingH = Math.max(1, Math.round(cssH * currentDpr));
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }
      bundle.gl.viewport(0, 0, backingW, backingH);
    };

    const drawSingleFrame = (timestamp: number, staticMode: boolean) => {
      if (disposed || !bundle || contextLost) return;
      const { gl, program, uniforms, attrs } = bundle;
      if (gl.isContextLost()) return;

      const st = stateRef.current;

      const dtSec =
        !staticMode && lastTs > 0
          ? Math.min(0.05, Math.max(0.001, (timestamp - lastTs) / 1000))
          : 1 / 60;
      if (!staticMode) {
        lastTs = timestamp;
        elapsedSec += dtSec;
      }

      // Advance GPU morph progress
      let easedMorph = 1;
      if (staticMode) {
        st.morphRaw = 1;
        easedMorph = 1;
        st.sculptureMix = st.targetSculptureMix;
        st.lockState = st.targetLockState;
        st.swirlStrength = 0;
        st.tiltX = 0;
        st.tiltY = 0;
        st.pointerActive = 0;
        st.autoYaw = st.targetSculptureMix > 0.5 ? 0.3 : 0;
      } else {
        if (st.morphRaw < 1 && st.morphStartMs >= 0) {
          const progress = Math.min(
            1,
            Math.max(
              0,
              (timestamp - st.morphStartMs) / MORPH_TRANSITION_DURATION_MS,
            ),
          );
          st.morphRaw = progress;
          easedMorph = easeOutCubic(progress);
          if (progress >= 1) {
            st.fromKey = st.toKey;
            st.useSnapshotFrom = false;
            st.swirlStrength = 0;
          }
        } else {
          easedMorph = 1;
        }

        // Apple-grade critically damped inertia for pointer parallax, mode blend & lock grading
        st.pointerX = dampPricingScalar(
          st.pointerX,
          st.targetPointerX,
          9.0,
          dtSec,
        );
        st.pointerY = dampPricingScalar(
          st.pointerY,
          st.targetPointerY,
          9.0,
          dtSec,
        );
        st.pointerActive = dampPricingScalar(
          st.pointerActive,
          st.targetPointerActive,
          8.0,
          dtSec,
        );
        st.tiltX = dampPricingScalar(
          st.tiltX,
          st.pointerX * MAX_PARALLAX_YAW_RAD,
          6.8,
          dtSec,
        );
        st.tiltY = dampPricingScalar(
          st.tiltY,
          st.pointerY * MAX_PARALLAX_PITCH_RAD,
          6.8,
          dtSec,
        );
        st.sculptureMix = dampPricingScalar(
          st.sculptureMix,
          st.targetSculptureMix,
          6.5,
          dtSec,
        );
        st.lockState = dampPricingScalar(
          st.lockState,
          st.targetLockState,
          7.5,
          dtSec,
        );

        // Calm continuous Y-axis inspection rotation exclusively in active sculpture mode
        if (st.targetSculptureMix > 0.5) {
          const spinSpeed = st.targetLockState < 0.2 ? 0.14 : 0.26;
          st.autoYaw += dtSec * spinSpeed;
        } else {
          st.autoYaw = dampPricingScalar(st.autoYaw, 0, 5.2, dtSec);
        }
      }

      // Monthly <-> Annual left-to-right #C8FF00 phase-lock shockwave
      let shockwaveProgress = 0;
      let shockwaveActive = 0;
      if (!staticMode && st.shockwaveStartMs >= 0) {
        const sProg =
          (timestamp - st.shockwaveStartMs) / CADENCE_SHOCKWAVE_DURATION_MS;
        if (sProg >= 0 && sProg < 1) {
          shockwaveProgress = sProg;
          shockwaveActive = Math.sin(sProg * Math.PI);
        } else {
          st.shockwaveStartMs = -1;
        }
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program);

      const strideBytes = TARGET_STRIDE_FLOATS * 4;
      const fromBuf = st.useSnapshotFrom
        ? bundle.snapshotBuffer
        : bundle.targetBuffers[st.fromKey];
      const toBuf = bundle.targetBuffers[st.toKey];

      // Bind source morph target VBO (`aFromPos`, `aFromAccent`)
      gl.bindBuffer(gl.ARRAY_BUFFER, fromBuf);
      if (attrs.fromPos >= 0) {
        gl.enableVertexAttribArray(attrs.fromPos);
        gl.vertexAttribPointer(
          attrs.fromPos,
          3,
          gl.FLOAT,
          false,
          strideBytes,
          0,
        );
      }
      if (attrs.fromAccent >= 0) {
        gl.enableVertexAttribArray(attrs.fromAccent);
        gl.vertexAttribPointer(
          attrs.fromAccent,
          1,
          gl.FLOAT,
          false,
          strideBytes,
          12,
        );
      }

      // Bind destination morph target VBO (`aToPos`, `aToAccent`)
      gl.bindBuffer(gl.ARRAY_BUFFER, toBuf);
      if (attrs.toPos >= 0) {
        gl.enableVertexAttribArray(attrs.toPos);
        gl.vertexAttribPointer(attrs.toPos, 3, gl.FLOAT, false, strideBytes, 0);
      }
      if (attrs.toAccent >= 0) {
        gl.enableVertexAttribArray(attrs.toAccent);
        gl.vertexAttribPointer(
          attrs.toAccent,
          1,
          gl.FLOAT,
          false,
          strideBytes,
          12,
        );
      }

      // Bind static particle metadata VBO (`aMeta`)
      gl.bindBuffer(gl.ARRAY_BUFFER, bundle.metaBuffer);
      if (attrs.meta >= 0) {
        gl.enableVertexAttribArray(attrs.meta);
        gl.vertexAttribPointer(
          attrs.meta,
          META_STRIDE_FLOATS,
          gl.FLOAT,
          false,
          META_STRIDE_FLOATS * 4,
          0,
        );
      }

      gl.uniform1f(uniforms.uTime, staticMode ? 0 : elapsedSec);
      gl.uniform1f(uniforms.uDpr, currentDpr);
      gl.uniform1f(uniforms.uAspect, aspect);
      gl.uniform1f(uniforms.uMorph, easedMorph);
      gl.uniform1f(uniforms.uSwirlStrength, staticMode ? 0 : st.swirlStrength);
      gl.uniform1f(uniforms.uSculptureMix, st.sculptureMix);
      gl.uniform1f(uniforms.uLockState, st.lockState);
      gl.uniform1f(uniforms.uShockwave, shockwaveProgress);
      gl.uniform1f(uniforms.uShockwaveActive, shockwaveActive);
      gl.uniform2f(uniforms.uTilt, st.tiltX, st.tiltY);
      gl.uniform2f(uniforms.uPointerNdc, st.pointerX, -st.pointerY);
      gl.uniform1f(uniforms.uPointerActive, st.pointerActive);
      gl.uniform1f(uniforms.uAutoYaw, st.autoYaw);
      gl.uniform1f(uniforms.uMotionEnabled, staticMode ? 0 : 1);
      gl.uniform3f(uniforms.uBrandColor, brandRgb[0], brandRgb[1], brandRgb[2]);

      gl.drawArrays(gl.POINTS, 0, bundle.particleCount);

      if (fallbackRef.current) {
        fallbackRef.current.style.opacity = "0";
      }
    };

    const tick = (timestamp: number) => {
      rafId = 0;
      const st = stateRef.current;
      if (
        disposed ||
        !bundle ||
        !isIntersecting ||
        !isTabVisible ||
        !shouldAnimatePricingWebGL({
          prefersReducedMotion: st.prefersReducedMotion,
          hasWebGL: true,
          contextLost,
        })
      ) {
        return;
      }

      drawSingleFrame(timestamp, false);
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const startOrRender = () => {
      if (disposed || !bundle || contextLost) return;
      const st = stateRef.current;
      if (st.prefersReducedMotion) {
        stopLoop();
        drawSingleFrame(performance.now(), true);
        return;
      }
      if (isIntersecting && isTabVisible && rafId === 0) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    // Imperative state handoff with zero-pop Apple mid-flight interruptibility
    stateRef.current.syncTarget = (
      nextKey: MorphTargetKey,
      nextSculpture: number,
      nextLock: number,
      fireShockwave: boolean,
    ) => {
      const st = stateRef.current;
      st.targetSculptureMix = nextSculpture;
      st.targetLockState = nextLock;

      if (fireShockwave && !st.prefersReducedMotion) {
        st.shockwaveStartMs = performance.now();
      }

      if (st.prefersReducedMotion) {
        st.fromKey = nextKey;
        st.toKey = nextKey;
        st.useSnapshotFrom = false;
        st.morphRaw = 1;
        st.swirlStrength = 0;
        stopLoop();
        drawSingleFrame(performance.now(), true);
        return;
      }

      if (nextKey !== st.toKey) {
        const now = performance.now();
        if (st.morphRaw < 0.99 && bundle && !contextLost) {
          // Interruptible mid-flight snapshot (single lightweight pass, zero pop)
          const liveT = easeOutCubic(st.morphRaw);
          const fromArr = st.useSnapshotFrom
            ? snapshotData
            : targetDataMap[st.fromKey];
          const toArr = targetDataMap[st.toKey];
          const len = snapshotData.length;
          for (let i = 0; i < len; i += 1) {
            const a = fromArr[i] ?? 0;
            const b = toArr[i] ?? 0;
            snapshotData[i] = a + (b - a) * liveT;
          }
          bundle.gl.bindBuffer(bundle.gl.ARRAY_BUFFER, bundle.snapshotBuffer);
          bundle.gl.bufferSubData(bundle.gl.ARRAY_BUFFER, 0, snapshotData);
          bundle.gl.bindBuffer(bundle.gl.ARRAY_BUFFER, null);
          st.useSnapshotFrom = true;
        } else {
          st.fromKey = st.toKey;
          st.useSnapshotFrom = false;
        }

        const involvesSculpture =
          nextKey.startsWith("module:") || st.toKey.startsWith("module:");
        st.toKey = nextKey;
        st.morphRaw = 0;
        st.morphStartMs = now;
        st.swirlStrength = involvesSculpture ? 1.0 : 0.42;
        if (nextSculpture > 0.5 && st.sculptureMix < 0.35) {
          st.autoYaw = -0.22;
        }
      }

      startOrRender();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (
        event.pointerType === "touch" ||
        stateRef.current.prefersReducedMotion
      ) {
        return;
      }
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      stateRef.current.targetPointerX = Math.min(1, Math.max(-1, nx));
      stateRef.current.targetPointerY = Math.min(1, Math.max(-1, ny));
      stateRef.current.targetPointerActive = 1;
    };

    const handlePointerLeave = () => {
      stateRef.current.targetPointerX = 0;
      stateRef.current.targetPointerY = 0;
      stateRef.current.targetPointerActive = 0;
    };

    const handleVisibilityChange = () => {
      isTabVisible = document.visibilityState !== "hidden";
      if (!isTabVisible) {
        stopLoop();
      } else {
        startOrRender();
      }
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      stopLoop();
      if (fallbackRef.current) {
        fallbackRef.current.style.opacity = "1";
      }
    };

    const handleContextRestored = () => {
      if (disposed) return;
      contextLost = false;
      bundle = initPricingWebGL(canvas, targetDataMap, metaData, particleCount);
      if (bundle) {
        stateRef.current.useSnapshotFrom = false;
        stateRef.current.fromKey = stateRef.current.toKey;
        stateRef.current.morphRaw = 1;
        syncCanvasSize();
        startOrRender();
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSize();
      if (stateRef.current.prefersReducedMotion) {
        drawSingleFrame(performance.now(), true);
      }
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isIntersecting = entries[0]?.isIntersecting ?? true;
        if (!isIntersecting) {
          stopLoop();
        } else {
          startOrRender();
        }
      },
      { threshold: 0.02 },
    );
    intersectionObserver.observe(container);

    container.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    container.addEventListener("pointerleave", handlePointerLeave, {
      passive: true,
    });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);

    syncCanvasSize();
    startOrRender();

    return () => {
      disposed = true;
      stopLoop();
      engineState.syncTarget = null;
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      disposePricingWebGL(bundle);
      bundle = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-slot="pricing-webgl-stage"
      className={cn(
        "relative h-full w-full overflow-hidden touch-pan-y select-none",
        className,
      )}
    >
      {/* Crisp architectural schematic fallback rendered before WebGL first frame or if WebGL unavailable */}
      <svg
        ref={fallbackRef}
        aria-hidden="true"
        data-slot="pricing-static-fallback"
        viewBox="0 0 1200 420"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-300 motion-reduce:transition-none"
      >
        <defs>
          <linearGradient id="apex-cap-fade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(243,244,239,0)" />
            <stop offset="15%" stopColor="rgba(243,244,239,0.22)" />
            <stop offset="50%" stopColor="rgba(200,255,0,0.42)" />
            <stop offset="85%" stopColor="rgba(243,244,239,0.22)" />
            <stop offset="100%" stopColor="rgba(243,244,239,0)" />
          </linearGradient>
        </defs>
        <path
          d="M 40 310 Q 120 210 200 285 T 360 215 T 600 185 T 840 165 T 1080 295 L 1160 310"
          fill="none"
          stroke="url(#apex-cap-fade)"
          strokeWidth="1.25"
        />
        <path
          d="M 60 340 Q 150 265 240 315 T 420 260 T 600 235 T 840 220 T 1060 325 L 1140 340"
          fill="none"
          stroke="rgba(243,244,239,0.12)"
          strokeWidth="1"
        />
      </svg>

      {/* Borderless native WebGL2/WebGL1 3D particle morph canvas */}
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={ariaLabel}
        data-slot="pricing-webgl-canvas"
        className="block h-full w-full"
      />
    </div>
  );
}

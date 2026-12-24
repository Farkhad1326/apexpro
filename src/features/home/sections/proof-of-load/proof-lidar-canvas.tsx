"use client";

import Image from "next/image";
import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import {
  clampScanY,
  computeDissolvePhase,
  computeIdleScanY,
  DISSOLVE_DURATION_MS,
  LIDAR_PARTICLE_STRIDE_FLOATS,
  resolveLidarParticleBudget,
  sampleSilhouetteParticles,
  scanYToProgress,
  type ProofProfileId,
} from "@/features/home/sections/proof-of-load/proof-data";
import {
  clampLidarDpr,
  computeSubjectMetricRect,
  dampLidarScalar,
  LIDAR_PARTICLE_FRAGMENT_SHADER_SOURCE,
  LIDAR_PARTICLE_VERTEX_SHADER_SOURCE,
  LIDAR_SURFACE_FRAGMENT_SHADER_SOURCE,
  LIDAR_SURFACE_VERTEX_SHADER_SOURCE,
  screenRatioYToPortraitUvY,
  shouldEnableLidarWebGL,
} from "@/features/home/sections/proof-of-load/proof-lidar-shaders";
import { cn } from "@/lib/utils";

type WebGLContext = WebGL2RenderingContext | WebGLRenderingContext;

export type ProofLidarProfileTextures = Readonly<{
  id: ProofProfileId;
  beforeSrc: string;
  afterSrc: string;
  beforeAlt: string;
  afterAlt: string;
}>;

export type ProofLidarCanvasHandle = Readonly<{
  /** Sets laser scan plane target in portrait UV space `[0.06, 0.94]`. */
  setTargetScanY: (scanY: number, immediate?: boolean) => void;
  /** Maps stage pointer ratio (`0..1` top-to-bottom) directly to portrait laser Y. */
  setPointerFromStageRatio: (
    nx: number,
    ny: number,
    screenRatioY: number,
    active: boolean,
    driveScan: boolean,
  ) => void;
  /** Clears pointer hover state (retains manual scan elevation if user interacted). */
  clearPointer: () => void;
  /** Switches between idle continuous breathing scan and user-driven scan control. */
  setManualMode: (manual: boolean) => void;
  /** Triggers the 850ms 3D GPU particle dissolve & magnetic reassembly morph. */
  triggerProfileMorph: (fromIndex: number, toIndex: number) => void;
}>;

export type ProofLidarCanvasProps = Readonly<{
  profiles: readonly ProofLidarProfileTextures[];
  activeIndex: number;
  scanY: number;
  prefersReducedMotion: boolean;
  ariaLabel: string;
  onScanUpdate?: (scanY: number, progress: number) => void;
  className?: string;
  ref?: Ref<ProofLidarCanvasHandle>;
}>;

type SurfaceUniforms = Readonly<{
  uBeforeTex: WebGLUniformLocation | null;
  uAfterTex: WebGLUniformLocation | null;
  uResolution: WebGLUniformLocation | null;
  uSubjectRect: WebGLUniformLocation | null;
  uScanY: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uTilt: WebGLUniformLocation | null;
  uPointerPlane: WebGLUniformLocation | null;
  uPointerActive: WebGLUniformLocation | null;
  uSurfaceVisibility: WebGLUniformLocation | null;
  uDissolveBurst: WebGLUniformLocation | null;
  uBrandColor: WebGLUniformLocation | null;
  uVoidColor: WebGLUniformLocation | null;
}>;

type ParticleUniforms = Readonly<{
  uTime: WebGLUniformLocation | null;
  uDpr: WebGLUniformLocation | null;
  uResolution: WebGLUniformLocation | null;
  uSubjectRect: WebGLUniformLocation | null;
  uScanY: WebGLUniformLocation | null;
  uTilt: WebGLUniformLocation | null;
  uMorph: WebGLUniformLocation | null;
  uBurst: WebGLUniformLocation | null;
  uBrandColor: WebGLUniformLocation | null;
}>;

type ParticleAttrs = Readonly<{
  fromPos: number;
  fromLum: number;
  fromDepth: number;
  toPos: number;
  toLum: number;
  toDepth: number;
  seed: number;
}>;

type LidarGLBundle = {
  gl: WebGLContext;
  surfaceProgram: WebGLProgram;
  surfaceVert: WebGLShader;
  surfaceFrag: WebGLShader;
  surfaceUniforms: SurfaceUniforms;
  quadBuffer: WebGLBuffer;
  quadPosAttr: number;
  particleProgram: WebGLProgram;
  particleVert: WebGLShader;
  particleFrag: WebGLShader;
  particleUniforms: ParticleUniforms;
  particleAttrs: ParticleAttrs;
  beforeTextures: WebGLTexture[];
  afterTextures: WebGLTexture[];
  particleBuffers: WebGLBuffer[];
  particleCounts: number[];
  texturesReady: boolean[];
};

const DEFAULT_BRAND_RGB: readonly [number, number, number] = [200 / 255, 1, 0];
const DEFAULT_VOID_RGB: readonly [number, number, number] = [
  9 / 255,
  10 / 255,
  12 / 255,
];

const MAX_TILT_YAW_RAD = (6.2 * Math.PI) / 180;
const MAX_TILT_PITCH_RAD = (3.8 * Math.PI) / 180;
const PARTICLE_SAMPLE_SIZE = 320;
const PROFILE_SEEDS = [0x51c7a93d, 0x3b8e4f19, 0x72a1d65b] as const;

const FALLBACK_PORTRAIT_MASK_STYLE = {
  maskImage:
    "radial-gradient(ellipse 68% 72% at 50% 46%, #000 50%, transparent 94%), linear-gradient(180deg, transparent 0%, #000 10%, #000 76%, transparent 98%)",
  WebkitMaskImage:
    "radial-gradient(ellipse 68% 72% at 50% 46%, #000 50%, transparent 94%), linear-gradient(180deg, transparent 0%, #000 10%, #000 76%, transparent 98%)",
  maskComposite: "intersect",
  WebkitMaskComposite: "source-in",
} as const;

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

function readThemeRgb(
  cssVar: string,
  fallback: readonly [number, number, number],
): readonly [number, number, number] {
  if (typeof window === "undefined") return fallback;
  const raw = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(cssVar);
  return parseHexToRgb(raw, fallback);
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

function linkProgram(
  gl: WebGLContext,
  vertexSource: string,
  fragmentSource: string,
): Readonly<{
  program: WebGLProgram;
  vert: WebGLShader;
  frag: WebGLShader;
}> | null {
  const vert = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  if (!vert || !frag) {
    if (vert) gl.deleteShader(vert);
    if (frag) gl.deleteShader(frag);
    return null;
  }
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    return null;
  }
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    return null;
  }
  return { program, vert, frag };
}

function createPlaceholderTexture(gl: WebGLContext): WebGLTexture | null {
  const tex = gl.createTexture();
  if (!tex) return null;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([0, 0, 0, 255]),
  );
  gl.bindTexture(gl.TEXTURE_2D, null);
  return tex;
}

function uploadTextureImage(
  gl: WebGLContext,
  texture: WebGLTexture,
  image: HTMLImageElement,
): void {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.bindTexture(gl.TEXTURE_2D, null);
}

function initLidarWebGL(
  canvas: HTMLCanvasElement,
  profileCount: number,
): LidarGLBundle | null {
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

  const surface = linkProgram(
    gl,
    LIDAR_SURFACE_VERTEX_SHADER_SOURCE,
    LIDAR_SURFACE_FRAGMENT_SHADER_SOURCE,
  );
  const particle = linkProgram(
    gl,
    LIDAR_PARTICLE_VERTEX_SHADER_SOURCE,
    LIDAR_PARTICLE_FRAGMENT_SHADER_SOURCE,
  );

  if (!surface || !particle) {
    if (surface) {
      gl.deleteProgram(surface.program);
      gl.deleteShader(surface.vert);
      gl.deleteShader(surface.frag);
    }
    if (particle) {
      gl.deleteProgram(particle.program);
      gl.deleteShader(particle.vert);
      gl.deleteShader(particle.frag);
    }
    return null;
  }

  const quadBuffer = gl.createBuffer();
  if (!quadBuffer) {
    gl.deleteProgram(surface.program);
    gl.deleteShader(surface.vert);
    gl.deleteShader(surface.frag);
    gl.deleteProgram(particle.program);
    gl.deleteShader(particle.vert);
    gl.deleteShader(particle.frag);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  const beforeTextures: WebGLTexture[] = [];
  const afterTextures: WebGLTexture[] = [];
  const particleBuffers: WebGLBuffer[] = [];

  for (let i = 0; i < profileCount; i += 1) {
    const bTex = createPlaceholderTexture(gl);
    const aTex = createPlaceholderTexture(gl);
    const pBuf = gl.createBuffer();
    if (!bTex || !aTex || !pBuf) {
      if (bTex) gl.deleteTexture(bTex);
      if (aTex) gl.deleteTexture(aTex);
      if (pBuf) gl.deleteBuffer(pBuf);
      for (const tex of beforeTextures) gl.deleteTexture(tex);
      for (const tex of afterTextures) gl.deleteTexture(tex);
      for (const buf of particleBuffers) gl.deleteBuffer(buf);
      gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(surface.program);
      gl.deleteShader(surface.vert);
      gl.deleteShader(surface.frag);
      gl.deleteProgram(particle.program);
      gl.deleteShader(particle.vert);
      gl.deleteShader(particle.frag);
      return null;
    }
    beforeTextures.push(bTex);
    afterTextures.push(aTex);
    particleBuffers.push(pBuf);
  }

  return {
    gl,
    surfaceProgram: surface.program,
    surfaceVert: surface.vert,
    surfaceFrag: surface.frag,
    surfaceUniforms: {
      uBeforeTex: gl.getUniformLocation(surface.program, "uBeforeTex"),
      uAfterTex: gl.getUniformLocation(surface.program, "uAfterTex"),
      uResolution: gl.getUniformLocation(surface.program, "uResolution"),
      uSubjectRect: gl.getUniformLocation(surface.program, "uSubjectRect"),
      uScanY: gl.getUniformLocation(surface.program, "uScanY"),
      uTime: gl.getUniformLocation(surface.program, "uTime"),
      uTilt: gl.getUniformLocation(surface.program, "uTilt"),
      uPointerPlane: gl.getUniformLocation(surface.program, "uPointerPlane"),
      uPointerActive: gl.getUniformLocation(surface.program, "uPointerActive"),
      uSurfaceVisibility: gl.getUniformLocation(
        surface.program,
        "uSurfaceVisibility",
      ),
      uDissolveBurst: gl.getUniformLocation(surface.program, "uDissolveBurst"),
      uBrandColor: gl.getUniformLocation(surface.program, "uBrandColor"),
      uVoidColor: gl.getUniformLocation(surface.program, "uVoidColor"),
    },
    quadBuffer,
    quadPosAttr: gl.getAttribLocation(surface.program, "aPos"),
    particleProgram: particle.program,
    particleVert: particle.vert,
    particleFrag: particle.frag,
    particleUniforms: {
      uTime: gl.getUniformLocation(particle.program, "uTime"),
      uDpr: gl.getUniformLocation(particle.program, "uDpr"),
      uResolution: gl.getUniformLocation(particle.program, "uResolution"),
      uSubjectRect: gl.getUniformLocation(particle.program, "uSubjectRect"),
      uScanY: gl.getUniformLocation(particle.program, "uScanY"),
      uTilt: gl.getUniformLocation(particle.program, "uTilt"),
      uMorph: gl.getUniformLocation(particle.program, "uMorph"),
      uBurst: gl.getUniformLocation(particle.program, "uBurst"),
      uBrandColor: gl.getUniformLocation(particle.program, "uBrandColor"),
    },
    particleAttrs: {
      fromPos: gl.getAttribLocation(particle.program, "aFromPos"),
      fromLum: gl.getAttribLocation(particle.program, "aFromLum"),
      fromDepth: gl.getAttribLocation(particle.program, "aFromDepth"),
      toPos: gl.getAttribLocation(particle.program, "aToPos"),
      toLum: gl.getAttribLocation(particle.program, "aToLum"),
      toDepth: gl.getAttribLocation(particle.program, "aToDepth"),
      seed: gl.getAttribLocation(particle.program, "aSeed"),
    },
    beforeTextures,
    afterTextures,
    particleBuffers,
    particleCounts: new Array<number>(profileCount).fill(0),
    texturesReady: new Array<boolean>(profileCount).fill(false),
  };
}

function disposeLidarWebGL(bundle: LidarGLBundle | null): void {
  if (!bundle) return;
  const { gl } = bundle;
  if (gl.isContextLost()) return;

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gl.useProgram(null);

  for (const tex of bundle.beforeTextures) gl.deleteTexture(tex);
  for (const tex of bundle.afterTextures) gl.deleteTexture(tex);
  for (const buf of bundle.particleBuffers) gl.deleteBuffer(buf);
  gl.deleteBuffer(bundle.quadBuffer);

  gl.detachShader(bundle.surfaceProgram, bundle.surfaceVert);
  gl.detachShader(bundle.surfaceProgram, bundle.surfaceFrag);
  gl.deleteShader(bundle.surfaceVert);
  gl.deleteShader(bundle.surfaceFrag);
  gl.deleteProgram(bundle.surfaceProgram);

  gl.detachShader(bundle.particleProgram, bundle.particleVert);
  gl.detachShader(bundle.particleProgram, bundle.particleFrag);
  gl.deleteShader(bundle.particleVert);
  gl.deleteShader(bundle.particleFrag);
  gl.deleteProgram(bundle.particleProgram);
}

/**
 * Isolated native WebGL2/WebGL1 dual-pass 3D Lidar Reconstruction engine:
 * - Pass 1: 3D tilted depth-parallax portrait + real-time Sobel pseudo-normal
 *   cursor studio relighting + below-laser Week 01 3D Lidar point-cloud &
 *   topographic contour wireframe + razor-sharp #C8FF00 laser beam.
 * - Pass 2: Silhouette-locked GPU reconstruction sparks & 850ms 3D curl-noise
 *   particle dissolve/reassembly morph between athlete profiles.
 */
export function ProofLidarCanvas({
  profiles,
  activeIndex,
  scanY,
  prefersReducedMotion,
  ariaLabel,
  onScanUpdate,
  className,
  ref,
}: ProofLidarCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglReady, setWebglReady] = useState(false);

  const onScanUpdateRef = useRef(onScanUpdate);
  useEffect(() => {
    onScanUpdateRef.current = onScanUpdate;
  }, [onScanUpdate]);

  const engineRef = useRef({
    currentScanY: clampScanY(scanY),
    targetScanY: clampScanY(scanY),
    manualMode: false,
    targetPointerX: 0,
    targetPointerY: 0,
    pointerX: 0,
    pointerY: 0,
    targetPointerActive: 0,
    pointerActive: 0,
    currentTiltX: 0,
    currentTiltY: 0,
    cssWidth: 1280,
    cssHeight: 800,
    subjectRect: computeSubjectMetricRect(1280, 800),
    activeIdx: activeIndex,
    morphFromIdx: activeIndex,
    morphToIdx: activeIndex,
    morphStartMs: -1,
    morphActive: false,
  });

  useEffect(() => {
    engineRef.current.activeIdx = activeIndex;
    if (!engineRef.current.morphActive) {
      engineRef.current.morphFromIdx = activeIndex;
      engineRef.current.morphToIdx = activeIndex;
    }
  }, [activeIndex]);

  useImperativeHandle(
    ref,
    () => ({
      setTargetScanY(nextScanY: number, immediate = false) {
        const clamped = clampScanY(nextScanY);
        engineRef.current.manualMode = true;
        engineRef.current.targetScanY = clamped;
        if (immediate) {
          engineRef.current.currentScanY = clamped;
        }
      },
      setPointerFromStageRatio(
        nx: number,
        ny: number,
        screenRatioY: number,
        active: boolean,
        driveScan: boolean,
      ) {
        const st = engineRef.current;
        st.targetPointerX = active ? Math.min(1, Math.max(-1, nx)) : 0;
        st.targetPointerY = active ? Math.min(1, Math.max(-1, ny)) : 0;
        st.targetPointerActive = active ? 1 : 0;
        if (active && driveScan) {
          st.manualMode = true;
          st.targetScanY = screenRatioYToPortraitUvY(
            screenRatioY,
            st.subjectRect,
          );
        }
      },
      clearPointer() {
        const st = engineRef.current;
        st.targetPointerX = 0;
        st.targetPointerY = 0;
        st.targetPointerActive = 0;
      },
      setManualMode(manual: boolean) {
        engineRef.current.manualMode = manual;
      },
      triggerProfileMorph(fromIndex: number, toIndex: number) {
        const st = engineRef.current;
        const maxIdx = Math.max(0, profiles.length - 1);
        const safeFrom = Math.min(maxIdx, Math.max(0, fromIndex));
        const safeTo = Math.min(maxIdx, Math.max(0, toIndex));
        if (safeFrom === safeTo) {
          st.activeIdx = safeTo;
          st.morphFromIdx = safeTo;
          st.morphToIdx = safeTo;
          st.morphActive = false;
          return;
        }
        st.activeIdx = safeTo;
        st.morphFromIdx = safeFrom;
        st.morphToIdx = safeTo;
        st.morphStartMs = performance.now();
        st.morphActive = true;
      },
    }),
    [profiles.length],
  );

  useEffect(() => {
    if (prefersReducedMotion) return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || profiles.length === 0) return;

    let disposed = false;
    let contextLost = false;
    let isIntersecting = true;
    let isTabVisible = document.visibilityState !== "hidden";
    let rafId = 0;
    let lastTs = 0;
    let elapsedSec = 0;
    let currentDpr = clampLidarDpr(window.devicePixelRatio || 1);

    const brandRgb = readThemeRgb("--brand", DEFAULT_BRAND_RGB);
    const voidRgb = readThemeRgb("--background", DEFAULT_VOID_RGB);
    const particleBudget = resolveLidarParticleBudget(window.innerWidth);

    const decodedBefore: Array<HTMLImageElement | null> = new Array(
      profiles.length,
    ).fill(null);
    const decodedAfter: Array<HTMLImageElement | null> = new Array(
      profiles.length,
    ).fill(null);
    const sampledClouds: Array<Float32Array | null> = new Array(
      profiles.length,
    ).fill(null);
    const sampledCounts: number[] = new Array(profiles.length).fill(0);

    // Reusable offscreen 2D canvas for fast silhouette particle sampling
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = PARTICLE_SAMPLE_SIZE;
    sampleCanvas.height = PARTICLE_SAMPLE_SIZE;
    const sampleCtx = sampleCanvas.getContext("2d", {
      willReadFrequently: true,
    });

    let bundle = initLidarWebGL(canvas, profiles.length);
    if (!bundle) return;

    const syncCanvasSize = () => {
      if (!bundle || contextLost) return;
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      engineRef.current.cssWidth = width;
      engineRef.current.cssHeight = height;
      engineRef.current.subjectRect = computeSubjectMetricRect(width, height);

      currentDpr = clampLidarDpr(window.devicePixelRatio || 1);
      const backingW = Math.max(1, Math.round(width * currentDpr));
      const backingH = Math.max(1, Math.round(height * currentDpr));
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }
      bundle.gl.viewport(0, 0, backingW, backingH);
    };

    const uploadSampledParticles = (
      targetBundle: LidarGLBundle,
      idx: number,
      img: HTMLImageElement,
    ) => {
      let cloudData = sampledClouds[idx];
      let cloudCount = sampledCounts[idx] ?? 0;

      if (!cloudData && sampleCtx) {
        sampleCtx.clearRect(0, 0, PARTICLE_SAMPLE_SIZE, PARTICLE_SAMPLE_SIZE);
        sampleCtx.drawImage(
          img,
          0,
          0,
          PARTICLE_SAMPLE_SIZE,
          PARTICLE_SAMPLE_SIZE,
        );
        const rgba = sampleCtx.getImageData(
          0,
          0,
          PARTICLE_SAMPLE_SIZE,
          PARTICLE_SAMPLE_SIZE,
        ).data;
        const sampled = sampleSilhouetteParticles(
          rgba,
          PARTICLE_SAMPLE_SIZE,
          PARTICLE_SAMPLE_SIZE,
          particleBudget,
          PROFILE_SEEDS[idx] ?? 0x51c7a93d,
        );
        cloudData = sampled.data;
        cloudCount = sampled.count;
        sampledClouds[idx] = cloudData;
        sampledCounts[idx] = cloudCount;
      }

      const vbo = targetBundle.particleBuffers[idx];
      if (cloudData && cloudCount > 0 && vbo) {
        targetBundle.gl.bindBuffer(targetBundle.gl.ARRAY_BUFFER, vbo);
        targetBundle.gl.bufferData(
          targetBundle.gl.ARRAY_BUFFER,
          cloudData,
          targetBundle.gl.STATIC_DRAW,
        );
        targetBundle.gl.bindBuffer(targetBundle.gl.ARRAY_BUFFER, null);
        targetBundle.particleCounts[idx] = cloudCount;
      }
    };

    const drawFrame = (timestamp: number) => {
      rafId = 0;
      if (
        disposed ||
        !bundle ||
        !shouldEnableLidarWebGL({
          prefersReducedMotion,
          hasWebGL: true,
          contextLost,
        }) ||
        !isIntersecting ||
        !isTabVisible
      ) {
        return;
      }

      const { gl } = bundle;
      if (gl.isContextLost()) return;

      const dtSec =
        lastTs > 0
          ? Math.min(0.05, Math.max(0.001, (timestamp - lastTs) / 1000))
          : 1 / 60;
      lastTs = timestamp;
      elapsedSec += dtSec;

      const st = engineRef.current;

      // Calm continuous optical breathing scan until first pointer/touch/keyboard control
      if (!st.manualMode) {
        st.targetScanY = computeIdleScanY(elapsedSec);
      }

      // Apple-grade critically damped spring feel for laser plane, tilt, and studio light
      st.currentScanY = dampLidarScalar(
        st.currentScanY,
        st.targetScanY,
        10.5,
        dtSec,
      );
      st.pointerX = dampLidarScalar(st.pointerX, st.targetPointerX, 8.5, dtSec);
      st.pointerY = dampLidarScalar(st.pointerY, st.targetPointerY, 8.5, dtSec);
      st.pointerActive = dampLidarScalar(
        st.pointerActive,
        st.targetPointerActive,
        7.5,
        dtSec,
      );
      st.currentTiltX = dampLidarScalar(
        st.currentTiltX,
        st.pointerX * MAX_TILT_YAW_RAD,
        7.2,
        dtSec,
      );
      st.currentTiltY = dampLidarScalar(
        st.currentTiltY,
        st.pointerY * MAX_TILT_PITCH_RAD,
        7.2,
        dtSec,
      );

      // Evaluate 850ms 3D particle dissolve & magnetic reassembly morph
      let morph = 0;
      let burst = 0;
      let surfaceVisibility = 1;
      let surfaceProfileIdx = st.activeIdx;
      let particleFromIdx = st.activeIdx;
      let particleToIdx = st.activeIdx;

      if (st.morphActive && st.morphStartMs >= 0) {
        const phase = computeDissolvePhase(
          timestamp - st.morphStartMs,
          DISSOLVE_DURATION_MS,
        );
        morph = phase.morph;
        burst = phase.burst;
        surfaceVisibility = phase.surfaceVisibility;
        surfaceProfileIdx = phase.showIncomingTextures
          ? st.morphToIdx
          : st.morphFromIdx;
        particleFromIdx = st.morphFromIdx;
        particleToIdx = st.morphToIdx;

        if (!phase.active) {
          st.morphActive = false;
          st.morphFromIdx = st.morphToIdx;
          surfaceProfileIdx = st.morphToIdx;
          particleFromIdx = st.morphToIdx;
          particleToIdx = st.morphToIdx;
          morph = 0;
          burst = 0;
          surfaceVisibility = 1;
        }
      }

      // Notify parent HUD via ref-driven callback (zero forced React re-renders)
      onScanUpdateRef.current?.(
        st.currentScanY,
        scanYToProgress(st.currentScanY),
      );

      const rect = st.subjectRect;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // PASS 1: Full-stage 3D depth-parallax & Lidar reconstruction surface
      if (
        surfaceVisibility > 0.002 &&
        bundle.texturesReady[surfaceProfileIdx]
      ) {
        const beforeTex =
          bundle.beforeTextures[surfaceProfileIdx] ??
          bundle.beforeTextures[0] ??
          null;
        const afterTex =
          bundle.afterTextures[surfaceProfileIdx] ??
          bundle.afterTextures[0] ??
          null;

        gl.disable(gl.BLEND);
        gl.useProgram(bundle.surfaceProgram);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, beforeTex);
        gl.uniform1i(bundle.surfaceUniforms.uBeforeTex, 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, afterTex);
        gl.uniform1i(bundle.surfaceUniforms.uAfterTex, 1);

        const su = bundle.surfaceUniforms;
        gl.uniform2f(su.uResolution, canvas.width, canvas.height);
        gl.uniform4f(su.uSubjectRect, rect[0], rect[1], rect[2], rect[3]);
        gl.uniform1f(su.uScanY, st.currentScanY);
        gl.uniform1f(su.uTime, elapsedSec);
        gl.uniform2f(su.uTilt, st.currentTiltX, st.currentTiltY);
        gl.uniform2f(su.uPointerPlane, st.pointerX, st.pointerY);
        gl.uniform1f(su.uPointerActive, st.pointerActive);
        gl.uniform1f(su.uSurfaceVisibility, surfaceVisibility);
        gl.uniform1f(su.uDissolveBurst, burst);
        gl.uniform3f(su.uBrandColor, brandRgb[0], brandRgb[1], brandRgb[2]);
        gl.uniform3f(su.uVoidColor, voidRgb[0], voidRgb[1], voidRgb[2]);

        if (bundle.quadPosAttr >= 0) {
          gl.bindBuffer(gl.ARRAY_BUFFER, bundle.quadBuffer);
          gl.enableVertexAttribArray(bundle.quadPosAttr);
          gl.vertexAttribPointer(bundle.quadPosAttr, 2, gl.FLOAT, false, 0, 0);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
          gl.disableVertexAttribArray(bundle.quadPosAttr);
        }
      }

      // PASS 2: Silhouette-locked GPU sparks & 3D dissolve/reassembly particles
      const safeFromCount = bundle.particleCounts[particleFromIdx] ?? 0;
      const safeToCount = bundle.particleCounts[particleToIdx] ?? 0;
      const effectiveToIdx = safeToCount > 0 ? particleToIdx : particleFromIdx;
      const drawCount =
        safeFromCount > 0
          ? Math.min(
              safeFromCount,
              bundle.particleCounts[effectiveToIdx] ?? safeFromCount,
            )
          : 0;

      if (drawCount > 0) {
        const fromVbo = bundle.particleBuffers[particleFromIdx];
        const toVbo = bundle.particleBuffers[effectiveToIdx];

        if (fromVbo && toVbo) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.useProgram(bundle.particleProgram);

          const pu = bundle.particleUniforms;
          gl.uniform1f(pu.uTime, elapsedSec);
          gl.uniform1f(pu.uDpr, currentDpr);
          gl.uniform2f(pu.uResolution, canvas.width, canvas.height);
          gl.uniform4f(pu.uSubjectRect, rect[0], rect[1], rect[2], rect[3]);
          gl.uniform1f(pu.uScanY, st.currentScanY);
          gl.uniform2f(pu.uTilt, st.currentTiltX, st.currentTiltY);
          gl.uniform1f(
            pu.uMorph,
            effectiveToIdx === particleFromIdx ? 0 : morph,
          );
          gl.uniform1f(pu.uBurst, burst);
          gl.uniform3f(pu.uBrandColor, brandRgb[0], brandRgb[1], brandRgb[2]);

          const strideBytes =
            LIDAR_PARTICLE_STRIDE_FLOATS * Float32Array.BYTES_PER_ELEMENT;
          const pa = bundle.particleAttrs;

          gl.bindBuffer(gl.ARRAY_BUFFER, fromVbo);
          if (pa.fromPos >= 0) {
            gl.enableVertexAttribArray(pa.fromPos);
            gl.vertexAttribPointer(
              pa.fromPos,
              2,
              gl.FLOAT,
              false,
              strideBytes,
              0,
            );
          }
          if (pa.fromLum >= 0) {
            gl.enableVertexAttribArray(pa.fromLum);
            gl.vertexAttribPointer(
              pa.fromLum,
              1,
              gl.FLOAT,
              false,
              strideBytes,
              8,
            );
          }
          if (pa.fromDepth >= 0) {
            gl.enableVertexAttribArray(pa.fromDepth);
            gl.vertexAttribPointer(
              pa.fromDepth,
              1,
              gl.FLOAT,
              false,
              strideBytes,
              12,
            );
          }
          if (pa.seed >= 0) {
            gl.enableVertexAttribArray(pa.seed);
            gl.vertexAttribPointer(
              pa.seed,
              1,
              gl.FLOAT,
              false,
              strideBytes,
              16,
            );
          }

          gl.bindBuffer(gl.ARRAY_BUFFER, toVbo);
          if (pa.toPos >= 0) {
            gl.enableVertexAttribArray(pa.toPos);
            gl.vertexAttribPointer(
              pa.toPos,
              2,
              gl.FLOAT,
              false,
              strideBytes,
              0,
            );
          }
          if (pa.toLum >= 0) {
            gl.enableVertexAttribArray(pa.toLum);
            gl.vertexAttribPointer(
              pa.toLum,
              1,
              gl.FLOAT,
              false,
              strideBytes,
              8,
            );
          }
          if (pa.toDepth >= 0) {
            gl.enableVertexAttribArray(pa.toDepth);
            gl.vertexAttribPointer(
              pa.toDepth,
              1,
              gl.FLOAT,
              false,
              strideBytes,
              12,
            );
          }

          gl.drawArrays(gl.POINTS, 0, drawCount);

          if (pa.fromPos >= 0) gl.disableVertexAttribArray(pa.fromPos);
          if (pa.fromLum >= 0) gl.disableVertexAttribArray(pa.fromLum);
          if (pa.fromDepth >= 0) gl.disableVertexAttribArray(pa.fromDepth);
          if (pa.toPos >= 0) gl.disableVertexAttribArray(pa.toPos);
          if (pa.toLum >= 0) gl.disableVertexAttribArray(pa.toLum);
          if (pa.toDepth >= 0) gl.disableVertexAttribArray(pa.toDepth);
          if (pa.seed >= 0) gl.disableVertexAttribArray(pa.seed);
          gl.bindBuffer(gl.ARRAY_BUFFER, null);
        }
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const scheduleRender = () => {
      if (
        disposed ||
        rafId !== 0 ||
        !bundle ||
        contextLost ||
        !isIntersecting ||
        !isTabVisible
      ) {
        return;
      }
      lastTs = 0;
      rafId = window.requestAnimationFrame(drawFrame);
    };

    const stopRender = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    syncCanvasSize();

    // Decode all 6 before/after portraits cleanly; sample silhouette particles on after decode
    const loadedImgs: HTMLImageElement[] = [];
    const checkProfileReady = (idx: number) => {
      if (!bundle || contextLost) return;
      if (decodedBefore[idx] && decodedAfter[idx]) {
        bundle.texturesReady[idx] = true;
        if (idx === engineRef.current.activeIdx) {
          setWebglReady(true);
        }
      }
    };

    profiles.forEach((profile, idx) => {
      const bImg = new window.Image();
      bImg.decoding = "async";
      bImg.onload = () => {
        if (disposed) return;
        decodedBefore[idx] = bImg;
        if (bundle && !contextLost) {
          const tex = bundle.beforeTextures[idx];
          if (tex) uploadTextureImage(bundle.gl, tex, bImg);
          checkProfileReady(idx);
        }
      };
      bImg.src = profile.beforeSrc;
      loadedImgs.push(bImg);

      const aImg = new window.Image();
      aImg.decoding = "async";
      aImg.onload = () => {
        if (disposed) return;
        decodedAfter[idx] = aImg;
        if (bundle && !contextLost) {
          const tex = bundle.afterTextures[idx];
          if (tex) uploadTextureImage(bundle.gl, tex, aImg);
          uploadSampledParticles(bundle, idx, aImg);
          checkProfileReady(idx);
        }
      };
      aImg.src = profile.afterSrc;
      loadedImgs.push(aImg);
    });

    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSize();
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isIntersecting = Boolean(entries[0]?.isIntersecting);
        if (isIntersecting) {
          scheduleRender();
        } else {
          stopRender();
        }
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(container);

    const handleVisibility = () => {
      isTabVisible = document.visibilityState !== "hidden";
      if (isTabVisible) {
        scheduleRender();
      } else {
        stopRender();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      stopRender();
      setWebglReady(false);
    };

    const handleContextRestored = () => {
      if (disposed) return;
      contextLost = false;
      bundle = initLidarWebGL(canvas, profiles.length);
      if (!bundle) return;
      syncCanvasSize();

      let activeRestored = false;
      profiles.forEach((_, idx) => {
        if (!bundle) return;
        const bImg = decodedBefore[idx];
        const aImg = decodedAfter[idx];
        const bTex = bundle.beforeTextures[idx];
        const aTex = bundle.afterTextures[idx];
        if (bImg && bTex) uploadTextureImage(bundle.gl, bTex, bImg);
        if (aImg && aTex) {
          uploadTextureImage(bundle.gl, aTex, aImg);
          uploadSampledParticles(bundle, idx, aImg);
        }
        if (bImg && aImg) {
          bundle.texturesReady[idx] = true;
          if (idx === engineRef.current.activeIdx) {
            activeRestored = true;
          }
        }
      });

      if (activeRestored) {
        setWebglReady(true);
      }
      scheduleRender();
    };

    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);

    scheduleRender();

    return () => {
      disposed = true;
      stopRender();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      for (const img of loadedImgs) {
        img.onload = null;
      }
      disposeLidarWebGL(bundle);
      bundle = null;
    };
  }, [profiles, prefersReducedMotion]);

  const safeIdx = Math.min(
    Math.max(0, activeIndex),
    Math.max(0, profiles.length - 1),
  );
  const activeProfile = profiles[safeIdx] ?? profiles[0];
  const showWebGL = !prefersReducedMotion && webglReady;
  const clampedScanPct = Math.min(94, Math.max(6, clampScanY(scanY) * 100));

  return (
    <div
      ref={containerRef}
      data-slot="proof-lidar-stage"
      role="img"
      aria-label={ariaLabel}
      className={cn(
        "relative h-full w-full bg-transparent select-none",
        className,
      )}
    >
      {/* Crisp SSR / Reduced-Motion / No-WebGL high-contrast optical split fallback */}
      {activeProfile ? (
        <div
          data-slot="proof-lidar-fallback"
          aria-hidden={showWebGL}
          className={cn(
            "pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-(--motion-standard) motion-reduce:transition-none lg:justify-start lg:pl-[35%] xl:pl-[33%]",
            showWebGL ? "opacity-0" : "opacity-100",
          )}
        >
          <div className="relative aspect-square h-[92%] max-h-[680px] w-full max-w-[680px]">
            <div
              className="relative h-full w-full"
              style={FALLBACK_PORTRAIT_MASK_STYLE}
            >
              {/* Below laser: Week 01 stylized obsidian monochrome Lidar fallback */}
              <Image
                src={activeProfile.beforeSrc}
                alt={activeProfile.beforeAlt}
                width={960}
                height={960}
                sizes="(max-width: 1023px) 92vw, 680px"
                className="absolute inset-0 h-full w-full object-contain opacity-65 brightness-75 contrast-125 grayscale"
              />

              {/* Above laser: Week 12/16 crisp studio portrait */}
              <div
                className="absolute inset-0"
                style={{
                  clipPath: `inset(0 0 ${(100 - clampedScanPct).toFixed(2)}% 0)`,
                }}
              >
                <Image
                  src={activeProfile.afterSrc}
                  alt={activeProfile.afterAlt}
                  width={960}
                  height={960}
                  sizes="(max-width: 1023px) 92vw, 680px"
                  className="h-full w-full object-contain"
                />
              </div>
            </div>

            {/* Razor-sharp #C8FF00 horizontal reconstruction laser beam */}
            <div
              aria-hidden="true"
              style={{ top: `${clampedScanPct.toFixed(2)}%` }}
              className="pointer-events-none absolute right-[16%] left-[16%] h-[1.5px] -translate-y-1/2 bg-brand shadow-[0_0_14px_color-mix(in_srgb,var(--brand)_75%,transparent)]"
            />
          </div>
        </div>
      ) : null}

      {/* Native WebGL2/WebGL1 Multi-Pass 3D Lidar Reconstruction Canvas */}
      <canvas
        ref={canvasRef}
        data-slot="proof-lidar-canvas"
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-(--motion-standard) motion-reduce:transition-none",
          showWebGL ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

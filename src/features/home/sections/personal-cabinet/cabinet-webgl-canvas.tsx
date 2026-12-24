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
  CABINET_BOWL_CENTER,
  CABINET_HOTSPOT_MAP,
  CABINET_PLATE_HEIGHT,
  CABINET_PLATE_WIDTH,
  computeCabinetCoverTransform,
  computeMagneticLock,
  evaluatePrWeek,
  findNearestHotspot,
  getModeTargetWeights,
  LOAD_TIER_PROFILES,
  MAGNETIC_COMPACT_GAP_CENTER,
  MAGNETIC_GAP_CENTER,
  mapImageToStage,
  mapStageToImage,
  PR_VAULT_COMPACT_BOUNDS,
  PR_VAULT_STAGE_BOUNDS,
  type CabinetHotspotId,
  type CabinetModeId,
  type LoadTierId,
} from "@/features/home/sections/personal-cabinet/cabinet-data";
import {
  CABINET_FRAGMENT_SHADER_SOURCE,
  CABINET_VERTEX_SHADER_SOURCE,
  clampCabinetDpr,
  dampCabinetScalar,
  shouldEnableCabinetWebGL,
} from "@/features/home/sections/personal-cabinet/cabinet-shaders";
import { cn } from "@/lib/utils";

type WebGLContext = WebGL2RenderingContext | WebGLRenderingContext;

export type CabinetStageDimensions = Readonly<{
  width: number;
  height: number;
}>;

export type CabinetLiveTelemetry = Readonly<{
  hoveredHotspotId: CabinetHotspotId | null;
  prWeekIndex: number;
  prCursorX: number;
  magneticLock: number;
}>;

export type CabinetWebGLCanvasHandle = Readonly<{
  setPointer: (stageX: number, stageY: number, active: boolean) => void;
  focusHotspot: (hotspotId: CabinetHotspotId | null) => void;
}>;

export type CabinetWebGLCanvasProps = Readonly<{
  imageSrc: string;
  imageAlt: string;
  activeMode: CabinetModeId;
  loadTier: LoadTierId;
  selectedHotspotId: CabinetHotspotId | null;
  prefersReducedMotion: boolean;
  compact?: boolean;
  ariaLabel: string;
  className?: string;
  onStageResize?: (dims: CabinetStageDimensions) => void;
  onTelemetryChange?: (telemetry: CabinetLiveTelemetry) => void;
  ref?: Ref<CabinetWebGLCanvasHandle>;
}>;

type CabinetUniforms = Readonly<{
  uNutritionTex: WebGLUniformLocation | null;
  uResolution: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uModeWeights: WebGLUniformLocation | null;
  uLensPos: WebGLUniformLocation | null;
  uLensRadius: WebGLUniformLocation | null;
  uPointerPos: WebGLUniformLocation | null;
  uPointerVel: WebGLUniformLocation | null;
  uLoadIntensity: WebGLUniformLocation | null;
  uCoverScale: WebGLUniformLocation | null;
  uCoverOffset: WebGLUniformLocation | null;
  uBowlStagePos: WebGLUniformLocation | null;
  uPrCursorX: WebGLUniformLocation | null;
  uMagneticLock: WebGLUniformLocation | null;
  uCompact: WebGLUniformLocation | null;
  uBrandColor: WebGLUniformLocation | null;
  uVoidColor: WebGLUniformLocation | null;
}>;

type CabinetGLBundle = {
  gl: WebGLContext;
  program: WebGLProgram;
  vertexShader: WebGLShader;
  fragmentShader: WebGLShader;
  quadBuffer: WebGLBuffer;
  posAttr: number;
  texture: WebGLTexture;
  uniforms: CabinetUniforms;
};

const DEFAULT_BRAND_RGB: readonly [number, number, number] = [200 / 255, 1, 0];
const DEFAULT_VOID_RGB: readonly [number, number, number] = [
  9 / 255,
  10 / 255,
  12 / 255,
];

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
    new Uint8Array([9, 10, 12, 255]),
  );
  gl.bindTexture(gl.TEXTURE_2D, null);
  return tex;
}

function uploadNutritionTexture(
  gl: WebGLContext,
  texture: WebGLTexture,
  image: HTMLImageElement,
): void {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.bindTexture(gl.TEXTURE_2D, null);
}

function initCabinetGL(canvas: HTMLCanvasElement): CabinetGLBundle | null {
  const attrs: WebGLContextAttributes = {
    alpha: false,
    antialias: true,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false,
  };

  const gl =
    canvas.getContext("webgl2", attrs) ?? canvas.getContext("webgl", attrs);
  if (!gl) return null;

  const vertexShader = compileShader(
    gl,
    gl.VERTEX_SHADER,
    CABINET_VERTEX_SHADER_SOURCE,
  );
  const fragmentShader = compileShader(
    gl,
    gl.FRAGMENT_SHADER,
    CABINET_FRAGMENT_SHADER_SOURCE,
  );
  if (!vertexShader || !fragmentShader) {
    if (vertexShader) gl.deleteShader(vertexShader);
    if (fragmentShader) gl.deleteShader(fragmentShader);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  const quadBuffer = gl.createBuffer();
  const texture = createPlaceholderTexture(gl);
  if (!quadBuffer || !texture) {
    if (quadBuffer) gl.deleteBuffer(quadBuffer);
    if (texture) gl.deleteTexture(texture);
    gl.deleteProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  const posAttr = gl.getAttribLocation(program, "aPos");
  const uniforms: CabinetUniforms = {
    uNutritionTex: gl.getUniformLocation(program, "uNutritionTex"),
    uResolution: gl.getUniformLocation(program, "uResolution"),
    uTime: gl.getUniformLocation(program, "uTime"),
    uModeWeights: gl.getUniformLocation(program, "uModeWeights"),
    uLensPos: gl.getUniformLocation(program, "uLensPos"),
    uLensRadius: gl.getUniformLocation(program, "uLensRadius"),
    uPointerPos: gl.getUniformLocation(program, "uPointerPos"),
    uPointerVel: gl.getUniformLocation(program, "uPointerVel"),
    uLoadIntensity: gl.getUniformLocation(program, "uLoadIntensity"),
    uCoverScale: gl.getUniformLocation(program, "uCoverScale"),
    uCoverOffset: gl.getUniformLocation(program, "uCoverOffset"),
    uBowlStagePos: gl.getUniformLocation(program, "uBowlStagePos"),
    uPrCursorX: gl.getUniformLocation(program, "uPrCursorX"),
    uMagneticLock: gl.getUniformLocation(program, "uMagneticLock"),
    uCompact: gl.getUniformLocation(program, "uCompact"),
    uBrandColor: gl.getUniformLocation(program, "uBrandColor"),
    uVoidColor: gl.getUniformLocation(program, "uVoidColor"),
  };

  return {
    gl,
    program,
    vertexShader,
    fragmentShader,
    quadBuffer,
    posAttr,
    texture,
    uniforms,
  };
}

function disposeCabinetGL(bundle: CabinetGLBundle): void {
  const { gl } = bundle;
  gl.useProgram(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.deleteTexture(bundle.texture);
  gl.deleteBuffer(bundle.quadBuffer);
  gl.deleteProgram(bundle.program);
  gl.deleteShader(bundle.vertexShader);
  gl.deleteShader(bundle.fragmentShader);
}

/**
 * Isolated native WebGL2/WebGL1 multi-mode optical stage canvas for Section 05.
 * Handles curl-noise pointer-perturbed steam, Leica barrel-refraction optical
 * lens (monochrome -> color + Sobel edge shimmer), procedural PR force surface,
 * and procedural dual-node magnetic coach-student sync with zero per-frame React
 * re-renders, strict DPR clamping [1, 2], IntersectionObserver + visibilitychange
 * rAF pause, and full context-loss/disposal safety.
 */
export function CabinetWebGLCanvas({
  imageSrc,
  imageAlt,
  activeMode,
  loadTier,
  selectedHotspotId,
  prefersReducedMotion,
  compact = false,
  ariaLabel,
  className,
  onStageResize,
  onTelemetryChange,
  ref,
}: CabinetWebGLCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglReady, setWebglReady] = useState(false);

  const activeModeRef = useRef<CabinetModeId>(activeMode);
  const loadTierRef = useRef<LoadTierId>(loadTier);
  const lockedHotspotRef = useRef<CabinetHotspotId | null>(selectedHotspotId);
  const compactRef = useRef<boolean>(compact);
  const onStageResizeRef = useRef(onStageResize);
  const onTelemetryChangeRef = useRef(onTelemetryChange);

  const pointerTargetRef = useRef({
    x: CABINET_BOWL_CENTER.x,
    y: CABINET_BOWL_CENTER.y,
    prevX: CABINET_BOWL_CENTER.x,
    prevY: CABINET_BOWL_CENTER.y,
    vx: 0,
    vy: 0,
    active: false,
  });

  useEffect(() => {
    activeModeRef.current = activeMode;
  }, [activeMode]);

  useEffect(() => {
    loadTierRef.current = loadTier;
  }, [loadTier]);

  useEffect(() => {
    lockedHotspotRef.current = selectedHotspotId;
  }, [selectedHotspotId]);

  useEffect(() => {
    compactRef.current = compact;
  }, [compact]);

  useEffect(() => {
    onStageResizeRef.current = onStageResize;
  }, [onStageResize]);

  useEffect(() => {
    onTelemetryChangeRef.current = onTelemetryChange;
  }, [onTelemetryChange]);

  useImperativeHandle(
    ref,
    () => ({
      setPointer: (stageX: number, stageY: number, active: boolean) => {
        const clampedX = Math.min(1, Math.max(0, stageX));
        const clampedY = Math.min(1, Math.max(0, stageY));
        const state = pointerTargetRef.current;
        if (active && state.active) {
          const dx = clampedX - state.prevX;
          const dy = clampedY - state.prevY;
          state.vx = Math.min(2.2, Math.max(-2.2, state.vx * 0.55 + dx * 28));
          state.vy = Math.min(2.2, Math.max(-2.2, state.vy * 0.55 + dy * 28));
        }
        state.prevX = clampedX;
        state.prevY = clampedY;
        state.x = clampedX;
        state.y = clampedY;
        state.active = active;
      },
      focusHotspot: (hotspotId: CabinetHotspotId | null) => {
        lockedHotspotRef.current = hotspotId;
      },
    }),
    [],
  );

  // Measure container size for both WebGL and reduced-motion/HUD calibration
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const emitSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        onStageResizeRef.current?.({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    emitSize();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(emitSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Unified 3-mode WebGL2/WebGL1 shader lifecycle
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    if (
      !shouldEnableCabinetWebGL({
        prefersReducedMotion,
        hasWebGL: true,
        contextLost: false,
      })
    ) {
      return;
    }

    let disposed = false;
    let contextLost = false;
    let bundle: CabinetGLBundle | null = initCabinetGL(canvas);
    if (!bundle) {
      return;
    }

    let decodedImage: HTMLImageElement | null = null;
    let stageW = Math.max(1, container.clientWidth);
    let stageH = Math.max(1, container.clientHeight);
    let isIntersecting = true;
    let isDocumentVisible = document.visibilityState !== "hidden";
    let rafId = 0;
    let lastTimestamp = 0;
    let elapsedSec = 0;

    const brandRgb = readThemeRgb("--brand", DEFAULT_BRAND_RGB);
    const voidRgb = readThemeRgb("--background", DEFAULT_VOID_RGB);

    const initialWeights = getModeTargetWeights(activeModeRef.current);
    const sim = {
      w0: initialWeights[0],
      w1: initialWeights[1],
      w2: initialWeights[2],
      lensX: CABINET_BOWL_CENTER.x,
      lensY: CABINET_BOWL_CENTER.y,
      pointerX: CABINET_BOWL_CENTER.x,
      pointerY: CABINET_BOWL_CENTER.y,
      velX: 0,
      velY: 0,
      loadIntensity: LOAD_TIER_PROFILES[loadTierRef.current].loadIntensity,
      prCursorX: 1,
      magneticLock: 0.42,
    };

    let lastEmittedHotspot: CabinetHotspotId | null = null;
    let lastEmittedWeek = 7;
    let lastEmittedLockBucket = -1;

    const syncCanvasSize = () => {
      if (!bundle) return;
      const rect = container.getBoundingClientRect();
      stageW = Math.max(1, Math.round(rect.width));
      stageH = Math.max(1, Math.round(rect.height));
      const dpr = clampCabinetDpr(window.devicePixelRatio || 1);
      const backingW = Math.max(1, Math.round(stageW * dpr));
      const backingH = Math.max(1, Math.round(stageH * dpr));
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }
      bundle.gl.viewport(0, 0, backingW, backingH);
    };

    const drawFrame = (now: number) => {
      rafId = 0;
      if (
        disposed ||
        contextLost ||
        !bundle ||
        !isIntersecting ||
        !isDocumentVisible
      ) {
        return;
      }

      const dtSec =
        lastTimestamp === 0
          ? 1 / 60
          : Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      elapsedSec += dtSec;

      const isCompact = compactRef.current;
      const cover = computeCabinetCoverTransform(stageW, stageH, isCompact);
      const bowlStage = mapImageToStage(
        CABINET_BOWL_CENTER.x,
        CABINET_BOWL_CENTER.y,
        cover,
      );

      // Smooth damped 3-mode weight morphing
      const [tw0, tw1, tw2] = getModeTargetWeights(activeModeRef.current);
      sim.w0 = dampCabinetScalar(sim.w0, tw0, 7.5, dtSec);
      sim.w1 = dampCabinetScalar(sim.w1, tw1, 7.5, dtSec);
      sim.w2 = dampCabinetScalar(sim.w2, tw2, 7.5, dtSec);

      // Smooth damped training-load steam buoyancy scalar
      const targetLoad = LOAD_TIER_PROFILES[loadTierRef.current].loadIntensity;
      sim.loadIntensity = dampCabinetScalar(
        sim.loadIntensity,
        targetLoad,
        6.5,
        dtSec,
      );

      // Leica optical lens target: direct pointer > tapped hotspot > calm idle figure-8 orbit
      const pTarget = pointerTargetRef.current;
      let targetLensX: number;
      let targetLensY: number;

      if (pTarget.active) {
        targetLensX = pTarget.x;
        targetLensY = pTarget.y;
      } else if (lockedHotspotRef.current) {
        const hs = CABINET_HOTSPOT_MAP[lockedHotspotRef.current];
        const mapped = mapImageToStage(hs.x, hs.y, cover);
        targetLensX = mapped.x;
        targetLensY = mapped.y;
      } else {
        const orbitScaleX = isCompact ? 0.08 : 0.068;
        const orbitScaleY = isCompact ? 0.065 : 0.054;
        targetLensX = bowlStage.x + Math.sin(elapsedSec * 0.56) * orbitScaleX;
        targetLensY =
          bowlStage.y +
          Math.sin(elapsedSec * 1.12) *
            Math.cos(elapsedSec * 0.56) *
            orbitScaleY;
      }

      sim.lensX = dampCabinetScalar(sim.lensX, targetLensX, 11.5, dtSec);
      sim.lensY = dampCabinetScalar(sim.lensY, targetLensY, 11.5, dtSec);

      const activePointerX = pTarget.active ? pTarget.x : sim.lensX;
      const activePointerY = pTarget.active ? pTarget.y : sim.lensY;
      sim.pointerX = dampCabinetScalar(sim.pointerX, activePointerX, 13, dtSec);
      sim.pointerY = dampCabinetScalar(sim.pointerY, activePointerY, 13, dtSec);

      // Decay & damp pointer velocity for physically curling procedural steam
      const velDecay = Math.exp(-7.5 * dtSec);
      pTarget.vx *= velDecay;
      pTarget.vy *= velDecay;
      sim.velX = dampCabinetScalar(sim.velX, pTarget.vx, 12, dtSec);
      sim.velY = dampCabinetScalar(sim.velY, pTarget.vy, 12, dtSec);

      // Mode 02 PR cursor X
      const prBounds = isCompact
        ? PR_VAULT_COMPACT_BOUNDS
        : PR_VAULT_STAGE_BOUNDS;
      let targetPrX = sim.prCursorX;
      if (activeModeRef.current === "prVault") {
        if (pTarget.active) {
          targetPrX = Math.min(
            1,
            Math.max(
              0,
              (pTarget.x - prBounds.leftX) /
                Math.max(0.001, prBounds.rightX - prBounds.leftX),
            ),
          );
        } else {
          targetPrX = 1;
        }
      }
      sim.prCursorX = dampCabinetScalar(sim.prCursorX, targetPrX, 12, dtSec);

      // Mode 03 Dual-Node magnetic coupling lock
      const gapCenter = isCompact
        ? MAGNETIC_COMPACT_GAP_CENTER
        : MAGNETIC_GAP_CENTER;
      let targetLock = 0.42;
      if (activeModeRef.current === "coachSync") {
        if (pTarget.active) {
          targetLock = computeMagneticLock(pTarget.x, pTarget.y, gapCenter);
        } else {
          targetLock = 0.36 + 0.34 * (0.5 + 0.5 * Math.sin(elapsedSec * 1.15));
        }
      }
      sim.magneticLock = dampCabinetScalar(
        sim.magneticLock,
        targetLock,
        9.5,
        dtSec,
      );

      // Emit discrete telemetry updates only when discrete state changes
      if (activeModeRef.current === "nutrition") {
        const lensImg = mapStageToImage(sim.lensX, sim.lensY, cover);
        const nearest = findNearestHotspot(lensImg.x, lensImg.y, 0.145);
        const nextId = nearest ? nearest.id : null;
        if (nextId !== lastEmittedHotspot) {
          lastEmittedHotspot = nextId;
          onTelemetryChangeRef.current?.({
            hoveredHotspotId: nextId,
            prWeekIndex: lastEmittedWeek,
            prCursorX: sim.prCursorX,
            magneticLock: sim.magneticLock,
          });
        }
      } else if (activeModeRef.current === "prVault") {
        const week = evaluatePrWeek(sim.prCursorX);
        if (week.weekIndex !== lastEmittedWeek) {
          lastEmittedWeek = week.weekIndex;
          onTelemetryChangeRef.current?.({
            hoveredHotspotId: lastEmittedHotspot,
            prWeekIndex: week.weekIndex,
            prCursorX: week.normalizedX,
            magneticLock: sim.magneticLock,
          });
        }
      } else {
        const lockBucket = Math.round(sim.magneticLock * 24);
        if (lockBucket !== lastEmittedLockBucket) {
          lastEmittedLockBucket = lockBucket;
          onTelemetryChangeRef.current?.({
            hoveredHotspotId: lastEmittedHotspot,
            prWeekIndex: lastEmittedWeek,
            prCursorX: sim.prCursorX,
            magneticLock: sim.magneticLock,
          });
        }
      }

      const { gl, program, uniforms, quadBuffer, posAttr, texture } = bundle;
      gl.useProgram(program);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(uniforms.uNutritionTex, 0);

      gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
      gl.uniform1f(uniforms.uTime, elapsedSec);
      gl.uniform3f(uniforms.uModeWeights, sim.w0, sim.w1, sim.w2);
      gl.uniform2f(uniforms.uLensPos, sim.lensX, sim.lensY);
      gl.uniform1f(uniforms.uLensRadius, isCompact ? 0.185 : 0.138);
      gl.uniform2f(uniforms.uPointerPos, sim.pointerX, sim.pointerY);
      gl.uniform2f(uniforms.uPointerVel, sim.velX, sim.velY);
      gl.uniform1f(uniforms.uLoadIntensity, sim.loadIntensity);
      gl.uniform2f(uniforms.uCoverScale, cover.uvScaleX, cover.uvScaleY);
      gl.uniform2f(uniforms.uCoverOffset, cover.uvOffsetX, cover.uvOffsetY);
      gl.uniform2f(uniforms.uBowlStagePos, bowlStage.x, bowlStage.y);
      gl.uniform1f(uniforms.uPrCursorX, sim.prCursorX);
      gl.uniform1f(uniforms.uMagneticLock, sim.magneticLock);
      gl.uniform1f(uniforms.uCompact, isCompact ? 1.0 : 0.0);
      gl.uniform3f(uniforms.uBrandColor, brandRgb[0], brandRgb[1], brandRgb[2]);
      gl.uniform3f(uniforms.uVoidColor, voidRgb[0], voidRgb[1], voidRgb[2]);

      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.enableVertexAttribArray(posAttr);
      gl.vertexAttribPointer(posAttr, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const scheduleRender = () => {
      if (
        disposed ||
        contextLost ||
        !bundle ||
        !isIntersecting ||
        !isDocumentVisible ||
        rafId !== 0
      ) {
        return;
      }
      lastTimestamp = 0;
      rafId = window.requestAnimationFrame(drawFrame);
    };

    const stopRender = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    syncCanvasSize();

    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => {
      if (disposed) return;
      decodedImage = img;
      if (bundle && !contextLost) {
        uploadNutritionTexture(bundle.gl, bundle.texture, img);
        setWebglReady(true);
        scheduleRender();
      }
    };
    img.src = imageSrc;

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            syncCanvasSize();
          })
        : null;
    resizeObserver?.observe(container);

    const intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              isIntersecting = Boolean(entry?.isIntersecting);
              if (isIntersecting) {
                scheduleRender();
              } else {
                stopRender();
              }
            },
            { threshold: 0.01 },
          )
        : null;
    intersectionObserver?.observe(container);

    const handleVisibilityChange = () => {
      isDocumentVisible = document.visibilityState !== "hidden";
      if (isDocumentVisible) {
        scheduleRender();
      } else {
        stopRender();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      stopRender();
      setWebglReady(false);
    };

    const handleContextRestored = () => {
      if (disposed) return;
      contextLost = false;
      bundle = initCabinetGL(canvas);
      if (!bundle) return;
      syncCanvasSize();
      if (decodedImage) {
        uploadNutritionTexture(bundle.gl, bundle.texture, decodedImage);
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
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      img.onload = null;
      if (bundle) {
        disposeCabinetGL(bundle);
        bundle = null;
      }
    };
  }, [imageSrc, prefersReducedMotion]);

  const showWebGL = !prefersReducedMotion && webglReady;
  const focusHotspot = selectedHotspotId
    ? CABINET_HOTSPOT_MAP[selectedHotspotId]
    : CABINET_HOTSPOT_MAP.steak;
  const fallbackVisible = !showWebGL && activeMode === "nutrition";
  const focusPercentX = `${(focusHotspot.x * 100).toFixed(1)}%`;
  const focusPercentY = `${(focusHotspot.y * 100).toFixed(1)}%`;

  return (
    <div
      ref={containerRef}
      data-slot="cabinet-stage-visual"
      role="img"
      aria-label={ariaLabel}
      className={cn(
        "relative h-full w-full overflow-hidden bg-background select-none",
        className,
      )}
    >
      {/* Static / Reduced-Motion monochrome + Leica optical focus reveal */}
      <div
        data-slot="cabinet-static-fallback"
        aria-hidden={showWebGL || activeMode !== "nutrition"}
        className={cn(
          "pointer-events-none absolute inset-0 transition-opacity duration-(--motion-standard)",
          fallbackVisible ? "opacity-100" : "opacity-0",
        )}
      >
        <Image
          src={imageSrc}
          alt={imageAlt}
          width={CABINET_PLATE_WIDTH}
          height={CABINET_PLATE_HEIGHT}
          sizes={compact ? "100vw" : "100vw"}
          className="h-full w-full object-cover object-[82%_50%] brightness-[0.88] contrast-[1.06] grayscale"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            clipPath: `circle(${compact ? "18%" : "13.5%"} at ${focusPercentX} ${focusPercentY})`,
          }}
        >
          <Image
            src={imageSrc}
            alt=""
            width={CABINET_PLATE_WIDTH}
            height={CABINET_PLATE_HEIGHT}
            sizes="100vw"
            className="h-full w-full object-cover object-[82%_50%]"
          />
        </div>
        {/* Seamless 4-edge obsidian feathering matching WebGL vignette */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: compact
              ? "radial-gradient(ellipse 92% 90% at 62% 52%, transparent 58%, #090a0c 100%)"
              : "linear-gradient(90deg, #090a0c 0%, #090a0c 30%, transparent 50%, transparent 91%, #090a0c 100%), linear-gradient(180deg, #090a0c 0%, transparent 11%, transparent 89%, #090a0c 100%)",
          }}
        />
      </div>

      {/* Unified 3-mode native WebGL2/WebGL1 optical canvas */}
      <canvas
        ref={canvasRef}
        data-slot="cabinet-webgl-canvas"
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-(--motion-standard)",
          showWebGL ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
  clampAnatomyDpr,
  computeFitScale,
  dampValue,
  FIBER_FRAGMENT_SHADER_SOURCE,
  FIBER_VERTEX_SHADER_SOURCE,
  PARTICLE_FRAGMENT_SHADER_SOURCE,
  PARTICLE_STRIDE_FLOATS,
  PARTICLE_VERTEX_SHADER_SOURCE,
  resolveParticleBudget,
  sampleAnatomyParticles,
  shouldEnableAnatomyWebGL,
} from "@/features/home/sections/training-architecture/anatomy-shaders";
import {
  ANATOMY_ZONE_REGIONS,
  hitTestMuscleZone,
  mapContainerPointToPlateUv,
  MUSCLE_ZONE_IDS,
  MUSCLE_ZONE_INDEX,
  type MuscleZoneId,
  type ZoneLoadTuple,
} from "@/features/home/sections/training-architecture/anatomy-zones";
import { cn } from "@/lib/utils";

type WebGLContext = WebGL2RenderingContext | WebGLRenderingContext;

type FiberUniforms = Readonly<{
  uTexture: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uZoneLoad: WebGLUniformLocation | null;
  uHoveredZone: WebGLUniformLocation | null;
  uSelectedZone: WebGLUniformLocation | null;
  uPointerUv: WebGLUniformLocation | null;
  uPointerActive: WebGLUniformLocation | null;
  uTilt: WebGLUniformLocation | null;
  uFitScale: WebGLUniformLocation | null;
  uBrandColor: WebGLUniformLocation | null;
  uVoidColor: WebGLUniformLocation | null;
}>;

type ParticleUniforms = Readonly<{
  uTime: WebGLUniformLocation | null;
  uDpr: WebGLUniformLocation | null;
  uTilt: WebGLUniformLocation | null;
  uFitScale: WebGLUniformLocation | null;
  uZoneLoad: WebGLUniformLocation | null;
  uHoveredZone: WebGLUniformLocation | null;
  uSelectedZone: WebGLUniformLocation | null;
  uPointerUv: WebGLUniformLocation | null;
  uPointerActive: WebGLUniformLocation | null;
  uBrandColor: WebGLUniformLocation | null;
}>;

type AnatomyGLResources = {
  gl: WebGLContext;
  fiberProgram: WebGLProgram;
  fiberVertexShader: WebGLShader;
  fiberFragmentShader: WebGLShader;
  fiberUniforms: FiberUniforms;
  quadBuffer: WebGLBuffer;
  quadUvAttr: number;
  particleProgram: WebGLProgram;
  particleVertexShader: WebGLShader;
  particleFragmentShader: WebGLShader;
  particleUniforms: ParticleUniforms;
  particleBuffer: WebGLBuffer;
  particleCount: number;
  particleAttrs: Readonly<{
    pos: number;
    lum: number;
    zone: number;
    phase: number;
    depth: number;
    zoneWeight: number;
  }>;
  texture: WebGLTexture;
  textureReady: boolean;
};

const DEFAULT_BRAND_RGB: readonly [number, number, number] = [200 / 255, 1, 0];
const DEFAULT_VOID_RGB: readonly [number, number, number] = [
  9 / 255,
  10 / 255,
  12 / 255,
];

const MAX_TILT_YAW_RAD = (7 * Math.PI) / 180;
const MAX_TILT_PITCH_RAD = (4 * Math.PI) / 180;
const MAX_CHAMBER_SHIFT_X_PX = 10;
const MAX_CHAMBER_SHIFT_Y_PX = 5;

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

function readThemeColorRgb(
  cssVar: string,
  fallback: readonly [number, number, number],
): readonly [number, number, number] {
  if (typeof window === "undefined") return fallback;
  const value = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(cssVar);
  return parseHexToRgb(value, fallback);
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

function createShaderProgram(
  gl: WebGLContext,
  vertexSource: string,
  fragmentSource: string,
): Readonly<{
  program: WebGLProgram;
  vertexShader: WebGLShader;
  fragmentShader: WebGLShader;
}> | null {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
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

  return { program, vertexShader, fragmentShader };
}

function initAnatomyWebGL(
  canvas: HTMLCanvasElement,
): AnatomyGLResources | null {
  // Transparent premultiplied-alpha context so pure obsidian void exposes the
  // Porsche wind-tunnel chamber behind the figure while the body occludes cleanly.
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

  const fiber = createShaderProgram(
    gl,
    FIBER_VERTEX_SHADER_SOURCE,
    FIBER_FRAGMENT_SHADER_SOURCE,
  );
  const particle = createShaderProgram(
    gl,
    PARTICLE_VERTEX_SHADER_SOURCE,
    PARTICLE_FRAGMENT_SHADER_SOURCE,
  );
  if (!fiber || !particle) {
    if (fiber) {
      gl.deleteProgram(fiber.program);
      gl.deleteShader(fiber.vertexShader);
      gl.deleteShader(fiber.fragmentShader);
    }
    if (particle) {
      gl.deleteProgram(particle.program);
      gl.deleteShader(particle.vertexShader);
      gl.deleteShader(particle.fragmentShader);
    }
    return null;
  }

  const quadBuffer = gl.createBuffer();
  const particleBuffer = gl.createBuffer();
  const texture = gl.createTexture();
  if (!quadBuffer || !particleBuffer || !texture) {
    if (quadBuffer) gl.deleteBuffer(quadBuffer);
    if (particleBuffer) gl.deleteBuffer(particleBuffer);
    if (texture) gl.deleteTexture(texture);
    gl.deleteProgram(fiber.program);
    gl.deleteShader(fiber.vertexShader);
    gl.deleteShader(fiber.fragmentShader);
    gl.deleteProgram(particle.program);
    gl.deleteShader(particle.vertexShader);
    gl.deleteShader(particle.fragmentShader);
    return null;
  }

  // Full UV quad [0..1, 0..1]
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]),
    gl.STATIC_DRAW,
  );
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  // Initialize 1x1 black placeholder texture until WebP image uploads
  gl.bindTexture(gl.TEXTURE_2D, texture);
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

  return {
    gl,
    fiberProgram: fiber.program,
    fiberVertexShader: fiber.vertexShader,
    fiberFragmentShader: fiber.fragmentShader,
    fiberUniforms: {
      uTexture: gl.getUniformLocation(fiber.program, "uTexture"),
      uTime: gl.getUniformLocation(fiber.program, "uTime"),
      uZoneLoad:
        gl.getUniformLocation(fiber.program, "uZoneLoad[0]") ??
        gl.getUniformLocation(fiber.program, "uZoneLoad"),
      uHoveredZone: gl.getUniformLocation(fiber.program, "uHoveredZone"),
      uSelectedZone: gl.getUniformLocation(fiber.program, "uSelectedZone"),
      uPointerUv: gl.getUniformLocation(fiber.program, "uPointerUv"),
      uPointerActive: gl.getUniformLocation(fiber.program, "uPointerActive"),
      uTilt: gl.getUniformLocation(fiber.program, "uTilt"),
      uFitScale: gl.getUniformLocation(fiber.program, "uFitScale"),
      uBrandColor: gl.getUniformLocation(fiber.program, "uBrandColor"),
      uVoidColor: gl.getUniformLocation(fiber.program, "uVoidColor"),
    },
    quadBuffer,
    quadUvAttr: gl.getAttribLocation(fiber.program, "aUv"),
    particleProgram: particle.program,
    particleVertexShader: particle.vertexShader,
    particleFragmentShader: particle.fragmentShader,
    particleUniforms: {
      uTime: gl.getUniformLocation(particle.program, "uTime"),
      uDpr: gl.getUniformLocation(particle.program, "uDpr"),
      uTilt: gl.getUniformLocation(particle.program, "uTilt"),
      uFitScale: gl.getUniformLocation(particle.program, "uFitScale"),
      uZoneLoad:
        gl.getUniformLocation(particle.program, "uZoneLoad[0]") ??
        gl.getUniformLocation(particle.program, "uZoneLoad"),
      uHoveredZone: gl.getUniformLocation(particle.program, "uHoveredZone"),
      uSelectedZone: gl.getUniformLocation(particle.program, "uSelectedZone"),
      uPointerUv: gl.getUniformLocation(particle.program, "uPointerUv"),
      uPointerActive: gl.getUniformLocation(particle.program, "uPointerActive"),
      uBrandColor: gl.getUniformLocation(particle.program, "uBrandColor"),
    },
    particleBuffer,
    particleCount: 0,
    particleAttrs: {
      pos: gl.getAttribLocation(particle.program, "aPos"),
      lum: gl.getAttribLocation(particle.program, "aLuminance"),
      zone: gl.getAttribLocation(particle.program, "aZoneId"),
      phase: gl.getAttribLocation(particle.program, "aPhase"),
      depth: gl.getAttribLocation(particle.program, "aDepth"),
      zoneWeight: gl.getAttribLocation(particle.program, "aZoneWeight"),
    },
    texture,
    textureReady: false,
  };
}

function disposeAnatomyWebGL(resources: AnatomyGLResources | null): void {
  if (!resources) return;
  const { gl } = resources;
  if (gl.isContextLost()) return;

  // Clean unbind-before-delete GPU disposal
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.useProgram(null);

  gl.deleteBuffer(resources.quadBuffer);
  gl.deleteBuffer(resources.particleBuffer);
  gl.deleteTexture(resources.texture);

  gl.detachShader(resources.fiberProgram, resources.fiberVertexShader);
  gl.detachShader(resources.fiberProgram, resources.fiberFragmentShader);
  gl.deleteShader(resources.fiberVertexShader);
  gl.deleteShader(resources.fiberFragmentShader);
  gl.deleteProgram(resources.fiberProgram);

  gl.detachShader(resources.particleProgram, resources.particleVertexShader);
  gl.detachShader(resources.particleProgram, resources.particleFragmentShader);
  gl.deleteShader(resources.particleVertexShader);
  gl.deleteShader(resources.particleFragmentShader);
  gl.deleteProgram(resources.particleProgram);
}

function uploadAnatomyImageToGpu(
  resources: AnatomyGLResources,
  image: HTMLImageElement,
  viewportWidth: number,
): void {
  const { gl } = resources;
  if (gl.isContextLost()) return;

  gl.bindTexture(gl.TEXTURE_2D, resources.texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.bindTexture(gl.TEXTURE_2D, null);
  resources.textureReady = true;

  // Sample real anatomical fiber coordinates via an offscreen 2D canvas
  const sampleW = 420;
  const sampleH = 560;
  const offscreen = document.createElement("canvas");
  offscreen.width = sampleW;
  offscreen.height = sampleH;
  const ctx = offscreen.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;

  ctx.drawImage(image, 0, 0, sampleW, sampleH);
  const pixelData = ctx.getImageData(0, 0, sampleW, sampleH).data;
  const budget = resolveParticleBudget(viewportWidth);
  const sampled = sampleAnatomyParticles(pixelData, sampleW, sampleH, budget);

  gl.bindBuffer(gl.ARRAY_BUFFER, resources.particleBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, sampled.data, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  resources.particleCount = sampled.count;
}

function resetChamberParallax(
  chamberRef: RefObject<HTMLDivElement | null> | undefined,
): void {
  const el = chamberRef?.current;
  if (!el) return;
  el.style.setProperty("--chamber-x", "0px");
  el.style.setProperty("--chamber-y", "0px");
}

export type AnatomyWebGLCanvasProps = Readonly<{
  zoneLoads: ZoneLoadTuple;
  hoveredZone: MuscleZoneId | null;
  selectedZone: MuscleZoneId | null;
  imageSrc: string;
  imageAlt: string;
  ariaLabel: string;
  onHoverZoneChange: (zone: MuscleZoneId | null) => void;
  onSelectZone: (zone: MuscleZoneId) => void;
  /**
   * Optional DOM ref for `WindTunnelBackdrop` opposing optical parallax
   * (`±10px` X, `±5px` Y written directly inside the existing rAF loop).
   */
  chamberParallaxRef?: RefObject<HTMLDivElement | null>;
  /**
   * Optional outer stage container ref used for smooth full-section fine-
   * pointer parallax tilt and opposing backdrop shift.
   */
  stageSurfaceRef?: RefObject<HTMLDivElement | null>;
  className?: string;
}>;

/**
 * Isolated native WebGL2/WebGL1 dual-pass 3D anatomical fiber & micro-particle
 * sculpture. Stays mounted across mode and custom set updates, smoothly
 * damping `uZoneLoad[5]`, 3D pointer parallax tilt, cursor ripple, and
 * opposing wind-tunnel chamber parallax inside `requestAnimationFrame` with
 * zero per-frame React re-renders.
 */
export function AnatomyWebGLCanvas({
  zoneLoads,
  hoveredZone,
  selectedZone,
  imageSrc,
  imageAlt,
  ariaLabel,
  onHoverZoneChange,
  onSelectZone,
  chamberParallaxRef,
  stageSurfaceRef,
  className,
}: AnatomyWebGLCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglReady, setWebglReady] = useState(false);

  // Live uniform target refs (updated synchronously without remounting WebGL)
  const targetLoadsRef = useRef<ZoneLoadTuple>(zoneLoads);
  const hoveredZoneRef = useRef<MuscleZoneId | null>(hoveredZone);
  const selectedZoneRef = useRef<MuscleZoneId | null>(selectedZone);
  const hoverCallbackRef = useRef(onHoverZoneChange);
  const selectCallbackRef = useRef(onSelectZone);
  const chamberParallaxRefHolder = useRef(chamberParallaxRef);
  const stageSurfaceRefHolder = useRef(stageSurfaceRef);

  useEffect(() => {
    targetLoadsRef.current = zoneLoads;
  }, [zoneLoads]);

  useEffect(() => {
    hoveredZoneRef.current = hoveredZone;
  }, [hoveredZone]);

  useEffect(() => {
    selectedZoneRef.current = selectedZone;
  }, [selectedZone]);

  useEffect(() => {
    hoverCallbackRef.current = onHoverZoneChange;
    selectCallbackRef.current = onSelectZone;
  }, [onHoverZoneChange, onSelectZone]);

  useEffect(() => {
    chamberParallaxRefHolder.current = chamberParallaxRef;
    stageSurfaceRefHolder.current = stageSurfaceRef;
  }, [chamberParallaxRef, stageSurfaceRef]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const parallaxSurface = stageSurfaceRefHolder.current?.current ?? container;

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let prefersReducedMotion = reducedMotionQuery.matches;
    let tabVisible = document.visibilityState !== "hidden";
    let inViewport = true;
    let contextLost = false;
    let rafId: number | null = null;
    let resources: AnatomyGLResources | null = null;
    let loadedImage: HTMLImageElement | null = null;
    let currentDpr = clampAnatomyDpr(window.devicePixelRatio || 1);
    let startTimestamp = performance.now();

    const brandRgb = readThemeColorRgb("--brand", DEFAULT_BRAND_RGB);
    const voidRgb = readThemeColorRgb("--background", DEFAULT_VOID_RGB);

    // Smoothly damped animation state inside rAF (zero React re-renders)
    const dampedLoads = new Float32Array(targetLoadsRef.current);
    let targetTiltX = 0;
    let targetTiltY = 0;
    let currentTiltX = 0;
    let currentTiltY = 0;
    let targetPointerU = 0.5;
    let targetPointerV = 0.5;
    let currentPointerU = 0.5;
    let currentPointerV = 0.5;
    let targetPointerActive = 0;
    let currentPointerActive = 0;
    let lastReportedHover: MuscleZoneId | null = null;

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const resizeCanvas = () => {
      if (!resources) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      currentDpr = clampAnatomyDpr(window.devicePixelRatio || 1);
      const nextWidth = Math.max(1, Math.round(rect.width * currentDpr));
      const nextHeight = Math.max(1, Math.round(rect.height * currentDpr));
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
      }
      resources.gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const renderFrame = (timestamp: number) => {
      rafId = null;
      if (
        !resources ||
        !resources.textureReady ||
        !inViewport ||
        !tabVisible ||
        !shouldEnableAnatomyWebGL({
          prefersReducedMotion,
          hasWebGL: true,
          contextLost,
        })
      ) {
        return;
      }

      const { gl } = resources;
      if (gl.isContextLost()) return;

      const elapsed = (timestamp - startTimestamp) * 0.001;

      // Damped muscle zone loads (60fps fluid transitions across modes & set clicks)
      const targets = targetLoadsRef.current;
      for (let i = 0; i < 5; i += 1) {
        dampedLoads[i] = dampValue(dampedLoads[i] ?? 0, targets[i] ?? 0, 0.11);
      }

      // Damped 3D parallax tilt (±7° yaw, ±4° pitch)
      currentTiltX = dampValue(currentTiltX, targetTiltX, 0.075);
      currentTiltY = dampValue(currentTiltY, targetTiltY, 0.075);
      currentPointerU = dampValue(currentPointerU, targetPointerU, 0.14);
      currentPointerV = dampValue(currentPointerV, targetPointerV, 0.14);
      currentPointerActive = dampValue(
        currentPointerActive,
        targetPointerActive,
        0.1,
      );

      // Opposing optical parallax on WindTunnelBackdrop (±10px X, ±5px Y, zero React re-renders)
      const chamberEl = chamberParallaxRefHolder.current?.current;
      if (chamberEl) {
        const normTiltX = currentTiltX / MAX_TILT_YAW_RAD;
        const normTiltY = currentTiltY / MAX_TILT_PITCH_RAD;
        const shiftX = (-normTiltX * MAX_CHAMBER_SHIFT_X_PX).toFixed(2);
        const shiftY = (-normTiltY * MAX_CHAMBER_SHIFT_Y_PX).toFixed(2);
        chamberEl.style.setProperty("--chamber-x", `${shiftX}px`);
        chamberEl.style.setProperty("--chamber-y", `${shiftY}px`);
      }

      const hoveredIndex =
        hoveredZoneRef.current !== null
          ? MUSCLE_ZONE_INDEX[hoveredZoneRef.current]
          : -1;
      const selectedIndex =
        selectedZoneRef.current !== null
          ? MUSCLE_ZONE_INDEX[selectedZoneRef.current]
          : -1;

      const [fitX, fitY] = computeFitScale(canvas.width, canvas.height);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // PASS 1: Striation-preserving fiber-locked volumetric quad (premultiplied alpha)
      gl.disable(gl.BLEND);
      gl.useProgram(resources.fiberProgram);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, resources.texture);

      const fu = resources.fiberUniforms;
      if (fu.uTexture) gl.uniform1i(fu.uTexture, 0);
      if (fu.uTime) gl.uniform1f(fu.uTime, elapsed);
      if (fu.uZoneLoad) gl.uniform1fv(fu.uZoneLoad, dampedLoads);
      if (fu.uHoveredZone) gl.uniform1f(fu.uHoveredZone, hoveredIndex);
      if (fu.uSelectedZone) gl.uniform1f(fu.uSelectedZone, selectedIndex);
      if (fu.uPointerUv) {
        gl.uniform2f(fu.uPointerUv, currentPointerU, currentPointerV);
      }
      if (fu.uPointerActive) {
        gl.uniform1f(fu.uPointerActive, currentPointerActive);
      }
      if (fu.uTilt) gl.uniform2f(fu.uTilt, currentTiltX, currentTiltY);
      if (fu.uFitScale) gl.uniform2f(fu.uFitScale, fitX, fitY);
      if (fu.uBrandColor) {
        gl.uniform3f(fu.uBrandColor, brandRgb[0], brandRgb[1], brandRgb[2]);
      }
      if (fu.uVoidColor) {
        gl.uniform3f(fu.uVoidColor, voidRgb[0], voidRgb[1], voidRgb[2]);
      }

      if (resources.quadUvAttr >= 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, resources.quadBuffer);
        gl.enableVertexAttribArray(resources.quadUvAttr);
        gl.vertexAttribPointer(resources.quadUvAttr, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.disableVertexAttribArray(resources.quadUvAttr);
      }

      // PASS 2: Fine calibrated 3D micro-particles (gl.POINTS, premultiplied over-blend)
      if (resources.particleCount > 0) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(resources.particleProgram);

        const pu = resources.particleUniforms;
        if (pu.uTime) gl.uniform1f(pu.uTime, elapsed);
        if (pu.uDpr) gl.uniform1f(pu.uDpr, currentDpr);
        if (pu.uTilt) gl.uniform2f(pu.uTilt, currentTiltX, currentTiltY);
        if (pu.uFitScale) gl.uniform2f(pu.uFitScale, fitX, fitY);
        if (pu.uZoneLoad) gl.uniform1fv(pu.uZoneLoad, dampedLoads);
        if (pu.uHoveredZone) gl.uniform1f(pu.uHoveredZone, hoveredIndex);
        if (pu.uSelectedZone) gl.uniform1f(pu.uSelectedZone, selectedIndex);
        if (pu.uPointerUv) {
          gl.uniform2f(pu.uPointerUv, currentPointerU, currentPointerV);
        }
        if (pu.uPointerActive) {
          gl.uniform1f(pu.uPointerActive, currentPointerActive);
        }
        if (pu.uBrandColor) {
          gl.uniform3f(pu.uBrandColor, brandRgb[0], brandRgb[1], brandRgb[2]);
        }

        const strideBytes =
          PARTICLE_STRIDE_FLOATS * Float32Array.BYTES_PER_ELEMENT;
        const attrs = resources.particleAttrs;
        gl.bindBuffer(gl.ARRAY_BUFFER, resources.particleBuffer);

        if (attrs.pos >= 0) {
          gl.enableVertexAttribArray(attrs.pos);
          gl.vertexAttribPointer(attrs.pos, 2, gl.FLOAT, false, strideBytes, 0);
        }
        if (attrs.lum >= 0) {
          gl.enableVertexAttribArray(attrs.lum);
          gl.vertexAttribPointer(attrs.lum, 1, gl.FLOAT, false, strideBytes, 8);
        }
        if (attrs.zone >= 0) {
          gl.enableVertexAttribArray(attrs.zone);
          gl.vertexAttribPointer(
            attrs.zone,
            1,
            gl.FLOAT,
            false,
            strideBytes,
            12,
          );
        }
        if (attrs.phase >= 0) {
          gl.enableVertexAttribArray(attrs.phase);
          gl.vertexAttribPointer(
            attrs.phase,
            1,
            gl.FLOAT,
            false,
            strideBytes,
            16,
          );
        }
        if (attrs.depth >= 0) {
          gl.enableVertexAttribArray(attrs.depth);
          gl.vertexAttribPointer(
            attrs.depth,
            1,
            gl.FLOAT,
            false,
            strideBytes,
            20,
          );
        }
        if (attrs.zoneWeight >= 0) {
          gl.enableVertexAttribArray(attrs.zoneWeight);
          gl.vertexAttribPointer(
            attrs.zoneWeight,
            1,
            gl.FLOAT,
            false,
            strideBytes,
            24,
          );
        }

        gl.drawArrays(gl.POINTS, 0, resources.particleCount);

        if (attrs.pos >= 0) gl.disableVertexAttribArray(attrs.pos);
        if (attrs.lum >= 0) gl.disableVertexAttribArray(attrs.lum);
        if (attrs.zone >= 0) gl.disableVertexAttribArray(attrs.zone);
        if (attrs.phase >= 0) gl.disableVertexAttribArray(attrs.phase);
        if (attrs.depth >= 0) gl.disableVertexAttribArray(attrs.depth);
        if (attrs.zoneWeight >= 0) {
          gl.disableVertexAttribArray(attrs.zoneWeight);
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const syncLoop = () => {
      const canRun =
        Boolean(resources?.textureReady) &&
        inViewport &&
        tabVisible &&
        shouldEnableAnatomyWebGL({
          prefersReducedMotion,
          hasWebGL: Boolean(resources),
          contextLost,
        });

      if (canRun) {
        if (rafId === null) {
          rafId = window.requestAnimationFrame(renderFrame);
        }
      } else {
        stopLoop();
      }
    };

    const mountWebGL = () => {
      if (prefersReducedMotion || resources) return;
      const next = initAnatomyWebGL(canvas);
      if (!next) {
        setWebglReady(false);
        return;
      }
      resources = next;
      startTimestamp = performance.now();
      resizeCanvas();

      if (loadedImage) {
        uploadAnatomyImageToGpu(next, loadedImage, window.innerWidth);
        setWebglReady(true);
        syncLoop();
        return;
      }

      const img = new window.Image();
      img.decoding = "async";
      img.onload = () => {
        loadedImage = img;
        if (!resources || resources !== next) return;
        uploadAnatomyImageToGpu(next, img, window.innerWidth);
        setWebglReady(true);
        syncLoop();
      };
      img.src = imageSrc;
    };

    const teardownWebGL = () => {
      stopLoop();
      resetChamberParallax(chamberParallaxRefHolder.current);
      disposeAnatomyWebGL(resources);
      resources = null;
      setWebglReady(false);
    };

    // Stage-wide fine-pointer parallax (disabled on touch and reduced motion)
    const handleStagePointerMove = (event: PointerEvent) => {
      if (prefersReducedMotion || event.pointerType === "touch") return;
      const rect = parallaxSurface.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const normX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const normY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      const clampedX = Math.min(1, Math.max(-1, normX));
      const clampedY = Math.min(1, Math.max(-1, normY));

      targetTiltX = clampedX * MAX_TILT_YAW_RAD;
      targetTiltY = clampedY * MAX_TILT_PITCH_RAD;
    };

    const handleStagePointerLeave = () => {
      targetTiltX = 0;
      targetTiltY = 0;
    };

    // Plate-local magnetic ripple & precision anatomical muscle hit-testing
    const handleFigurePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const plateUv = mapContainerPointToPlateUv(
        event.clientX,
        event.clientY,
        rect,
      );
      if (plateUv) {
        targetPointerU = Math.min(1, Math.max(0, plateUv.x));
        targetPointerV = Math.min(1, Math.max(0, plateUv.y));
        targetPointerActive = 1;
        const zone = hitTestMuscleZone(plateUv.x, plateUv.y);
        if (zone !== lastReportedHover) {
          lastReportedHover = zone;
          hoverCallbackRef.current(zone);
        }
      }
    };

    const handleFigurePointerLeave = () => {
      targetPointerActive = 0;
      if (lastReportedHover !== null) {
        lastReportedHover = null;
        hoverCallbackRef.current(null);
      }
    };

    const handlePointerClick = (event: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const plateUv = mapContainerPointToPlateUv(
        event.clientX,
        event.clientY,
        rect,
      );
      if (!plateUv) return;
      const zone = hitTestMuscleZone(plateUv.x, plateUv.y);
      if (zone) {
        selectCallbackRef.current(zone);
      }
    };

    const handleVisibilityChange = () => {
      tabVisible = document.visibilityState !== "hidden";
      syncLoop();
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      stopLoop();
      resetChamberParallax(chamberParallaxRefHolder.current);
      resources = null;
      setWebglReady(false);
    };

    const handleContextRestored = () => {
      contextLost = false;
      mountWebGL();
    };

    const handleReducedMotionChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
      if (prefersReducedMotion) {
        teardownWebGL();
      } else {
        mountWebGL();
      }
    };

    const intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              inViewport = entries.some((entry) => entry.isIntersecting);
              syncLoop();
            },
            { threshold: 0 },
          )
        : null;

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => resizeCanvas())
        : null;

    intersectionObserver?.observe(canvas);
    resizeObserver?.observe(canvas);
    parallaxSurface.addEventListener("pointermove", handleStagePointerMove, {
      passive: true,
    });
    parallaxSurface.addEventListener("pointerleave", handleStagePointerLeave, {
      passive: true,
    });
    container.addEventListener("pointermove", handleFigurePointerMove, {
      passive: true,
    });
    container.addEventListener("pointerleave", handleFigurePointerLeave, {
      passive: true,
    });
    container.addEventListener("click", handlePointerClick);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);
    reducedMotionQuery.addEventListener("change", handleReducedMotionChange);

    if (!prefersReducedMotion) {
      mountWebGL();
    } else {
      resetChamberParallax(chamberParallaxRefHolder.current);
    }

    return () => {
      stopLoop();
      resetChamberParallax(chamberParallaxRefHolder.current);
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      parallaxSurface.removeEventListener(
        "pointermove",
        handleStagePointerMove,
      );
      parallaxSurface.removeEventListener(
        "pointerleave",
        handleStagePointerLeave,
      );
      container.removeEventListener("pointermove", handleFigurePointerMove);
      container.removeEventListener("pointerleave", handleFigurePointerLeave);
      container.removeEventListener("click", handlePointerClick);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      reducedMotionQuery.removeEventListener(
        "change",
        handleReducedMotionChange,
      );
      disposeAnatomyWebGL(resources);
      resources = null;
    };
  }, [imageSrc]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      data-slot="anatomy-sculpture-viewport"
      data-webgl-ready={webglReady ? "true" : "false"}
      className={cn(
        "relative h-full w-full select-none",
        hoveredZone ? "cursor-pointer" : "cursor-default",
        className,
      )}
    >
      {/* Static SSR + Reduced-Motion + No-WebGL tightly bounded fiber-masked fallback */}
      <div
        data-slot="anatomy-static-fallback"
        aria-hidden={webglReady ? "true" : undefined}
        className={cn(
          "pointer-events-none absolute inset-0 flex items-center justify-center mix-blend-lighten transition-opacity duration-500 motion-reduce:transition-none",
          webglReady ? "opacity-0" : "opacity-100",
        )}
      >
        <div className="relative isolate aspect-[3/4] h-full max-h-full max-w-full overflow-hidden bg-black">
          <Image
            src={imageSrc}
            alt={imageAlt}
            width={840}
            height={1120}
            sizes="(max-width: 1024px) 90vw, 560px"
            className="h-full w-full object-contain"
          />

          {/* Tightly bounded static Kinetic Lime zone tint (pure black void stays 0,0,0) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 mix-blend-multiply"
          >
            {MUSCLE_ZONE_IDS.map((zone) => {
              const idx = MUSCLE_ZONE_INDEX[zone];
              const intensity = Math.min(
                1,
                (zoneLoads[idx] ?? 0) +
                  (selectedZone === zone ? 0.34 : 0) +
                  (hoveredZone === zone ? 0.22 : 0),
              );
              if (intensity <= 0.12) return null;
              return ANATOMY_ZONE_REGIONS[zone].map((lobe, lobeIdx) => (
                <span
                  key={`${zone}-${lobeIdx}`}
                  style={{
                    left: `${(lobe.cx * 100).toFixed(2)}%`,
                    top: `${(lobe.cy * 100).toFixed(2)}%`,
                    width: `${(lobe.rx * 195).toFixed(2)}%`,
                    height: `${(lobe.ry * 195).toFixed(2)}%`,
                    opacity: Number(
                      (intensity * lobe.weight * 0.92).toFixed(3),
                    ),
                    transform: `translate(-50%, -50%) rotate(${(
                      (lobe.rot * 180) /
                      Math.PI
                    ).toFixed(1)}deg)`,
                    background:
                      "radial-gradient(closest-side, var(--brand) 0%, color-mix(in srgb, var(--brand) 76%, transparent) 46%, transparent 88%)",
                  }}
                  className="pointer-events-none absolute rounded-full"
                />
              ));
            })}
            {/* Sternal midline divider keeping left/right pectorals crisply separated in fallback */}
            <span
              style={{
                left: "50%",
                top: "28%",
                width: "2.2%",
                height: "13%",
                transform: "translate(-50%, -50%)",
                background:
                  "linear-gradient(90deg, transparent 0%, #FFFFFF 50%, transparent 100%)",
              }}
              className="pointer-events-none absolute"
            />
          </div>
        </div>
      </div>

      {/* Dual-Pass Native WebGL2/WebGL1 Striated Fiber & Fine Micro-Particle Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-slot="anatomy-webgl-canvas"
        data-webgl-active={webglReady ? "true" : "false"}
        className={cn(
          "pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500 motion-reduce:hidden",
          webglReady ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

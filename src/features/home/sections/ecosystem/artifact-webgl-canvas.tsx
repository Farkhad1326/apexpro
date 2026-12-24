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
  ARTIFACT_FRAGMENT_SHADER_SOURCE,
  ARTIFACT_VERTEX_SHADER_SOURCE,
  clampArtifactDpr,
  dampScalar,
  resolveGhostIndices,
  shouldEnableArtifactWebGL,
} from "@/features/home/sections/ecosystem/artifact-shaders";
import { computeScrollModuleState } from "@/features/home/sections/ecosystem/ecosystem-data";
import { cn } from "@/lib/utils";

type WebGLContext = WebGL2RenderingContext | WebGLRenderingContext;

export type ArtifactTextureSpec = Readonly<{
  id: string;
  src: string;
  alt: string;
}>;

export type ArtifactWebGLCanvasHandle = Readonly<{
  setScrollState: (
    progress: number,
    velocity: number,
    transitionPulse: number,
  ) => void;
  setPointer: (nx: number, ny: number, active: boolean) => void;
}>;

export type ArtifactWebGLCanvasProps = Readonly<{
  artifacts: readonly ArtifactTextureSpec[];
  activeIndex: number;
  prefersReducedMotion: boolean;
  ariaLabel: string;
  className?: string;
  ref?: Ref<ArtifactWebGLCanvasHandle>;
}>;

type ArtifactUniforms = Readonly<{
  uCurrTex: WebGLUniformLocation | null;
  uNextTex: WebGLUniformLocation | null;
  uGhostLeftTex: WebGLUniformLocation | null;
  uGhostRightTex: WebGLUniformLocation | null;
  uResolution: WebGLUniformLocation | null;
  uBlend: WebGLUniformLocation | null;
  uVelocity: WebGLUniformLocation | null;
  uTransitionPulse: WebGLUniformLocation | null;
  uFloatY: WebGLUniformLocation | null;
  uTilt: WebGLUniformLocation | null;
  uPointer: WebGLUniformLocation | null;
  uStageScale: WebGLUniformLocation | null;
  uBrandColor: WebGLUniformLocation | null;
}>;

type GLBundle = {
  gl: WebGLContext;
  program: WebGLProgram;
  vertexShader: WebGLShader;
  fragmentShader: WebGLShader;
  quadBuffer: WebGLBuffer;
  posAttr: number;
  uniforms: ArtifactUniforms;
  textures: WebGLTexture[];
};

const DEFAULT_BRAND_RGB: readonly [number, number, number] = [200 / 255, 1, 0];
const MAX_TILT_RAD = (5 * Math.PI) / 180;
const FLOAT_AMPLITUDE_PX = 6;
const FLOAT_RAD_PER_SEC = 1.35;

const RADIAL_FEATHER_STYLE = {
  maskImage:
    "radial-gradient(ellipse 68% 68% at 50% 50%, #000 54%, transparent 94%)",
  WebkitMaskImage:
    "radial-gradient(ellipse 68% 68% at 50% 50%, #000 54%, transparent 94%)",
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

function initArtifactGL(
  canvas: HTMLCanvasElement,
  textureCount: number,
): GLBundle | null {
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

  const vertexShader = compileShader(
    gl,
    gl.VERTEX_SHADER,
    ARTIFACT_VERTEX_SHADER_SOURCE,
  );
  const fragmentShader = compileShader(
    gl,
    gl.FRAGMENT_SHADER,
    ARTIFACT_FRAGMENT_SHADER_SOURCE,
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
  if (!quadBuffer) {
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

  const textures: WebGLTexture[] = [];
  for (let i = 0; i < textureCount; i += 1) {
    const tex = createPlaceholderTexture(gl);
    if (!tex) {
      for (const created of textures) {
        gl.deleteTexture(created);
      }
      gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      return null;
    }
    textures.push(tex);
  }

  const posAttr = gl.getAttribLocation(program, "aPos");
  const uniforms: ArtifactUniforms = {
    uCurrTex: gl.getUniformLocation(program, "uCurrTex"),
    uNextTex: gl.getUniformLocation(program, "uNextTex"),
    uGhostLeftTex: gl.getUniformLocation(program, "uGhostLeftTex"),
    uGhostRightTex: gl.getUniformLocation(program, "uGhostRightTex"),
    uResolution: gl.getUniformLocation(program, "uResolution"),
    uBlend: gl.getUniformLocation(program, "uBlend"),
    uVelocity: gl.getUniformLocation(program, "uVelocity"),
    uTransitionPulse: gl.getUniformLocation(program, "uTransitionPulse"),
    uFloatY: gl.getUniformLocation(program, "uFloatY"),
    uTilt: gl.getUniformLocation(program, "uTilt"),
    uPointer: gl.getUniformLocation(program, "uPointer"),
    uStageScale: gl.getUniformLocation(program, "uStageScale"),
    uBrandColor: gl.getUniformLocation(program, "uBrandColor"),
  };

  return {
    gl,
    program,
    vertexShader,
    fragmentShader,
    quadBuffer,
    posAttr,
    uniforms,
    textures,
  };
}

function disposeArtifactGL(bundle: GLBundle): void {
  const { gl } = bundle;
  for (let unit = 0; unit < 4; unit += 1) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gl.useProgram(null);
  for (const tex of bundle.textures) {
    gl.deleteTexture(tex);
  }
  gl.deleteBuffer(bundle.quadBuffer);
  gl.detachShader(bundle.program, bundle.vertexShader);
  gl.detachShader(bundle.program, bundle.fragmentShader);
  gl.deleteShader(bundle.vertexShader);
  gl.deleteShader(bundle.fragmentShader);
  gl.deleteProgram(bundle.program);
}

function uploadImageTexture(
  gl: WebGLContext,
  texture: WebGLTexture,
  image: HTMLImageElement,
): void {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.bindTexture(gl.TEXTURE_2D, null);
}

export function ArtifactWebGLCanvas({
  artifacts,
  activeIndex,
  prefersReducedMotion,
  ariaLabel,
  className,
  ref,
}: ArtifactWebGLCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglReady, setWebglReady] = useState(false);

  const count = artifacts.length;
  const initialProgress =
    count > 1 ? Math.min(1, Math.max(0, activeIndex / (count - 1))) : 0;

  const stateRef = useRef({
    progress: initialProgress,
    velocity: 0,
    transitionPulse: 0,
    targetPointerX: 0,
    targetPointerY: 0,
    pointerX: 0,
    pointerY: 0,
    pointerActive: false,
    cssWidth: 640,
    cssHeight: 640,
  });

  useImperativeHandle(
    ref,
    () => ({
      setScrollState(progress: number, velocity: number, pulse: number) {
        stateRef.current.progress = Number.isFinite(progress)
          ? Math.min(1, Math.max(0, progress))
          : 0;
        stateRef.current.velocity = Number.isFinite(velocity)
          ? Math.min(1, Math.max(-1, velocity))
          : 0;
        stateRef.current.transitionPulse = Number.isFinite(pulse)
          ? Math.min(1, Math.max(0, pulse))
          : 0;
      },
      setPointer(nx: number, ny: number, active: boolean) {
        stateRef.current.targetPointerX = active
          ? Math.min(1, Math.max(-1, nx))
          : 0;
        stateRef.current.targetPointerY = active
          ? Math.min(1, Math.max(-1, ny))
          : 0;
        stateRef.current.pointerActive = active;
      },
    }),
    [],
  );

  useEffect(() => {
    if (prefersReducedMotion) return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || artifacts.length === 0) return;

    let disposed = false;
    let contextLost = false;
    let isIntersecting = true;
    let isDocumentVisible = document.visibilityState !== "hidden";
    let rafId = 0;
    let lastTimestamp = 0;
    let elapsedSec = 0;
    let uploadedCount = 0;

    const brandRgb = readBrandRgb();
    const decodedImages: Array<HTMLImageElement | null> = new Array(
      artifacts.length,
    ).fill(null);

    let bundle = initArtifactGL(canvas, artifacts.length);
    if (!bundle) return;

    const syncCanvasSize = () => {
      if (!bundle || contextLost) return;
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      stateRef.current.cssWidth = width;
      stateRef.current.cssHeight = height;

      const dpr = clampArtifactDpr(window.devicePixelRatio || 1);
      const backingW = Math.max(1, Math.round(width * dpr));
      const backingH = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }
      bundle.gl.viewport(0, 0, backingW, backingH);
    };

    const drawFrame = (timestamp: number) => {
      rafId = 0;
      if (
        disposed ||
        !bundle ||
        !shouldEnableArtifactWebGL({
          prefersReducedMotion,
          hasWebGL: true,
          contextLost,
        }) ||
        !isIntersecting ||
        !isDocumentVisible
      ) {
        return;
      }

      const dtSec =
        lastTimestamp > 0
          ? Math.min(0.05, Math.max(0.001, (timestamp - lastTimestamp) / 1000))
          : 1 / 60;
      lastTimestamp = timestamp;
      elapsedSec += dtSec;

      const st = stateRef.current;
      st.pointerX = dampScalar(st.pointerX, st.targetPointerX, 7.5, dtSec);
      st.pointerY = dampScalar(st.pointerY, st.targetPointerY, 7.5, dtSec);

      const { gl, program, quadBuffer, posAttr, uniforms, textures } = bundle;
      const scrollState = computeScrollModuleState(
        st.progress,
        artifacts.length,
      );
      const ghosts = resolveGhostIndices(
        scrollState.activeIndex,
        scrollState.nextIndex,
        scrollState.blend,
        artifacts.length,
      );

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);

      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      if (posAttr >= 0) {
        gl.enableVertexAttribArray(posAttr);
        gl.vertexAttribPointer(posAttr, 2, gl.FLOAT, false, 0, 0);
      }

      const fallbackTex = textures[0] ?? null;
      const currTex = textures[scrollState.activeIndex] ?? fallbackTex;
      const nextTex = textures[scrollState.nextIndex] ?? currTex;
      const leftTex = textures[ghosts.leftIndex] ?? currTex;
      const rightTex = textures[ghosts.rightIndex] ?? currTex;

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, currTex);
      gl.uniform1i(uniforms.uCurrTex, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, nextTex);
      gl.uniform1i(uniforms.uNextTex, 1);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, leftTex);
      gl.uniform1i(uniforms.uGhostLeftTex, 2);

      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, rightTex);
      gl.uniform1i(uniforms.uGhostRightTex, 3);

      const aspect = canvas.width / Math.max(1, canvas.height);
      const stageScale = aspect >= 1.15 ? 0.66 : Math.min(0.86, aspect * 0.88);
      const floatNdc =
        (Math.sin(elapsedSec * FLOAT_RAD_PER_SEC) * FLOAT_AMPLITUDE_PX * 2) /
        Math.max(240, st.cssHeight);

      gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
      gl.uniform1f(uniforms.uBlend, scrollState.blend);
      gl.uniform1f(uniforms.uVelocity, st.velocity);
      gl.uniform1f(uniforms.uTransitionPulse, st.transitionPulse);
      gl.uniform1f(uniforms.uFloatY, floatNdc);
      gl.uniform2f(
        uniforms.uTilt,
        st.pointerX * MAX_TILT_RAD,
        -st.pointerY * MAX_TILT_RAD,
      );
      gl.uniform2f(uniforms.uPointer, st.pointerX, st.pointerY);
      gl.uniform1f(uniforms.uStageScale, stageScale);
      gl.uniform3f(uniforms.uBrandColor, brandRgb[0], brandRgb[1], brandRgb[2]);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = window.requestAnimationFrame(drawFrame);
    };

    const scheduleRender = () => {
      if (
        disposed ||
        rafId !== 0 ||
        !bundle ||
        contextLost ||
        !isIntersecting ||
        !isDocumentVisible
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

    const loadedImgs: HTMLImageElement[] = [];
    artifacts.forEach((artifact, index) => {
      const img = new window.Image();
      img.decoding = "async";
      img.onload = () => {
        if (disposed) return;
        decodedImages[index] = img;
        if (bundle && !contextLost) {
          const targetTex = bundle.textures[index];
          if (targetTex) {
            uploadImageTexture(bundle.gl, targetTex, img);
            uploadedCount += 1;
            if (uploadedCount === 1) {
              setWebglReady(true);
            }
          }
        }
      };
      img.src = artifact.src;
      loadedImgs.push(img);
    });

    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSize();
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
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
    );
    intersectionObserver.observe(container);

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
      bundle = initArtifactGL(canvas, artifacts.length);
      if (!bundle) return;
      syncCanvasSize();
      let restoredCount = 0;
      decodedImages.forEach((img, idx) => {
        const targetTex = bundle?.textures[idx];
        if (img && bundle && targetTex) {
          uploadImageTexture(bundle.gl, targetTex, img);
          restoredCount += 1;
        }
      });
      if (restoredCount > 0) {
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
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      for (const img of loadedImgs) {
        img.onload = null;
      }
      if (bundle) {
        disposeArtifactGL(bundle);
        bundle = null;
      }
    };
  }, [artifacts, prefersReducedMotion]);

  const safeIndex = Math.min(
    Math.max(0, activeIndex),
    Math.max(0, artifacts.length - 1),
  );
  const activeArtifact = artifacts[safeIndex] ?? artifacts[0];
  const showWebGL = !prefersReducedMotion && webglReady;

  return (
    <div
      ref={containerRef}
      data-slot="artifact-stage"
      aria-label={ariaLabel}
      role="img"
      className={cn(
        "relative flex h-full w-full items-center justify-center bg-transparent select-none",
        className,
      )}
    >
      {activeArtifact ? (
        <div
          data-slot="artifact-fallback"
          aria-hidden={showWebGL}
          className={cn(
            "pointer-events-none relative flex aspect-square w-[min(78vw,320px)] items-center justify-center transition-opacity duration-(--motion-standard) sm:w-[min(56vw,400px)] lg:w-[min(44vw,490px)]",
            showWebGL ? "opacity-0" : "opacity-100",
          )}
        >
          <Image
            src={activeArtifact.src}
            alt={activeArtifact.alt}
            width={960}
            height={960}
            priority={safeIndex === 0}
            sizes="(max-width: 639px) 320px, (max-width: 1023px) 400px, 490px"
            style={RADIAL_FEATHER_STYLE}
            className="h-full w-full object-contain"
          />
        </div>
      ) : null}

      <canvas
        ref={canvasRef}
        data-slot="artifact-webgl-canvas"
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-(--motion-standard)",
          showWebGL ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

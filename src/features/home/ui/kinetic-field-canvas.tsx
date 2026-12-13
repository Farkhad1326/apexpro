"use client";

import { useEffect, useRef, useState } from "react";
import {
  clampDevicePixelRatio,
  computeDampedPointer,
  computeHeroScrollProgress,
  shouldEnableKineticWebGL,
  type KineticWebGLGate,
  type PointerCoords,
} from "@/features/home/ui/kinetic-field-math";

export {
  clampDevicePixelRatio,
  computeDampedPointer,
  computeHeroScrollProgress,
  shouldEnableKineticWebGL,
  type KineticWebGLGate,
  type PointerCoords,
};

const VERTEX_SHADER_SOURCE = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

// GLSL ES 1.00 works natively on both WebGL2 and WebGL1 without derivative extensions.
export const FRAGMENT_SHADER_SOURCE = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float uTime;
uniform vec2 uMouse;
uniform float uScroll;
uniform vec2 uResolution;
uniform float uAccentIntensity;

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

float elevationField(vec2 p, float t, vec2 mouse, float scroll) {
  // Subtle 3D-projected perspective tilt shifting cleanly with hero scroll
  float depth = 1.0 + (p.y * 0.16) + scroll * 0.24;
  vec2 q = vec2(p.x / max(depth, 0.65), p.y * 0.92 + scroll * 0.32);

  // Rotate slightly for architectural diagonal topographic sweep
  mat2 rot = mat2(0.92, -0.39, 0.39, 0.92);
  vec2 r = rot * q;

  float drift = t * 0.15;
  float n1 = valueNoise(r * 1.45 + vec2(drift * 0.55, -drift * 0.35));
  float n2 = valueNoise(r * 2.85 + vec2(-drift * 0.4, drift * 0.45));
  float n3 = valueNoise(r * 5.2 + vec2(drift * 0.2, drift * 0.25));

  // Primary sculptural terrain relief
  float ridge = sin(r.x * 1.65 + n1 * 2.15 + scroll * 1.1) * 0.38;
  float terrain = ridge + (n1 - 0.5) * 0.72 + (n2 - 0.5) * 0.34 + (n3 - 0.5) * 0.12;

  // Pointer-reactive magnetic wave ripple (restrained, zero jitter)
  vec2 toMouse = p - mouse;
  float dist = length(toMouse);
  float rippleEnvelope = exp(-dist * dist * 2.6);
  float ripple = sin(dist * 7.5 - t * 1.35) * 0.055 * rippleEnvelope;

  return terrain + ripple;
}

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 uv = (gl_FragCoord.xy / res) * 2.0 - 1.0;
  float aspect = res.x / res.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 mouseAspect = vec2(uMouse.x * aspect, uMouse.y);

  float h = elevationField(p, uTime, mouseAspect, uScroll);

  // Exact pixel-space gradient via finite differences for uniform 1px contours
  float px = 2.0 / res.y;
  float hx = elevationField(p + vec2(px, 0.0), uTime, mouseAspect, uScroll)
           - elevationField(p - vec2(px, 0.0), uTime, mouseAspect, uScroll);
  float hy = elevationField(p + vec2(0.0, px), uTime, mouseAspect, uScroll)
           - elevationField(p - vec2(0.0, px), uTime, mouseAspect, uScroll);
  float gradPerPixel = max(length(vec2(hx, hy)) * 0.5, 0.0005);

  // Primary architectural dark titanium topographic isolines
  float contourFreq = 11.5;
  float contourWave = abs(fract(h * contourFreq + 0.5) - 0.5);
  float contourPxDist = contourWave / (gradPerPixel * contourFreq);
  float primaryLines = 1.0 - smoothstep(0.45, 1.45, contourPxDist);

  // Secondary micro-index contours every 4th elevation step
  float majorFreq = 2.875;
  float majorWave = abs(fract(h * majorFreq + 0.5) - 0.5);
  float majorPxDist = majorWave / (gradPerPixel * majorFreq);
  float majorLines = 1.0 - smoothstep(0.55, 1.65, majorPxDist);

  // Single razor-thin Kinetic Lime (#C8FF00) focal ridge isoline
  float focalTarget = 0.06 + 0.025 * sin(uTime * 0.35 + uScroll * 1.2);
  float focalPxDist = abs(h - focalTarget) / gradPerPixel;
  float focalCore = 1.0 - smoothstep(0.55, 1.75, focalPxDist);
  float focalRim = (1.0 - smoothstep(1.4, 7.0, focalPxDist)) * 0.14;

  // Keep left typography zone calm while letting contours sweep right and under navbar
  float rightStageMask = smoothstep(-0.92, 0.28, uv.x);
  float topNavSweep = smoothstep(0.25, 0.98, uv.y) * smoothstep(-0.55, 0.05, uv.x) * 0.72;
  float spatialMask = clamp(max(rightStageMask, topNavSweep), 0.14, 1.0);

  // Gentle edge vignette into pure Obsidian Carbon (#090A0C)
  float radialFade = 1.0 - smoothstep(0.55, 1.48, length(uv * vec2(0.88, 1.02)));
  float mask = spatialMask * (0.45 + 0.55 * radialFade);

  // Locked palette inks: #090A0C obsidian, #1C2029 titanium, #C8FF00 kinetic lime
  vec3 obsidian = vec3(0.0353, 0.0392, 0.0471);
  vec3 graphiteShade = vec3(0.054, 0.061, 0.076);
  vec3 titaniumLine = vec3(0.145, 0.169, 0.216);
  vec3 titaniumMajor = vec3(0.205, 0.236, 0.298);
  vec3 kineticLime = vec3(0.7843, 1.0, 0.0);

  // Subtle pointer proximity accent along nearby titanium lines
  float pointerDist = length(p - mouseAspect);
  float pointerProximity = exp(-pointerDist * pointerDist * 3.2);

  vec3 color = mix(obsidian, graphiteShade, clamp(h * 0.35 + 0.35, 0.0, 1.0) * 0.22 * mask);
  color = mix(color, titaniumLine, primaryLines * 0.62 * mask);
  color = mix(color, titaniumMajor, majorLines * 0.72 * mask);

  // Restrained pointer glint on titanium contours
  color += kineticLime * primaryLines * pointerProximity * 0.14 * uAccentIntensity * mask;

  // Focal ridge isoline in crisp Kinetic Lime
  float limeWeight = clamp(uAccentIntensity, 0.0, 1.0) * smoothstep(-0.62, 0.18, uv.x);
  color += kineticLime * focalRim * limeWeight;
  color = mix(color, kineticLime, focalCore * 0.92 * limeWeight);

  gl_FragColor = vec4(color, 1.0);
}
`;

type WebGLResources = {
  gl: WebGL2RenderingContext | WebGLRenderingContext;
  program: WebGLProgram;
  vertexShader: WebGLShader;
  fragmentShader: WebGLShader;
  positionBuffer: WebGLBuffer;
  uniforms: {
    uTime: WebGLUniformLocation | null;
    uMouse: WebGLUniformLocation | null;
    uScroll: WebGLUniformLocation | null;
    uResolution: WebGLUniformLocation | null;
    uAccentIntensity: WebGLUniformLocation | null;
  };
};

function compileShader(
  gl: WebGL2RenderingContext | WebGLRenderingContext,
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

function initWebGLResources(canvas: HTMLCanvasElement): WebGLResources | null {
  const contextOptions: WebGLContextAttributes = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false,
  };

  const gl =
    canvas.getContext("webgl2", contextOptions) ??
    canvas.getContext("webgl", contextOptions);
  if (!gl) return null;

  const vertexShader = compileShader(
    gl,
    gl.VERTEX_SHADER,
    VERTEX_SHADER_SOURCE,
  );
  if (!vertexShader) return null;

  const fragmentShader = compileShader(
    gl,
    gl.FRAGMENT_SHADER,
    FRAGMENT_SHADER_SOURCE,
  );
  if (!fragmentShader) {
    gl.deleteShader(vertexShader);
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

  const positionBuffer = gl.createBuffer();
  if (!positionBuffer) {
    gl.deleteProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );

  const positionLocation = gl.getAttribLocation(program, "aPosition");
  if (positionLocation < 0) {
    gl.deleteBuffer(positionBuffer);
    gl.deleteProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  gl.enableVertexAttribArray(positionLocation);
  gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

  return {
    gl,
    program,
    vertexShader,
    fragmentShader,
    positionBuffer,
    uniforms: {
      uTime: gl.getUniformLocation(program, "uTime"),
      uMouse: gl.getUniformLocation(program, "uMouse"),
      uScroll: gl.getUniformLocation(program, "uScroll"),
      uResolution: gl.getUniformLocation(program, "uResolution"),
      uAccentIntensity: gl.getUniformLocation(program, "uAccentIntensity"),
    },
  };
}

function disposeWebGLResources(resources: WebGLResources | null): void {
  if (!resources) return;
  const { gl, positionBuffer, vertexShader, fragmentShader, program } =
    resources;
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gl.useProgram(null);
  gl.deleteBuffer(positionBuffer);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  gl.deleteProgram(program);
}

export function KineticFieldCanvas({
  accentIntensity = 0.88,
}: {
  accentIntensity?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotionMedia = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let prefersReducedMotion = reducedMotionMedia.matches;
    let contextLost = false;
    let inViewport = true;
    let tabVisible = document.visibilityState !== "hidden";
    let resources: WebGLResources | null = null;
    let rafId: number | null = null;

    let currentMouse: PointerCoords = { x: 0.2, y: 0.05 };
    let targetMouse: PointerCoords = { x: 0.2, y: 0.05 };
    let scrollProgress = computeHeroScrollProgress(
      window.scrollY,
      canvas.clientHeight || window.innerHeight,
    );
    let startTimestamp = performance.now();

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const resizeCanvas = () => {
      if (!resources) return;
      const dpr = clampDevicePixelRatio(window.devicePixelRatio);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      resources.gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const renderFrame = (timestamp: number) => {
      rafId = null;
      if (
        !resources ||
        !inViewport ||
        !tabVisible ||
        !shouldEnableKineticWebGL({
          prefersReducedMotion,
          hasWebGL: true,
          contextLost,
        })
      ) {
        return;
      }

      currentMouse = computeDampedPointer(currentMouse, targetMouse, 0.065);
      const elapsedSeconds = (timestamp - startTimestamp) * 0.001;
      const { gl, program, uniforms } = resources;

      gl.useProgram(program);
      if (uniforms.uTime) gl.uniform1f(uniforms.uTime, elapsedSeconds);
      if (uniforms.uMouse) {
        gl.uniform2f(uniforms.uMouse, currentMouse.x, currentMouse.y);
      }
      if (uniforms.uScroll) gl.uniform1f(uniforms.uScroll, scrollProgress);
      if (uniforms.uResolution) {
        gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
      }
      if (uniforms.uAccentIntensity) {
        gl.uniform1f(uniforms.uAccentIntensity, accentIntensity);
      }

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const syncLoop = () => {
      const enabled =
        Boolean(resources) &&
        inViewport &&
        tabVisible &&
        shouldEnableKineticWebGL({
          prefersReducedMotion,
          hasWebGL: Boolean(resources),
          contextLost,
        });

      if (enabled) {
        if (rafId === null) {
          rafId = window.requestAnimationFrame(renderFrame);
        }
      } else {
        stopLoop();
      }
    };

    const mountWebGL = () => {
      if (prefersReducedMotion || resources) return;
      resources = initWebGLResources(canvas);
      if (!resources) {
        setActive(false);
        return;
      }
      startTimestamp = performance.now();
      resizeCanvas();
      setActive(true);
      syncLoop();
    };

    const teardownWebGL = () => {
      stopLoop();
      disposeWebGLResources(resources);
      resources = null;
      setActive(false);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (prefersReducedMotion) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      targetMouse = {
        x: Math.min(1, Math.max(-1, nx)),
        y: Math.min(1, Math.max(-1, ny)),
      };
    };

    const handleScroll = () => {
      const heroHeight = canvas.clientHeight || window.innerHeight;
      scrollProgress = computeHeroScrollProgress(window.scrollY, heroHeight);
    };

    const handleVisibilityChange = () => {
      tabVisible = document.visibilityState !== "hidden";
      syncLoop();
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      stopLoop();
      resources = null;
      setActive(false);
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
    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", resizeCanvas, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);
    reducedMotionMedia.addEventListener("change", handleReducedMotionChange);

    if (!prefersReducedMotion) {
      mountWebGL();
    }

    return () => {
      stopLoop();
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", resizeCanvas);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      reducedMotionMedia.removeEventListener(
        "change",
        handleReducedMotionChange,
      );
      disposeWebGLResources(resources);
      resources = null;
    };
  }, [accentIntensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-slot="kinetic-field-canvas"
      data-webgl-active={active ? "true" : "false"}
      className={
        active
          ? "pointer-events-none absolute inset-0 h-full w-full opacity-100 transition-opacity duration-(--motion-slow)"
          : "pointer-events-none absolute inset-0 h-full w-full opacity-0"
      }
    />
  );
}

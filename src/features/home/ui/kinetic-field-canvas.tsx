"use client";

import { useEffect, useRef, useState } from "react";
import {
  clampDevicePixelRatio,
  computeDampedPointer,
  computeHeroScrollProgress,
  computePointerVelocity,
  dampScalar,
  decayPointerVelocity,
  interpolateModeProfile,
  KINETIC_MODE_PROFILES,
  KINETIC_MODES,
  shouldEnableKineticWebGL,
  type KineticMode,
  type KineticModeProfile,
  type KineticWebGLGate,
  type PointerCoords,
} from "@/features/home/ui/kinetic-field-math";
import { cn } from "@/lib/utils";

export {
  clampDevicePixelRatio,
  computeDampedPointer,
  computeHeroScrollProgress,
  computePointerVelocity,
  dampScalar,
  decayPointerVelocity,
  interpolateModeProfile,
  KINETIC_MODE_PROFILES,
  KINETIC_MODES,
  shouldEnableKineticWebGL,
  type KineticMode,
  type KineticModeProfile,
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
// Pure black empty space keeps screen-blend compositing over dark photography zero-lift.
export const FRAGMENT_SHADER_SOURCE = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float uTime;
uniform float uFlowPhase;
uniform vec2 uMouse;
uniform float uPointerVelocity;
uniform float uScroll;
uniform vec2 uResolution;
uniform float uAccentIntensity;
uniform float uTension;
uniform float uFrequency;
uniform float uFlowSpeed;
uniform float uRidgeSharpness;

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

float elevationField(
  vec2 p,
  float flowPhase,
  float t,
  vec2 mouse,
  float pointerVel,
  float scroll,
  float tension,
  float flowSpeed,
  float sharpness
) {
  // Gravitational pointer well bends nearby coordinates radially around the optical reticle
  vec2 toMouse = p - mouse;
  float dist = length(toMouse);
  float wellRadius = 2.25 + tension * 0.45;
  float wellEnvelope = exp(-dist * dist * wellRadius);
  vec2 radialDir = toMouse / max(dist, 0.001);
  float bendStrength = (0.088 * tension + pointerVel * 0.072) * wellEnvelope;
  vec2 warpedP = p - radialDir * bendStrength;

  // Foreshortened 3D horizon perspective so terrain reads as living obsidian relief
  float horizonDepth = 1.0 + (warpedP.y * 0.34 + 0.16) + scroll * 0.28;
  float invDepth = 1.0 / max(horizonDepth, 0.56);
  vec2 q = vec2(
    warpedP.x * invDepth,
    (warpedP.y * 1.08 + 0.14) * invDepth + scroll * 0.34
  );

  // Architectural sweep angle shifts subtly with mode velocity
  float angle = 0.36 + flowSpeed * 0.32;
  float ca = cos(angle);
  float sa = sin(angle);
  mat2 rot = mat2(ca, -sa, sa, ca);
  vec2 r = rot * q;

  float n1 = valueNoise(r * 1.42 + vec2(flowPhase * 0.62, -flowPhase * 0.38));
  float n2 = valueNoise(r * 2.85 + vec2(-flowPhase * 0.44, flowPhase * 0.50));
  float n3 = valueNoise(r * 5.20 + vec2(flowPhase * 0.22, flowPhase * 0.31));

  // Morph smoothly between broad tectonic harmonics and angular velocity chevrons
  float waveArg = r.x * (1.45 + tension * 0.25) + n1 * 2.05 + scroll * 1.05;
  float harmonicRidge = sin(waveArg);
  float angularRidge = 1.0 - 2.0 * abs(fract(waveArg * 0.159155 + 0.25) - 0.5);
  float sharpMix = clamp((sharpness - 0.85) / 0.70, 0.0, 1.0);
  float sculptedRidge = mix(harmonicRidge, angularRidge, sharpMix * 0.68) * (0.33 * tension);

  // Secondary harmonic cadence (amplified in hypertrophy, taut in strength)
  float harmonicCadence = sin(r.y * 2.45 - flowPhase * 1.85 + n2 * 1.55) * (0.145 / max(tension, 0.72));

  float terrain = sculptedRidge
    + harmonicCadence
    + (n1 - 0.5) * (0.64 * tension)
    + (n2 - 0.5) * 0.32
    + (n3 - 0.5) * (0.10 + sharpMix * 0.08);

  // Gravitational trough + crisp velocity-modulated radial ripple
  float wellDepression = -0.145 * tension * wellEnvelope;
  float velocityRipple = sin(dist * (8.4 + sharpness * 2.0) - t * (1.55 + flowSpeed * 2.8))
    * (0.032 + pointerVel * 0.058)
    * wellEnvelope;

  return terrain + wellDepression + velocityRipple;
}

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 uv = (gl_FragCoord.xy / res) * 2.0 - 1.0;
  float aspect = res.x / res.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 mouseAspect = vec2(uMouse.x * aspect, uMouse.y);

  float tension = max(uTension, 0.4);
  float freq = max(uFrequency, 4.0);
  float flowSpeed = max(uFlowSpeed, 0.04);
  float sharpness = max(uRidgeSharpness, 0.5);
  float pointerVel = clamp(uPointerVelocity, 0.0, 1.0);

  float h = elevationField(
    p,
    uFlowPhase,
    uTime,
    mouseAspect,
    pointerVel,
    uScroll,
    tension,
    flowSpeed,
    sharpness
  );

  // Exact pixel-space gradient via finite differences for uniform 1px contours
  float px = 2.0 / res.y;
  float hx = elevationField(
    p + vec2(px, 0.0),
    uFlowPhase,
    uTime,
    mouseAspect,
    pointerVel,
    uScroll,
    tension,
    flowSpeed,
    sharpness
  ) - elevationField(
    p - vec2(px, 0.0),
    uFlowPhase,
    uTime,
    mouseAspect,
    pointerVel,
    uScroll,
    tension,
    flowSpeed,
    sharpness
  );
  float hy = elevationField(
    p + vec2(0.0, px),
    uFlowPhase,
    uTime,
    mouseAspect,
    pointerVel,
    uScroll,
    tension,
    flowSpeed,
    sharpness
  ) - elevationField(
    p - vec2(0.0, px),
    uFlowPhase,
    uTime,
    mouseAspect,
    pointerVel,
    uScroll,
    tension,
    flowSpeed,
    sharpness
  );
  float gradPerPixel = max(length(vec2(hx, hy)) * 0.5, 0.0005);

  // Primary architectural titanium topographic isolines
  float contourWave = abs(fract(h * freq + 0.5) - 0.5);
  float contourPxDist = contourWave / (gradPerPixel * freq);
  float primaryLines = 1.0 - smoothstep(0.42, 1.42, contourPxDist);

  // Secondary major index contours every 4th elevation step
  float majorFreq = freq * 0.25;
  float majorWave = abs(fract(h * majorFreq + 0.5) - 0.5);
  float majorPxDist = majorWave / (gradPerPixel * majorFreq);
  float majorLines = 1.0 - smoothstep(0.52, 1.62, majorPxDist);

  // Single razor-thin Kinetic Lime (#C8FF00) focal ridge isoline
  float focalTarget = 0.04 + 0.032 * sin(uFlowPhase * 1.45 + uScroll * 1.15);
  float focalPxDist = abs(h - focalTarget) / gradPerPixel;
  float focalCore = 1.0 - smoothstep(0.45, 1.65, focalPxDist);
  float focalRim = (1.0 - smoothstep(1.25, 6.2, focalPxDist)) * 0.14;

  // Sweeping Kinetic Lime telemetry wavefront (amplified in angular performance mode)
  float perfWeight = clamp((sharpness - 1.15) / 0.40, 0.0, 1.0);
  float sweepCoord = uv.x * 0.85 - uv.y * 0.35 - fract(uFlowPhase * 0.42) * 3.2 + 1.4;
  float wavefront = exp(-sweepCoord * sweepCoord * 18.0) * perfWeight;

  // Horizon perspective depth fade + balanced stage mask keeping navbar refraction crisp
  float depthFade = 1.0 - smoothstep(0.32, 1.05, uv.y) * 0.34;
  float leftStageMask = 1.0 - smoothstep(-0.05, 0.82, uv.x);
  float topNavSweep = smoothstep(0.30, 0.96, uv.y) * 0.82;
  float spatialMask = clamp(max(leftStageMask * 0.92, topNavSweep), 0.20, 1.0);
  float radialFade = 1.0 - smoothstep(0.58, 1.52, length(uv * vec2(0.84, 1.02)));
  float mask = spatialMask * depthFade * (0.44 + 0.56 * radialFade);

  // Screen-blend safe inks (pure black base -> zero lift on #090A0C dark photography)
  vec3 titaniumLine = vec3(0.18, 0.21, 0.27);
  vec3 titaniumMajor = vec3(0.27, 0.31, 0.39);
  vec3 kineticLime = vec3(0.7843, 1.0, 0.0);

  // Gravitational pointer proximity + short-lived kinetic velocity ignition
  float pointerDist = length(p - mouseAspect);
  float pointerProximity = exp(-pointerDist * pointerDist * 3.2);
  float pointerTight = exp(-pointerDist * pointerDist * 7.2);
  float kineticBoost = (0.16 + pointerVel * 0.72) * pointerProximity;

  float limeWeight = clamp(uAccentIntensity, 0.0, 1.0) * mask;

  vec3 color = vec3(0.0);
  color += titaniumLine * primaryLines * 0.62 * mask;
  color += titaniumMajor * majorLines * 0.56 * mask;
  color += kineticLime * primaryLines * kineticBoost * limeWeight;
  color += kineticLime * majorLines * pointerTight * pointerVel * 0.42 * limeWeight;
  color += kineticLime * primaryLines * wavefront * 0.62 * limeWeight;

  // Focal ridge isoline in crisp Kinetic Lime
  color += kineticLime * focalRim * limeWeight;
  color = mix(color, kineticLime, focalCore * 0.86 * limeWeight);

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
    uFlowPhase: WebGLUniformLocation | null;
    uMouse: WebGLUniformLocation | null;
    uPointerVelocity: WebGLUniformLocation | null;
    uScroll: WebGLUniformLocation | null;
    uResolution: WebGLUniformLocation | null;
    uAccentIntensity: WebGLUniformLocation | null;
    uTension: WebGLUniformLocation | null;
    uFrequency: WebGLUniformLocation | null;
    uFlowSpeed: WebGLUniformLocation | null;
    uRidgeSharpness: WebGLUniformLocation | null;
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
      uFlowPhase: gl.getUniformLocation(program, "uFlowPhase"),
      uMouse: gl.getUniformLocation(program, "uMouse"),
      uPointerVelocity: gl.getUniformLocation(program, "uPointerVelocity"),
      uScroll: gl.getUniformLocation(program, "uScroll"),
      uResolution: gl.getUniformLocation(program, "uResolution"),
      uAccentIntensity: gl.getUniformLocation(program, "uAccentIntensity"),
      uTension: gl.getUniformLocation(program, "uTension"),
      uFrequency: gl.getUniformLocation(program, "uFrequency"),
      uFlowSpeed: gl.getUniformLocation(program, "uFlowSpeed"),
      uRidgeSharpness: gl.getUniformLocation(program, "uRidgeSharpness"),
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
  mode = "strength",
  accentIntensity = 0.88,
  className,
}: {
  mode?: KineticMode;
  accentIntensity?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<KineticMode>(mode);
  const [active, setActive] = useState(false);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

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

    let currentMouse: PointerCoords = { x: 0.36, y: 0.12 };
    let targetMouse: PointerCoords = { x: 0.36, y: 0.12 };
    let previousMouse: PointerCoords = { x: 0.36, y: 0.12 };
    let pointerVelocity = 0;
    let currentProfile: KineticModeProfile =
      KINETIC_MODE_PROFILES[modeRef.current];
    let scrollProgress = computeHeroScrollProgress(
      window.scrollY,
      canvas.clientHeight || window.innerHeight,
    );
    let startTimestamp = performance.now();
    let lastTimestamp = startTimestamp;
    let flowPhase = 0;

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

      const deltaSeconds = Math.min(
        0.05,
        Math.max(0.001, (timestamp - lastTimestamp) * 0.001),
      );
      lastTimestamp = timestamp;

      // Smooth damped pointer tracking + velocity calculation for kinetic ignition
      previousMouse = currentMouse;
      currentMouse = computeDampedPointer(currentMouse, targetMouse, 0.075);
      const sampledVelocity = computePointerVelocity(
        previousMouse,
        currentMouse,
        deltaSeconds,
      );
      pointerVelocity = decayPointerVelocity(pointerVelocity, sampledVelocity);

      // Smooth continuous mode profile interpolation (zero harsh jumps)
      const targetProfile = KINETIC_MODE_PROFILES[modeRef.current];
      currentProfile = interpolateModeProfile(
        currentProfile,
        targetProfile,
        0.06,
      );
      flowPhase += deltaSeconds * currentProfile.flowSpeed;

      const elapsedSeconds = (timestamp - startTimestamp) * 0.001;
      const { gl, program, uniforms } = resources;

      gl.useProgram(program);
      if (uniforms.uTime) gl.uniform1f(uniforms.uTime, elapsedSeconds);
      if (uniforms.uFlowPhase) gl.uniform1f(uniforms.uFlowPhase, flowPhase);
      if (uniforms.uMouse) {
        gl.uniform2f(uniforms.uMouse, currentMouse.x, currentMouse.y);
      }
      if (uniforms.uPointerVelocity) {
        gl.uniform1f(uniforms.uPointerVelocity, pointerVelocity);
      }
      if (uniforms.uScroll) gl.uniform1f(uniforms.uScroll, scrollProgress);
      if (uniforms.uResolution) {
        gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
      }
      if (uniforms.uAccentIntensity) {
        gl.uniform1f(uniforms.uAccentIntensity, accentIntensity);
      }
      if (uniforms.uTension) {
        gl.uniform1f(uniforms.uTension, currentProfile.tension);
      }
      if (uniforms.uFrequency) {
        gl.uniform1f(uniforms.uFrequency, currentProfile.frequency);
      }
      if (uniforms.uFlowSpeed) {
        gl.uniform1f(uniforms.uFlowSpeed, currentProfile.flowSpeed);
      }
      if (uniforms.uRidgeSharpness) {
        gl.uniform1f(uniforms.uRidgeSharpness, currentProfile.ridgeSharpness);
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
          lastTimestamp = performance.now();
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
      lastTimestamp = startTimestamp;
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
      data-kinetic-mode={mode}
      className={cn(
        "pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500",
        active ? "opacity-100" : "opacity-0",
        className,
      )}
    />
  );
}

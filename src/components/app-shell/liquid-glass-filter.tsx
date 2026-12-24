"use client";

import {
  useEffect,
  useId,
  useRef,
  type FocusEventHandler,
  type MouseEventHandler,
  type ReactNode,
  type RefObject,
} from "react";
import { cn } from "@/lib/utils";

/**
 * Optical web approximation of Apple iOS 26 / visionOS Liquid Glass.
 * Native Liquid Glass is an Apple-platform system material; on the web this
 * module synthesizes per-capsule Snell's Law meniscus displacement maps on an
 * offscreen canvas and feeds them into an edge-only RGB chromatic dispersion
 * SVG `<filter>` for desktop Chromium, with crystal-clear low-blur CSS
 * fallbacks for Safari/Firefox/iOS and a solid matte fallback for
 * `prefers-reduced-transparency: reduce`.
 */
export const LIQUID_GLASS_OPTICS = {
  neutralRatio: 0.78,
  refractionIndex: 1.52,
  scaleR: 30,
  scaleG: 27,
  scaleB: 24,
  maxChannelDelta: 116,
  defaultWidth: 320,
  defaultHeight: 52,
  maxMapDimension: 1024,
  resizeStepPx: 2,
} as const;

export const SHARED_LIQUID_GLASS_FILTER_ID = "apex-liquid-glass-refract";

const NEUTRAL_FALLBACK_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3Crect width='1' height='1' fill='rgb(128,128,128)'/%3E%3C/svg%3E";

const IOS_OR_MOBILE_WEBKIT_RE =
  /\b(iPhone|iPad|iPod|CriOS|FxiOS|EdgiOS|OPiOS|Android|Mobile)\b/i;
const FIREFOX_GECKO_RE = /\b(Firefox\/|Gecko\/\d+)/i;
const DESKTOP_CHROMIUM_UA_RE = /\b(Chrome|Chromium|Edg|OPR|Brave)\/\d+/i;
const CHROMIUM_BRAND_RE = /\b(Chromium|Chrome|Microsoft Edge|Opera|Brave)\b/i;

type NavigatorWithUAData = Navigator & {
  userAgentData?: {
    brands?: readonly { brand: string }[];
    mobile?: boolean;
  };
};

export type CapsuleDisplacementOptions = {
  neutralRatio?: number;
  refractionIndex?: number;
  cornerRadius?: number;
  maxChannelDelta?: number;
};

export type CapsuleDisplacementPixel = {
  r: number;
  g: number;
  b: number;
  a: number;
  normalizedRadius: number;
  inBezel: boolean;
};

/**
 * SVG `<feDisplacementMap>` inside CSS `backdrop-filter: url(...)` is only
 * supported reliably on desktop Chromium/Blink engines (Chrome, Chromium, Edge,
 * Opera, Brave). Safari/WebKit, Firefox/Gecko, and all iOS/iPadOS browsers
 * (which use WebKit regardless of brand) stay on the low-blur crystal CSS
 * fallback.
 */
export function supportsBackdropSvgRefraction(
  userAgent: string,
  brands?: readonly { brand: string }[],
): boolean {
  if (!userAgent && (!brands || brands.length === 0)) return false;
  if (IOS_OR_MOBILE_WEBKIT_RE.test(userAgent)) return false;
  if (FIREFOX_GECKO_RE.test(userAgent)) return false;
  if (brands && brands.length > 0) {
    return brands.some((entry) => CHROMIUM_BRAND_RE.test(entry.brand));
  }
  return DESKTOP_CHROMIUM_UA_RE.test(userAgent);
}

function isDesktopChromiumClient(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as NavigatorWithUAData;
  return (
    nav.userAgentData?.mobile !== true &&
    supportsBackdropSvgRefraction(
      nav.userAgent ?? "",
      nav.userAgentData?.brands,
    )
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function clampByte(value: number): number {
  if (!Number.isFinite(value)) return 128;
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function sanitizeGlassDimensions(
  width: number,
  height: number,
): { width: number; height: number } {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return { width: 0, height: 0 };
  }
  return {
    width: Math.max(
      2,
      Math.min(LIQUID_GLASS_OPTICS.maxMapDimension, Math.round(width)),
    ),
    height: Math.max(
      2,
      Math.min(LIQUID_GLASS_OPTICS.maxMapDimension, Math.round(height)),
    ),
  };
}

/**
 * Computes C2-smooth Snell's Law ray deflection across the outer convex glass
 * meniscus rim (`t` in `[0, 1]`, where `0` meets the flat optical center and
 * `1` reaches the outer pill edge).
 */
export function computeSnellDeflection(
  normalizedRimT: number,
  refractionIndex: number = LIQUID_GLASS_OPTICS.refractionIndex,
): number {
  if (!Number.isFinite(normalizedRimT) || normalizedRimT <= 0) return 0;
  const t = clamp(normalizedRimT, 0, 1);
  // Quintic smootherstep guarantees zero slope and zero curvature at the inner rim seam.
  const smooth = t * t * t * (t * (t * 6 - 15) + 10);
  const ior =
    Number.isFinite(refractionIndex) && refractionIndex > 1.01
      ? refractionIndex
      : LIQUID_GLASS_OPTICS.refractionIndex;

  const maxSinIncident = 0.88;
  const sinIncident = smooth * maxSinIncident;
  const sinRefracted = sinIncident / ior;
  const deflectionAngle = Math.asin(sinIncident) - Math.asin(sinRefracted);

  const maxAngle = Math.asin(maxSinIncident) - Math.asin(maxSinIncident / ior);
  const maxDeflection = Math.tan(maxAngle) * 1.25;
  if (maxDeflection <= 0 || !Number.isFinite(maxDeflection)) return 0;

  const raw = Math.tan(deflectionAngle) * (1 + 0.25 * smooth);
  return clamp(raw / maxDeflection, 0, 1);
}

/**
 * Pure signed-distance-field (SDF) pixel solver for a rounded pill meniscus.
 * - Inner ~78% cross-section (`normalizedRadius <= neutralRatio`) stays
 *   strictly neutral `rgb(128, 128, 128)` so typography remains razor-sharp
 *   with zero distortion or chromatic fringing.
 * - Outer ~22% bezel curves smoothly inward via Snell's Law so Chromium always
 *   samples real interior backdrop pixels without border-clamp artifacts.
 */
export function computeCapsuleDisplacementPixel(
  x: number,
  y: number,
  width: number,
  height: number,
  options?: CapsuleDisplacementOptions,
): CapsuleDisplacementPixel {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return {
      r: 128,
      g: 128,
      b: 128,
      a: 255,
      normalizedRadius: 0,
      inBezel: false,
    };
  }

  const halfW = width / 2;
  const halfH = height / 2;
  const maxRadius = Math.min(halfW, halfH);
  const requestedRadius = options?.cornerRadius;
  const radius =
    requestedRadius !== undefined && Number.isFinite(requestedRadius)
      ? clamp(requestedRadius, 0, maxRadius)
      : maxRadius;

  if (radius <= 0) {
    return {
      r: 128,
      g: 128,
      b: 128,
      a: 255,
      normalizedRadius: 0,
      inBezel: false,
    };
  }

  const spineHalfX = Math.max(0, halfW - radius);
  const spineHalfY = Math.max(0, halfH - radius);

  const px = x + 0.5 - halfW;
  const py = y + 0.5 - halfH;
  const qx = clamp(px, -spineHalfX, spineHalfX);
  const qy = clamp(py, -spineHalfY, spineHalfY);

  const vx = px - qx;
  const vy = py - qy;
  const dist = Math.hypot(vx, vy);
  const normalizedRadius = dist / radius;

  const neutralRatio = clamp(
    options?.neutralRatio !== undefined && Number.isFinite(options.neutralRatio)
      ? options.neutralRatio
      : LIQUID_GLASS_OPTICS.neutralRatio,
    0.5,
    0.96,
  );

  if (normalizedRadius <= neutralRatio || dist <= 0) {
    return {
      r: 128,
      g: 128,
      b: 128,
      a: 255,
      normalizedRadius,
      inBezel: false,
    };
  }

  const rimT = clamp(
    (normalizedRadius - neutralRatio) / (1 - neutralRatio),
    0,
    1,
  );
  const deflection = computeSnellDeflection(rimT, options?.refractionIndex);
  const maxDelta =
    options?.maxChannelDelta !== undefined &&
    Number.isFinite(options.maxChannelDelta)
      ? clamp(options.maxChannelDelta, 0, 127)
      : LIQUID_GLASS_OPTICS.maxChannelDelta;

  const nx = vx / dist;
  const ny = vy / dist;
  // Pull samples strictly inward toward the pill interior for convex magnification
  // and artifact-free compositor bounds clamping.
  const r = clampByte(128 - nx * deflection * maxDelta);
  const g = clampByte(128 - ny * deflection * maxDelta);

  return {
    r,
    g,
    b: 128,
    a: 255,
    normalizedRadius,
    inBezel: true,
  };
}

/**
 * Pure Node-safe pixel buffer generator for Snell meniscus displacement maps.
 */
export function buildCapsuleDisplacementPixels(
  width: number,
  height: number,
  options?: CapsuleDisplacementOptions,
): { width: number; height: number; pixels: Uint8ClampedArray } | null {
  const safe = sanitizeGlassDimensions(width, height);
  if (safe.width === 0 || safe.height === 0) return null;

  const pixels = new Uint8ClampedArray(safe.width * safe.height * 4);
  for (let y = 0; y < safe.height; y += 1) {
    for (let x = 0; x < safe.width; x += 1) {
      const sample = computeCapsuleDisplacementPixel(
        x,
        y,
        safe.width,
        safe.height,
        options,
      );
      const idx = (y * safe.width + x) * 4;
      pixels[idx] = sample.r;
      pixels[idx + 1] = sample.g;
      pixels[idx + 2] = sample.b;
      pixels[idx + 3] = sample.a;
    }
  }

  return { width: safe.width, height: safe.height, pixels };
}

/**
 * Renders a pixel-exact pill meniscus displacement map to a PNG data URI for
 * SVG `<feImage>` consumption. Returns `null` during SSR.
 */
export function buildCapsuleDisplacementMap(
  width: number = LIQUID_GLASS_OPTICS.defaultWidth,
  height: number = LIQUID_GLASS_OPTICS.defaultHeight,
  options?: CapsuleDisplacementOptions,
): string | null {
  if (typeof document === "undefined") return null;
  const buffer = buildCapsuleDisplacementPixels(width, height, options);
  if (!buffer) return null;

  const canvas = document.createElement("canvas");
  canvas.width = buffer.width;
  canvas.height = buffer.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const image = ctx.createImageData(buffer.width, buffer.height);
  image.data.set(buffer.pixels);
  ctx.putImageData(image, 0, 0);

  try {
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

function ChromaticLiquidFilterDefs({
  id,
  feImageRef,
}: {
  id: string;
  feImageRef: RefObject<SVGFEImageElement | null>;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      className="pointer-events-none fixed h-0 w-0 overflow-hidden"
    >
      <defs>
        <filter
          id={id}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            ref={feImageRef}
            href={NEUTRAL_FALLBACK_URI}
            result="bezelMap"
            preserveAspectRatio="none"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
          />

          {/* Red channel: highest dispersion scale along curved rim */}
          <feDisplacementMap
            in="SourceGraphic"
            in2="bezelMap"
            scale={LIQUID_GLASS_OPTICS.scaleR}
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispR"
          />
          <feColorMatrix
            in="dispR"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="chanR"
          />

          {/* Green channel: nominal optical refraction */}
          <feDisplacementMap
            in="SourceGraphic"
            in2="bezelMap"
            scale={LIQUID_GLASS_OPTICS.scaleG}
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispG"
          />
          <feColorMatrix
            in="dispG"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="chanG"
          />

          {/* Blue channel: tighter dispersion scale for prismatic rim sheen */}
          <feDisplacementMap
            in="SourceGraphic"
            in2="bezelMap"
            scale={LIQUID_GLASS_OPTICS.scaleB}
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispB"
          />
          <feColorMatrix
            in="dispB"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="chanB"
          />

          {/* Additive RGB recombination (lossless in flat center, prismatic on rim) */}
          <feBlend in="chanR" in2="chanG" mode="screen" result="chanRG" />
          <feBlend
            in="chanRG"
            in2="chanB"
            mode="screen"
            result="refractedRgb"
          />
          <feComposite in="refractedRgb" in2="dispG" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}

/**
 * Shared baseline Liquid Glass SVG `<filter>` (`#apex-liquid-glass-refract`)
 * used by standalone capsules (e.g. AuthShell) and as fallback filter target.
 */
export function LiquidGlassFilter() {
  const feImageRef = useRef<SVGFEImageElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!isDesktopChromiumClient()) {
      delete document.documentElement.dataset.liquidGlassRefract;
      feImageRef.current?.setAttribute("href", NEUTRAL_FALLBACK_URI);
      return;
    }

    const media =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-transparency: reduce)")
        : null;

    const sync = () => {
      const node = feImageRef.current;
      if (media?.matches) {
        delete document.documentElement.dataset.liquidGlassRefract;
        node?.setAttribute("href", NEUTRAL_FALLBACK_URI);
        return;
      }
      const generated = buildCapsuleDisplacementMap(
        LIQUID_GLASS_OPTICS.defaultWidth,
        LIQUID_GLASS_OPTICS.defaultHeight,
      );
      if (generated && node) {
        node.setAttribute("href", generated);
        document.documentElement.dataset.liquidGlassRefract = "ready";
      }
    };

    sync();
    media?.addEventListener?.("change", sync);
    return () => {
      media?.removeEventListener?.("change", sync);
      delete document.documentElement.dataset.liquidGlassRefract;
    };
  }, []);

  return (
    <ChromaticLiquidFilterDefs
      id={SHARED_LIQUID_GLASS_FILTER_ID}
      feImageRef={feImageRef}
    />
  );
}

export type LiquidGlassSurfaceProps = {
  as?: "div" | "nav";
  islandId?: string;
  className?: string;
  ariaLabel?: string;
  children: ReactNode;
  onMouseLeave?: MouseEventHandler<HTMLElement>;
  onBlur?: FocusEventHandler<HTMLElement>;
};

/**
 * Per-capsule optical Liquid Glass surface. Measures its own real width and
 * height via `ResizeObserver` post-hydration so the Snell meniscus bezel maps
 * 1:1 to the pill's true corner radius with zero aspect-ratio corner warping
 * and zero per-frame layout work.
 */
export function LiquidGlassSurface({
  as = "div",
  islandId,
  className,
  ariaLabel,
  children,
  onMouseLeave,
  onBlur,
}: LiquidGlassSurfaceProps) {
  const reactId = useId();
  const safeId = reactId.replace(/[^a-zA-Z0-9_-]/g, "");
  const filterId = `apex-liquid-glass-${islandId ?? "surface"}-${safeId}`;

  const surfaceRef = useRef<HTMLElement | null>(null);
  const feImageRef = useRef<SVGFEImageElement>(null);
  const lastSizeRef = useRef<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  useEffect(() => {
    const surface = surfaceRef.current;
    if (typeof window === "undefined" || !surface) return;

    const resetSurface = () => {
      delete surface.dataset.glassRefract;
      surface.style.removeProperty("--liquid-glass-filter");
      feImageRef.current?.setAttribute("href", NEUTRAL_FALLBACK_URI);
      lastSizeRef.current = { width: 0, height: 0 };
    };

    if (!isDesktopChromiumClient()) {
      resetSurface();
      return;
    }

    const media =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-transparency: reduce)")
        : null;

    const syncForSize = (rawWidth: number, rawHeight: number) => {
      const node = feImageRef.current;
      if (!node || media?.matches) {
        resetSurface();
        return;
      }

      const step = LIQUID_GLASS_OPTICS.resizeStepPx;
      const quantizedWidth = Math.round(rawWidth / step) * step;
      const quantizedHeight = Math.round(rawHeight / step) * step;

      // Skip canvas synthesis while a responsive breakpoint hides this surface.
      if (quantizedWidth < 8 || quantizedHeight < 8) {
        return;
      }

      if (
        lastSizeRef.current.width === quantizedWidth &&
        lastSizeRef.current.height === quantizedHeight
      ) {
        return;
      }

      const generated = buildCapsuleDisplacementMap(
        quantizedWidth,
        quantizedHeight,
      );
      if (generated) {
        lastSizeRef.current = {
          width: quantizedWidth,
          height: quantizedHeight,
        };
        node.setAttribute("href", generated);
        surface.style.setProperty(
          "--liquid-glass-filter",
          `url("#${filterId}")`,
        );
        surface.dataset.glassRefract = "ready";
      }
    };

    const measureNow = () => {
      const rect = surface.getBoundingClientRect();
      syncForSize(rect.width, rect.height);
    };

    measureNow();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const box = entry.borderBoxSize?.[0];
        const width = box ? box.inlineSize : entry.contentRect.width;
        const height = box ? box.blockSize : entry.contentRect.height;
        syncForSize(width, height);
      });
      observer.observe(surface);
    }

    const handlePreferenceChange = () => {
      if (media?.matches) {
        resetSurface();
      } else {
        lastSizeRef.current = { width: 0, height: 0 };
        measureNow();
      }
    };

    media?.addEventListener?.("change", handlePreferenceChange);
    return () => {
      observer?.disconnect();
      media?.removeEventListener?.("change", handlePreferenceChange);
      resetSurface();
    };
  }, [filterId]);

  if (as === "nav") {
    return (
      <>
        <ChromaticLiquidFilterDefs id={filterId} feImageRef={feImageRef} />
        <nav
          ref={(node) => {
            surfaceRef.current = node;
          }}
          aria-label={ariaLabel}
          data-glass-island={islandId}
          className={cn("liquid-glass-capsule", className)}
          onMouseLeave={onMouseLeave}
          onBlur={onBlur}
        >
          {children}
        </nav>
      </>
    );
  }

  return (
    <>
      <ChromaticLiquidFilterDefs id={filterId} feImageRef={feImageRef} />
      <div
        ref={(node) => {
          surfaceRef.current = node;
        }}
        data-glass-island={islandId}
        className={cn("liquid-glass-capsule", className)}
        onMouseLeave={onMouseLeave}
        onBlur={onBlur}
      >
        {children}
      </div>
    </>
  );
}

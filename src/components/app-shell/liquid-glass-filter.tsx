"use client";

import { useEffect, useRef } from "react";

const MAP_WIDTH = 160;
const MAP_HEIGHT = 40;
const NEUTRAL_CENTER_RATIO = 0.88;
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

/**
 * SVG `<feDisplacementMap>` inside CSS `backdrop-filter: url(...)` is only
 * supported reliably on desktop Chromium/Blink engines (Chrome, Chromium, Edge,
 * Opera, Brave). Safari/WebKit, Firefox/Gecko, and all iOS/iPadOS browsers
 * (which use WebKit regardless of brand) must stay on the pure CSS blur +
 * saturate + brightness backdrop-filter fallback.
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

/**
 * Generates a 160x40 radial capsule-bezel displacement map where the inner 88%
 * of the capsule radius (`NEUTRAL_CENTER_RATIO = 0.88`, spanning 88% vertically
 * and 97% horizontally) remains strictly neutral rgb(128, 128, 128) (zero
 * distortion on nav copy) and only the outer 12% rounded perimeter meniscus
 * refracts background lines.
 */
function buildCapsuleDisplacementMap(): string | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = MAP_WIDTH;
  canvas.height = MAP_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const image = ctx.createImageData(MAP_WIDTH, MAP_HEIGHT);
  const { data } = image;
  const halfW = MAP_WIDTH / 2;
  const halfH = MAP_HEIGHT / 2;
  const radius = halfH;
  const spineHalf = halfW - radius;

  for (let y = 0; y < MAP_HEIGHT; y += 1) {
    const py = y + 0.5 - halfH;
    for (let x = 0; x < MAP_WIDTH; x += 1) {
      const px = x + 0.5 - halfW;
      const cx = Math.max(-spineHalf, Math.min(spineHalf, px));
      const vx = px - cx;
      const vy = py;
      const dist = Math.hypot(vx, vy);
      const u = dist / radius;

      let r = 128;
      let g = 128;

      if (u > NEUTRAL_CENTER_RATIO && dist > 0) {
        const clamped = Math.min(1, u);
        const t = (clamped - NEUTRAL_CENTER_RATIO) / (1 - NEUTRAL_CENTER_RATIO);
        const smooth = t * t * (3 - 2 * t);
        const nx = vx / dist;
        const ny = vy / dist;
        r = Math.max(0, Math.min(255, Math.round(128 + nx * smooth * 110)));
        g = Math.max(0, Math.min(255, Math.round(128 + ny * smooth * 110)));
      }

      const idx = (y * MAP_WIDTH + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  try {
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

export function LiquidGlassFilter() {
  const feImageRef = useRef<SVGFEImageElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const nav = navigator as NavigatorWithUAData;
    const isDesktopChromium =
      nav.userAgentData?.mobile !== true &&
      supportsBackdropSvgRefraction(
        nav.userAgent ?? "",
        nav.userAgentData?.brands,
      );

    if (!isDesktopChromium) {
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
      const generated = buildCapsuleDisplacementMap();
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
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      className="pointer-events-none fixed h-0 w-0 overflow-hidden"
    >
      <defs>
        <filter
          id="apex-liquid-glass-refract"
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
          <feDisplacementMap
            in="SourceGraphic"
            in2="bezelMap"
            scale={14}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}

"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  type CSSProperties,
  type PointerEvent,
} from "react";
import {
  computeWordmarkSpecularPoint,
  WORDMARK_RESTING_SPECULAR,
} from "@/components/app-shell/footer/footer-config";

export type FooterWordmarkClientProps = Readonly<{
  brand: string;
}>;

const WORDMARK_VIEWBOX = "0 0 1200 220";
const WORDMARK_TEXT_X = 600;
const WORDMARK_TEXT_Y = 198;
const WORDMARK_FONT_SIZE = 264;

const INITIAL_STAGE_STYLE = {
  "--gx": `${WORDMARK_RESTING_SPECULAR.xPercent}%`,
  "--gy": `${WORDMARK_RESTING_SPECULAR.yPercent}%`,
  "--active": "0",
} as CSSProperties;

const WORDMARK_TEXT_STYLE: CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 700,
  letterSpacing: "-0.05em",
};

/**
 * Band 2 — Machined Stealth Titanium `APEXPRO` Monument Wordmark.
 *
 * Pure native SVG + CSS radial light masking (ZERO WebGL, ZERO per-frame React
 * re-renders). Pointer tracking updates `--gx`, `--gy`, and `--active` directly
 * on the container DOM node via a single coalesced `requestAnimationFrame` tick.
 *
 * Resting / touch / `prefers-reduced-motion: reduce` state renders a calm
 * museum-grade diagonal studio sheen across the central `EX` letters with a
 * razor-restrained `var(--brand)` contour glint and zero idle CPU burn.
 */
export function FooterWordmarkClient({ brand }: FooterWordmarkClientProps) {
  const uid = useId().replace(/:/g, "");
  const stageRef = useRef<HTMLDivElement>(null);
  const rafIdRef = useRef<number | null>(null);
  const pendingCoordsRef = useRef<{ x: number; y: number } | null>(null);
  const reducedMotionRef = useRef(false);

  const baseFillId = `${uid}-base-fill`;
  const baseStrokeId = `${uid}-base-stroke`;
  const restingSheenId = `${uid}-resting-sheen`;
  const restingRimId = `${uid}-resting-rim`;
  const activeSheenId = `${uid}-active-sheen`;
  const activeStrokeId = `${uid}-active-stroke`;

  const resetToResting = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    pendingCoordsRef.current = null;
    const node = stageRef.current;
    if (!node) return;
    node.style.setProperty("--active", "0");
  }, []);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => {
      reducedMotionRef.current = mediaQuery.matches;
      if (mediaQuery.matches) {
        const node = stageRef.current;
        if (node) {
          node.style.setProperty(
            "--gx",
            `${WORDMARK_RESTING_SPECULAR.xPercent}%`,
          );
          node.style.setProperty(
            "--gy",
            `${WORDMARK_RESTING_SPECULAR.yPercent}%`,
          );
          node.style.setProperty("--active", "0");
        }
      }
    };

    syncPreference();
    mediaQuery.addEventListener("change", syncPreference);

    return () => {
      mediaQuery.removeEventListener("change", syncPreference);
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (reducedMotionRef.current || event.pointerType === "touch") return;
      pendingCoordsRef.current = { x: event.clientX, y: event.clientY };

      if (rafIdRef.current !== null) return;
      rafIdRef.current = window.requestAnimationFrame(() => {
        rafIdRef.current = null;
        const node = stageRef.current;
        const point = pendingCoordsRef.current;
        if (!node || !point) return;

        const rect = node.getBoundingClientRect();
        const specular = computeWordmarkSpecularPoint(point.x, point.y, rect);
        node.style.setProperty("--gx", `${specular.xPercent}%`);
        node.style.setProperty("--gy", `${specular.yPercent}%`);
        node.style.setProperty("--active", "1");
      });
    },
    [],
  );

  const handlePointerLeave = useCallback(() => {
    resetToResting();
  }, [resetToResting]);

  return (
    <div
      aria-hidden="true"
      data-slot="footer-watermark"
      className="border-b border-foreground/10 py-10 select-none lg:py-14"
    >
      <div
        ref={stageRef}
        data-slot="footer-wordmark-stage"
        style={INITIAL_STAGE_STYLE}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerCancel={handlePointerLeave}
        className="apex-wordmark-stage relative w-full overflow-hidden"
      >
        {/* Layer 1: Stealth Matte Dark-Titanium Chassis + Static Studio Sheen Across Center EX */}
        <svg
          data-slot="footer-wordmark-svg"
          viewBox={WORDMARK_VIEWBOX}
          preserveAspectRatio="xMidYMid meet"
          focusable="false"
          className="block h-auto w-full"
        >
          <defs>
            {/* Outer letters melt quietly into #090A0C Obsidian Carbon void */}
            <linearGradient id={baseFillId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0D0F13" />
              <stop offset="22%" stopColor="#121418" />
              <stop offset="50%" stopColor="#161920" />
              <stop offset="78%" stopColor="#121418" />
              <stop offset="100%" stopColor="#0D0F13" />
            </linearGradient>

            {/* Razor-thin #242830 machined chamfer outer contour */}
            <linearGradient id={baseStrokeId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#191C22" />
              <stop offset="24%" stopColor="#242830" />
              <stop offset="50%" stopColor="#313742" />
              <stop offset="76%" stopColor="#242830" />
              <stop offset="100%" stopColor="#191C22" />
            </linearGradient>

            {/* Calm resting diagonal studio sheen concentrated over central EX */}
            <linearGradient
              id={restingSheenId}
              x1="28%"
              y1="0%"
              x2="72%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="30%" stopColor="#8E97A6" stopOpacity="0.06" />
              <stop offset="48%" stopColor="#DCE1EA" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#9DA6B5" stopOpacity="0.09" />
              <stop offset="74%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Whisper-subtle resting var(--brand) optical glint on central EX contour */}
            <linearGradient id={restingRimId} x1="26%" y1="0%" x2="74%" y2="0%">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity="0" />
              <stop offset="32%" stopColor="var(--brand)" stopOpacity="0" />
              <stop offset="49%" stopColor="var(--brand)" stopOpacity="0.42" />
              <stop offset="68%" stopColor="var(--brand)" stopOpacity="0" />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
            </linearGradient>
          </defs>

          <text
            x={WORDMARK_TEXT_X}
            y={WORDMARK_TEXT_Y}
            textAnchor="middle"
            fontSize={WORDMARK_FONT_SIZE}
            fill={`url(#${baseFillId})`}
            stroke={`url(#${baseStrokeId})`}
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
            style={WORDMARK_TEXT_STYLE}
          >
            {brand}
          </text>

          {/* Calm static museum sheen & contour glint (fades softly as pointer takes over) */}
          <g className="apex-wordmark-resting">
            <text
              x={WORDMARK_TEXT_X}
              y={WORDMARK_TEXT_Y}
              textAnchor="middle"
              fontSize={WORDMARK_FONT_SIZE}
              fill={`url(#${restingSheenId})`}
              style={WORDMARK_TEXT_STYLE}
            >
              {brand}
            </text>
            <text
              x={WORDMARK_TEXT_X}
              y={WORDMARK_TEXT_Y}
              textAnchor="middle"
              fontSize={WORDMARK_FONT_SIZE}
              fill="none"
              stroke={`url(#${restingRimId})`}
              strokeWidth="1.25"
              vectorEffect="non-scaling-stroke"
              style={WORDMARK_TEXT_STYLE}
            >
              {brand}
            </text>
          </g>
        </svg>

        {/* Layer 2: Interactive Brushed-Titanium Metallic Specular Sheen (CSS Radial Mask) */}
        <svg
          data-slot="footer-wordmark-sheen"
          viewBox={WORDMARK_VIEWBOX}
          preserveAspectRatio="xMidYMid meet"
          focusable="false"
          className="apex-wordmark-sheen pointer-events-none absolute inset-0 block h-auto w-full"
        >
          <defs>
            <linearGradient
              id={activeSheenId}
              x1="12%"
              y1="0%"
              x2="88%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#262B34" />
              <stop offset="28%" stopColor="#5A6373" />
              <stop offset="47%" stopColor="#B8C0CE" />
              <stop offset="53%" stopColor="#EEF1F6" />
              <stop offset="63%" stopColor="#6D7686" />
              <stop offset="86%" stopColor="#2A2F3A" />
              <stop offset="100%" stopColor="#1A1E26" />
            </linearGradient>

            <linearGradient
              id={activeStrokeId}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#6C7484" />
              <stop offset="50%" stopColor="#D6DCE6" />
              <stop offset="100%" stopColor="#586070" />
            </linearGradient>
          </defs>

          <text
            x={WORDMARK_TEXT_X}
            y={WORDMARK_TEXT_Y}
            textAnchor="middle"
            fontSize={WORDMARK_FONT_SIZE}
            fill={`url(#${activeSheenId})`}
            stroke={`url(#${activeStrokeId})`}
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
            style={WORDMARK_TEXT_STYLE}
          >
            {brand}
          </text>
        </svg>

        {/* Layer 3: Razor-Sharp 1px Kinetic Lime Optical Edge Reflection (Stroke Only) */}
        <svg
          data-slot="footer-wordmark-rim"
          viewBox={WORDMARK_VIEWBOX}
          preserveAspectRatio="xMidYMid meet"
          focusable="false"
          className="apex-wordmark-rim pointer-events-none absolute inset-0 block h-auto w-full"
        >
          <text
            x={WORDMARK_TEXT_X}
            y={WORDMARK_TEXT_Y}
            textAnchor="middle"
            fontSize={WORDMARK_FONT_SIZE}
            fill="none"
            stroke="var(--brand)"
            strokeWidth="1.35"
            vectorEffect="non-scaling-stroke"
            style={WORDMARK_TEXT_STYLE}
          >
            {brand}
          </text>
        </svg>
      </div>
    </div>
  );
}

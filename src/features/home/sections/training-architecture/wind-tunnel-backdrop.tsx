"use client";

import { useEffect, useRef, type RefObject } from "react";
import { cn } from "@/lib/utils";

type LedBarSegment = Readonly<{
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  coreWidth: number;
  glowWidth: number;
  coreOpacity: number;
  glowOpacity: number;
}>;

type AirflowRibbon = Readonly<{
  id: string;
  d: string;
  opacity: number;
}>;

/**
 * Perspective ceiling LED studio bars converging symmetrically toward the
 * central vanishing point (720, 310) directly behind the athlete's upper chest.
 */
const CEILING_LED_BARS: readonly LedBarSegment[] = [
  // Outer-left receding rank (foreground upper tube -> deeper chamber tube)
  {
    id: "led-ol-1",
    x1: 186,
    y1: -10,
    x2: 312,
    y2: 78,
    coreWidth: 3.1,
    glowWidth: 11,
    coreOpacity: 0.145,
    glowOpacity: 0.095,
  },
  {
    id: "led-ol-2",
    x1: 356,
    y1: 108,
    x2: 438,
    y2: 162,
    coreWidth: 2.1,
    glowWidth: 7.5,
    coreOpacity: 0.095,
    glowOpacity: 0.065,
  },
  // Inner-left receding rank framing above the left shoulder
  {
    id: "led-il-1",
    x1: 486,
    y1: -10,
    x2: 544,
    y2: 86,
    coreWidth: 3.2,
    glowWidth: 11.5,
    coreOpacity: 0.16,
    glowOpacity: 0.105,
  },
  {
    id: "led-il-2",
    x1: 564,
    y1: 116,
    x2: 602,
    y2: 174,
    coreWidth: 2.1,
    glowWidth: 7.5,
    coreOpacity: 0.105,
    glowOpacity: 0.07,
  },
  // Inner-right receding rank (exact bilateral mirror)
  {
    id: "led-ir-1",
    x1: 954,
    y1: -10,
    x2: 896,
    y2: 86,
    coreWidth: 3.2,
    glowWidth: 11.5,
    coreOpacity: 0.16,
    glowOpacity: 0.105,
  },
  {
    id: "led-ir-2",
    x1: 876,
    y1: 116,
    x2: 838,
    y2: 174,
    coreWidth: 2.1,
    glowWidth: 7.5,
    coreOpacity: 0.105,
    glowOpacity: 0.07,
  },
  // Outer-right receding rank (exact bilateral mirror)
  {
    id: "led-or-1",
    x1: 1254,
    y1: -10,
    x2: 1128,
    y2: 78,
    coreWidth: 3.1,
    glowWidth: 11,
    coreOpacity: 0.145,
    glowOpacity: 0.095,
  },
  {
    id: "led-or-2",
    x1: 1084,
    y1: 108,
    x2: 1002,
    y2: 162,
    coreWidth: 2.1,
    glowWidth: 7.5,
    coreOpacity: 0.095,
    glowOpacity: 0.065,
  },
];

/**
 * Six razor-thin symmetrical cubic-Bezier aerodynamic streamlines sweeping
 * horizontally across the mid-ground and arching cleanly over the shoulders.
 */
const AIRFLOW_RIBBONS: readonly AirflowRibbon[] = [
  {
    id: "flow-1",
    d: "M 120 242 C 330 242, 438 240, 524 218 C 602 198, 654 188, 720 188 C 786 188, 838 198, 916 218 C 1002 240, 1110 242, 1320 242",
    opacity: 0.075,
  },
  {
    id: "flow-2",
    d: "M 120 264 C 332 264, 444 261, 528 242 C 606 224, 658 214, 720 214 C 782 214, 834 224, 912 242 C 996 261, 1108 264, 1320 264",
    opacity: 0.095,
  },
  {
    id: "flow-3",
    d: "M 120 286 C 336 286, 450 283, 534 266 C 610 250, 660 242, 720 242 C 780 242, 830 250, 906 266 C 990 283, 1104 286, 1320 286",
    opacity: 0.11,
  },
  {
    id: "flow-4",
    d: "M 120 308 C 342 308, 458 306, 540 292 C 614 278, 662 272, 720 272 C 778 272, 826 278, 900 292 C 982 306, 1098 308, 1320 308",
    opacity: 0.095,
  },
  {
    id: "flow-5",
    d: "M 120 330 C 348 330, 466 329, 548 318 C 618 308, 664 303, 720 303 C 776 303, 822 308, 892 318 C 974 329, 1092 330, 1320 330",
    opacity: 0.08,
  },
  {
    id: "flow-6",
    d: "M 120 352 C 356 352, 474 351, 556 344 C 622 338, 666 335, 720 335 C 774 335, 818 338, 884 344 C 966 351, 1084 352, 1320 352",
    opacity: 0.062,
  },
];

const CENTRAL_STREAMLINE_PATH = AIRFLOW_RIBBONS[2]!.d;

export type WindTunnelBackdropProps = Readonly<{
  /**
   * Incremented on training-mode switch (01-04) or muscle-zone click to fire
   * one restrained ~900ms Kinetic Lime specular dash along the central ribbon.
   * Starts at 0 so initial SSR/paint stays calm and static.
   */
  pulseKey: number;
  /**
   * Direct DOM ref written by the WebGL rAF loop via CSS custom properties
   * `--chamber-x` (±10px) and `--chamber-y` (±5px) for zero-re-render opposing
   * optical parallax.
   */
  parallaxRef: RefObject<HTMLDivElement | null>;
  className?: string;
}>;

/**
 * Pure SVG/CSS Porsche Motorsport × Nike Lab aerodynamic wind-tunnel chamber
 * backdrop mounted behind Section 03's 3D particle anatomy. Zero WebGL, zero
 * glassmorphism, zero boxy borders, static under `prefers-reduced-motion`.
 */
export function WindTunnelBackdrop({
  pulseKey,
  parallaxRef,
  className,
}: WindTunnelBackdropProps) {
  const pulsePathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (pulseKey <= 0) return;
    const pathEl = pulsePathRef.current;
    if (!pathEl) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      pathEl.style.transition = "none";
      pathEl.style.opacity = "0";
      return;
    }

    let rafA = 0;
    let rafB = 0;
    let fadeTimer: number | null = null;

    // Interruptible reset to start of central streamline (normalized pathLength=1000)
    pathEl.style.transition = "none";
    pathEl.style.strokeDashoffset = "1140";
    pathEl.style.opacity = "0";

    rafA = window.requestAnimationFrame(() => {
      rafB = window.requestAnimationFrame(() => {
        pathEl.style.transition =
          "stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms cubic-bezier(0.32, 0.72, 0, 1)";
        pathEl.style.strokeDashoffset = "-160";
        pathEl.style.opacity = "0.78";

        fadeTimer = window.setTimeout(() => {
          pathEl.style.transition =
            "stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease-in";
          pathEl.style.opacity = "0";
        }, 640);
      });
    });

    return () => {
      if (rafA) window.cancelAnimationFrame(rafA);
      if (rafB) window.cancelAnimationFrame(rafB);
      if (fadeTimer !== null) window.clearTimeout(fadeTimer);
    };
  }, [pulseKey]);

  return (
    <div
      aria-hidden="true"
      data-slot="wind-tunnel-backdrop"
      className={cn(
        "pointer-events-none absolute inset-0 z-0 overflow-hidden select-none",
        className,
      )}
    >
      {/* Opposing Optical Parallax Chamber Layer (driven via --chamber-x / --chamber-y in rAF) */}
      <div
        ref={parallaxRef}
        data-slot="wind-tunnel-parallax"
        style={{
          transform:
            "translate3d(var(--chamber-x, 0px), var(--chamber-y, 0px), 0)",
        }}
        className="absolute -inset-6 will-change-transform motion-reduce:transform-none motion-reduce:will-change-auto"
      >
        {/* Whisper-subtle cold overhead studio key light behind shoulders */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(36% 32% at 50% 25%, rgba(243, 244, 239, 0.036) 0%, rgba(243, 244, 239, 0.012) 52%, transparent 100%)",
          }}
        />

        {/* Subtle satin studio floor depth reflection beneath legs */}
        <div
          className="absolute inset-x-0 bottom-0 h-[28%]"
          style={{
            background:
              "radial-gradient(42% 68% at 50% 100%, rgba(243, 244, 239, 0.032) 0%, rgba(243, 244, 239, 0.01) 48%, transparent 100%)",
          }}
        />

        {/* Perspective Overhead LED Bars + Aerodynamic Laminar Airflow Streamlines */}
        <svg
          viewBox="0 0 1440 820"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <defs>
            <filter
              id="wt-led-blur"
              x="-40%"
              y="-40%"
              width="180%"
              height="180%"
            >
              <feGaussianBlur stdDeviation="5.5" />
            </filter>

            <filter
              id="wt-pulse-blur"
              x="-20%"
              y="-120%"
              width="140%"
              height="340%"
            >
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Soft horizontal dissolve keeping left headline and right CTA in calm obsidian */}
            <linearGradient
              id="wt-airflow-fade"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#F3F4EF" stopOpacity="0" />
              <stop offset="16%" stopColor="#F3F4EF" stopOpacity="0.42" />
              <stop offset="34%" stopColor="#F3F4EF" stopOpacity="1" />
              <stop offset="66%" stopColor="#F3F4EF" stopOpacity="1" />
              <stop offset="84%" stopColor="#F3F4EF" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#F3F4EF" stopOpacity="0" />
            </linearGradient>

            {/* Vertical chamber ceiling falloff into obsidian depth */}
            <linearGradient
              id="wt-ceiling-fade"
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#F3F4EF" stopOpacity="1" />
              <stop offset="68%" stopColor="#F3F4EF" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#F3F4EF" stopOpacity="0.15" />
            </linearGradient>

            {/* Satin floor perspective line fade */}
            <linearGradient
              id="wt-floor-fade"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#F3F4EF" stopOpacity="0" />
              <stop offset="30%" stopColor="#F3F4EF" stopOpacity="0.045" />
              <stop offset="50%" stopColor="#F3F4EF" stopOpacity="0.075" />
              <stop offset="70%" stopColor="#F3F4EF" stopOpacity="0.045" />
              <stop offset="100%" stopColor="#F3F4EF" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle recessed studio ceiling architectural ribs */}
          <g
            data-slot="wind-tunnel-ceiling-rails"
            stroke="url(#wt-ceiling-fade)"
            strokeWidth="1"
            strokeOpacity="0.045"
            vectorEffect="non-scaling-stroke"
          >
            <line x1="88" y1="0" x2="495" y2="214" />
            <line x1="1352" y1="0" x2="945" y2="214" />
            <line x1="410" y1="0" x2="618" y2="210" />
            <line x1="1030" y1="0" x2="822" y2="210" />
          </g>

          {/* Perspective Overhead LED Studio Bars (blurred cold halo + crisp linear core) */}
          <g data-slot="wind-tunnel-led-bars" strokeLinecap="round">
            {CEILING_LED_BARS.map((bar) => (
              <g key={bar.id}>
                <line
                  x1={bar.x1}
                  y1={bar.y1}
                  x2={bar.x2}
                  y2={bar.y2}
                  stroke="#F3F4EF"
                  strokeWidth={bar.glowWidth}
                  strokeOpacity={bar.glowOpacity}
                  filter="url(#wt-led-blur)"
                />
                <line
                  x1={bar.x1}
                  y1={bar.y1}
                  x2={bar.x2}
                  y2={bar.y2}
                  stroke="url(#wt-ceiling-fade)"
                  strokeWidth={bar.coreWidth}
                  strokeOpacity={bar.coreOpacity}
                />
              </g>
            ))}
          </g>

          {/* Mid-Ground Symmetrical Aerodynamic Airflow Streamlines */}
          <g
            data-slot="wind-tunnel-streamlines"
            fill="none"
            stroke="url(#wt-airflow-fade)"
          >
            {AIRFLOW_RIBBONS.map((ribbon) => (
              <path
                key={ribbon.id}
                d={ribbon.d}
                strokeWidth={1}
                strokeOpacity={ribbon.opacity}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>

          {/* Single restrained #C8FF00 kinetic specular dash on mode/zone change */}
          <path
            ref={pulsePathRef}
            data-slot="wind-tunnel-kinetic-pulse"
            d={CENTRAL_STREAMLINE_PATH}
            pathLength={1000}
            fill="none"
            stroke="var(--brand)"
            strokeWidth={1.35}
            strokeLinecap="round"
            strokeDasharray="135 1200"
            strokeDashoffset={1140}
            filter="url(#wt-pulse-blur)"
            vectorEffect="non-scaling-stroke"
            style={{ opacity: 0 }}
            className="motion-reduce:hidden"
          />

          {/* Barely perceptible studio chamber floor horizon seams */}
          <g
            data-slot="wind-tunnel-floor-lines"
            stroke="url(#wt-floor-fade)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          >
            <line x1="280" y1="772" x2="1160" y2="772" />
            <line x1="468" y1="716" x2="338" y2="820" strokeOpacity="0.65" />
            <line x1="972" y1="716" x2="1102" y2="820" strokeOpacity="0.65" />
          </g>
        </svg>
      </div>

      {/* Deep Fixed Radial & Perimeter Obsidian Vignette (#090A0C) preserving calm typography zones */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(62% 58% at 50% 42%, transparent 24%, rgba(9, 10, 12, 0.56) 70%, #090A0C 100%)",
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-20"
        style={{
          background: "linear-gradient(180deg, #090A0C 0%, transparent 100%)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-24"
        style={{
          background: "linear-gradient(0deg, #090A0C 0%, transparent 100%)",
        }}
      />
    </div>
  );
}

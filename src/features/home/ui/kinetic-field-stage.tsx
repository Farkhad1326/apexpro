"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowDown } from "lucide-react";
import type { ReactNode } from "react";
import { VISUAL_ASSETS } from "@/lib/visual-assets";

const DynamicKineticFieldCanvas = dynamic(
  () =>
    import("@/features/home/ui/kinetic-field-canvas").then(
      (mod) => mod.KineticFieldCanvas,
    ),
  { ssr: false },
);

/**
 * Act 1 — Full-bleed Spatial Editorial Hero Stage (100svh).
 * Layer 0: Full-bleed hero-editorial.webp blended seamlessly into #090A0C.
 * Layer 1: Native WebGL2/WebGL1 GLSL Kinetic Field composited with mix-blend-screen.
 * Layer 2: Left-aligned Swiss architectural typography + magnetic CTA composition.
 */
export function KineticFieldStage({
  heroAlt,
  backdropAlt,
  scrollCueLabel,
  children,
}: {
  heroAlt: string;
  backdropAlt: string;
  scrollCueLabel: string;
  children: ReactNode;
}) {
  const heroPhoto = VISUAL_ASSETS.heroEditorial;
  const fallbackBackdrop = VISUAL_ASSETS.studioBackdrop;

  return (
    <section
      data-slot="spatial-hero"
      className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-background"
    >
      {/* Layer 0: Full-bleed studio photograph + static WebGL reduced-motion ground */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <Image
          src={fallbackBackdrop.src}
          alt={backdropAlt}
          width={fallbackBackdrop.width}
          height={fallbackBackdrop.height}
          sizes="100vw"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-0 motion-reduce:opacity-30"
        />
        <Image
          src={heroPhoto.src}
          alt={heroAlt}
          width={heroPhoto.width}
          height={heroPhoto.height}
          preload
          sizes="100vw"
          className="h-full w-full object-cover object-[74%_24%] opacity-80 sm:object-[78%_center] sm:opacity-95 lg:object-right"
        />

        {/* Smooth multi-stop obsidian vignettes fusing photography into #090A0C */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#090A0C] via-[#090A0C]/85 via-44% to-[#090A0C]/15 md:via-[#090A0C]/78 md:via-42% md:to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/25 via-30% to-[#090A0C]/60"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#090A0C]/85 to-transparent"
        />
      </div>

      {/* Layer 1: Native WebGL2/WebGL1 GLSL topographic contours + Kinetic Lime ridge */}
      <DynamicKineticFieldCanvas
        accentIntensity={0.86}
        className="opacity-65 mix-blend-screen"
      />

      {/* Layer 2: Editorial Swiss Typography & Magnetic CTA Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-end px-5 pt-24 pb-10 sm:px-8 md:items-center md:pt-28 md:pb-14">
        <div className="w-full max-w-2xl">{children}</div>
      </div>

      {/* Subtle bottom scroll-cue hairline */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-5 pb-6 sm:px-8 md:pb-8">
        <a
          href="#cockpit-stage"
          className="group inline-flex min-h-11 items-center gap-3 font-mono text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase transition-colors duration-(--motion-fast) hover:text-foreground"
        >
          <span
            aria-hidden="true"
            className="block h-px w-8 bg-border-strong transition-all duration-(--motion-standard) group-hover:w-12 group-hover:bg-primary"
          />
          <span>{scrollCueLabel}</span>
          <ArrowDown
            className="size-3.5 text-primary transition-transform duration-(--motion-standard) group-hover:translate-y-0.5 motion-reduce:transform-none"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </a>
      </div>
    </section>
  );
}

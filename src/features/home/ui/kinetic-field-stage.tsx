"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import { VISUAL_ASSETS } from "@/lib/visual-assets";
import { computeDampedPointer } from "@/features/home/ui/kinetic-field-math";

const DynamicKineticFieldCanvas = dynamic(
  () =>
    import("@/features/home/ui/kinetic-field-canvas").then(
      (mod) => mod.KineticFieldCanvas,
    ),
  { ssr: false },
);

/**
 * Spatial Hero backdrop stage: immediately paints the static WebP studio
 * backdrop during SSR (zero CLS) and progressively mounts the client-only
 * WebGL2/WebGL1 GLSL Kinetic Field over it when motion is allowed.
 */
export function KineticFieldStage({
  backdropAlt,
  children,
}: {
  backdropAlt: string;
  children: ReactNode;
}) {
  const backdrop = VISUAL_ASSETS.studioBackdrop;

  return (
    <section
      data-slot="spatial-hero"
      className="relative flex min-h-[calc(100svh-5rem)] w-full items-center overflow-hidden border-b border-border bg-background pt-12 pb-16 md:pt-28 md:pb-20"
    >
      {/* Zero-CLS static fallback backdrop (SSR, reduced-motion, no-WebGL, context lost) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <Image
          src={backdrop.src}
          alt={backdropAlt}
          width={backdrop.width}
          height={backdrop.height}
          sizes="100vw"
          className="h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/45" />
      </div>

      {/* Progressive client-only WebGL2/WebGL1 GLSL force-field contour plane */}
      <DynamicKineticFieldCanvas accentIntensity={0.88} />

      {/* Crisp bottom vignette transitioning cleanly into Act 2 matte Bento Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-background to-transparent"
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-8">
        {children}
      </div>
    </section>
  );
}

/**
 * Damped pointer-parallax frame for the foreground studio barbell hardware.
 * Completely static when prefers-reduced-motion: reduce is active.
 */
export function HeroHardwareParallax({ children }: { children: ReactNode }) {
  const frameRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = frameRef.current;
    if (!node) return;

    const reducedMotionMedia = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    let current = { x: 0, y: 0 };
    let target = { x: 0, y: 0 };
    let rafId: number | null = null;
    let pointerListening = false;

    const step = () => {
      rafId = null;
      if (!pointerListening) return;
      current = computeDampedPointer(current, target, 0.08);
      const tx = current.x * 10;
      const ty = current.y * 8;
      node.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;

      const delta =
        Math.abs(target.x - current.x) + Math.abs(target.y - current.y);
      if (delta > 0.002) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!pointerListening) return;
      const nx = (event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (event.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      target = { x: -nx, y: -ny };
      if (rafId === null) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    const attachPointer = () => {
      if (pointerListening) return;
      pointerListening = true;
      window.addEventListener("pointermove", handlePointerMove, {
        passive: true,
      });
    };

    const detachPointer = () => {
      if (pointerListening) {
        window.removeEventListener("pointermove", handlePointerMove);
        pointerListening = false;
      }
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      current = { x: 0, y: 0 };
      target = { x: 0, y: 0 };
      node.style.transform = "";
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        detachPointer();
      } else {
        attachPointer();
      }
    };

    if (!reducedMotionMedia.matches) {
      attachPointer();
    }
    reducedMotionMedia.addEventListener("change", handleMotionChange);

    return () => {
      detachPointer();
      reducedMotionMedia.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <div
      ref={frameRef}
      data-slot="hero-hardware-parallax"
      className="relative will-change-transform motion-reduce:transform-none"
    >
      {children}
    </div>
  );
}

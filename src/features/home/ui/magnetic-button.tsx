"use client";

import {
  motion,
  MotionConfig,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

const MAGNETIC_MAX_PULL_PX = 7;

export function MagneticButton({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const springX = useSpring(rawX, {
    stiffness: 320,
    damping: 28,
    mass: 0.45,
  });
  const springY = useSpring(rawY, {
    stiffness: 320,
    damping: 28,
    mass: 0.45,
  });

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || event.pointerType !== "mouse") return;
    const node = containerRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const relX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const relY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    rawX.set(Math.max(-1, Math.min(1, relX)) * MAGNETIC_MAX_PULL_PX);
    rawY.set(Math.max(-1, Math.min(1, relY)) * MAGNETIC_MAX_PULL_PX);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        ref={containerRef}
        data-slot="magnetic-button"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        {...(prefersReducedMotion ? {} : { style: { x: springX, y: springY } })}
        className={cn("inline-flex will-change-transform", className)}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

export type PointerCoords = Readonly<{
  x: number;
  y: number;
}>;

export type KineticWebGLGate = Readonly<{
  prefersReducedMotion: boolean;
  hasWebGL: boolean;
  contextLost?: boolean;
}>;

/** Clamp device pixel ratio strictly to [1, 2] to protect fill-rate and battery. */
export function clampDevicePixelRatio(rawDpr: number): number {
  if (!Number.isFinite(rawDpr) || rawDpr <= 0) return 1;
  return Math.min(2, Math.max(1, rawDpr));
}

/** Smoothly damp pointer coordinates in normalized device coordinates [-1, 1]. */
export function computeDampedPointer(
  current: PointerCoords,
  target: PointerCoords,
  smoothing = 0.08,
): PointerCoords {
  const alpha = Number.isFinite(smoothing)
    ? Math.min(1, Math.max(0, smoothing))
    : 0.08;
  const clampedTargetX = Number.isFinite(target.x)
    ? Math.min(1, Math.max(-1, target.x))
    : 0;
  const clampedTargetY = Number.isFinite(target.y)
    ? Math.min(1, Math.max(-1, target.y))
    : 0;
  const currentX = Number.isFinite(current.x) ? current.x : 0;
  const currentY = Number.isFinite(current.y) ? current.y : 0;

  return {
    x: currentX + (clampedTargetX - currentX) * alpha,
    y: currentY + (clampedTargetY - currentY) * alpha,
  };
}

/** Compute normalized [0, 1] scroll progress across the hero stage height. */
export function computeHeroScrollProgress(
  scrollY: number,
  heroHeight: number,
): number {
  if (!Number.isFinite(scrollY) || !Number.isFinite(heroHeight)) return 0;
  if (heroHeight <= 0) return 0;
  return Math.min(1, Math.max(0, scrollY / heroHeight));
}

/** Determine whether live WebGL rendering should be active. */
export function shouldEnableKineticWebGL({
  prefersReducedMotion,
  hasWebGL,
  contextLost = false,
}: KineticWebGLGate): boolean {
  if (prefersReducedMotion || !hasWebGL || contextLost) return false;
  return true;
}

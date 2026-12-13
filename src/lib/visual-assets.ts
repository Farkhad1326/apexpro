export const visualAssetIds = [
  "heroBarbellPlates",
  "bentoStrength",
  "bentoConditioning",
  "bentoBiometrics",
  "studioBackdrop",
] as const;

export type VisualAssetId = (typeof visualAssetIds)[number];

export type VisualAssetAltKey =
  | "Visuals.heroBarbellPlates"
  | "Visuals.bentoStrength"
  | "Visuals.bentoConditioning"
  | "Visuals.bentoBiometrics"
  | "Visuals.studioBackdrop";

export type VisualAssetMimeType = "image/png" | "image/webp";

export type VisualAsset = Readonly<{
  id: VisualAssetId;
  src: `/visuals/${string}`;
  width: number;
  height: number;
  hasAlpha: boolean;
  mimeType: VisualAssetMimeType;
  altKey: VisualAssetAltKey;
}>;

/**
 * Typed readonly manifest for the Phase 3.0 Obsidian Carbon + Kinetic Lime
 * studio visual pack under `public/visuals/`.
 *
 * Phase 3A/3B UI components must reference assets through this manifest rather
 * than hardcoding `/visuals/*` paths or intrinsic dimensions.
 */
export const VISUAL_ASSETS = {
  heroBarbellPlates: {
    id: "heroBarbellPlates",
    src: "/visuals/hero-barbell-plates.png",
    width: 1200,
    height: 900,
    hasAlpha: true,
    mimeType: "image/png",
    altKey: "Visuals.heroBarbellPlates",
  },
  bentoStrength: {
    id: "bentoStrength",
    src: "/visuals/bento-strength.png",
    width: 800,
    height: 800,
    hasAlpha: true,
    mimeType: "image/png",
    altKey: "Visuals.bentoStrength",
  },
  bentoConditioning: {
    id: "bentoConditioning",
    src: "/visuals/bento-conditioning.png",
    width: 800,
    height: 800,
    hasAlpha: true,
    mimeType: "image/png",
    altKey: "Visuals.bentoConditioning",
  },
  bentoBiometrics: {
    id: "bentoBiometrics",
    src: "/visuals/bento-biometrics.png",
    width: 800,
    height: 800,
    hasAlpha: true,
    mimeType: "image/png",
    altKey: "Visuals.bentoBiometrics",
  },
  studioBackdrop: {
    id: "studioBackdrop",
    src: "/visuals/studio-backdrop.webp",
    width: 1200,
    height: 675,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.studioBackdrop",
  },
} as const satisfies Record<VisualAssetId, VisualAsset>;

export function getVisualAsset<TId extends VisualAssetId>(
  id: TId,
): (typeof VISUAL_ASSETS)[TId] {
  return VISUAL_ASSETS[id];
}

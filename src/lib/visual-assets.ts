export const visualAssetIds = [
  "heroEditorial",
  "studioBackdrop",
  "ecosystemPrograms",
  "ecosystemBuilder",
  "ecosystemAtlas",
  "ecosystemNutrition",
  "ecosystemCabinet",
  "ecosystemStore",
  "trainingAnatomy",
  "atlasSquat",
  "atlasRdl",
  "atlasIncline",
  "atlasPullup",
  "cabinetNutrition",
  "proofBlock01Before",
  "proofBlock01After",
  "proofBlock02Before",
  "proofBlock02After",
  "proofBlock03Before",
  "proofBlock03After",
] as const;

export type VisualAssetId = (typeof visualAssetIds)[number];

export type VisualAssetAltKey =
  | "Visuals.heroEditorialAlt"
  | "Visuals.studioBackdrop"
  | "Visuals.ecosystemProgramsAlt"
  | "Visuals.ecosystemBuilderAlt"
  | "Visuals.ecosystemAtlasAlt"
  | "Visuals.ecosystemNutritionAlt"
  | "Visuals.ecosystemCabinetAlt"
  | "Visuals.ecosystemStoreAlt"
  | "Visuals.trainingAnatomyAlt"
  | "Visuals.atlasSquatAlt"
  | "Visuals.atlasRdlAlt"
  | "Visuals.atlasInclineAlt"
  | "Visuals.atlasPullupAlt"
  | "Visuals.cabinetNutritionAlt"
  | "Visuals.proofBlock01BeforeAlt"
  | "Visuals.proofBlock01AfterAlt"
  | "Visuals.proofBlock02BeforeAlt"
  | "Visuals.proofBlock02AfterAlt"
  | "Visuals.proofBlock03BeforeAlt"
  | "Visuals.proofBlock03AfterAlt";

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
 * Typed readonly manifest for the Obsidian Carbon + Kinetic Lime dark studio
 * editorial photography and WebGL fallback pack under `public/visuals/`.
 *
 * UI components must reference assets through this manifest rather than
 * hardcoding `/visuals/*` paths or intrinsic dimensions.
 */
export const VISUAL_ASSETS = {
  heroEditorial: {
    id: "heroEditorial",
    src: "/visuals/hero-editorial.webp",
    width: 1600,
    height: 900,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.heroEditorialAlt",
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
  ecosystemPrograms: {
    id: "ecosystemPrograms",
    src: "/visuals/ecosystem/artifact-01-programs.webp",
    width: 960,
    height: 960,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.ecosystemProgramsAlt",
  },
  ecosystemBuilder: {
    id: "ecosystemBuilder",
    src: "/visuals/ecosystem/artifact-02-builder.webp",
    width: 960,
    height: 960,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.ecosystemBuilderAlt",
  },
  ecosystemAtlas: {
    id: "ecosystemAtlas",
    src: "/visuals/ecosystem/artifact-03-atlas.webp",
    width: 960,
    height: 960,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.ecosystemAtlasAlt",
  },
  ecosystemNutrition: {
    id: "ecosystemNutrition",
    src: "/visuals/ecosystem/artifact-04-nutrition.webp",
    width: 960,
    height: 960,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.ecosystemNutritionAlt",
  },
  ecosystemCabinet: {
    id: "ecosystemCabinet",
    src: "/visuals/ecosystem/artifact-05-cabinet.webp",
    width: 960,
    height: 960,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.ecosystemCabinetAlt",
  },
  ecosystemStore: {
    id: "ecosystemStore",
    src: "/visuals/ecosystem/artifact-06-store.webp",
    width: 960,
    height: 960,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.ecosystemStoreAlt",
  },
  trainingAnatomy: {
    id: "trainingAnatomy",
    src: "/visuals/training/anatomy-base.webp",
    width: 840,
    height: 1120,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.trainingAnatomyAlt",
  },
  atlasSquat: {
    id: "atlasSquat",
    src: "/visuals/atlas/squat/frame-001.webp",
    width: 1280,
    height: 720,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.atlasSquatAlt",
  },
  atlasRdl: {
    id: "atlasRdl",
    src: "/visuals/atlas/rdl/frame-001.webp",
    width: 1280,
    height: 720,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.atlasRdlAlt",
  },
  atlasIncline: {
    id: "atlasIncline",
    src: "/visuals/atlas/incline/frame-001.webp",
    width: 1280,
    height: 720,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.atlasInclineAlt",
  },
  atlasPullup: {
    id: "atlasPullup",
    src: "/visuals/atlas/pullup/frame-001.webp",
    width: 1280,
    height: 720,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.atlasPullupAlt",
  },
  cabinetNutrition: {
    id: "cabinetNutrition",
    src: "/visuals/cabinet/nutrition-ritual.webp",
    width: 1600,
    height: 900,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.cabinetNutritionAlt",
  },
  proofBlock01Before: {
    id: "proofBlock01Before",
    src: "/visuals/proof/profile-01-before.webp",
    width: 960,
    height: 960,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.proofBlock01BeforeAlt",
  },
  proofBlock01After: {
    id: "proofBlock01After",
    src: "/visuals/proof/profile-01-after.webp",
    width: 960,
    height: 960,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.proofBlock01AfterAlt",
  },
  proofBlock02Before: {
    id: "proofBlock02Before",
    src: "/visuals/proof/profile-02-before.webp",
    width: 960,
    height: 960,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.proofBlock02BeforeAlt",
  },
  proofBlock02After: {
    id: "proofBlock02After",
    src: "/visuals/proof/profile-02-after.webp",
    width: 960,
    height: 960,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.proofBlock02AfterAlt",
  },
  proofBlock03Before: {
    id: "proofBlock03Before",
    src: "/visuals/proof/profile-03-before.webp",
    width: 960,
    height: 960,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.proofBlock03BeforeAlt",
  },
  proofBlock03After: {
    id: "proofBlock03After",
    src: "/visuals/proof/profile-03-after.webp",
    width: 960,
    height: 960,
    hasAlpha: false,
    mimeType: "image/webp",
    altKey: "Visuals.proofBlock03AfterAlt",
  },
} as const satisfies Record<VisualAssetId, VisualAsset>;

export function getVisualAsset<TId extends VisualAssetId>(
  id: TId,
): (typeof VISUAL_ASSETS)[TId] {
  return VISUAL_ASSETS[id];
}

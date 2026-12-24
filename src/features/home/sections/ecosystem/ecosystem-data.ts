import { VISUAL_ASSETS, type VisualAsset } from "@/lib/visual-assets";

export const ECOSYSTEM_MODULE_IDS = [
  "programs",
  "builder",
  "exercises",
  "nutrition",
  "cabinet",
  "store",
] as const;

export type EcosystemModuleId = (typeof ECOSYSTEM_MODULE_IDS)[number];

export type EcosystemModuleStatus = "live" | "roadmap";

export type EcosystemRouteType = "public" | "private" | "roadmap";

export type EcosystemVisualAssetId =
  | "ecosystemPrograms"
  | "ecosystemBuilder"
  | "ecosystemAtlas"
  | "ecosystemNutrition"
  | "ecosystemCabinet"
  | "ecosystemStore";

export type EcosystemModuleSpec = Readonly<{
  id: EcosystemModuleId;
  index: number;
  indexCode: "01" | "02" | "03" | "04" | "05" | "06";
  visualAssetId: EcosystemVisualAssetId;
  status: EcosystemModuleStatus;
  routeType: EcosystemRouteType;
  routePath: "/programs" | "/my-programs" | "/exercises" | "/profile" | null;
}>;

export type EcosystemModuleCopy = Readonly<{
  title: string;
  subtitle: string;
  specLine: string;
  calloutTitle: string;
  calloutMeta: string;
}>;

export type EcosystemStageLabels = Readonly<{
  headingLine1: string;
  headingLine2: string;
  tablistLabel: string;
  canvasAriaLabel: string;
  scrollCue: string;
  swipeHint: string;
  statusLabels: Readonly<Record<EcosystemModuleStatus, string>>;
  roadmapPill: string;
  jumpNextLive: string;
  artifactAlts: Readonly<Record<EcosystemModuleId, string>>;
  modules: Readonly<Record<EcosystemModuleId, EcosystemModuleCopy>>;
}>;

export type ScrollModuleState = Readonly<{
  progress: number;
  continuousIndex: number;
  activeIndex: number;
  nextIndex: number;
  blend: number;
  displayIndex: number;
}>;

export const ECOSYSTEM_MODULE_MAP: Readonly<
  Record<EcosystemModuleId, EcosystemModuleSpec>
> = {
  programs: {
    id: "programs",
    index: 0,
    indexCode: "01",
    visualAssetId: "ecosystemPrograms",
    status: "live",
    routeType: "public",
    routePath: "/programs",
  },
  builder: {
    id: "builder",
    index: 1,
    indexCode: "02",
    visualAssetId: "ecosystemBuilder",
    status: "live",
    routeType: "private",
    routePath: "/my-programs",
  },
  exercises: {
    id: "exercises",
    index: 2,
    indexCode: "03",
    visualAssetId: "ecosystemAtlas",
    status: "live",
    routeType: "public",
    routePath: "/exercises",
  },
  nutrition: {
    id: "nutrition",
    index: 3,
    indexCode: "04",
    visualAssetId: "ecosystemNutrition",
    status: "roadmap",
    routeType: "roadmap",
    routePath: null,
  },
  cabinet: {
    id: "cabinet",
    index: 4,
    indexCode: "05",
    visualAssetId: "ecosystemCabinet",
    status: "live",
    routeType: "private",
    routePath: "/profile",
  },
  store: {
    id: "store",
    index: 5,
    indexCode: "06",
    visualAssetId: "ecosystemStore",
    status: "roadmap",
    routeType: "roadmap",
    routePath: null,
  },
};

export const ECOSYSTEM_MODULES: readonly EcosystemModuleSpec[] =
  ECOSYSTEM_MODULE_IDS.map((id) => ECOSYSTEM_MODULE_MAP[id]);

export function isEcosystemModuleId(value: string): value is EcosystemModuleId {
  return (ECOSYSTEM_MODULE_IDS as readonly string[]).includes(value);
}

export function getModuleIndex(moduleId: EcosystemModuleId): number {
  return ECOSYSTEM_MODULE_MAP[moduleId].index;
}

export function getModuleVisualAsset(moduleId: EcosystemModuleId): VisualAsset {
  return VISUAL_ASSETS[ECOSYSTEM_MODULE_MAP[moduleId].visualAssetId];
}

export function getNextLiveModuleIndex(currentIndex: number): number {
  const count = ECOSYSTEM_MODULES.length;
  const safeStart =
    Number.isFinite(currentIndex) && currentIndex >= 0
      ? Math.floor(currentIndex) % count
      : 0;
  for (let offset = 1; offset <= count; offset += 1) {
    const candidateIndex = (safeStart + offset) % count;
    const candidate = ECOSYSTEM_MODULES[candidateIndex];
    if (candidate && candidate.status === "live") {
      return candidateIndex;
    }
  }
  return 0;
}

export function computeScrollModuleState(
  progress: number,
  count: number,
): ScrollModuleState {
  if (!Number.isFinite(count) || count <= 1) {
    return {
      progress: 0,
      continuousIndex: 0,
      activeIndex: 0,
      nextIndex: 0,
      blend: 0,
      displayIndex: 0,
    };
  }

  const safeCount = Math.floor(count);
  const clamped = Number.isFinite(progress)
    ? Math.min(1, Math.max(0, progress))
    : 0;
  const maxIndex = safeCount - 1;
  const continuousIndex = clamped * maxIndex;
  const activeIndex = Math.min(maxIndex, Math.floor(continuousIndex));
  const nextIndex = Math.min(maxIndex, activeIndex + 1);
  const blend = activeIndex === nextIndex ? 0 : continuousIndex - activeIndex;
  const displayIndex = Math.min(maxIndex, Math.round(continuousIndex));

  return {
    progress: clamped,
    continuousIndex,
    activeIndex,
    nextIndex,
    blend,
    displayIndex,
  };
}

export function computeModuleScrollTarget(
  index: number,
  count: number,
  runwayTop: number,
  runwayScrollableHeight: number,
): number {
  const safeTop = Number.isFinite(runwayTop) ? runwayTop : 0;
  if (
    !Number.isFinite(count) ||
    count <= 1 ||
    !Number.isFinite(runwayScrollableHeight) ||
    runwayScrollableHeight <= 0
  ) {
    return Math.max(0, Math.round(safeTop));
  }

  const maxIndex = Math.floor(count) - 1;
  const safeIndex = Number.isFinite(index)
    ? Math.min(maxIndex, Math.max(0, Math.round(index)))
    : 0;
  const fraction = safeIndex / maxIndex;
  return Math.max(0, Math.round(safeTop + fraction * runwayScrollableHeight));
}

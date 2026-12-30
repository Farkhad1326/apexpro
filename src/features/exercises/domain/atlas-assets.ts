import type { AtlasEquipmentCode } from "@/features/exercises/domain/atlas-catalog/taxonomy";

export const ATLAS_BODY_ASSETS = {
  front: "/atlas/body/body-front.webp",
  back: "/atlas/body/body-back.webp",
} as const;

export type AtlasBodyView = keyof typeof ATLAS_BODY_ASSETS;

export const ATLAS_MOVEMENT_ASSETS = {
  "arnold-press": "/atlas/movements/arnold-press.webp",
  "band-assisted-pull-up": "/atlas/movements/band-assisted-pull-up.webp",
  "barbell-back-squat": "/atlas/movements/barbell-back-squat.webp",
  "barbell-bench-press": "/atlas/movements/barbell-bench-press.webp",
  "barbell-bent-over-row": "/atlas/movements/barbell-bent-over-row.webp",
  "barbell-front-squat": "/atlas/movements/barbell-front-squat.webp",
  "barbell-hip-thrust": "/atlas/movements/barbell-hip-thrust.webp",
  "barbell-overhead-press": "/atlas/movements/barbell-overhead-press.webp",
  "barbell-romanian-deadlift":
    "/atlas/movements/barbell-romanian-deadlift.webp",
  "barbell-shrug": "/atlas/movements/barbell-shrug.webp",
  "barbell-wrist-curl": "/atlas/movements/barbell-wrist-curl.webp",
  "bodyweight-squat": "/atlas/movements/bodyweight-squat.webp",
  "bulgarian-split-squat": "/atlas/movements/bulgarian-split-squat.webp",
  "cable-biceps-curl": "/atlas/movements/cable-biceps-curl.webp",
  "cable-chest-fly": "/atlas/movements/cable-chest-fly.webp",
  "cable-crunch": "/atlas/movements/cable-crunch.webp",
  "cable-face-pull": "/atlas/movements/cable-face-pull.webp",
  "cable-lateral-raise": "/atlas/movements/cable-lateral-raise.webp",
  "cable-pallof-press": "/atlas/movements/cable-pallof-press.webp",
  "cable-woodchopper": "/atlas/movements/cable-woodchopper.webp",
  "chest-dip": "/atlas/movements/chest-dip.webp",
  "chest-supported-row": "/atlas/movements/chest-supported-row.webp",
  "close-grip-bench-press": "/atlas/movements/close-grip-bench-press.webp",
  "conventional-deadlift": "/atlas/movements/conventional-deadlift.webp",
  "converging-chest-press-machine":
    "/atlas/movements/converging-chest-press-machine.webp",
  "dead-bug": "/atlas/movements/dead-bug.webp",
  "dumbbell-bench-press": "/atlas/movements/dumbbell-bench-press.webp",
  "dumbbell-farmers-carry": "/atlas/movements/dumbbell-farmers-carry.webp",
  "dumbbell-hammer-curl": "/atlas/movements/dumbbell-hammer-curl.webp",
  "dumbbell-lateral-raise": "/atlas/movements/dumbbell-lateral-raise.webp",
  "dumbbell-romanian-deadlift":
    "/atlas/movements/dumbbell-romanian-deadlift.webp",
  "ez-bar-biceps-curl": "/atlas/movements/ez-bar-biceps-curl.webp",
  "ez-bar-skull-crusher": "/atlas/movements/ez-bar-skull-crusher.webp",
  "forearm-plank": "/atlas/movements/forearm-plank.webp",
  "goblet-squat": "/atlas/movements/goblet-squat.webp",
  "hanging-leg-raise": "/atlas/movements/hanging-leg-raise.webp",
  "incline-barbell-bench-press":
    "/atlas/movements/incline-barbell-bench-press.webp",
  "incline-dumbbell-curl": "/atlas/movements/incline-dumbbell-curl.webp",
  "incline-dumbbell-press": "/atlas/movements/incline-dumbbell-press.webp",
  "lat-pulldown": "/atlas/movements/lat-pulldown.webp",
  "leg-extension": "/atlas/movements/leg-extension.webp",
  "leg-press": "/atlas/movements/leg-press.webp",
  "overhead-cable-triceps-extension":
    "/atlas/movements/overhead-cable-triceps-extension.webp",
  "pendlay-row": "/atlas/movements/pendlay-row.webp",
  "pull-up": "/atlas/movements/pull-up.webp",
  "push-up": "/atlas/movements/push-up.webp",
  "reverse-pec-deck": "/atlas/movements/reverse-pec-deck.webp",
  "seated-cable-row": "/atlas/movements/seated-cable-row.webp",
  "seated-dumbbell-shoulder-press":
    "/atlas/movements/seated-dumbbell-shoulder-press.webp",
  "seated-leg-curl": "/atlas/movements/seated-leg-curl.webp",
  "side-plank": "/atlas/movements/side-plank.webp",
  "smith-machine-overhead-press":
    "/atlas/movements/smith-machine-overhead-press.webp",
  "standing-calf-raise": "/atlas/movements/standing-calf-raise.webp",
  "triceps-rope-pushdown": "/atlas/movements/triceps-rope-pushdown.webp",
} as const;

export type AtlasMovementSlug = keyof typeof ATLAS_MOVEMENT_ASSETS;

export const ATLAS_EQUIPMENT_ASSETS = {
  dumbbell: "/atlas/equipment/dumbbell.webp",
  kettlebell: "/atlas/equipment/kettlebell.webp",
  "pull-up-bar": "/atlas/equipment/pull-up-bar.webp",
  "resistance-band": "/atlas/equipment/resistance-band.webp",
  mat: "/atlas/equipment/mat.webp",
  barbell: "/atlas/equipment/barbell.webp",
  "ez-bar": "/atlas/equipment/ez-bar.webp",
  "weight-bench": "/atlas/equipment/weight-bench.webp",
  "squat-rack": "/atlas/equipment/squat-rack.webp",
  "cable-machine": "/atlas/equipment/cable-machine.webp",
  machine: "/atlas/equipment/machine.webp",
  "smith-machine": "/atlas/equipment/smith-machine.webp",
  "dip-bars": "/atlas/equipment/dip-bars.webp",
} as const satisfies Record<AtlasEquipmentCode, string>;

export function getMovementAssetPath(slug: string): string | null {
  if (Object.prototype.hasOwnProperty.call(ATLAS_MOVEMENT_ASSETS, slug)) {
    return ATLAS_MOVEMENT_ASSETS[slug as AtlasMovementSlug];
  }
  return null;
}

export function getEquipmentAssetPath(code: string): string | null {
  if (Object.prototype.hasOwnProperty.call(ATLAS_EQUIPMENT_ASSETS, code)) {
    return ATLAS_EQUIPMENT_ASSETS[code as AtlasEquipmentCode];
  }
  return null;
}

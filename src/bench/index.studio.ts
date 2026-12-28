export {
  discoverEffects,
  discoverMechs,
  discoverScenes,
  discoverShots,
  discoverStages,
  type EffectEntry,
  type ShotEntry,
} from "./catalog-discovery.ts";
export { open, strike } from "./pick.ts";
export {
  cameraForEffect,
  cameraForShot,
  createDarkArena,
  makeShot,
  resetEffectScene,
  stepEffectScene,
  stepShot,
} from "./studio.ts";

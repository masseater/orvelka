import type { Look } from "../tuning.ts";
import { armOf } from "./impact.ts";
import { SOUNDS, type SoundName } from "./names.ts";

export const GUNS: Record<string, SoundName> = {
  "ballast|tracer": "gun", "outrigger|bolt": "battery", "outrigger|lance": "cannon", "capstan|lance": "cannon", "bollard|lance": "broadside", "kedge|lance": "longgun", "limpet|shell": "tubes",
  "fresnel|beam": "prism", "sextant|beam": "sight", "semaphore|beam": "pennant", "skipjack|beam": "glint", "fresnel|pulse": "halo", "harpoon|wave": "gust", "skipjack|lamp": "lantern", "cutwater|surf": "surge",
  "halyard|boat": "flare", "halyard|blaze": "flare", "limpet|blaze": "flare", "sextant|star": "lantern", "harpoon|net": "swing",
};
export const LOAD: Record<string, number> = { "capstan.main.one": 0.96, "capstan.main.two": 0.9, "capstan.main.three": 0.84, "capstan.main.reverse": 1.08 };

export const isSound = (name: string): name is SoundName => (SOUNDS as readonly string[]).includes(name);
export const barrel = (source: string, look: Look): SoundName => GUNS[armOf(source, look)] ?? (isSound(look) ? look : "shell");

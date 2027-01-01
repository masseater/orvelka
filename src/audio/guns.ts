import { shotsOf, type Fighter } from "#/sim/index.ts";
import { CARDS, type Look, type ShotSpec } from "#/tuning/index.ts";
import { armOf } from "./impact.ts";
import { SOUNDS, type SoundName } from "./names.ts";

export const GUNS: Record<string, SoundName> = {
  "davit|claw": "fling",
  "cutwater|claw": "fling",
  "outrigger|bolt": "battery",
  "outrigger|lance": "cannon",
  "outrigger|float": "drone",
  "bollard|lance": "broadside",
  "kedge|lance": "longgun",
  "fresnel|beam": "prism",
  "fresnel|laser": "shine",
  "semaphore|beam": "pennant",
  "fresnel|lance": "prism",
  "fresnel.spmelee|lens": "halo",
  "cutwater|surf": "surge",
  "kedge|hook": "anchor",
};
const PLAIN: Partial<Record<Look, SoundName>> = { laser: "laserOn" };
const GIANTS: Partial<Record<Look, { from: number; name: SoundName }>> = {
  laser: { from: 6, name: "unleash" },
  stone: { from: 4, name: "boulder" },
};
const ROW = 1.08;
export const LOAD: Record<string, number> = {
  "cutwater.spShot": 0.84,
};

export const isSound = (name: string): name is SoundName =>
  (SOUNDS as readonly string[]).includes(name);
export const barrel = (source: string, look: Look, s?: ShotSpec): SoundName =>
  s?.leave?.look === "hook"
    ? "anchor"
    : (GUNS[`${source}|${look}`] ??
      GUNS[armOf(source, look)] ??
      PLAIN[look] ??
      (isSound(look) ? look : "shell"));
export const giant = (s: ShotSpec | undefined): SoundName | null => {
  const g = s && GIANTS[s.look];
  return g && s.radius >= g.from ? g.name : null;
};
export const pitchInRow = (f: Fighter | undefined, source: string): number =>
  f?.action?.inRow && f.action.id === source ? ROW ** (f.timesInRow - 1) : 1;
export const isFlash = (source: string, s: ShotSpec): boolean =>
  s.kind === "laser" && !giant(s) && armOf(source, s.look) in GUNS;
const SPRUNG: ReadonlySet<ShotSpec> = new Set(
  [...CARDS.values()]
    .flatMap(({ def }) => shotsOf(def))
    .flatMap((s) => (s.child && (s.relay || s.wary) ? [s.child] : [])),
);
export const sprung = (s: ShotSpec): boolean => SPRUNG.has(s);

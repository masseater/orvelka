import { MIGHT, STRIKES, type Strike } from "#/motion/index.ts";
import { shotsOf } from "#/sim/index.ts";
import { CARDS, REACTIONS, isMelee, type Look, type ShotSpec } from "#/tuning/index.ts";

export type Impact = "cut" | "bash" | "scorch" | "chip" | "hit" | "snare";

const HOT: ReadonlySet<Look> = new Set<Look>(["beam", "lance", "ray", "flare", "laser"]);
const LIVE: ReadonlySet<string> = new Set([
  "kedge|lance",
  "bollard|lance",
  "capstan|lance",
  "outrigger|lance",
]);
const LIT: ReadonlySet<string> = new Set(["fresnel|pulse", "skipjack|lamp"]);
const SMALL: ReadonlySet<Look> = new Set<Look>(["tracer", "needle", "dart"]);
const PINPRICK = 40;
const EDGED: ReadonlySet<string> = new Set([
  "halyard",
  "cutwater",
  "fid",
  "sextant",
  "harpoon",
  "semaphore",
  "skipjack",
]);

export const armOf = (source: string, look: Look): string => `${source.split(".")[0]}|${look}`;
export const burning = (source: string, look: Look): boolean =>
  LIT.has(armOf(source, look)) || (HOT.has(look) && !LIVE.has(armOf(source, look)));

const strikeOf = (id: string, stage: number): Strike | undefined =>
  STRIKES[id]?.[stage] ?? STRIKES[id]?.at(-1) ?? MIGHT[id]?.strike;
export const whirled = (source: string, stage: number): boolean => !!strikeOf(source, stage)?.lash;
export const lapped = (source: string, stage: number): boolean =>
  strikeOf(source, stage)?.drill !== "bore";
export const moored = (source: string, stage: number): boolean => !!strikeOf(source, stage)?.moor;

const swung = (id: string, stage: number): Impact => {
  const strike = strikeOf(id, stage);
  return (strike ? strike.tool === "blade" || strike.tool === "pole" : EDGED.has(id.split(".")[0]!))
    ? "cut"
    : "bash";
};

const landed = (id: string, s: ShotSpec): Impact =>
  s.look === "net"
    ? "snare"
    : s.look === "claw"
      ? "bash"
      : burning(id, s.look)
        ? "scorch"
        : SMALL.has(s.look) && s.dmg < PINPRICK
          ? "chip"
          : "hit";

const RAMMED: ReadonlyMap<string, string> = new Map(
  [...CARDS.values()].flatMap(({ id, def }): [string, string][] => {
    const striker = isMelee(def) ? undefined : def.assist?.find((h) => h.blow);
    return striker ? [[id, striker.act]] : [];
  }),
);

const CLUTCH: ReadonlySet<string> = new Set(
  [...CARDS.values()]
    .filter(({ def }) =>
      shotsOf(def).some((s) => s.look === "claw" && REACTIONS[s.hit].state === "stun"),
    )
    .map((c) => c.id),
);
export const clutches = (source: string): boolean => CLUTCH.has(source);

export const impactOf = (source: string, stage: number, shot?: ShotSpec): Impact =>
  shot ? landed(source, shot) : swung(RAMMED.get(source) ?? source, stage);

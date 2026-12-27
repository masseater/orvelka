import type { Look } from "#/tuning/index.ts";

type Rounds = Partial<Record<Look, string>>;

const COMMON: Rounds = {
  shell: "shell",
  bolt: "bolt",
  missile: "missile",
  lob: "lob",
  mine: "mine",
  hook: "hook",
  blade: "blade",
  fin: "fin",
  wall: "wall",
  drone: "drone",
  lens: "lens",
  dart: "dart",
  needle: "needle",
  spear: "spear",
  buoy: "buoy",
  barnacle: "barnacle",
  stone: "stone",
  flare: "flare",
  torpedo: "torpedo",
  lamp: "lamp",
  boat: "boat",
  claw: "claw",
};
const OWN: Record<string, Rounds> = {
  ballast: { lob: "weight" },
};
export const ROUNDS: readonly string[] = [
  ...new Set([COMMON, ...Object.values(OWN)].flatMap((r) => Object.values(r))),
];
export const roundOf = (source: string, look: Look): string | undefined =>
  OWN[source.split(".", 1)[0]!]?.[look] ?? COMMON[look];

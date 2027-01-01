import type { Look } from "#/tuning/index.ts";

type Rounds = Partial<Record<Look, string>>;

const ROUND_OF: Rounds = {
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
  flare: "flare",
  torpedo: "torpedo",
  boat: "boat",
  claw: "claw",
};
export const ROUNDS: readonly string[] = Object.values(ROUND_OF);
export const roundOf = (look: Look): string | undefined => ROUND_OF[look];

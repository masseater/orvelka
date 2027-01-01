import type { SimEvent } from "#/sim/index.ts";
import { MACHINES, machineIndex } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import type { Deed, Footage } from "./footage.ts";

export type Cue = readonly [t: SimEvent["t"], move?: string];

export interface Showcase {
  id: string;
  stage: string;
  line: string;
  setup: Cue;
  payoff: readonly string[];
  more?: Cue;
  proves?: (f: Footage, blow: Deed, since: number) => boolean;
}

export const LASTS = 85;
export const PACE = { enters: 4, fights: 8, lands: 4 } as const;
export const OPENER = { beats: 4, lands: 3 } as const;

const count = (f: Footage, { b }: Deed, cue: Cue, from: number, to: number): number =>
  f.cues(b, cue, from, to).length;
const blowsAfter = (f: Footage, { a, b, at }: Deed): number =>
  f.hits(b, at + 1, at + LASTS).filter((h) => h.a === a).length;

export const SHOWCASES: readonly Showcase[] = [
  {
    id: "halyard",
    stage: "whalefall",
    line: words("帆を開いて撃ちまくる", "Sails open, guns blazing"),
    setup: ["charge", "spmelee"],
    payoff: ["main.sail"],
    more: ["shoot", "main.sail"],
  },
  {
    id: "fresnel",
    stage: "drydock",
    line: words("三方向から同時に撃つ", "Fires from three sides"),
    setup: ["charge", "sub"],
    payoff: ["main"],
    proves: (f, e) => count(f, e, ["shoot", "sub"], e.at - 30, e.at) > 1,
  },
  {
    id: "cutwater",
    stage: "whalefall",
    line: words("錨で引き寄せて斬る", "Reels you in and cuts"),
    setup: ["charge", "sub"],
    payoff: ["reel"],
  },
  {
    id: "davit",
    stage: "saltpan",
    line: words("両腕を飛ばして挟み取る", "Arms fly out and clamp"),
    setup: ["charge", "sub"],
    payoff: ["sub"],
    proves: (f, e) => blowsAfter(f, e) > 1,
  },
  {
    id: "bollard",
    stage: "whalefall",
    line: words("極太の照射で焼き払う", "Burns all in one beam"),
    setup: ["charge", "spshot"],
    payoff: ["spshot"],
  },
  {
    id: "outrigger",
    stage: "drydock",
    line: words("左右の砲で挟み撃つ", "Cannons on both sides"),
    setup: ["charge", "spshot"],
    payoff: ["spshot.fore"],
  },
  {
    id: "kedge",
    stage: "drydock",
    line: words("長砲に持ち替えて撃つ", "Swaps to a long gun"),
    setup: ["charge", "spmelee"],
    payoff: ["main.b"],
    more: ["shoot", "main.a"],
  },
  {
    id: "semaphore",
    stage: "saltpan",
    line: words("旗の合図で援軍を呼ぶ", "Flags in reinforcements"),
    setup: ["charge", "sub.side"],
    payoff: ["sub.side"],
    more: ["call"],
  },
];

export const costOf = (id: string): number => MACHINES[machineIndex(id)]!.cost;
export const opensCost = (id: string): boolean =>
  SHOWCASES.find((s) => costOf(s.id) === costOf(id))!.id === id;
export const showcaseOf = (id: string): Showcase => SHOWCASES.find((s) => s.id === id)!;
const CLEAR = 0;
export function campOf(id: string): number {
  let camp = 1 - CLEAR;
  for (const s of SHOWCASES.filter(({ stage }) => stage === showcaseOf(id).stage)) {
    camp = opensCost(s.id) ? CLEAR : 1 - camp;
    if (s.id === id) break;
  }
  return camp;
}

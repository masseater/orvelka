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
const STRIKES = ["n", "f", "s", "b", "d"] as const;

const count = (f: Footage, { b }: Deed, cue: Cue, from: number, to: number): number =>
  f.cues(b, cue, from, to).length;
const blowsAfter = (f: Footage, { a, b, at }: Deed): number =>
  f.hits(b, at + 1, at + LASTS).filter((h) => h.a === a).length;

export const SHOWCASES: readonly Showcase[] = [
  {
    id: "halyard",
    stage: "whalefall",
    line: words("帆を開いて撃ちまくる", "Opens its sails and pours fire"),
    setup: ["charge", "spmelee"],
    payoff: ["main.sail"],
    more: ["shoot", "main.sail"],
  },
  {
    id: "fresnel",
    stage: "drydock",
    line: words("三方向から同時に撃つ", "Fires from three sides at once"),
    setup: ["charge", "sub"],
    payoff: ["main"],
    proves: (f, e) => count(f, e, ["shoot", "sub"], e.at - 30, e.at) > 1,
  },
  {
    id: "fid",
    stage: "saltpan",
    line: words("綱で懐へ飛び込む", "Dives in on its lines"),
    setup: ["charge", "spmelee"],
    payoff: STRIKES,
    more: ["swing", "rush"],
    proves: (f, e) => blowsAfter(f, e) > 1,
  },
  {
    id: "capstan",
    stage: "drydock",
    line: words("巻くほど主砲が強まる", "Winds up its main gun"),
    setup: ["charge", "sub"],
    payoff: ["main.three", "main.two"],
    more: ["charge", "sub"],
  },
  {
    id: "cutwater",
    stage: "whalefall",
    line: words("錨で引き寄せて斬る", "Reels you in and cuts"),
    setup: ["charge", "sub"],
    payoff: ["reel"],
  },
  {
    id: "skipjack",
    stage: "saltpan",
    line: words("着地せず跳ね続ける", "Skips on without landing"),
    setup: ["skip"],
    payoff: ["spshot.side", "sub", "main", "fly.main", "fly.melee"],
    more: ["skip"],
    proves: (f, e, since) => count(f, e, ["skip"], since, e.at + LASTS) > 1,
  },
  {
    id: "harpoon",
    stage: "whalefall",
    line: words("銛を投げて飛び込む", "Throws its harpoon and dives in"),
    setup: ["charge", "spshot"],
    payoff: STRIKES,
    proves: (f, e, since) =>
      count(f, e, ["charge", "sub.b"], since, e.at) > 0 &&
      f.hits(e.b, since, e.at).some((h) => h.s === "harpoon.spshot"),
  },
  {
    id: "sextant",
    stage: "drydock",
    line: words("遠くの着地を撃ち抜く", "Picks off far landings"),
    setup: ["charge", "main"],
    payoff: ["main"],
    more: ["shoot", "sub"],
    proves: (f, e) => f.landings.some((l) => l.hit === e) && f.far(e.a, e.b, e.at) > 90,
  },
  {
    id: "davit",
    stage: "saltpan",
    line: words("両腕を飛ばして挟み取る", "Both arms fly out and clamp"),
    setup: ["charge", "sub"],
    payoff: ["sub"],
    proves: (f, e) => blowsAfter(f, e) > 1,
  },
  {
    id: "bollard",
    stage: "whalefall",
    line: words("極太の照射で焼き払う", "Burns through with a wide beam"),
    setup: ["charge", "spshot"],
    payoff: ["spshot"],
  },
  {
    id: "fender",
    stage: "saltpan",
    line: words("受け止めて殴り返す", "Takes the hit and strikes back"),
    setup: ["charge", "spmelee"],
    payoff: ["bound", "back"],
  },
  {
    id: "outrigger",
    stage: "drydock",
    line: words("左右の砲で挟み撃つ", "Cannons close in from both sides"),
    setup: ["charge", "spshot"],
    payoff: ["spshot.fore"],
  },
  {
    id: "foghorn",
    stage: "whalefall",
    line: words("音の輪でしびれさせる", "Stuns with rings of sound"),
    setup: ["charge", "spshot"],
    payoff: ["spshot"],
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
  {
    id: "limpet",
    stage: "drydock",
    line: words("弾を弾いて撃ち返す", "Deflects shots and fires back"),
    setup: ["charge", "spmelee"],
    payoff: ["mouth"],
    more: ["deflect"],
    proves: (f, e, since) => count(f, e, ["deflect"], since, e.at + LASTS) > 0,
  },
  {
    id: "ballast",
    stage: "whalefall",
    line: words("二丁で撃ち続ける", "Two guns that never stop"),
    setup: ["shoot"],
    payoff: ["main", "main.aft", "main.light"],
    proves: (f, e) => blowsAfter(f, e) > 3,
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

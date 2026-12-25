import type { SimEvent } from "#/sim/index.ts";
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

export const LASTS = 75;
export const PACE = { beats: 8, near: 4 } as const;
export const OPENER = { beats: 4, lands: 3 } as const;
export const landsOn = (since: number, at: number): number => (at - since > 80 ? 6 : 5);
const STRIKES = ["n", "f", "s", "b", "d"] as const;

const count = (f: Footage, { b }: Deed, cue: Cue, from: number, to: number): number =>
  f.cues(b, cue, from, to).length;
const blowsAfter = (f: Footage, { a, b, at }: Deed): number =>
  f.hits(b, at + 1, at + LASTS).filter((h) => h.a === a).length;

export const SHOWCASES: readonly Showcase[] = [
  {
    id: "halyard",
    stage: "whalefall",
    line: "帆を開いて撃ちまくる",
    setup: ["charge", "spmelee"],
    payoff: ["main.sail"],
    more: ["shoot", "main.sail"],
  },
  {
    id: "fresnel",
    stage: "drydock",
    line: "三方向から同時に撃つ",
    setup: ["charge", "sub"],
    payoff: ["main"],
    proves: (f, e) => count(f, e, ["shoot", "sub"], e.at - 30, e.at) > 1,
  },
  {
    id: "fid",
    stage: "saltpan",
    line: "綱で懐へ飛び込む",
    setup: ["charge", "spmelee"],
    payoff: STRIKES,
    more: ["swing", "rush"],
    proves: (f, e) => blowsAfter(f, e) > 1,
  },
  {
    id: "capstan",
    stage: "drydock",
    line: "巻くほど主砲が強まる",
    setup: ["charge", "sub"],
    payoff: ["main.three", "main.two"],
    more: ["charge", "sub"],
  },
  {
    id: "cutwater",
    stage: "whalefall",
    line: "錨で引き寄せて斬る",
    setup: ["charge", "sub"],
    payoff: ["reel"],
  },
  {
    id: "skipjack",
    stage: "saltpan",
    line: "着地せず跳ね続ける",
    setup: ["skip"],
    payoff: ["spshot.side", "sub", "main", "fly.main", "fly.melee"],
    more: ["skip"],
    proves: (f, e, since) => count(f, e, ["skip"], since, e.at + LASTS) > 1,
  },
  {
    id: "harpoon",
    stage: "whalefall",
    line: "銛を投げて飛び込む",
    setup: ["charge", "spshot"],
    payoff: STRIKES,
    proves: (f, e, since) =>
      count(f, e, ["charge", "sub.b"], since, e.at) > 0 &&
      f.hits(e.b, since, e.at).some((h) => h.s === "harpoon.spshot"),
  },
  {
    id: "sextant",
    stage: "drydock",
    line: "遠くの着地を撃ち抜く",
    setup: ["charge", "main"],
    payoff: ["main"],
    more: ["shoot", "sub"],
    proves: (f, e) => f.landings.some((l) => l.hit === e) && f.far(e.a, e.b, e.at) > 90,
  },
  {
    id: "davit",
    stage: "saltpan",
    line: "両腕を飛ばして挟み取る",
    setup: ["charge", "sub"],
    payoff: ["sub"],
    proves: (f, e) => blowsAfter(f, e) > 1,
  },
  {
    id: "bollard",
    stage: "whalefall",
    line: "極太の照射で焼き払う",
    setup: ["charge", "spshot"],
    payoff: ["spshot"],
  },
  {
    id: "fender",
    stage: "saltpan",
    line: "受け止めて殴り返す",
    setup: ["charge", "spmelee"],
    payoff: ["bound", "back"],
  },
  {
    id: "outrigger",
    stage: "drydock",
    line: "左右の砲で挟み撃ちにする",
    setup: ["charge", "spshot"],
    payoff: ["spshot.fore"],
  },
  {
    id: "foghorn",
    stage: "whalefall",
    line: "音の輪でしびれさせる",
    setup: ["charge", "spshot"],
    payoff: ["spshot"],
  },
  {
    id: "kedge",
    stage: "drydock",
    line: "長砲に持ち替えて撃つ",
    setup: ["charge", "spmelee"],
    payoff: ["main.b"],
    more: ["shoot", "main.a"],
  },
  {
    id: "semaphore",
    stage: "saltpan",
    line: "旗の合図で援軍を呼ぶ",
    setup: ["charge", "sub.side"],
    payoff: ["sub.side"],
    more: ["call"],
  },
  {
    id: "limpet",
    stage: "drydock",
    line: "弾を弾いて撃ち返す",
    setup: ["charge", "spmelee"],
    payoff: ["mouth"],
    more: ["deflect"],
    proves: (f, e, since) => count(f, e, ["deflect"], since, e.at + LASTS) > 0,
  },
  {
    id: "ballast",
    stage: "whalefall",
    line: "二丁で撃ち続ける",
    setup: ["shoot"],
    payoff: ["main", "main.aft", "main.light"],
    proves: (f, e) => blowsAfter(f, e) > 3,
  },
];

import type { Cut } from "./film.ts";
import { ease, lerp, ramp } from "./kit.ts";

type Moment = number | string;

const CLOCKS: [cut: string, at: Moment, left: number, stopped?: boolean][] = [
  ["S03a", 0, 141],
  ["S04", 0, 180, true],
  ["S06a", 0, 163],
  ["S09a", 0, 127],
  ["S13a", 0, 180, true],
  ["S13b", "gong", 180],
  ["S15a", 0.9, 160],
  ["S21a", 0, 74],
  ["S21f", 0, 60, true],
  ["S26a", 0, 117],
  ["S26c", 0, 84],
  ["S26e", 0, 43],
  ["S32a", 0, 121],
];

const POWERS: [cut: string, at: Moment, ours: number, theirs: number][] = [
  ["S03a", 0, 0.9, 0.58],
  ["S03b", "hit_metal", 0.9, 0.31],
  ["S03c", "explode", 0.9, 0],
  ["S04", 0, 1, 1],
  ["S06a", 0, 0.83, 0.92],
  ["S09a", 0, 0.66, 0.74],
  ["S13a", 0, 1, 1],
  ["S17", "squeak_hammer", 1, 0.93],
  ["S21a", 0, 1, 0.44],
  ["S21e", "explode", 1, 0],
  ["S26a", 0, 1, 0.71],
  ["S26c", 0, 1, 0.38],
  ["S26e", 0, 1, 0.17],
  ["S32a", 0, 0.78, 0.72],
  ["S33b", "explode", 0.5, 0.72],
  ["S33e", "explode", 0.23, 0.72],
  ["S35a", "explode", 0.09, 0.72],
];

export interface Score {
  clock: string;
  ours: number;
  theirs: number;
}

export class Match {
  private readonly clocks: { t: number; left: number; stopped: boolean }[];
  private readonly powers: { t: number; ours: number; theirs: number; sudden: boolean }[];

  constructor(cuts: { cut: Cut; from: number }[], fps: number) {
    const when = (id: string, at: Moment): number => {
      const c = cuts.find((q) => q.cut.id === id)!;
      return c.from / fps + (typeof at === "number" ? at : c.cut.cue!.find((q) => q[0] === at)![1]);
    };
    this.clocks = CLOCKS.map(([id, at, left, stopped]) => ({ t: when(id, at), left, stopped: stopped ?? false }));
    this.powers = POWERS.map(([id, at, ours, theirs]) => ({ t: when(id, at), ours, theirs, sudden: at === 0 }));
  }

  score(t: number): Score {
    const e = 1e-4, c = this.clocks.findLast((q) => q.t <= t + e), i = this.powers.findLastIndex((q) => q.t <= t + e);
    const now = this.powers[i], was = this.powers[i - 1] ?? now;
    if (!c || !now || !was) return { clock: "180", ours: 1, theirs: 1 };
    const k = now.sudden ? 1 : ease.out(ramp(t, now.t, now.t + 0.35));
    return { clock: String(Math.max(0, Math.ceil(c.left - (c.stopped ? 0 : t - c.t) - e))), ours: lerp(was.ours, now.ours, k), theirs: lerp(was.theirs, now.theirs, k) };
  }
}

import { clamp } from "#/math.ts";
import { aimedAt, bySlot, isStray, type Fighter, type SimEvent, type World } from "#/sim/index.ts";
import type { Cue, Voice } from "./bank.ts";
import type { Desk, Place } from "./desk.ts";
import { weight } from "./fighters.ts";
import type { Leash } from "./leash.ts";
import type { SoundName } from "./names.ts";

export interface Ear {
  slot: number;
  heading: number;
  bias: number;
}

export type Rank = "key" | "own" | "afar" | "aimed" | "near" | "far";

export interface Told {
  e: SimEvent;
  actor: Fighter | undefined;
  heft: number;
  own: boolean;
  ours: boolean;
  toMe: boolean;
  act: Rank;
  deed: Rank;
  blow: Rank;
  news: Rank;
}

const PRESENCE = { near: 0.86, far: 0.48 } as const;
const AIMED = { least: 0.8, far: 0.12 };
const AFAR = 0.55;
export const TUNED: ReadonlySet<SoundName> = new Set<SoundName>([
  "cancel",
  "chop",
  "counter",
  "sever",
  "calm",
  "call",
  "wave",
  "lens",
  "pool",
  "gauge",
  "time",
  "count",
  "verge",
]);

export class Hearing {
  readonly desk: Desk;
  readonly leash: Leash;
  readonly w: World;
  readonly ears: readonly Ear[];
  readonly silent: boolean;
  private readonly tune: number;

  constructor(
    desk: Desk,
    leash: Leash,
    { w, ears, silent }: { w: World; ears: readonly Ear[]; silent: boolean },
  ) {
    this.desk = desk;
    this.leash = leash;
    this.w = w;
    this.ears = ears;
    this.silent = silent;
    this.tune = desk.tune(w);
  }

  mine(slot: number): boolean {
    return this.ears.some((e) => e.slot === slot);
  }

  told(e: SimEvent): Told {
    const own = this.mine(e.a);
    const ours = own || (this.mine(e.b) && !isStray(this.w, e));
    const actor = bySlot(this.w, e.a);
    const toMe = actor !== undefined && this.mine(aimedAt(actor));
    return {
      e,
      actor,
      heft: weight(actor),
      own,
      ours,
      toMe,
      act: own ? "own" : "far",
      deed: own ? "own" : toMe ? "near" : "far",
      blow: ours ? "key" : "far",
      news: ours ? "key" : "near",
    };
  }

  rankOf(f: Fighter): "own" | "near" | "far" {
    return this.mine(f.slot) ? "own" : this.mine(aimedAt(f)) ? "near" : "far";
  }

  rankOfHurt(f: Fighter): "own" | "aimed" | "near" {
    return this.mine(f.slot) ? "own" : this.mine(f.lastHitBy) ? "aimed" : "near";
  }

  place(x: number, y: number, z: number): Place {
    let best = { pan: 0, far: 1, vol: 0 };
    for (const e of this.ears) {
      const f = bySlot(this.w, e.slot)!;
      const d = Math.hypot(x - f.x, y - f.y, z - f.z);
      const b = Math.atan2(x - f.x, z - f.z) - e.heading;
      const vol = 1 / (1 + (d / 78) ** 1.35);
      const back = d > 12 && Math.cos(b) < -0.2 ? 0.16 : 0;
      if (vol > best.vol)
        best = {
          pan: d < 8 ? e.bias : clamp(-Math.sin(b) * Math.min(1, d / 34) * 0.85 + e.bias, -1, 1),
          far: clamp(d / 300 + back, 0, 0.85),
          vol,
        };
    }
    return best;
  }

  say(name: SoundName, e: SimEvent, rank: Rank, cue: Cue = {}, wet = 1): Voice | null {
    if (this.silent) return null;
    const { desk, ears } = this;
    const own = rank === "key" || rank === "own";
    const aimed = rank === "aimed";
    const least = aimed ? AIMED.least : rank === "afar" ? AFAR : 0;
    const from = this.place(e.x, e.y, e.z);
    const at = aimed ? { ...from, far: Math.min(from.far, AIMED.far) } : from;
    const side =
      ears.length > 1
        ? (ears.find((q) => q.slot === e.a || q.slot === e.b)?.bias ?? 0) * 0.8
        : rank === "key"
          ? at.pan * 0.4
          : 0;
    const gain =
      (cue.gain ?? 1) *
      (own ? 1 : least ? Math.max(least, at.vol) : at.vol * PRESENCE[rank as "near" | "far"]);
    if (gain < 0.035) return null;
    if (rank === "key") desk.struck = desk.now;
    return desk.play(
      name,
      desk.bus(
        own ? { pan: side, far: 0, vol: 1 } : at,
        rank === "key" || aimed ? desk.key : own ? desk.own : desk.field,
        wet * (own || aimed ? 0.5 : 1),
      ),
      TUNED.has(name)
        ? { ...cue, rate: 1, tune: this.tune * (cue.tune ?? 1), gain }
        : { ...cue, gain },
    );
  }

  tie(f: Fighter | undefined, voice: Voice | null, after?: number): void {
    this.leash.tie(f, voice, after);
  }
}

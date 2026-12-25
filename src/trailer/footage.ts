import { playMatch } from "#/ai/index.ts";
import {
  ST,
  bySlot,
  isReacting,
  segmentHit,
  type MatchSetup,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import { MACHINES, STAGES, type Stage } from "#/tuning/index.ts";
import type { Spot } from "./portrait.ts";
import type { Cue } from "./showcase.ts";
import { LEVEL, stepOf, type Step } from "./take.ts";

const CHEST = 9;
const NOBODY = 999;

interface Body extends Step {
  state: number;
  reacts: boolean;
  swings: boolean;
  roused: boolean;
}

export type Deed = SimEvent & { at: number };

interface Threat {
  at: number;
  slot: number;
  many: number;
  near: number;
}

export class Footage {
  readonly setup: MatchSetup;
  readonly deeds: Deed[] = [];
  readonly threats: Threat[] = [];
  readonly landings: { at: number; hit: Deed; since: number }[] = [];
  readonly frames: number;
  readonly hash: number;
  readonly winner: number;
  readonly gauge: readonly [number, number];
  private readonly bodies: Body[][] = [];
  private readonly helpers: Spot[][] = [];
  private readonly caught = [0, 0, 0, 0];
  private readonly landed = [-NOBODY, -NOBODY, -NOBODY, -NOBODY];

  constructor(setup: MatchSetup) {
    this.setup = setup;
    const { frames, hash, winner, gauge } = playMatch(setup, LEVEL, (w) => this.note(w));
    this.frames = frames;
    this.hash = hash;
    this.winner = winner;
    this.gauge = gauge;
  }

  private note(w: World): void {
    const at = w.frame;
    const before = this.bodies[at - 1];
    this.bodies[at] = w.fighters.map((f) => ({
      ...stepOf(f),
      state: f.state,
      reacts: isReacting(f),
      swings: f.meleeKey !== "",
      roused: f.burstLeft > 0 || f.standLeft > 0,
    }));
    this.helpers[at] = w.assists.map(({ x, y, z }) => ({ x, y, z }));
    for (const f of w.fighters)
      if (f.state === ST.land && before?.[f.slot]!.state !== ST.land) this.landed[f.slot] = at;
    for (const e of w.events) {
      const deed = { ...e, at };
      this.deeds.push(deed);
      if (e.t === "cut") this.threats.push({ at, slot: e.a, ...this.threat(w, e.a) });
      if (e.t !== "hit") continue;
      const { landingsCaught } = bySlot(w, e.b)!;
      if (landingsCaught > this.caught[e.b]!)
        this.landings.push({ at, hit: deed, since: at - this.landed[e.a]! });
      this.caught[e.b] = landingsCaught;
    }
  }

  private threat(w: World, slot: number): { many: number; near: number } {
    const me = bySlot(w, slot)!;
    const gaps = w.shots
      .filter((s) => s.target === slot && s.team !== me.team)
      .map((s) => Math.hypot(s.x - me.x, s.y - me.y - CHEST, s.z - me.z));
    return { many: gaps.length, near: Math.min(NOBODY, ...gaps) };
  }

  body(slot: number, at: number): Body {
    return this.bodies[Math.min(this.frames, Math.max(1, at))]![slot]!;
  }

  get stage(): Stage {
    return STAGES[this.setup.stage]!;
  }

  steps(from: number, frames: number): readonly (readonly Step[])[] {
    return this.bodies.slice(from, from + frames);
  }

  others(slot: number, at: number): readonly Spot[] {
    return [
      ...this.bodies[at]!.filter((body, n) => n !== slot && body.hp > 0),
      ...this.helpers[at]!,
    ];
  }

  foes(slot: number): readonly number[] {
    return slot < 2 ? [2, 3] : [0, 1];
  }

  mate(slot: number): number {
    return slot ^ 1;
  }

  far(a: number, b: number, at: number): number {
    const [p, q] = [this.body(a, at), this.body(b, at)];
    return Math.hypot(p.x - q.x, p.z - q.z);
  }

  pitch(a: number, b: number, at: number): number {
    return (this.body(a, at).y - this.body(b, at).y) / Math.max(20, this.far(a, b, at));
  }

  clear(a: number, b: number, at: number): boolean {
    const [p, q] = [this.body(a, at), this.body(b, at)];
    return segmentHit(this.stage, p.x, p.y + CHEST, p.z, q.x, q.y + CHEST, q.z) < 0;
  }

  alone(slot: number, at: number, but: number): number {
    return Math.min(
      ...[0, 1, 2, 3].filter((n) => n !== slot && n !== but).map((n) => this.far(slot, n, at)),
    );
  }

  some(t: SimEvent["t"], from: number, to: number): Deed[] {
    return this.deeds.filter((e) => e.t === t && e.at >= from && e.at <= to);
  }

  idOf(slot: number): string {
    return MACHINES[this.setup.slots[slot]!.machine]!.id;
  }

  cues(slot: number, [t, move]: Cue, from: number, to: number): Deed[] {
    const name = `${this.idOf(slot)}.${move}`;
    return this.some(t, from, to).filter(
      ({ a, s }) => a === slot && (!move || s === name || s.startsWith(`${name}|`)),
    );
  }

  hits(by: number, from: number, to: number): Deed[] {
    return this.some("hit", from, to).filter((e) => e.b === by && this.foes(by).includes(e.a));
  }

  hurts(slot: number, from: number, to: number): Deed[] {
    return this.some("hit", from, to).filter((e) => e.a === slot);
  }

  kills(by: number, from: number, to: number): Deed[] {
    return this.some("kill", from, to).filter((e) => e.b === by && this.foes(by).includes(e.a));
  }
}

import type { Pad } from "#/sim/index.ts";
import { CPU, type Weights } from "#/tuning/index.ts";
import type { Blow, Wound } from "./combo.ts";
import { misjudgment, type Skill } from "./notice.ts";
import { drawTemper, type Manner, type Temper } from "./temper.ts";

export type Weighted<T> = [T, number][];
export type Tactic = "tradeShots" | "waitForOpening" | "closeIn" | "fallBack" | "helpMate";
export type Tide = "evenStand" | "myStand" | "foeStand";

interface Mind {
  seed: number;
  plannedPads: number[];
  rolls: Map<string, number>;
  heldButtons: number;
  autofireLeft: number;
  chargeKeptFor: number;
  nextAttackIn: number;
  thinksIn: number;
  dodgeCommittedFor: number;
  looksAroundIn: number;
  shareOfHits: number;
  idleFor: number;
  liesFor: number;
  burstRetryIn: number;
  chargesAgainIn: number;
  leverX: Pad["x"];
  leverY: Pad["y"];
  headingLeft: number;
  driftLeft: number;
  dashesLeft: number;
  flightLeft: number;
  flightHeight: number;
  skipsSeen: number;
  cutStepAt: number;
  isLanding: boolean;
  landingTrick: string;
  followUp: string;
  pauseAfterFiring: number;
  tactic: Tactic;
  tacticLeft: number;
  tide: Tide;
  panic: number;
  pressure: number;
  hurting: boolean;
  temper: Temper;
  favouriteSide: -1 | 1;
  steppedAt: number;
  lapse: number;
  focusLeft: number;
  absorbedFor: number;
  manners: Map<number, Manner>;
  hitsSeen: number;
  foeHpsSeen: readonly number[];
  myRecentHits: readonly { at: number; slot: number; blow: Blow }[];
  foeWound: Wound | null;
  haltedFrames: number;
}

const fresh = (seed: number, slot: number): Mind => ({
  seed,
  plannedPads: [],
  rolls: new Map(),
  heldButtons: 0,
  autofireLeft: 0,
  chargeKeptFor: 0,
  nextAttackIn: 0,
  thinksIn: 0,
  dodgeCommittedFor: 0,
  looksAroundIn: 60,
  shareOfHits: 0.5,
  idleFor: 0,
  liesFor: 0,
  burstRetryIn: 0,
  chargesAgainIn: 60,
  leverX: slot % 2 ? -1 : 1,
  leverY: 0,
  headingLeft: 0,
  driftLeft: 0,
  dashesLeft: 0,
  flightLeft: 0,
  flightHeight: 0,
  skipsSeen: 0,
  cutStepAt: 0,
  isLanding: false,
  landingTrick: "",
  followUp: "",
  pauseAfterFiring: 0,
  tactic: "tradeShots",
  tacticLeft: 0,
  tide: "evenStand",
  panic: 0,
  pressure: 0,
  hurting: false,
  temper: { boldness: 1, patience: 1, repeats: 0 },
  favouriteSide: 1,
  steppedAt: -999,
  lapse: 0,
  focusLeft: 0,
  absorbedFor: 0,
  manners: new Map(),
  hitsSeen: 0,
  foeHpsSeen: [],
  myRecentHits: [],
  foeWound: null,
  haltedFrames: 0,
});
const TIMERS = [
  "nextAttackIn",
  "thinksIn",
  "dodgeCommittedFor",
  "looksAroundIn",
  "idleFor",
  "burstRetryIn",
  "chargesAgainIn",
  "tacticLeft",
  "focusLeft",
  "absorbedFor",
] as const;

export class Kit {
  readonly weights: Weights;
  readonly skill: Skill;
  mind: Mind;

  constructor(slot: number, level: number, seed: number, weights: Weights) {
    this.weights = weights;
    this.skill = CPU.levels[level]!;
    this.mind = fresh(seed, slot);
    this.mind.temper = drawTemper(() => this.random());
    this.mind.favouriteSide = this.random() < 0.5 ? 1 : -1;
  }

  copy(from: Kit): void {
    const { mind } = from;
    this.mind = {
      ...mind,
      plannedPads: mind.plannedPads.slice(),
      rolls: new Map(mind.rolls),
      manners: new Map(mind.manners),
    };
  }

  get panic(): number {
    return this.mind.panic * (1 - this.skill.playsForTeam * this.weights.panic.resistedByTeamPlay);
  }

  get slowness(): number {
    const { lapse, absorbedFor } = this.mind;
    const W = this.weights.attention;
    return (
      1 +
      this.panic * this.weights.panic.noticesSlower +
      lapse * W.lapseSlows +
      (absorbedFor > 0 ? W.absorbedSlows : 0)
    );
  }

  get dodges(): number {
    return this.skill.dodges * (1 - this.mind.lapse * this.weights.attention.lapseMisses);
  }

  get fumbles(): number {
    return this.skill.fumbles * (1 + this.mind.pressure * this.weights.panic.fumblesMore);
  }

  get tacticWeights() {
    return this.weights[this.mind.tactic];
  }

  get tideWeights() {
    return this.weights[this.mind.tide];
  }

  passFrame(): void {
    const { mind } = this;
    for (const timer of TIMERS) if (mind[timer] > 0) mind[timer]--;
    mind.panic = Math.max(0, mind.panic - this.weights.panic.calmsPerFrame);
  }

  dropPlans(): void {
    const { mind } = this;
    mind.plannedPads.length = 0;
    mind.autofireLeft = 0;
    mind.followUp = "";
    mind.landingTrick = "";
    mind.isLanding = false;
    mind.driftLeft = 0;
  }

  random(): number {
    let x = this.mind.seed;
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    this.mind.seed = x >>> 0;
    return this.mind.seed / 4294967296;
  }

  rollOf(key: string): number {
    const { rolls } = this.mind;
    const k = rolls.get(key);
    if (k !== undefined) return k;
    const v = this.random();
    rolls.set(key, v);
    if (rolls.size > 64) rolls.delete(rolls.keys().next().value!);
    return v;
  }

  decides(key: string, p: number): boolean {
    return this.rollOf(key) < p;
  }

  absorb(frames: number): void {
    this.mind.absorbedFor = Math.max(this.mind.absorbedFor, frames);
  }

  misreads(key: string, by = this.skill.misreadsTimingBy): number {
    return misjudgment(this.rollOf(key)) * by * (1 + this.panic * this.weights.panic.misreadsMore);
  }

  pressFrames(): number {
    const [least, more] = this.skill.holdsButtonFor;
    return least + Math.floor(this.random() * (more + 1));
  }

  pickWeighted<T>(list: Weighted<T>, u = this.random()): T | undefined {
    let at = u * list.reduce((n, [, v]) => n + v, 0);
    for (const [q, v] of list) if ((at -= v) <= 0) return q;
    return undefined;
  }
}

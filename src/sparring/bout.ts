import { BUTTONS } from "#/ai/index.ts";
import {
  BTN,
  NEUTRAL,
  ST,
  bySlot,
  cloneWorld,
  createWorld,
  groundAt,
  isReacting,
  meleeOf,
  packPad,
  setState,
  stepWorld,
  type Fighter,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import type { BurstId, Button, Lever } from "#/tuning/index.ts";

export const HERO = 0;
export const MATE = 1;
export const FOE = 2;
const GONE = 1e9;

export type Way = -1 | 0 | 1;
export interface Press {
  btn: number;
  x: Way;
  y: Way;
}

const LEAN: Record<Lever, readonly [Way, Way]> = { fore: [0, 1], side: [1, 0], back: [0, -1] };
export function push(button: Button | "super", lever?: Lever, hand: Way = 1): Press {
  const [x, y] = lever ? LEAN[lever] : [0 as const, 0 as const];
  return { btn: BUTTONS[button], x: (x * hand) as Way, y };
}

export type By = "open" | "chain" | "fork" | "route" | "cut" | "step" | "dash" | "morph" | "burst";
export interface Move {
  at: number;
  by: By;
  id: string;
  stage: number;
  auto: boolean;
  x: number;
  y: number;
}
export interface Blow {
  at: number;
  dmg: number;
  id: string;
}
export interface Note {
  at: number;
  t: SimEvent["t"];
  id: string;
}
export type Habit = (b: Bout) => number;

export const still: Habit = () => NEUTRAL;
export const squirm: Habit = ({ w, blows, foe }) => {
  if (!blows.length || foe.yellowLock) return NEUTRAL;
  return w.frame % 4 < 2
    ? packPad({ x: -1, y: 0, btn: BTN.jump })
    : packPad({ x: 1, y: 0, btn: 0 });
};

export interface Spot {
  x: number;
  z: number;
  yaw: number;
}

export interface Casting {
  stage: number;
  machines: readonly [number, number, number, number];
  burst: BurstId;
  whole: boolean;
}

export function stand(w: World, slot: number, { x, z, yaw }: Spot): Fighter {
  return Object.assign(bySlot(w, slot)!, { x, z, yaw, y: groundAt(w.stage, x, z, 60) });
}

const BESIDE = [
  [MATE, -34, -52],
  [3, 150, 60],
] as const;

export function setting(
  { stage, machines, burst, whole }: Casting,
  spot: Spot,
  apart: number,
): World {
  const w = createWorld({
    stage,
    seed: 5,
    training: true,
    slots: machines.map((machine) => ({ machine, burst })),
  });
  const [s, k] = [Math.sin(spot.yaw), Math.cos(spot.yaw)];
  for (const [slot, ahead, aside] of BESIDE) {
    if (whole)
      stand(w, slot, {
        x: spot.x + s * ahead + k * aside,
        z: spot.z + k * ahead - s * aside,
        yaw: spot.yaw + (slot === MATE ? 0 : Math.PI),
      });
    else setState(bySlot(w, slot)!, ST.dead, GONE);
  }
  stand(w, HERO, spot).target = FOE;
  stand(w, FOE, {
    x: spot.x + Math.sin(spot.yaw) * apart,
    z: spot.z + Math.cos(spot.yaw) * apart,
    yaw: spot.yaw + Math.PI,
  }).target = HERO;
  return w;
}

const LINKS: Partial<Record<SimEvent["t"], By>> = {
  step: "step",
  dash: "dash",
  morph: "morph",
  burst: "burst",
};
const TOLD: ReadonlySet<SimEvent["t"]> = new Set([
  "deflect",
  "counter",
  "mode",
  "tow",
  "call",
  "cut",
  "super",
]);
const doing = (f: Fighter): string => (f.meleeKey ? meleeOf(f)!.id : (f.action?.id ?? ""));

export class Bout {
  readonly start: World;
  readonly habit: Habit;
  readonly w: World;
  readonly words: number[][];
  readonly moves: Move[];
  readonly blows: Blow[];
  readonly notes: Note[];
  held: number;
  lean: Way;
  hurt: number;
  loose: number;
  forced: number;

  constructor(
    start: World,
    habit: Habit = still,
    from?: Bout,
    w: World = cloneWorld(from?.w ?? start),
  ) {
    this.start = start;
    this.habit = habit;
    this.w = w;
    this.words = from ? from.words.map((t) => t.slice()) : [[], [], [], []];
    this.moves = from ? from.moves.slice() : [];
    this.blows = from ? from.blows.slice() : [];
    this.notes = from ? from.notes.slice() : [];
    this.held = from ? from.held : bySlot(start, HERO)!.input.btn;
    this.lean = from?.lean ?? 0;
    this.hurt = from?.hurt ?? 0;
    this.loose = from?.loose ?? 0;
    this.forced = from?.forced ?? -1;
  }

  copy(): Bout {
    return new Bout(this.start, this.habit, this);
  }

  get at(): number {
    return this.words[HERO]!.length;
  }
  get hero(): Fighter {
    return bySlot(this.w, HERO)!;
  }
  get foe(): Fighter {
    return bySlot(this.w, FOE)!;
  }
  get dealt(): number {
    return this.blows.reduce((n, b) => n + b.dmg, 0);
  }
  get last(): number {
    return this.blows.at(-1)?.at ?? -1;
  }

  step({ btn, x, y }: Press = { btn: 0, x: 0, y: this.lean }): void {
    const { w, hero, foe, at } = this;
    const [id, stage, phase, af] = [doing(hero), hero.meleeStage, hero.meleePhase, hero.moveFrame];
    const caught = isReacting(foe);
    const words = [packPad({ x, y, btn: btn | this.held }), NEUTRAL, this.habit(this), NEUTRAL];
    words.forEach((word, slot) => this.words[slot]!.push(word));
    stepWorld(w, words);
    let by: By | null = null;
    for (const e of w.events) {
      if (e.a === HERO) {
        const link = LINKS[e.t];
        if (link && (e.t !== "morph" || e.v))
          this.moves.push({ at, by: link, id: link, stage: 0, auto: false, x, y });
        if (e.t === "cancel") by = e.v ? "cut" : "route";
        if (e.t === "hit") this.hurt++;
        if (TOLD.has(e.t)) this.notes.push({ at, t: e.t, id: e.s.split("|")[0]! });
      }
      if (e.a !== FOE) continue;
      if (e.t === "forced") this.forced = at;
      if (e.t !== "hit" || e.b !== HERO) continue;
      if (this.blows.length && !caught && this.last !== at) this.loose++;
      this.blows.push({ at, dmg: e.v, id: e.s.split("|")[0]! });
    }
    const now = doing(hero);
    if (
      !now ||
      (now === id &&
        hero.meleeStage === stage &&
        (hero.meleeKey ? hero.meleePhase >= phase : hero.moveFrame > 1 || hero.moveFrame >= af))
    )
      return;
    const next = now === id && hero.meleeStage === stage + 1;
    this.moves.push({
      at,
      by: by ?? (next ? "chain" : id ? "fork" : "open"),
      id: now,
      stage: hero.meleeStage,
      auto: next && meleeOf(hero)!.auto === true,
      x: hero.input.ask.x as Way,
      y: hero.input.ask.y as Way,
    });
  }

  wait(frames: number, press?: Press): void {
    for (let i = 0; i < frames; i++) this.step(press);
  }

  until(done: (b: Bout) => boolean, patience: number, press?: Press): boolean {
    for (let i = 0; i < patience && !done(this); i++) this.step(press);
    return done(this);
  }

  begin(press: Press, patience = 40): boolean {
    const n = this.moves.length;
    for (let i = 0; i < patience && this.moves.length === n; i++)
      this.step(i % 4 ? { ...press, btn: 0 } : press);
    return this.moves.length > n;
  }
}

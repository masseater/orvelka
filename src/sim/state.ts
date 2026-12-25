import { BURSTS, CARDS, CMD, MACHINES, SYSTEM, actionsOf, meleeBy, type ActionDef, type AssistSpec, type BurstId, type Grip, type MachineSpec, type MeleeDef, type MeleeStage, type ReactionKind, type ShotSpec } from "../tuning.ts";
import { createInput, type InputState } from "./input.ts";
import { legsOf } from "./legs.ts";
import { STAGES, type Stage, groundAt } from "./stage.ts";

export const ST = {
  ground: 0, rise: 1, fall: 2, dash: 3, dashEnd: 4, step: 5, stepEnd: 6, land: 7, guard: 8, guardHit: 9, slide: 10, act: 11,
  stagger: 12, stun: 13, knock: 14, down: 15, getUp: 16, dead: 17, enter: 18, ukemi: 19, burst: 20, recoil: 21, morph: 22,
} as const;
export type St = (typeof ST)[keyof typeof ST];
export const UKEMI = { spot: 0, leap: 1, slide: 2, kneel: 3 } as const;
export const ORDER = { free: 0, forward: 1, back: 2, focus: 3 } as const;

export interface Slot {
  machine: number;
  burst: BurstId;
}
export interface MatchSetup {
  stage: number;
  slots: (Slot | null)[];
  seed: number;
  training?: boolean;
  frames?: number;
}

export { actionsOf };

export interface Fighter {
  slot: number;
  team: number;
  machine: number;
  burstType: BurstId;
  input: InputState;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  kickX: number; kickZ: number;
  yaw: number;
  hp: number;
  hpMax: number;
  boost: number;
  ex: number;
  burstLeft: number;
  superUsed: number;
  st: St;
  sf: number;
  sd: number;
  dirX: number; dirZ: number;
  tapBoost: number;
  stepWay: number;
  stepRun: number;
  stepKick: number;
  stepRest: number;
  rainbow: number;
  airborneOver: number;
  act: ActionDef | null;
  af: number;
  actSent: number;
  actTrack: number;
  mark: number;
  red: number;
  aimX: number; aimY: number; aimZ: number;
  actCancelled: number;
  actTurned: number;
  parting: number;
  side: number;
  hop: number;
  hopAge: number;
  mk: string;
  mStage: number;
  mPhase: number;
  mHits: number;
  next: number;
  mSide: number;
  mTurn: number;
  mShun: number;
  mCut: number;
  mLift: number;
  mAway: number;
  mRan: number;
  mPace: number;
  mode: number;
  modeLeft: number;
  fold: number;
  veer: number;
  plunge: number;
  skips: number;
  slow: number;
  rounds: number;
  ammo: number[];
  reload: number[];
  loading: number;
  target: number;
  targetHold: number;
  inv: number;
  yellow: number;
  hurt: ReactionKind | "";
  grip: Grip | null;
  gripBy: number;
  rouse: number;
  ukemi: number;
  downValue: number;
  corr: number;
  taken: number;
  comboAge: number;
  flinch: number;
  guardUsed: number;
  guardDrain: number;
  guardCool: number;
  guardBuff: number;
  guardGain: number;
  stop: number;
  cut: number;
  lastHitBy: number;
  order: number;
  dealt: number;
  kills: number;
  deaths: number;
  landHits: number;
  grounded: number;
  sent: number;
  caught: number;
  caughtOn: number;
}

export interface Shot {
  id: number;
  spec: ShotSpec;
  owner: number;
  team: number;
  target: number;
  track: number;
  x: number; y: number; z: number;
  px: number; py: number; pz: number;
  vx: number; vy: number; vz: number;
  age: number;
  dead: number;
  hitMask: number;
  hits: number;
  hp: number;
  rate: number;
  length: number;
  source: string;
  spot: number;
  after: number;
  fuse: number;
  on: number;
}

export interface Assist {
  id: number;
  spec: AssistSpec;
  source: string;
  owner: number;
  team: number;
  machine: number;
  side: number;
  act: string;
  af: number;
  phase: number;
  target: number;
  track: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  yaw: number;
  hp: number;
  state: "come" | "work" | "go";
  sf: number;
  gone: "" | "done" | "broken" | "lost";
  shots: number;
}

export type SimEvent = {
  t:
    | "shoot" | "hit" | "guard" | "deflect" | "blast" | "wall" | "step" | "dash" | "jump" | "land" | "swing" | "clash" | "down" | "forced"
    | "kill" | "burst" | "burstEnd" | "search" | "empty" | "counter" | "tow" | "mode" | "wake" | "spawn" | "order" | "charge" | "over" | "cut" | "super" | "fizzle" | "cancel" | "call" | "leave"
    | "morph" | "skip" | "ukemi" | "load" | "seek" | "recall" | "chip" | "crumble";
  a: number;
  b: number;
  x: number; y: number; z: number;
  v: number;
  s: string;
};

export interface World {
  frame: number;
  seed: number;
  stage: Stage;
  walls: number[];
  setup: MatchSetup;
  fighters: Fighter[];
  shots: Shot[];
  assists: Assist[];
  gauge: [number, number];
  timeLeft: number;
  over: number;
  winner: number;
  halt: number;
  haltBy: number;
  events: SimEvent[];
}

export const spec = (f: Fighter): MachineSpec => MACHINES[f.machine]!;
export const burstOf = (f: Fighter) => (f.burstLeft > 0 ? BURSTS[f.burstType]! : null);

export const ammoSlot = (a: ActionDef): number => CARDS.get(a.id)!.slot;
export const meleeOf = (f: Fighter): MeleeDef | undefined => (f.mk ? meleeBy(f.machine, f.mk) : undefined);
export const stageOf = (f: Fighter): MeleeStage | undefined => (f.mPhase === 1 ? meleeOf(f)?.stages[f.mStage] : undefined);
export const fixed = (f: Fighter): boolean => (f.act ?? meleeOf(f))?.noDash === true;
export const usesSuper = (f: Fighter): boolean => (f.act ?? meleeOf(f)) === spec(f).actions.super;

export function loadAmmo(f: Fighter, start: boolean): void {
  actionsOf(spec(f)).forEach((a, i) => {
    f.ammo[i] = a?.ammo ? (start && a.ammo.start !== undefined ? a.ammo.start : a.ammo.max) : 0;
    f.reload[i] = 0;
  });
  f.loading = 0;
}

export function createFighter(slot: number, s: Slot, stage: Stage): Fighter {
  const m = MACHINES[s.machine]!;
  const [x, z, yaw] = stage.spawns[slot]!;
  const f: Fighter = {
    slot, team: slot < 2 ? 0 : 1, machine: s.machine, burstType: s.burst, input: createInput(),
    x, y: 0, z, vx: 0, vy: 0, vz: 0, kickX: 0, kickZ: 0, yaw, hp: m.hp, hpMax: m.hp, boost: SYSTEM.boostMax, ex: 0, burstLeft: 0, superUsed: 0,
    st: ST.ground, sf: 0, sd: 0, dirX: 0, dirZ: 1, tapBoost: 0, stepWay: 0, stepRun: 0, stepKick: 0, stepRest: 0, rainbow: 0, airborneOver: 0,
    act: null, af: 0, actSent: 0, actTrack: 0, mark: -1, red: 0, aimX: 0, aimY: 0, aimZ: 0, actCancelled: 0, actTurned: 0, parting: 0, side: 1, hop: 0, hopAge: 0, mk: "", mStage: 0, mPhase: 0, mHits: 0, next: 0, mSide: 1, mTurn: 0, mShun: 0, mCut: 0, mLift: 0, mAway: 0, mRan: 0, mPace: 0,
    mode: 0, modeLeft: 0, fold: 0, veer: 0, plunge: 0, skips: m.skip?.times ?? 0, slow: 0, rounds: 0, ammo: [], reload: [], loading: 0, target: slot < 2 ? 2 : 0, targetHold: 0, inv: 0, yellow: 0, hurt: "", grip: null, gripBy: -1, rouse: 0, ukemi: 0, downValue: 0, corr: 0, taken: 0,
    comboAge: 0, flinch: 0, guardUsed: 0, guardDrain: 0, guardCool: 0, guardBuff: 0, guardGain: 0, stop: 0, cut: 0,
    lastHitBy: -1, order: 0, dealt: 0, kills: 0, deaths: 0, landHits: 0, grounded: 1, sent: 0, caught: 0, caughtOn: 0,
  };
  loadAmmo(f, true);
  f.y = groundAt(stage, x, z, 60);
  return f;
}

export function createWorld(setup: MatchSetup): World {
  const stage = STAGES[setup.stage]!;
  const fighters: Fighter[] = [];
  setup.slots.forEach((s, i) => {
    if (s) fighters.push(createFighter(i, s, stage));
  });
  const w: World = {
    frame: 0, seed: setup.seed | 0, stage, walls: stage.solids.map(() => 1), setup, fighters, shots: [], assists: [], gauge: [SYSTEM.teamGauge, SYSTEM.teamGauge],
    timeLeft: setup.frames ?? SYSTEM.matchFrames, over: 0, winner: -1, halt: 0, haltBy: -1, events: [],
  };
  for (const f of fighters) f.target = pickTarget(w, f, -1);
  return w;
}

export const bySlot = (w: World, slot: number): Fighter | undefined => w.fighters.find((f) => f.slot === slot);
export const allyOf = (w: World, f: Fighter): Fighter | undefined => w.fighters.find((o) => o.team === f.team && o !== f);
export const nextId = (f: Fighter): number => f.slot + 4 * ++f.sent;
export const serial = (id: number): number => id >> 2;
export const alive = (f: Fighter): boolean => f.st !== ST.dead && f.st !== ST.enter;
export const burstReady = (f: Fighter): boolean => (f.burstLeft > 0 ? !f.superUsed : f.ex >= 50);
export const aimedAt = (f: Fighter): number => (f.mark >= 0 ? f.mark : f.target);
export function stepLeft(f: Fighter): number {
  const way = f.stepWay - 1;
  const held = f.input.x * (Math.floor(way / 3) - 1) + f.input.y * ((way % 3) - 1) > 0;
  return (f.boost > 0 && held ? SYSTEM.step.heldDistance : SYSTEM.step.distance) * legsOf(spec(f), f.mode).stride - f.stepRun;
}
export const stepTime = (f: Fighter): number => Math.max(0, stepLeft(f)) / (SYSTEM.step.holdSpeed * legsOf(spec(f), f.mode).snap);

export function pickTarget(w: World, f: Fighter, not: number): number {
  const foes = w.fighters.filter((o) => o.team !== f.team);
  const pick = foes.find((o) => o.slot !== not && alive(o)) ?? foes.find((o) => o.slot !== not) ?? foes[0];
  return pick ? pick.slot : -1;
}

export function emit(w: World, t: SimEvent["t"], f: Fighter | null, v = 0, s = "", b = -1, at?: { x: number; y: number; z: number }): void {
  w.events.push({ t, a: f ? f.slot : -1, b, x: at?.x ?? f?.x ?? 0, y: at?.y ?? (f ? f.y + SYSTEM.body.center : 0), z: at?.z ?? f?.z ?? 0, v, s });
}

export const isStray = (w: World, e: SimEvent): boolean => e.t === "hit" && bySlot(w, e.a)!.team === bySlot(w, e.b)!.team;

export const isReacting = (f: Fighter): boolean =>
  f.st === ST.stagger || f.st === ST.stun || f.st === ST.knock || f.st === ST.down || f.st === ST.getUp || f.st === ST.guardHit;

export const heartOf = (f: Pick<Fighter, "st"> | undefined): number => (f?.st === ST.down ? SYSTEM.body.lying : SYSTEM.body.center);

export const isFree = (f: Fighter): boolean =>
  f.st <= ST.stepEnd || f.st === ST.slide || f.st === ST.ukemi || f.st === ST.morph;

export const noCmd = (f: Fighter): void => {
  f.input.cmd = CMD.none;
  f.input.cmdAge = 99;
};

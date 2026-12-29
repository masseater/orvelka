import {
  BURSTS,
  CARDS,
  MACHINES,
  SYSTEM,
  meleeBy,
  type ActionDef,
  type AssistSpec,
  type BurstId,
  type Fall,
  type Grip,
  type MachineSpec,
  type MeleeDef,
  type MeleeStage,
  type ReactionKind,
  type ShotSpec,
  type Stage,
} from "#/tuning/index.ts";
import type { Ask } from "./ask.ts";
import type { InputState } from "./input.ts";

export interface Spot {
  x: number;
  y: number;
  z: number;
}

export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export const ST = {
  ground: 0,
  rise: 1,
  fall: 2,
  dash: 3,
  dashEnd: 4,
  step: 5,
  stepEnd: 6,
  land: 7,
  guard: 8,
  guardHit: 9,
  slide: 10,
  act: 11,
  stagger: 12,
  stun: 13,
  knock: 14,
  down: 15,
  getUp: 16,
  dead: 17,
  enter: 18,
  ukemi: 19,
  burst: 20,
  recoil: 21,
  morph: 22,
} as const;
export type St = (typeof ST)[keyof typeof ST];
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

export interface Fighter {
  slot: number;
  team: number;
  machine: number;
  burstType: BurstId;
  input: InputState;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  kickX: number;
  kickZ: number;
  yaw: number;
  hp: number;
  hpMax: number;
  boost: number;
  ex: number;
  burstLeft: number;
  superUsed: number;
  state: St;
  stateFrame: number;
  stateLength: number;
  dirX: number;
  dirZ: number;
  tapBoost: number;
  stepWay: number;
  stepDistance: number;
  stepKick: number;
  stepRest: number;
  rainbow: number;
  airborneOver: number;
  action: ActionDef | null;
  moveFrame: number;
  idsBeforeMove: number;
  tracking: number;
  moveTarget: number;
  redLock: number;
  aimX: number;
  aimY: number;
  aimZ: number;
  cancelRate: number;
  turnedAround: number;
  firesAnyway: number;
  side: number;
  hop: number;
  hopAge: number;
  meleeKey: string;
  meleeStage: number;
  meleePhase: number;
  hitsLanded: number;
  foeFell: number;
  planned: Ask;
  meleeSide: number;
  pathHeading: number;
  pathSwerve: number;
  pathPull: number;
  pathLift: number;
  rushFled: number;
  rushDistance: number;
  rushPace: number;
  mode: number;
  modeLeft: number;
  fold: number;
  veer: number;
  plunge: number;
  skipsLeft: number;
  slowLeft: number;
  rounds: number;
  timesInRow: number;
  restOf: string;
  restLeft: number;
  ammo: number[];
  reload: number[];
  loading: number;
  target: number;
  targetHold: number;
  invincibleLeft: number;
  yellowLock: number;
  reaction: ReactionKind | "";
  fall: Fall;
  grip: Grip | null;
  grippedBy: number;
  ukemiPress: number;
  downValue: number;
  correction: number;
  comboDamage: number;
  sinceHurt: number;
  flinch: number;
  guardUsed: number;
  guardDrain: number;
  guardCooldown: number;
  guardBuff: number;
  guardGain: number;
  hitstop: number;
  homingCutLeft: number;
  lastHitBy: number;
  rallied: number;
  stood: number;
  standLeft: number;
  shell: number;
  order: number;
  dealt: number;
  kills: number;
  deaths: number;
  landHits: number;
  grounded: number;
  idsIssued: number;
  caughtOnLanding: number;
  landingsCaught: number;
}

export interface Shot {
  id: number;
  spec: ShotSpec;
  owner: number;
  team: number;
  target: number;
  tracking: number;
  lostFor: number;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  dead: number;
  hitMask: number;
  hits: number;
  hp: number;
  damageRate: number;
  length: number;
  source: string;
  spawnIndex: number;
  mirroredLength: number;
  fuse: number;
  bearer: number;
}

export interface Assist {
  id: number;
  spec: AssistSpec;
  source: string;
  owner: number;
  team: number;
  machine: number;
  side: number;
  motion: string;
  motionFrame: number;
  phase: number;
  target: number;
  tracking: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  hp: number;
  state: "come" | "work" | "go";
  stateFrame: number;
  gone: "" | "done" | "broken" | "lost";
  shots: number;
  rate: number;
}

export type SimEvent = {
  t:
    | "shoot"
    | "hit"
    | "guard"
    | "deflect"
    | "blast"
    | "wall"
    | "step"
    | "dash"
    | "jump"
    | "land"
    | "swing"
    | "backfire"
    | "clash"
    | "down"
    | "forced"
    | "rally"
    | "stand"
    | "soak"
    | "standEnd"
    | "kill"
    | "burst"
    | "burstEnd"
    | "search"
    | "empty"
    | "counter"
    | "tow"
    | "mode"
    | "wake"
    | "spawn"
    | "order"
    | "charge"
    | "over"
    | "cut"
    | "super"
    | "fizzle"
    | "cancel"
    | "call"
    | "leave"
    | "morph"
    | "skip"
    | "ukemi"
    | "load"
    | "seek"
    | "recall"
    | "chip"
    | "crumble";
  a: number;
  b: number;
  x: number;
  y: number;
  z: number;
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
export const meleeOf = (f: Fighter): MeleeDef | undefined =>
  f.meleeKey ? meleeBy(f.machine, f.meleeKey) : undefined;
export const stageOf = (f: Fighter): MeleeStage | undefined =>
  f.meleePhase === 1 ? meleeOf(f)?.stages[f.meleeStage] : undefined;

export const bySlot = (w: World, slot: number): Fighter | undefined =>
  w.fighters.find((f) => f.slot === slot);
export const allyOf = (w: World, f: Fighter): Fighter | undefined =>
  w.fighters.find((o) => o.team === f.team && o !== f);
export const nextId = (f: Fighter): number => f.slot + 4 * ++f.idsIssued;
export const serial = (id: number): number => id >> 2;

export const aimedAt = (f: Fighter): number => (f.moveTarget >= 0 ? f.moveTarget : f.target);

export function emit(
  w: World,
  t: SimEvent["t"],
  f: Fighter | null,
  v = 0,
  s = "",
  b = -1,
  at?: { x: number; y: number; z: number },
): void {
  w.events.push({
    t,
    a: f ? f.slot : -1,
    b,
    x: at?.x ?? f?.x ?? 0,
    y: at?.y ?? (f ? f.y + SYSTEM.body.center : 0),
    z: at?.z ?? f?.z ?? 0,
    v,
    s,
  });
}

export const isStray = (w: World, e: SimEvent): boolean =>
  e.t === "hit" && bySlot(w, e.a)!.team === bySlot(w, e.b)!.team;

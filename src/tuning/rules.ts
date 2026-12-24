import { DEG } from "../sim/math.ts";
import type { Cuts } from "./moves.ts";

export const SYSTEM = {
  hz: 60,
  matchFrames: 210 * 60,
  teamGauge: 6000,
  boostMax: 8400,
  boost: {
    riseFrames: 150,
    cruisePerFrame: 30,
    cruiseStart: 14,
    step: 900,
    backDash: { speed: 0.9, from: 2500, cone: 0.6 },
    stopActionDrain: 18,
    meleeRushDrain: 24,
    meleeSwing: 260,
    guardDrain: 47,
    guardHoldMax: 4200,
    guardReward: 1500,
    staggerFloor: 1100,
  },
  input: {
    doubleTap: 13,
    guardWindow: 11,
    chord: 3,
    buffer: 10,
    rouse: 30,
    hopSure: 8,
    stepHold: 2,
    dashHold: 6,
    hopRest: 3,
    hopFix: 4,
    retarget: 40,
  },
  landing: {
    base: 20,
    knee: 0.5,
    red: 30,
    overheat: 41,
  },
  move: {
    gravity: 0.062,
    terminal: -1.72,
    walkGrip: 0.22,
    walkTurn: 1.6,
    dashMin: 12,
    dashBurst: 20,
    dashLift: 0.16,
    dashLiftFrames: 10,
    hover: { height: 1.4, rise: 0.5 },
    crawl: { gravity: 0.03, terminal: -0.7 },
    dashEnd: 12,
    dashEndSink: 0.03,
    dashTurn: 2.6 * DEG,
    riseMin: 4,
    riseAccel: 0.17,
    hopFrom: 1.4,
    bendCone: -0.5,
    stopSlip: 0.93,
    stopLift: 0.2,
    stopSink: 0.72,
    stopTurn: 0.24,
    plunge: { ahead: 2, gravity: 2, terminal: 1.3 },
    stepFrames: 11,
    stepMore: { from: 7, frames: 6 },
    stepRechain: 9,
    stepRest: 14,
    stepEnd: 14,
    stepEndSink: 0.02,
    stepSpeed: 2.5,
    stepFade: 0.75,
    stepLeap: 0.88,
    stepSpent: 0.45,
    rainbowRate: 1.28,
    stepCut: 5,
    slideFrames: 22,
    overheatPenalty: 25 * 60,
    ceiling: 170,
    kickKeep: 0.88,
    enter: { gravity: 0.05, terminal: -2.4 },
  },
  morph: { fold: 8, least: 10, still: 4, fade: 26, grip: 0.16, veer: { frames: 16, turn: 9 * DEG } },
  dive: { limit: 78, bend: 1.6 * DEG, over: 4, struck: 0.45, live: 0.5 },
  inertia: {
    lose: { air: 0.0035, along: 0.3, against: 0.035, over: 0.08, dashEnd: 0.012, stepEnd: 0.2, slide: 0.025, land: 0.15, act: 0.5, miss: 0.08 },
    rise: { push: 0.04, more: 0.01 },
    fall: { push: 0.018, more: 0.003 },
    drift: 0.6,
    bend: 0.7 * DEG,
  },
  drag: {
    guard: 0.94, guardHit: 0.88, recoil: 0.88, stagger: 0.88, stun: 0.94, knock: 0.978, down: 0.88,
  },
  sink: {
    guard: 0.6, recoil: 0.8,
    stagger: { keep: 0.9, gravity: 0.012, terminal: -0.4 },
    stun: { keep: 0.93, gravity: 0.004 },
  },
  glide: {
    fade: 0.55, turn: 0.3, bend: 0.03, leap: 2.1, float: 0.8,
    foe: { stop: 7, brake: 0.2 },
    ally: { stop: 16 },
  },
  react: {
    stagger: 46,
    stun: 90,
    hardStagger: 60,
    knockLock: 24,
    knockGravity: 0.048,
    push: { stagger: 0.55, knock: 1.1, lift: 0.8, soft: 0.35, softLift: 0.72 },
    pull: { frames: 54, stop: 13, speed: 0.061, lift: 0.05, liftMax: 1 },
    slow: 0.68,
    flinchFrames: 60,
    counter: 52,
    counterInvincible: 10,
    counterStop: 8,
    bounce: 1.25,
    ukemi: {
      frames: 24, lock: 10, refill: 0.5, low: 6,
      leap: { speed: 1.9, drag: 0.96, lift: 0.7, gravity: 0.035 },
      slide: { speed: 2.1, drag: 0.94, gravity: 0.12 },
    },
    downMin: 40,
    downMax: 170,
    getUp: 41,
    popUp: { frames: 31, from: 15, lift: 0.7, speed: 1.2 },
    wakeInvincible: 47,
    wakeInvincibleAttack: 14,
    respawnFrames: 150,
    hitstop: 5,
    heavyHitstop: 9,
    guardLock: 26,
    guardBreak: 60,
    guardPush: 0.6,
    guardRecoil: 13,
    guardRebound: 0.7,
    guardCooldown: 60,
    guardFrames: 26,
    guardEnd: 12,
    guardArc: 60 * DEG,
    barrierArc: 75 * DEG,
  },
  damage: {
    downLimit: 5,
    floor: 0.1,
    resetFrames: 120,
    cancelRate: 0.8,
    downedRate: 0.25,
    bigThreshold: 350,
    bigRate: 0.25,
    guardBuff: 0.1,
    guardBuffFrames: 120,
  },
  guts: {
    attack: [[0.1, 1.15], [0.2, 1.11], [0.3, 1.08], [0.5, 1.04]],
    guard: {
      3000: [[0.05, 0.9], [0.2, 0.93], [0.4, 0.96]],
      2500: [[0.05, 0.9], [0.2, 0.92], [0.4, 0.95]],
      2000: [[0.1, 0.86], [0.25, 0.9], [0.45, 0.94]],
      1500: [[0.1, 0.8], [0.3, 0.85], [0.5, 0.9]],
    },
  } as { attack: [number, number][]; guard: Record<number, [number, number][]> },
  ex: {
    hurtPerPercent: { 3000: 0.64, 2500: 0.61, 2000: 0.59, 1500: 0.65 } as Record<number, number>,
    dealtPer100: 2.3,
    ownDeath: { 3000: 18, 2500: 20, 2000: 18, 1500: 10 } as Record<number, number>,
    allyDeath: { 3000: 9, 2500: 10, 2000: 9, 1500: 5 } as Record<number, number>,
    guard: 2.5,
    escapeTimeRate: 0.7,
    downRate: 0.9,
    tempo: 0.85,
    escapeInvincible: 73,
    escapeLock: 28,
    escapeLift: 0.3,
    startLock: 14,
    haste: 7,
  },
  charge: {
    drain: 3,
    cuts: {
      shot: "start", special: "start", melee: "start", assist: "start", popUp: "start",
      super: "never", guard: "never", ukemi: "never", land: "never",
    } as Cuts,
  },
  melee: {
    tall: 12, link: 4, carry: 4, beside: 5, tempo: 0.9, brake: 0.84, sink: 0.7,
    rush: { climb: 0.14, climbMax: 0.75, lost: 6, burst: 0.6, halt: 0.3, side: [0.8, 0.6] },
    swing: { turn: 0.16, climb: 0.2, climbMax: 2, back: 0.9, passBack: 0.4, passReach: 0.6, lunge: 1.6, miss: 0.7, drag: 0.86, sink: 0.6, warn: 5 },
  },
  tow: { reach: 70, stop: 14, speed: 0.075, lift: 0.5 },
  shot: {
    curl: 0.85, tighten: 1.15, loft: 60, gravity: 0.09, guess: 0.45, laser: 430, wall: 21,
    lose: { after: 30, facing: 0.12 },
    missile: { after: 45, facing: -0.35 },
    boomerang: { turn: 34, steer: 0.2, catch: 7 },
    mine: { arm: 24, drag: 0.93, sink: 0.9, wake: 30, sight: 78, rest: 1.2 },
    drone: { rate: 0.12, grip: 0.16, drag: 0.86, spin: 0.008, height: 14, layer: 2.6 },
    skim: { gravity: 0.09, hop: 0.85 },
    pool: { tall: 6 },
    split: { most: 3, yaw: 40 * DEG },
  },
  fog: { clear: 46, tall: 34 },
  assist: {
    rate: 0.14,
    grip: 0.3,
    drag: 0.9,
    near: 0.85,
    come: 20,
    go: 20,
    radius: 3.4,
    shield: 5.8,
    height: 16,
    blast: 2,
    turn: 0.2,
  },
  lock: { steep: 1.6, near: 14, sideArc: 100 * DEG },
  respawn: { ways: 16, apart: 120, alone: 240, safe: 260, center: 0.08, edge: 50, roof: 30, height: 95, fall: 1.4 },
  body: { radius: 3.6, hurt: 2.7, height: 17.5, center: 9.5, stepUp: 2.6, vault: 14, vaultRise: 1.9 },
};

export type BurstId = 0 | 1 | 2 | 3;
export interface BurstType {
  id: BurstId;
  key: string;
  name: string;
  reading: string;
  note: string;
  half: number;
  full: number;
  boostHalf: number;
  boostFull: number;
  shot: number;
  melee: number;
  guard: number;
  speed: number;
  boostCost: number;
  escapeAt: number;
  meleeDown: number;
  reload: number;
  shotChain: boolean;
  shotStep: boolean;
  shotToMelee: boolean;
  lockBonus: number;
  chase: number;
}

export const BURSTS: readonly BurstType[] = [
  { id: 0, key: "F", name: "襲", reading: "RUSH", note: "格闘の伸びと威力。ブースト回復が最も多い", half: 420, full: 1050, boostHalf: 0.4, boostFull: 0.7, shot: 1, melee: 1.12, guard: 0.85, speed: 1.05, boostCost: 0.85, escapeAt: 100, meleeDown: 0.7, reload: 1.3, shotChain: false, shotStep: false, shotToMelee: true, lockBonus: 0, chase: 1.3 },
  { id: 1, key: "S", name: "連", reading: "VOLLEY", note: "射撃を射撃でつなぐ。足を止める射撃もステップで消せる", half: 420, full: 1050, boostHalf: 0.2, boostFull: 0.5, shot: 1.1, melee: 1, guard: 0.92, speed: 1.05, boostCost: 0.85, escapeAt: 100, meleeDown: 0.9, reload: 2.5, shotChain: true, shotStep: true, shotToMelee: false, lockBonus: 25, chase: 1 },
  { id: 2, key: "M", name: "走", reading: "CURRENT", note: "速度と燃費。着地を見失わせる", half: 390, full: 990, boostHalf: 0.3, boostFull: 0.6, shot: 1.04, melee: 1.04, guard: 1, speed: 1.17, boostCost: 0.75, escapeAt: 100, meleeDown: 0.9, reload: 1.3, shotChain: false, shotStep: true, shotToMelee: false, lockBonus: 10, chase: 1.1 },
  { id: 3, key: "E", name: "凌", reading: "HOLDFAST", note: "半分のゲージでも被弾中に抜けられる", half: 390, full: 990, boostHalf: 0.3, boostFull: 0.6, shot: 1, melee: 1, guard: 0.8, speed: 1.05, boostCost: 0.85, escapeAt: 50, meleeDown: 0.9, reload: 1.3, shotChain: false, shotStep: false, shotToMelee: false, lockBonus: 0, chase: 1 },
];

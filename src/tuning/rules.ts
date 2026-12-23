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
    backDashSpeed: 0.9,
    stopActionDrain: 18,
    meleeRushDrain: 24,
    meleeSwing: 260,
    guardDrain: 47,
    guardHoldMax: 4200,
    guardReward: 1500,
    ukemi: 1700,
    staggerFloor: 1100,
  },
  input: {
    doubleTap: 13,
    guardWindow: 11,
    chord: 3,
    buffer: 10,
    hopSure: 8,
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
    airDrag: 0.978,
    airDrift: 0.014,
    dashMin: 12,
    dashBurst: 15,
    dashLift: 0.16,
    dashEnd: 12,
    dashTurn: 2.6 * DEG,
    riseAccel: 0.17,
    riseDrag: 0.984,
    riseSteer: 0.03,
    riseWalk: 1.25,
    hopFloor: 1.1,
    stepHop: { keep: 1, low: 1, glide: 0.985, drift: 0.982, brake: 0.95, turn: 0.4 * DEG },
    stopSlip: 0.93,
    stepFrames: 24,
    stepRechain: 9,
    stepEnd: 14,
    stepSpeed: 2.3,
    rainbowRate: 1.28,
    stepCut: 5,
    slideFrames: 22,
    overheatPenalty: 25 * 60,
  },
  react: {
    stagger: 46,
    stun: 90,
    hardStagger: 60,
    knockLock: 24,
    ukemi: 24,
    ukemiLock: 10,
    downMin: 40,
    downMax: 170,
    getUp: 41,
    popUp: 31,
    wakeInvincible: 47,
    wakeInvincibleAttack: 14,
    respawnFrames: 150,
    hitstop: 5,
    heavyHitstop: 9,
    guardLock: 26,
    guardRecoil: 13,
    guardCooldown: 60,
    guardFrames: 26,
    guardEnd: 12,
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
    fullHeal: 0,
  },
  charge: {
    drain: 3,
    cuts: {
      shot: "start", special: "start", melee: "start", assist: "start", popUp: "start",
      super: "never", guard: "never", ukemi: "never", land: "never",
    } as Cuts,
  },
  melee: { tall: 12 },
  shot: { curl: 0.85, tighten: 1.15, loft: 60, guess: 0.45 },
  fog: { clear: 46, tall: 34 },
  assist: {
    come: 20,
    go: 20,
    radius: 3.4,
    shield: 5.8,
    height: 16,
    blast: 2,
    turn: 0.2,
  },
  splice: {
    window: 80,
    corrRate: 0.5,
    ex: 1.5,
    wind: 90,
  },
  line: {
    reach: 190,
    shortest: 24,
    lowBoost: 0.2,
    haulCost: 3000,
    haulGive: 2400,
    haulPull: 58,
    haulFrames: 26,
    haulFree: 12,
    haulLift: 1.05,
    haulEx: 2,
    hold: 11,
    warn: 8,
    tautMax: 130,
    tautDrain: 36,
    ends: 9,
    cutRadius: 3,
    tripRadius: 5.6,
    tripHeight: 11,
    tripDamage: 30,
    cool: 600,
    coolCut: 780,
    coolDrop: 180,
  },
  lock: { maxElevation: 58 * DEG, sideArc: 100 * DEG },
  respawn: { ways: 16, apart: 120, alone: 240, safe: 260, center: 0.08, edge: 50, height: 95, fall: 1.4 },
  body: { radius: 3.6, height: 17.5, center: 9.5, stepUp: 2.6, vault: 14, vaultRise: 1.9 },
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
  { id: 3, key: "E", name: "凌", reading: "HOLDFAST", note: "半分のゲージでも被弾中に抜けられる", half: 390, full: 990, boostHalf: 0.3, boostFull: 0.6, shot: 1, melee: 1, guard: 0.7, speed: 1.05, boostCost: 0.85, escapeAt: 50, meleeDown: 0.9, reload: 1.3, shotChain: false, shotStep: false, shotToMelee: false, lockBonus: 0, chase: 1 },
];

export const CPU = {
  levels: [
    { name: "凪", delay: 30, noise: 0.5, aggression: 0.35, step: 0.25, punish: 0.35, guard: 0.05, focus: 0.2, thrift: 0.35 },
    { name: "微風", delay: 25, noise: 0.35, aggression: 0.5, step: 0.45, punish: 0.55, guard: 0.12, focus: 0.4, thrift: 0.55 },
    { name: "強風", delay: 20, noise: 0.2, aggression: 0.7, step: 0.65, punish: 0.75, guard: 0.2, focus: 0.6, thrift: 0.75 },
    { name: "時化", delay: 16, noise: 0.1, aggression: 0.85, step: 0.8, punish: 0.9, guard: 0.3, focus: 0.8, thrift: 0.9 },
    { name: "大時化", delay: 13, noise: 0.05, aggression: 1, step: 0.92, punish: 1, guard: 0.38, focus: 0.95, thrift: 1 },
  ],
};

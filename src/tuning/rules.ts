import { DEG } from "../sim/math.ts";
import type { Cuts } from "./moves.ts";
import type { SlideKind } from "./slides.ts";

type Ends = readonly [heavy: number, light: number];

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
    burst: 6,
    buffer: 10,
    leanBuffer: 24,
    ukemiBuffer: 45,
    hopSettled: 8,
    stepHold: 2,
    dashHold: 6,
    firesAnywayWithin: 8,
    lowHopRest: 3,
    lowHopUndo: 4,
    retargetDelay: 40,
  },
  landing: {
    base: 20,
    growsBelow: 0.5,
    nearEmpty: 30,
    overheat: 41,
  },
  lift: { rise: [0.36, 1.66], kick: [0.1, 0.42], gravity: [0.085, 0.032], sink: [2.15, 1.05], releaseLoss: 0.07, ceilingEase: 0.12 } as {
    rise: Ends; kick: Ends; gravity: Ends; sink: Ends; releaseLoss: number; ceilingEase: number;
  },
  move: {
    walkGrip: 0.22,
    walkTurn: 1.6,
    dashMin: 12,
    dashLift: 0.16,
    dashLiftFrames: 10,
    hover: { height: 1.4, rise: 0.5 },
    crawl: { gravity: 0.03, terminal: -0.7 },
    dashEnd: 12,
    dashEndSink: 0.03,
    riseMin: 4,
    hopAboveWalk: 1.4,
    bendCos: -0.5,
    stopSlip: "skid" as SlideKind,
    stopGrip: 1,
    stopLift: 0.2,
    stopSink: 0.72,
    stopTurn: 0.24,
    toGround: { ahead: 2, gravity: 0.124, sink: 0.5 },
    slideFrames: 22,
    overheatPenalty: 25 * 60,
    ceiling: 170,
    recoilKeep: 0.88,
    enter: { gravity: 0.05, terminal: -2.4 },
  },
  step: {
    kick: 118 / 60,
    carryOver: 1.25,
    kickMax: 156 / 60,
    holdSpeed: 68 / 60,
    distance: 47,
    heldDistance: 51,
    endLoss: 0.1926,
    jumpKeep: 1,
    end: 14,
    sink: 0.02,
    emptyLift: 0.45,
    rainbow: 1.28,
    repeatAfter: 9,
    cutFrames: 5,
  },
  morph: { foldFrames: 8, minFrames: 10, exitRest: 4, burstFade: 26, climbGrip: 0.16, veer: { frames: 16, turn: 9 * DEG } },
  dive: { maxFrames: 78, gap: 4, afterHit: 0.45, slamSpeed: 0.5 },
  inertia: {
    glide: 1.3,
    halfRide: 0.4,
    leverGain: 0.14,
    lose: { side: 0.0077, against: 0.0224, over: 0.08, land: 0.15, wall: 0.1988 },
    steerPush: 0.0152,
    bend: 0.93 * DEG,
  },
  drag: {
    guard: 0.9, guardHit: 0.88, recoil: 0.88, stagger: 0.88, stun: 0.94, knock: 0.978, down: 0.88,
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
    knockLock: 40,
    knockGravity: 0.048,
    knockSink: 1.72,
    push: { stagger: 0.55, knock: 1.1, lift: 1.3, soft: 0.35, softLift: 0.72, beam: 0.12, hover: 0.07 },
    launched: { pin: 60, spare: 6, sink: 0.5 },
    superHold: 30,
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
    brink: 4.9,
    floor: 0.1,
    resetFrames: 120,
    cancelRate: 0.8,
    downedRate: 0.25,
    onAlly: 0.1,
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
    landingRate: 0.85,
    escapeInvincible: 73,
    escapeLock: 28,
    escapeLift: 0.3,
    startLock: 14,
    foeHeld: 60,
    halt: 48,
    superMash: 24,
    quickenEvery: 7,
  },
  charge: {
    drain: 3,
    cuts: {
      shot: "start", special: "start", melee: "start", assist: "start", popUp: "start", land: "start",
      super: "never", guard: "never", ukemi: "never",
    } as Cuts,
  },
  melee: {
    bladeTall: 12, linkAfter: 4, burstTempo: 0.9, brake: 0.84, sink: 0.7, liftsFrom: 0.5, swept: { push: 2.4, lift: 1.1 },
    rush: { climb: 0.14, climbMax: 0.75, frontCone: 50, noTargetFrames: 6, chaseShare: 0.6, climbKeep: 0.3, brake: 0.9 },
    swing: { turn: 0.16, climb: 0.2, climbMax: 2.6, backSpeed: 0.9, lunge: 1.6, speedGain: 0.4, missAhead: 0.9, drag: 0.86, sink: 0.6, warn: 20 },
    path: { trackWithin: 72, trackHeight: 52, overspeed: 1.25, climbMax: 8, keep: 0.75, turn: 0.42, faceFrom: 2, beside: 5, besideWidth: 14, eyeHeight: 8, wallGap: 4.2, minRoom: 9, sectors: 20, halvings: 5, swerveMax: 0.35, swerveCost: 0.5, pullMax: 2, hopMax: 2.5, dropMax: 1.5, releaseRoom: 26, tugMax: 2.4 },
  },
  tow: { reach: 70, stop: 14, speed: 0.075, lift: 0.5 },
  shot: {
    curlShare: 0.85, tighten: 1.15, lobFrames: 60, lobFramesMin: 24, gravity: 0.09, leadShare: 0.45, laserLength: 430, wallTall: 21, wingGap: 1, phaseSurge: 0.15,
    lose: { after: 30, facing: 0.12 },
    missile: { after: 45, facing: -0.35 },
    boomerang: { turn: 34, steer: 0.2, catch: 7 },
    mine: { arm: 24, drag: 0.93, sink: 0.9, wake: 30, sight: 78, rest: 1.2 },
    drone: { limpDelay: 14, rate: 0.12, grip: 0.16, drag: 0.86, spin: 0.008, height: 14, layer: 2.6 },
    skim: { gravity: 0.09, hop: 0.85, reach: 12, leap: { sight: 40, early: 8, height: 12, spare: 1.5, most: 2.2 } },
    pool: { tall: 6 },
    rope: { gravity: 0.03, keep: 0.9, floor: 2.5 },
    roll: { eye: 6, fall: 1.5 },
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
    lower: 8,
    radius: 3.4,
    shield: 5.8,
    height: 16,
    blast: 2,
    turn: 0.2,
  },
  lock: { steep: 1.6, near: 40, sideArc: 100 * DEG },
  walls: { touch: 0.6, crash: { speed: 1, harm: 110, keep: 0.9 } },
  respawn: { ways: 16, apart: 120, alone: 240, safe: 260, center: 0.08, edge: 50, roof: 30, height: 95, fall: 1.4 },
  body: { radius: 3.6, hurt: 2.7, height: 17.5, center: 9.5, lying: 3, stepUp: 2.6, vault: 14, vaultRise: 1.9 },
};

export type BurstId = 0 | 1 | 2 | 3;
export interface BurstType {
  id: BurstId;
  key: string;
  name: string;
  reading: string;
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
  { id: 0, key: "F", name: "襲", reading: "RUSH", half: 420, full: 1050, boostHalf: 0.4, boostFull: 0.7, shot: 1, melee: 1.12, guard: 0.85, speed: 1.05, boostCost: 0.85, escapeAt: 100, meleeDown: 0.7, reload: 1.3, shotChain: false, shotStep: false, shotToMelee: true, lockBonus: 0, chase: 1.3 },
  { id: 1, key: "S", name: "連", reading: "VOLLEY", half: 420, full: 1050, boostHalf: 0.2, boostFull: 0.5, shot: 1.1, melee: 1, guard: 0.92, speed: 1.05, boostCost: 0.85, escapeAt: 100, meleeDown: 0.9, reload: 2.5, shotChain: true, shotStep: true, shotToMelee: false, lockBonus: 25, chase: 1 },
  { id: 2, key: "M", name: "走", reading: "CURRENT", half: 390, full: 990, boostHalf: 0.3, boostFull: 0.6, shot: 1.04, melee: 1.04, guard: 1, speed: 1.17, boostCost: 0.75, escapeAt: 100, meleeDown: 0.9, reload: 1.3, shotChain: false, shotStep: true, shotToMelee: false, lockBonus: 10, chase: 1.1 },
  { id: 3, key: "E", name: "凌", reading: "HOLDFAST", half: 390, full: 990, boostHalf: 0.3, boostFull: 0.6, shot: 1, melee: 1, guard: 0.8, speed: 1.05, boostCost: 0.85, escapeAt: 50, meleeDown: 0.9, reload: 1.3, shotChain: false, shotStep: false, shotToMelee: false, lockBonus: 0, chase: 1 },
];

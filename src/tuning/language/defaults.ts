import { DEG } from "../../sim/math.ts";

export const BULLET = {
  beam: { kind: "shot", look: "beam", corr: 0.3, down: 2, hit: "stagger", speed: 7, radius: 1, life: 110, home: 0.5 },
  bolt: { kind: "shot", look: "bolt", corr: 0.24, down: 1.35, hit: "stagger", speed: 6, radius: 1.1, life: 100, home: 0.5 },
  lance: { kind: "shot", look: "lance", corr: 0.3, down: 2, hit: "stagger", speed: 9, radius: 1.3, life: 110, home: 0.4 },
  ray: { kind: "shot", look: "ray", corr: 0.3, down: 2, hit: "stagger", speed: 17, radius: 0.7, life: 26, home: 0 },
  shell: { kind: "shot", look: "shell", corr: 0.3, down: 0.95, hit: "knock", speed: 5.6, radius: 1, life: 110, home: 0.45 },
  tracer: { kind: "shot", look: "tracer", corr: 0.045, down: 0.4, hit: "stagger", speed: 6.4, radius: 0.8, life: 28, flinch: 0.34, pin: 46, home: 0.42 },
  needle: { kind: "shot", look: "needle", corr: 0.25, down: 1.7, hit: "stagger", speed: 6.6, radius: 0.8, life: 70, home: 0.4 },
  spear: { kind: "shot", look: "spear", corr: 0.3, down: 1.8, hit: "stagger", speed: 8.4, radius: 1.1, life: 60, home: 0.44 },
  missile: { kind: "shot", look: "missile", corr: 0.12, down: 0.9, hit: "stagger", speed: 2.7, radius: 1.1, life: 150, blast: 3, home: 1.55 },
  torpedo: { kind: "shot", look: "torpedo", corr: 0.13, down: 0.8, hit: "stagger", speed: 3.2, radius: 1, life: 150, blast: 4, home: 1.5 },
  flare: { kind: "shot", look: "flare", corr: 0.15, down: 1, hit: "stagger", speed: 4.4, radius: 1.5, life: 90, blast: 4, home: 2.4 },
  lob: { kind: "lob", look: "lob", corr: 0.25, down: 0.9, hit: "knock", speed: 3.1, radius: 1.6, life: 200, home: 0 },
  mine: { kind: "mine", look: "barnacle", until: "down", corr: 0.25, down: 2, hit: "knock", speed: 2.2, radius: 9, life: 330, blast: 12, home: 0 },
  hook: { kind: "shot", look: "hook", corr: 0.15, down: 0.4, hit: "stagger", speed: 5.6, radius: 2.6, life: 110, home: 1.1 },
  boomerang: { kind: "boomerang", look: "blade", corr: 0.2, down: 1.4, hit: "stagger", speed: 3.7, radius: 3.4, life: 88, pierce: true, home: 0.9 },
  fin: { kind: "fin", look: "fin", corr: 0.18, down: 1.1, hit: "stagger", speed: 5, radius: 2.2, life: 90, home: 4 },
  wall: { kind: "wall", look: "wall", until: "down", dmg: 0, corr: 0, down: 0, hit: "stagger", speed: 0, radius: 9, life: 420, hp: 260, home: 0 },
  laser: { kind: "laser", look: "laser", corr: 0.05, down: 0.51, hit: "stagger", speed: 17, radius: 1.5, life: 46, every: 3, pierce: true, home: 0.1 },
  wave: { kind: "shot", look: "wave", corr: 0.15, down: 0.6, hit: "stagger", speed: 0.02, radius: 2.4, life: 17, grow: 0.05, pierce: true, home: 0 },
  pulse: { kind: "shot", look: "pulse", corr: 0.3, down: 2, hit: "stun", speed: 0.02, radius: 4, life: 14, grow: 2.9, pierce: true, unblockable: true, home: 0 },
  surf: { kind: "shot", look: "surf", corr: 0.15, down: 1, hit: "stagger", speed: 5, radius: 2.4, life: 26, pierce: true, home: 0 },
  buoy: { kind: "shot", look: "buoy", corr: 0.08, down: 1.8, hit: "stagger", speed: 4.4, radius: 2.6, life: 120, home: 0.8 },
  lamp: { kind: "shot", look: "lamp", corr: 0.3, down: 2, hit: "stagger", speed: 3.1, radius: 2.4, life: 150, home: 1 },
  skim: { kind: "skim", look: "stone", corr: 0.2, down: 1.2, hit: "stagger", speed: 4.5, radius: 1.7, life: 130, hops: 5, home: 26 },
  pool: { kind: "pool", look: "pool", until: "down", dmg: 0, corr: 0.3, down: 2, hit: "stagger", speed: 0, radius: 16, life: 480, slow: 24, home: 0 },
  fog: { kind: "fog", look: "fog", until: "down", dmg: 0, corr: 0, down: 0, hit: "stagger", speed: 0, radius: 30, life: 480, home: 0 },
  drone: { kind: "drone", look: "dart", until: "down", dmg: 0, corr: 0.3, down: 2, hit: "stagger", speed: 3.4, radius: 1.6, life: 260, every: 30, hp: 1, home: 1 / DEG },
  barnacle: { kind: "shot", look: "barnacle", corr: 0.3, down: 5, hit: "hard", speed: 4.6, radius: 2.2, life: 9, blast: 9, home: 0 },
  blaze: { kind: "shot", look: "blaze", until: "down", corr: 0.15, down: 1, hit: "stagger", speed: 0, radius: 8, life: 180, pierce: true, home: 0 },
  boat: { kind: "shot", look: "boat", corr: 0.3, down: 2.5, hit: "knock", speed: 2, radius: 3.4, life: 200, blast: 12, home: 1 },
  net: { kind: "shot", look: "net", corr: 0.1, down: 0.5, hit: "stun", speed: 3.6, radius: 5.5, life: 40, home: 0.5 },
  star: { kind: "shot", look: "star", corr: 0.3, down: 2.5, hit: "knock", speed: 2.6, radius: 4, life: 170, blast: 10, home: 0.8 },
} as const;

export const EXTRA_BULLET = {
  tracer: { corr: 0.07, speed: 6.2, life: 64, home: 0.5 },
  missile: { corr: 0.06, down: 0.5, speed: 3, radius: 1.2, home: 1.7 },
  beam: { corr: 0.12, down: 0.9, speed: 6.4, radius: 0.9, home: 0.26 },
  shell: { corr: 0.2, down: 1.3, hit: "stagger", speed: 5.4, radius: 0.9, home: 0.4 },
  mine: { down: 1.3, speed: 1.9, radius: 5, life: 520, blast: 11 },
  lance: { corr: 0.1, down: 5, hit: "hard", speed: 8.6, radius: 2.2, home: 0.3 },
} as const;

export const FORK_BULLET = { corr: 0.3, down: 5, hit: "hard", home: 0, radius: 2.2, life: 16 } as const;

export const SLOT = {
  main: { weapon: "shot", move: "free", face: "arc" },
  sub: { weapon: "shot", move: "stop", slip: 0.96, face: "follow" },
  spShot: { weapon: "shot", move: "stop", slip: 0.97, face: "follow" },
  spMelee: { weapon: "special", move: "stop", slip: 0.97, face: "follow" },
  chargeShot: { weapon: "shot", move: "stop", slip: 0.93, face: "follow" },
  chargeMelee: { weapon: "special", move: "stop", slip: 0.95, face: "keep" },
  super: { weapon: "shot", move: "stop", face: "follow", green: "turn" },
  b: { weapon: "melee", move: "stop", face: "follow", green: "keep", slip: 0.62 },
  fork: { weapon: "shot", move: "stop", slip: 0.9, face: "follow" },
  counter: { weapon: "melee", move: "stop", slip: 0.62, face: "lever" },
  fly: { weapon: "shot", move: "free", face: "keep" },
} as const;

export const WORD = {
  fin: { slip: 0.965 },
  laser: { slip: 0.86 },
  call: { weapon: "special", face: "keep" },
  slide: { cost: 900 },
  shift: { face: "keep", weapon: "special" },
  pounce: { cost: 900 },
  hook: { slip: 0.95 },
  boomerang: { slip: 0.95 },
  guard: { cost: 1000, face: "keep" },
  ram: { weapon: "melee", face: "snap" },
  missile: { slip: 0.95 },
  wall: { slip: 0.94, face: "snap" },
  fog: { weapon: "special", face: "keep" },
  plunge: { weapon: "melee", move: "stop", slip: 0.9 },
  pool: { weapon: "special" },
  lamp: { move: "free", face: "keep" },
} as const;

export const BLOW = { active: 4, total: 34, reach: 17.5, arc: 180, lunge: 1.3, corr: 0.2, down: 1.7, hit: "bounce", launch: [0.9, -1.2] } as const;
export const LEAP_BLOW = { total: 40, reach: 15.5, arc: 85 } as const;
export const MOVING_STAGE = { start: 7, corr: 0.04, down: 0.05, launch: [0.3, 0], stop: 3 } as const;
export const RUN_IN = { early: 0.5, ramp: 22, bend: 3.2, around: [0, 1], hold: 13.5, green: "keep" } as const;
export const STAGE_SPEED = { timesDash: 1.9, atLeast: 5 } as const;
export const STANDING_STAGE = { active: 4, total: 34, reach: 14.5, arc: 70, lunge: 1.3, hit: "stagger", launch: [0.5, 0.1] } as const;

export const STRING_TOTAL = { down: 3.3, lastDownAtLeast: 1, middle: { down: 0.6, corr: 0.2 } } as const;
export const SUPER_HIT = { down: 0 } as const;

export const ROUTES_FOR_ALL = [
  ["main", "fire", ["sub", "spShot", "spMelee"]],
  ["sub", "fire", ["main", "spShot", "spMelee"]],
  ["spShot", "fire", ["sub", "spMelee"]],
  ["spMelee", "fire", ["main", "sub", "spShot"]],
  ["chargeShot", "fire", ["sub", "spMelee"]],
  ["melee", "last", ["main", "sub", "spShot", "spMelee", "melee"]],
] as const;
export const ROUTE_AFTER_ONE_HIT = ["hit", ["main", "melee"]] as const;
export const ROUTES_BY_KIND = {
  melee: [
    ["main", "fire", ["melee"]],
    ["sub", "fire", ["melee"]],
    ["spShot", "fire", ["melee"]],
    ["chargeShot", "fire", ["melee"]],
    ["melee", "hit", ["melee", "spMelee"]],
  ],
  duelist: [
    ["main", "fire", ["melee"]],
    ["sub", "fire", ["melee"]],
    ["melee", "hit", ["melee", "spMelee"]],
  ],
  allround: [
    ["main", "fire", ["b"]],
    ["melee", "hit", ["b", "spMelee"]],
  ],
  gunner: [
    ["main", "fire", ["b"]],
  ],
  artillery: [
    ["melee", "hit", ["main", "sub", "spShot", "spMelee"]],
  ],
} as const;

export const STAGES_OF = {
  chain: {
    swing: {},
    first: { start: 11, corr: 0.2, down: 1.7 },
    mid: { start: 9, reach: 15.5, corr: 0.12, down: 0.3 },
    last: { start: 12, total: 46, corr: 0.18, down: 2, hit: "knock", launch: [2, 1.4], pin: 52 },
    only: { launch: [0.5, 1.6], pin: 78 },
  },
  thrust: {
    swing: { hold: 11.5 },
    first: { start: 9, reach: 16.5, arc: 34, lunge: 2.2, corr: 0.08, down: 1.2 },
    mid: { start: 6, active: 18, total: 38, reach: 17.5, lunge: 1.8, corr: 0.12, down: 0.3, hits: 4, every: 4 },
    last: { start: 13, total: 46, lunge: 2, corr: 0.2, down: 2, hit: "hard", launch: [2.4, 1.2] },
    only: { launch: [0.5, 1.6], pin: 60 },
  },
  circle: {
    swing: { bend: 4.4, around: [36, 18], hold: 11.5 },
    first: { start: 14, arc: 120, corr: 0.2, down: 1.7 },
    mid: { start: 8, reach: 15.5, arc: 115, corr: 0.12, down: 0.3 },
    last: { start: 11, total: 46, arc: 120, corr: 0.18, down: 2, hit: "knock", launch: [1.2, 1.4], pin: 52 },
    only: { launch: [0.5, 1.6], pin: 78 },
  },
  smash: {
    swing: { hold: 11.5 },
    last: { start: 15, total: 46, corr: 0.2, down: 2, hit: "bounce", launch: [0.4, -1] },
  },
  through: {
    swing: {},
    first: { start: 13, arc: 85, corr: 0.2, down: 1.7 },
    last: { start: 15, active: 5, total: 40, arc: 85, corr: 0.2, down: 1.7, hit: "knock", launch: [1, 1.25], pin: 48 },
    only: { launch: [0.5, 1.5], pin: 60 },
  },
  flurry: {
    swing: { auto: true },
    first: { start: 7, active: 3, total: 30, lunge: 0.8, corr: 0.035, down: 0.05, launch: [0.1, 0] },
    mid: { start: 7, active: 3, total: 30, lunge: 0.8, corr: 0.035, down: 0.05, launch: [0.1, 0] },
    last: { start: 15, active: 5, total: 52, corr: 0.1, down: 5, hit: "hard", launch: [2.8, 0.7] },
  },
  launch: {
    swing: {},
    last: { start: 10, total: 38, corr: 0.15, down: 0.3, hit: "hard", launch: [0.3, 1.9] },
  },
  pass: {
    swing: {},
    last: { start: 12, active: 5, total: 40, reach: 15.5, arc: 85, corr: 0.15, down: 0.8, hit: "knock", launch: [0.4, 1.5], pin: 60 },
  },
  combo: {
    swing: { hold: 15, auto: true, noDash: true },
    first: { start: 10, total: 40, arc: 45, lunge: 1.8, corr: 0.05, down: 0.1, hit: "stun", launch: [0.1, 0] },
    mid: { start: 8, active: 32, total: 54, reach: 18, corr: 0.02, down: 0.05, hit: "stun", launch: [0, 0], hits: 5, every: 7 },
    last: { start: 22, active: 5, total: 62, corr: 0.2, down: 5, hit: "hard", launch: [-2.6, 1] },
  },
  dive: {
    swing: {},
    last: { start: 11, active: 5, total: 40, reach: 15, arc: 85, corr: 0.2, down: 1.7, hit: "knock", launch: [0.5, 1.5], pin: 60 },
  },
} as const;

type Span = readonly [fast: number, usual: number, slow: number];

const wits = {
  will: { least: 60, more: 130, trade: 1, wait: 0.55, lead: 1.5, push: 0.3, blade: 0.8, burst: 3, back: 0.3, behind: 1, weak: 0.35, crowd: 0.9, help: 3 },
  trade: { range: 1, poke: 1, blade: 1, open: 1.15, float: 1, sink: 1 },
  wait: { range: 1.05, poke: 0.15, blade: 0.4, open: 1.2, float: 1.7, sink: 1.1 },
  push: { range: 0.55, poke: 0.8, blade: 2.2, open: 0.95, float: 0.5, sink: 0.8 },
  back: { range: 1.45, poke: 0.4, blade: 0.15, open: 0.6, float: 0.8, sink: 1.4 },
  help: { range: 0.9, poke: 1.5, blade: 1, open: 1, float: 0.6, sink: 0.8 },
  heat: { hurt: 0.012, cool: 0.0025, blur: 1, slow: 0.25, calm: 0.6 },
  target: { every: 10, everyMore: 14, reach: 25, out: 6.8, onMe: 0.5, rushing: 0.89, together: 0.55, rescue: 2.2, red: 1.5, clad: 0.8, open: 1.5, toll: 0.005, keep: 1.6, matesPrey: 3 },
  stand: { least: 0.4, back: 0.6, front: 0.33, pushed: 0.62, held: 1.5, chase: 120 },
  dodge: { front: 0.6, mine: 17, rushFar: 70, slack: 10, graze: 5, brace: 20, braceMore: 6, block: 16, rush: 0.35, rushMore: 0.5, ward: 0.15, wardMore: 1.6, shield: 1.2, shieldLow: 1.5, fleeRush: 0.5, fleeShot: 0.6, side: 0.7, last: 4, due: 40, dueMore: 60, ray: 8, rayMore: 10, rim: 6, doubt: 40, off: 17, slip: 0.55, stride: 14, wary: 3, girth: 0.75, aim: 10, brisk: 1.2, stomp: 26, habit: 0.5, set: 9, clear: 6, refill: 0.5 },
  pick: { clearOfMate: 14, mainFirst: 5, greenMain: 0.5, greenReach: 1.7, holdCharge: 20, whileCharged: 0.05, spare: 0.7, bare: 1.6, bareOpen: 0.7, bareFall: 0.35, cover: 5, flee: 2, setup: 1.1, setupDown: 2.5, shell: 1.6, ward: 1.8, wardOpen: 2, punish: 3, open: 1.4, recall: 1.5, veil: 5, pool: 0.35, tow: 2, last: 0.25, wall: 0.1, chip: 0.5, dashing: 0.61, keen: 260, keenMore: 560, primed: 2.4, hoard: 0.3, nose: 0.09, dive: 0.4, power: 2, dry: 0.7 },
  chop: { open: 4, near: 0.8, seen: 0.15, free: 1, trap: 0.05, refill: 0.5 },
  tempo: { muse: 4, museMore: 8, eager: 1, plant: 4, launch: 7, trust: 0.7, again: 12, pause: 190, pauseLess: 180, pauseMore: 16, linkOpen: 0.35, linkSeen: 0.08, link: 0.1, cut: 0.4, spray: 26, sprayMore: 46 },
  combo: { alone: 700, away: 400, aimed: 60, unseen: 150, perMeter: 0.54, whiff: 0.91, loose: 12, jump: 0.45 },
  walk: { leg: 8, legMore: 17, hop: 4, hopMore: 16, keep: 0.4, keepMore: 1.3, calm: 0.51, on: 1, leap: 5, glide: 0.7, skip: 0.4, hopStep: 0.1, holdStep: 0, rideWholeStep: 0.1, stepFor: 1, stepForMore: 5, hopOutOfStep: 0.8, stepOffLanding: 0.35, bufferLanding: 8, coastBeforeHop: 8, float: 8, floatMore: 22, trips: 1, tripsMore: 4, slack: 0.36, ahead: 10 },
  way: { side: 0.6, same: 0.45, chance: 0.7, near: 16, far: 24, apart: 40, other: 60, hide: 1.2, sight: 0.7, trap: 2, lurk: 0.8, clear: 4 },
  wing: { least: 70, far: 1.5, near: 0.9, hot: 0.7, look: 84, bow: 1.1, helm: 0.35, nose: 1.3, leg: 16, legMore: 18, stay: 31, stayMore: 64, rise: 44, riseNear: 18, first: 14, again: 34 },
  settle: { drop: 0.4, dropMore: 0.7, shot: 2.7, step: 0.7, leap: 1, dive: 10, diveFar: 3, pool: 2.5, rest: 0.6, skim: 100, idle: 14 },
  hurt: { lie: 40, lieMore: 30, weak: 0.55, breakWeak: 1, break: 0.35, ukemi: 0.35, quick: 0.3, upright: 0.2, crowd: 50 },
  burst: { low: 0.48, full: 0.006, half: 0.1, dry: 0.5 },
};

type Habits = { readonly [G in keyof typeof wits]?: Partial<(typeof wits)[G]> };

interface Level {
  name: string;
  react: Span;
  track: number;
  aside: number;
  blank: number;
  blur: number;
  tap: readonly [least: number, more: number];
  late: Span;
  noise: number;
  aggression: number;
  step: number;
  punish: number;
  guard: number;
  focus: number;
  thrift: number;
  brink?: number;
  habits?: Habits;
}

const FORESIGHT: Habits = {
  target: { keep: 0.5 },
  pick: { mainFirst: 1, greenReach: 0, holdCharge: 130, whileCharged: 1, bare: 0.88, bareOpen: 0.45, keen: 90 },
  tempo: { launch: 5, pauseLess: 190, linkOpen: 0.7, link: 0.3 },
  walk: { legMore: 22, hopMore: 8, holdStep: 6, rideWholeStep: 1, stepOffLanding: 0, bufferLanding: 0, coastBeforeHop: 1 },
};

const levels: readonly Level[] = [
  { name: "凪", react: [20, 36, 74], track: 24, aside: 2.2, blank: 0.6, blur: 0.4, tap: [5, 3], late: [2, 14, 32], noise: 0.6, aggression: 0.25, step: 0.3, punish: 0.3, guard: 0.05, focus: 0.2, thrift: 0.35 },
  { name: "微風", react: [18, 30, 62], track: 21, aside: 2, blank: 0.45, blur: 0.32, tap: [4, 3], late: [1, 10, 24], noise: 0.45, aggression: 0.4, step: 0.5, punish: 0.45, guard: 0.12, focus: 0.4, thrift: 0.55 },
  { name: "強風", react: [16, 25, 52], track: 18, aside: 1.8, blank: 0.32, blur: 0.24, tap: [4, 2], late: [0, 7, 18], noise: 0.3, aggression: 0.55, step: 0.68, punish: 0.62, guard: 0.2, focus: 0.6, thrift: 0.75 },
  { name: "時化", react: [15, 21, 44], track: 16, aside: 1.6, blank: 0.2, blur: 0.17, tap: [3, 3], late: [0, 4, 13], noise: 0.15, aggression: 0.78, step: 0.82, punish: 0.8, guard: 0.3, focus: 0.8, thrift: 0.9 },
  { name: "大時化", react: [14, 17, 30], track: 14, aside: 1.3, blank: 0.08, blur: 0.1, tap: [2, 2], late: [0, 1, 6], noise: 0.05, aggression: 1, step: 0.93, punish: 0.95, guard: 0.38, focus: 0.95, thrift: 1 },
  { name: "海神", react: [0, 0, 0], track: 0, aside: 1, blank: 0, blur: 0, tap: [1, 0], late: [0, 0, 0], noise: 0, aggression: 1, step: 1, punish: 1, guard: 0.38, focus: 1, thrift: 1, brink: 10, habits: FORESIGHT },
];

export const CPU = { levels, wits };

export type Wits = typeof wits & { use?: Readonly<Record<string, number>> };

const groups = Object.keys(wits) as (keyof typeof wits)[];
const WITS: readonly Wits[] = levels.map(({ habits }) => Object.fromEntries(groups.map((g) => [g, { ...wits[g], ...habits?.[g] }])) as typeof wits);
export const witsAt = (level: number): Wits => WITS[level]!;

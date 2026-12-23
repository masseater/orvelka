export const CPU = {
  levels: [
    { name: "凪", delay: 40, noise: 0.6, aggression: 0.25, step: 0.25, punish: 0.3, guard: 0.05, focus: 0.2, thrift: 0.35 },
    { name: "微風", delay: 33, noise: 0.45, aggression: 0.4, step: 0.45, punish: 0.45, guard: 0.12, focus: 0.4, thrift: 0.55 },
    { name: "強風", delay: 27, noise: 0.3, aggression: 0.5, step: 0.65, punish: 0.65, guard: 0.2, focus: 0.6, thrift: 0.75 },
    { name: "時化", delay: 20, noise: 0.15, aggression: 0.75, step: 0.8, punish: 0.85, guard: 0.3, focus: 0.8, thrift: 0.9 },
    { name: "大時化", delay: 13, noise: 0.05, aggression: 1, step: 0.92, punish: 1, guard: 0.38, focus: 0.95, thrift: 1 },
  ],
  wits: {
    target: { every: 10, everyMore: 14, reach: 25, out: 6.8, onMe: 0.5, rushing: 0.89, together: 0.55, rescue: 2.2, red: 1.5, open: 1.5, toll: 0.005, keep: 0.5 },
    stand: { least: 0.4, back: 0.6, front: 0.25, pushed: 0.62, held: 1.5 },
    dodge: { front: 0.6, mine: 17, rushFar: 70, slack: 10, graze: 5, brace: 20, block: 12, rush: 0.35, rushMore: 0.5, ward: 0.15, wardMore: 1.6, shield: 1.2, shieldLow: 1.5, fleeRush: 0.5, fleeShot: 0.6, side: 0.7, due: 15, off: 17, slip: 0.55, stomp: 26 },
    pick: { spare: 0.7, bare: 0.88, bareOpen: 0.45, bareFall: 0.35, cover: 5, flee: 2, setup: 1.1, setupDown: 2.5, shell: 1.6, ward: 1.8, wardOpen: 2, punish: 3, open: 1.4, last: 0.25, wall: 0.1, dashing: 0.61, keen: 90, keenMore: 420, primed: 2.4, hoard: 0.3, nose: 0.09, dive: 0.4, power: 2 },
    chop: { open: 4, near: 0.8, seen: 0.15, free: 1, trap: 0.05 },
    tempo: { idle: 0.14, idleMore: 0.8, eager: 1, again: 12, pause: 190, pauseLess: 190, pauseMore: 16, linkOpen: 0.7, linkSeen: 0.08, link: 0.3, cut: 0.4, spray: 26, sprayMore: 46 },
    combo: { alone: 700, away: 400, aimed: 60, unseen: 150, perMeter: 0.4, whiff: 0.91, loose: 12, jump: 0.45 },
    walk: { leg: 18, legMore: 32, hop: 4, hopMore: 8, keep: 0.4, keepMore: 1.3, calm: 0.51, leap: 0.3, quick: 0.11, quickMore: 0.5 },
    way: { side: 0.6, same: 0.45, chance: 0.7, near: 16, far: 24, apart: 40, other: 60, hide: 1.2, sight: 0.7 },
    wing: { least: 70, far: 1.5, near: 0.9, hot: 0.7, look: 84, bow: 1.1, helm: 0.35, nose: 1.3, leg: 16, legMore: 18, stay: 31, stayMore: 64, rise: 44, riseNear: 18, first: 14, again: 34, due: 20, off: 12 },
    settle: { drop: 0.4, dropMore: 0.7, shot: 2.7, step: 0.7, leap: 1, dive: 10, diveFar: 3, rest: 0.6, skim: 100 },
    hurt: { lie: 40, lieMore: 30, weak: 0.55, breakWeak: 1, break: 0.35, ukemi: 0.35, upright: 0.2, crowd: 50 },
    burst: { low: 0.48, full: 0.006, half: 0.1, dry: 0.5 },
  },
};

export type Wits = typeof CPU.wits & { use?: Readonly<Record<string, number>> };

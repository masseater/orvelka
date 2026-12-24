import { bolt, lance, laser, lob, mine, missile, rules, wall } from "../vocabulary.ts";

export default rules({
  cost: 2000, kind: "artillery", hp: 660, lock: 255, gun: [-5, 17, -1], charge: { shot: 110, melee: 110 },
  legs: {
    dash: 2.6, cruise: 2.05, fade: 28, veer: 1.6, halt: 0, stride: 0.85, snap: 0.85,
    light: 0.3, float: 0.3, ride: 0.5, steer: 0.5, low: 0.7, walk: 0.36, turn: 3.4, crawler: true,
  },
  cpu: { range: [140, 214], melee: 0.1, high: 0.12, hop: 0.2 },
  modes: { base: { speed: 1, dashes: 6 } },
  main: {
    base: bolt({ start: 17, total: 38, dmg: 48, n: 2, gap: 4, ammo: { max: 8, reload: 48, mode: "hand" }, speed: 5.5, home: 0.34, life: 110, corr: 0.18, down: 1.1, swap: true, from: [5, 15, 6], use: { for: "poke", at: [24, 255], weight: 8.8 }, arc: 80 }),
  },
  sub: {
    base: missile({ start: 14, total: 50, dmg: 35, n: 6, gap: 3, ammo: { max: 1, reload: 450 }, radius: 1, life: 200, phases: [{ for: 54 }, { for: 22, home: 20, speed: 0.7, seek: true }, { home: 1.1, speed: 5.5 }], swap: true, yaw: -18, pitch: 26, from: [5, 17, -1], step: { yaw: -7, pitch: 5 }, use: { for: "poke", at: [60, 255], weight: 6.4 } }),
  },
  spShot: laser({
    start: 46, total: 126, dmg: 23, ammo: { max: 1, reload: 900 }, radius: 10, life: 64, down: 0.36, home: 0.06, from: [0, 15, 14], ground: true, armor: { from: 1, to: 46 }, use: { for: "punish", at: [70, 300], weight: 3 }, slip: 0.84,
    side: lob({ start: 20, total: 56, dmg: 80, n: 3, gap: 5, ammo: { max: 1, reload: 600 }, down: 2, fan: 7, row: 3, from: [0, 18, 0], blast: 12, use: { for: "poke", at: [70, 224], weight: 0.91 }, slip: 0.94 }),
    back: mine({ start: 11, total: 48, dmg: 64, n: 3, gap: 1, ammo: { max: 1, reload: 480 }, speed: 0, radius: 0, life: 3, look: "lob", blast: 13, each: { from: [[0, 4, 9], [-8, 4, -4], [8, 4, -4]] }, use: { for: "ward", at: [0, 22], weight: 2.6 }, slip: 0.92, face: "snap" }),
  }),
  spMelee: wall({
    start: 12, total: 32, ammo: { max: 1, reload: 1200 }, hp: 200, life: 420, cling: "owner", use: { for: "ward", at: [50, 212], weight: 0.8 },
    back: wall({ start: 12, total: 32, hp: 200, life: 420, cling: "ally", use: { for: "cover", at: [0, 400], weight: 2 }, face: "keep" }),
  }),
  chargeShot: lance({ start: 18, total: 50, dmg: 60, speed: 11.5, home: 0, radius: 1, life: 50, corr: 0.2, down: 2.5, hit: "knock", twin: true, from: [5, 15, 6], use: { for: "punish", at: [80, 286], weight: 3 } }),
  super: bolt({ start: 34, total: 130, dmg: 54, n: 10, gap: 4, speed: 6.6, radius: 1.8, life: 110, corr: 0.08, down: 0.6, each: { from: [[-5, 15, 5], [5, 16, 5], [-5, 17, 5], [5, 15, 5], [-5, 16, 5], [5, 17, 5]], yaw: [-6, -3, 0, 3, 6] }, armor: { from: 1, to: 34 }, noDash: true, fire: [{ shot: "missile", dmg: 37, n: 8, gap: 3, at: 40, swap: true, yaw: -14, from: [5, 17, -1], pitch: 34, step: { yaw: -6 } }] }),
  routes: [
    ["sub", "never", ["main"]],
    ["spMelee", "never", ["main"]],
    ["spShot", "never", ["sub", "spMelee"]],
  ],
  branches: {
    brace: { from: ["spMelee"], press: "main", when: "fire", to: bolt({ start: 13, total: 46, dmg: 70, n: 2, gap: 6, speed: 7.4, home: 0.3, radius: 1.5, life: 110, corr: 0.2, down: 1.9, hit: "stagger", swap: true, from: [5, 15, 6], use: { for: "poke", at: [40, 255], weight: 3 } }) },
    shot: { press: "main", to: bolt({ start: 12, total: 45, dmg: 58, n: 2, gap: 3, speed: 5.5, corr: 0.1, down: 1, hit: "stagger", swap: true, from: [5, 15, 6], last: { down: 5, hit: "hard" } }) },
  },
});

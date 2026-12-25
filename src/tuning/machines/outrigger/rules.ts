import { bolt, laser, mine, ram, rules, shell, shift, torpedo } from "../vocabulary.ts";

export default rules({
  cost: 2000, kind: "gunner", hp: 670, gun: [4.6, 8.9, 9.8], charge: { shot: 100, melee: 110 },
  legs: {
    dash: 2.9, cruise: 1.82, fade: 13, veer: 1.7, halt: 0.35, stride: 0.95, snap: 0.75,
    light: 0.4, float: 0.8, ride: 0.8, steer: 0.7, low: 0.66, walk: 0.4, turn: 3.8,
  },
  cpu: { range: [102, 178], melee: 0.12, high: 0.3, hop: 0.36, fly: 0.74 },
  modes: {
    base: { speed: 1, dashes: 6 },
    away: { speed: 0.95, dashes: 6, legs: { veer: 1, halt: 0.7, stride: 0.85, turn: 3 } },
  },
  main: {
    base: bolt({ start: 13, total: 32, dmg: 56, ammo: { max: 12, reload: 72 }, home: 0.44, use: { for: "poke", at: [20, 225], weight: 5 }, loop: { from: 13, to: 29, swap: true }, arc: 80 }),
    away: bolt({ start: 13, total: 32, dmg: 51, away: [30, 11, 4], use: { for: "poke", at: [20, 225], weight: 5 }, loop: { from: 13, to: 29, swap: true }, arc: 120 }),
  },
  sub: {
    base: torpedo({ start: 13, total: 40, dmg: 31, n: 3, gap: 3, ammo: { max: 2, reload: 400, mode: "each" }, life: 200, phases: [{ for: 26 }, { for: 20, home: 20, speed: 0.7, seek: true }, { home: 1.4, speed: 5.2 }], twin: true, yaw: -26, pitch: 12, from: [1.25, 11.5, 4.2], step: { yaw: -10, pitch: 8, from: [0.95, 0, 0] }, use: { for: "poke", at: [40, 225], weight: 1.9 }, slip: 0.95 }),
  },
  spShot: shift({
    start: 8, total: 24, use: { for: "power", at: [60, 400], weight: 0.67 }, mode: { toggle: true },
    fore: laser({ start: 22, total: 80, dmg: 17, ammo: { max: 1, reload: 900 }, home: 0.42, life: 42, corr: 0.045, down: 0.35, twin: true, from: [5.9, 8, 10.6], away: [30, 11, 4], yaw: -9, use: { for: "punish", at: [50, 225], weight: 2.4 }, slip: 0.88 }),
  }),
  spMelee: ram({ start: 14, total: 46, ammo: { max: 1, reload: 300 }, weapon: "special", cost: 500, use: { for: "ward", at: [0, 20], weight: 3 }, slip: 0.94, armor: { from: 1, to: 20 }, blow: { active: 6, total: 46, reach: 20, down: 2, hit: "knock", launch: [2.2, 1.1], dmg: 74 } }),
  chargeShot: shell({ start: 16, total: 48, dmg: 72, speed: 7.4, home: 0.3, radius: 1.6, down: 2.5, twin: true, away: [30, 11, 4], blast: 5, use: { for: "punish", at: [40, 225], weight: 2.2 } }),
  super: bolt({ start: 28, total: 124, dmg: 48, n: 7, gap: 9, speed: 6.8, radius: 1.5, corr: 0.05, twin: true, from: [18, 11, 4], step: { from: [2, 0, 0] }, slip: 0.88, armor: { from: 1, to: 28 }, noDash: true, fire: [{ shot: "lance", dmg: 112, at: 92, from: [0, 11, 3] }] }),
  morph: {
    speed: 2.2, burst: 3.2, climb: 0.7, dive: 0.95, cost: 620, drain: 16, slide: 22, turn: 2.1,
    main: bolt({ start: 9, total: 26, dmg: 51, home: 0.6, from: [6.4, 3.4, 6.7], nose: 60, use: { for: "poke", at: [30, 212], weight: 5 }, loop: { from: 9, to: 24, swap: true }, feed: "main" }),
    sub: torpedo({ start: 10, total: 30, dmg: 31, n: 3, gap: 3, twin: true, yaw: -26, pitch: 12, from: [2.75, 5.6, 4.4], step: { yaw: -10, pitch: 8, from: [0.95, 0, 0] }, use: { for: "poke", at: [40, 212], weight: 3.6 }, feed: "sub" }),
    spShot: mine({ start: 8, total: 34, dmg: 58, n: 3, gap: 9, ammo: { max: 2, reload: 480 }, speed: 1.4, life: 360, down: 1.8, from: [0, 3, -4], look: "mine", pitch: -70, crawl: 1.1, use: { for: "setup", at: [0, 90], weight: 3.3 } }),
  },
  routes: [
    ["melee", "hit", ["morph"]],
    ["sub", "fire", ["morph"]],
    ["spShot", "fire", ["main"]],
    ["spMelee", "fire", ["morph"]],
    ["chargeShot", "fire", ["main"]],
    ["spMelee", "never", ["spShot"]],
  ],
  branches: {
    shot: { press: "main", to: bolt({ start: 12, total: 46, dmg: 54, corr: 0.05, down: 2.5, twin: true, from: [4, 11, 7], glide: { from: 6, to: 24, speed: 1.8, toward: "away", lift: 0 } }) },
  },
});

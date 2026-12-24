import { beam, boat, call, fin, lance, laser, rules, shift, slide } from "../vocabulary.ts";

export default rules({
  cost: 3000, kind: "allround", hp: 690, gun: [2.6, 13, 8], charge: { shot: 105, melee: 110 },
  legs: {
    dash: 3.62, cruise: 2, fade: 15, veer: 2.6, halt: 0.09, stride: 1, snap: 1,
    light: 0.62, float: 0.42, ride: 1.6, steer: 1.15, low: 0.65, walk: 0.46, turn: 5,
  },
  cpu: { range: [84, 144], melee: 0.32, high: 0.3, hop: 0.5 },
  modes: {
    base: { speed: 1, dashes: 8 },
    sail: { speed: 1.1, dashes: 9, legs: { cruise: 2.15 } },
  },
  main: {
    base: beam({ start: 16, total: 34, dmg: 69, ammo: { max: 7, reload: 155 }, speed: 7.2, home: 0.56, radius: 1.2, use: { for: "poke", at: [24, 200], weight: 5 } }),
    sail: beam({ start: 13, total: 30, dmg: 76, speed: 8.4, home: 0.6, radius: 1.6, use: { for: "poke", at: [20, 200], weight: 5 } }),
  },
  sub: {
    base: fin({
      start: 12, total: 40, dmg: 48, n: 2, gap: 2, ammo: { max: 2, reload: 360 }, swap: true, from: [6, 15, 1], yaw: -62, use: { for: "poke", at: [30, 152], weight: 12 },
      side: fin({ start: 10, total: 34, dmg: 64, speed: 2.8, life: 200, until: "down", from: [-6, 15, 1], yaw: 74, pitch: 12, phases: [{ for: 16, home: 0 }, { for: 34, home: 9, speed: 0.3 }, { home: 5, speed: 7.4, seek: true }], use: { for: "setup", at: [50, 190], weight: 2.4 } }),
    }),
    sail: fin({ start: 12, total: 38, dmg: 46, n: 5, ammo: { max: 2, reload: 300 }, speed: 5.8, home: 0, radius: 2.4, life: 36, corr: 0.2, down: 1.3, row: 8, from: [0, 11, 6], kind: "shot", nose: 0, use: { for: "poke", at: [24, 174], weight: 3 } }),
  },
  spShot: laser({
    start: 26, total: 84, dmg: 21, ammo: { max: 1, reload: 960 }, home: 0.06, radius: 1.7, from: [2.6, 13, 9], use: { for: "punish", at: [60, 220], weight: 2.2 },
    side: call({ start: 8, total: 32, ammo: { max: 2, reload: 520 }, use: { for: "poke", at: [30, 150], weight: 3.4 }, assist: { unit: "kedge", style: "rush", draw: "kedge.main.a", act: "kedge.f", from: [10, 0, 4], hp: 60, stay: 110, speed: 4, approach: 15, bend: 2.4, fire: [{ shot: "tracer", dmg: 14, n: 5, gap: 4, at: 10, from: [2.4, 11, 6] }], blow: { start: 9, active: 5, total: 40, reach: 18, down: 2, hit: "knock", launch: [1.4, 1], dmg: 62, arc: 40 } } }),
  }),
  spMelee: {
    base: boat({ start: 22, total: 50, dmg: 84, ammo: { max: 1, reload: 660 }, from: [0, 4, 9], leave: { shot: "blaze", dmg: 22 }, weapon: "shot", use: { for: "poke", at: [40, 170], weight: 2.6 }, slip: 0.94 }),
    sail: slide({ start: 4, total: 27, cost: 900, use: { for: "enter", at: [20, 200], weight: 2.4 }, slip: 0.95, evade: { from: 1, to: 9 }, glide: { from: 2, to: 18, speed: 4.2, toward: "lever", lift: 0.15 } }),
  },
  chargeShot: lance({ start: 14, total: 52, dmg: 95, speed: 8.6, home: 0.2, radius: 1.5, corr: 0.4, down: 5, hit: "hard", from: [2.6, 13, 10], use: { for: "punish", at: [70, 200], weight: 1.2 } }),
  chargeMelee: shift({ start: 14, total: 26, ammo: { max: 1, reload: 1320, start: 0 }, use: { for: "power", at: [60, 400], weight: 1.6 }, mode: { set: "sail", frames: 600 } }),
  super: laser({ start: 38, total: 120, dmg: 29, speed: 20, radius: 8, life: 58, corr: 0.04, down: 0.3, from: [0, 14, 9], slip: 0.85, armor: { from: 1, to: 38 }, noDash: true }),
  routes: [
    ["main", "fire", ["melee"], "sail"],
    ["spShot.side", "fire", ["main", "spMelee"]],
    ["spMelee", "start", ["step", "melee"], "sail"],
    ["chargeMelee", "fire", ["main", "sub"]],
    ["melee", "hit", ["melee"], "sail"],
    ["b", "hit", ["main"]],
    ["spShot", "never", ["sub", "spMelee"]],
    ["spMelee", "never", ["spShot"]],
    ["chargeShot", "never", ["sub"]],
  ],
  branches: {
    shot: { press: "main", also: [{ from: ["lift"], stages: [1] }], to: beam({ start: 9, total: 42, dmg: 105, speed: 7.2 }) },
  },
});

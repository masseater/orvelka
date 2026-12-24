import { beam, drone, hook, missile, ram, rules, shell } from "../vocabulary.ts";

export default rules({
  cost: 2500, kind: "duelist", hp: 690, lock: 156, gun: [6.5, 16, 5], charge: { shot: 95, melee: 100 },
  legs: {
    dash: 3.5, cruise: 2.02, fade: 15, veer: 1.6, halt: 0.3, stride: 0.92, snap: 0.95,
    light: 0.44, float: 0.55, ride: 1.8, steer: 0.75, low: 0.72, walk: 0.46, turn: 4.6,
  },
  cpu: { range: [44, 98], melee: 0.62, high: 0.24, hop: 0.36 },
  modes: { base: { speed: 1, dashes: 8 } },
  main: {
    base: shell({ start: 13, total: 34, dmg: 70, ammo: { max: 3, reload: 130, regain: { melee: 1 } }, look: "claw", speed: 5.6, home: 0.6, radius: 1.9, life: 40, down: 1.75, hit: "stagger", swap: true, use: { for: "poke", at: [16, 156], weight: 5 } }),
  },
  sub: {
    base: missile({ start: 15, total: 42, dmg: 46, ammo: { max: 1, reload: 380 }, look: "claw", speed: 3.6, home: 0.4, radius: 2.4, life: 120, corr: 0.12, down: 0.9, hit: "stun", twin: true, yaw: -46, blast: 0, phases: [{ for: 16 }, { for: 14, home: 20, speed: 0.4, seek: true }, { home: 6, speed: 6.2 }], use: { for: "poke", at: [24, 150], weight: 6 }, slip: 0.95 }),
  },
  spShot: drone({
    start: 14, total: 38, ammo: { max: 1, reload: 560 }, look: "claw", twin: true, speed: 4.2, seek: 26, delay: 30, shots: 3, every: 26, life: 150, radius: 1.9, child: { shot: "beam", dmg: 38, down: 0.7, corr: 0.14 }, use: { for: "poke", at: [30, 156], weight: 7 }, slip: 0.95,
    back: hook({ start: 16, total: 50, dmg: 40, look: "claw", speed: 5.4, home: 0.7, radius: 2.8, life: 30, hit: "pull", from: [0, 16, 6], use: { for: "enter", at: [30, 130], weight: 3 }, slip: 0.95 }),
  }),
  spMelee: ram({
    start: 14, total: 58, ammo: { max: 1, reload: 380 }, use: { for: "enter", at: [20, 104], weight: 4 }, slip: 0.92, armor: { from: 4, to: 40 }, glide: { from: 9, to: 40, speed: 3.5, toward: "enemy", lift: 0, bend: 2 }, blow: { active: 27, reach: 14, corr: 0.3, down: 3, hit: "knock", launch: [1.6, 2], dmg: 96, arc: 80 },
    side: ram({ start: 13, total: 56, use: { for: "ward", at: [0, 20], weight: 3 }, slip: 0.95, glide: { from: 6, to: 34, speed: 1.9, toward: "lever", lift: 0 }, blow: { active: 21, reach: 22, arc: 180, corr: 0.1, down: 0.5, hit: "stagger", launch: [0, 0], dmg: 24, hits: 3, every: 7, end: { dmg: 48, down: 2, hit: "knock", launch: [2.6, 1.2] } } }),
  }),
  chargeShot: beam({ start: 18, total: 52, dmg: 44, n: 4, gap: 0, speed: 7.6, home: 0.36, radius: 1.5, down: 0.95, corr: 0.12, hit: "knock", each: { from: [[8, 19, 5], [-8, 19, 5], [4, 10, 7], [-4, 10, 7]] }, use: { for: "punish", at: [30, 170], weight: 3 }, slip: 0.93 }),
  super: shell({ start: 30, total: 128, dmg: 26, n: 14, gap: 5, look: "claw", speed: 5.6, home: 3, radius: 2.4, corr: 0.03, down: 0.16, hit: "stagger", each: { from: [[9, 16, 2], [-9, 16, 2], [12, 22, 0], [-12, 22, 0], [6, 27, -1], [-6, 27, -1], [0, 30, -2]], yaw: [16, -16, 24, -24, 10, -10, 0], pitch: [0, 0, 6, 6, 16, 16, 22] }, last: { dmg: 120, down: 5, radius: 5, speed: 6.4, hit: "hard", from: [0, 16, 8], yaw: 0, pitch: 0 }, armor: { from: 1, to: 40 }, noDash: true }),
  routes: [
    ["main", "fire", ["melee"]],
    ["sub", "fire", ["melee"]],
    ["spShot", "fire", ["main", "melee"]],
    ["chargeShot", "fire", ["melee"]],
    ["spMelee", "never", ["spShot"]],
  ],
  branches: {
    shot: { press: "main", to: beam({ start: 12, total: 44, dmg: 54, n: 2, gap: 0, corr: 0.1, down: 2.5, twin: true, from: [6, 14, 7] }) },
  },
});

import { beam, drone, lance, laser, rules, wave } from "../vocabulary.ts";

export default rules({
  cost: 3000, kind: "gunner", hp: 740, gun: [0, 13, 5], charge: { shot: 95, melee: 110 },
  legs: {
    dash: 3.1, cruise: 2.25, fade: 26, veer: 4.4, halt: 0.04, stride: 1.15, snap: 0.95,
    light: 0.58, float: 0.55, ride: 1, steer: 1.7, low: 0.65, walk: 0.44, turn: 5.4,
  },
  cpu: { range: [120, 188], melee: 0.14, high: 0.34, hop: 0.45 },
  modes: { base: { speed: 1, dashes: 8 } },
  main: {
    base: beam({ start: 16, total: 34, dmg: 76, ammo: { max: 7, reload: 150 }, speed: 7.8, home: 0.52, radius: 1.1, from: [2.6, 13, 8], use: { for: "poke", at: [24, 225], weight: 8.8 } }),
  },
  sub: {
    base: drone({
      start: 12, total: 30, ammo: { max: 1, reload: 480 }, speed: 0, home: 0, radius: 2.6, life: 620, twin: true, from: [20, 15, 4], look: "lens", shots: 4, relay: ["main", "chargeShot"], child: { shot: "beam", dmg: 46, home: 0.3, corr: 0.2, down: 1.2 }, weapon: "special", use: { for: "setup", at: [40, 225], weight: 2 }, slip: 0.97, face: "keep",
      fore: drone({ start: 12, total: 34, speed: 5, home: 0, radius: 2.6, life: 420, twin: true, from: [8, 16, 4], look: "lens", shots: 3, seek: 42, park: 48, relay: ["main", "chargeShot"], child: { shot: "beam", dmg: 46, home: 0.3, corr: 0.2, down: 1.2 }, weapon: "special", use: { for: "setup", at: [90, 248], weight: 2 }, face: "keep" }),
    }),
  },
  spShot: laser({ start: 30, total: 96, dmg: 24, ammo: { max: 1, reload: 930 }, speed: 16, radius: 2.5, life: 52, down: 0.36, from: [2.6, 13, 9], bend: 0.42, use: { for: "punish", at: [60, 248], weight: 2.6 } }),
  spMelee: wave({
    start: 13, total: 40, dmg: 32, ammo: { max: 1, reload: 660 }, speed: 3.2, hit: "stun", grow: 0.22, use: { for: "ward", at: [0, 46], weight: 2 }, slip: 0.95, face: "snap",
    side: drone({ start: 3, total: 30, ammo: { max: 1, reload: 900 }, speed: 0, home: 0, radius: 3.4, life: 180, from: [0, 9.5, 0], look: "lens", hp: 90, lure: true, use: { for: "ward", at: [50, 300], weight: 1.4 }, glide: { from: 4, to: 24, speed: 2.9, toward: "lever", lift: 0.2 }, without: ["every"] }),
    back: wave({ start: 13, total: 40, dmg: 32, speed: 2.6, life: 15, hit: "stun", grow: 0.2, cost: 700, use: { for: "flee", at: [0, 40], weight: 0.97 }, slip: 0.96, glide: { from: 3, to: 24, speed: 2.7, toward: "lever", lift: 0.5 } }),
  }),
  chargeShot: lance({ start: 15, total: 52, dmg: 114, home: 0.18, radius: 1.4, corr: 0.4, down: 4, hit: "knock", from: [2.6, 13, 10], use: { for: "punish", at: [70, 225], weight: 2 } }),
  super: laser({ start: 40, total: 126, dmg: 27, speed: 20, home: 0.16, radius: 4.8, life: 60, corr: 0.04, down: 0.29, from: [0, 15, 9], bend: 0.3, slip: 0.85, armor: { from: 1, to: 40 }, noDash: true }),
  routes: [
    ["spMelee.back", "start", ["step"]],
    ["spShot", "never", ["sub", "spMelee"]],
    ["spMelee", "never", ["main"]],
  ],
  branches: {
    shot: { press: "main", to: beam({ start: 10, total: 43, dmg: 116, speed: 7.8, from: [2.6, 13, 8] }) },
  },
});

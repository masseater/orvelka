import { call, fog, lob, pulse, rules, wave } from "#/tuning/language/index.ts";

export default rules({
  cost: 2000, kind: "allround", hp: 660, gun: [2, 16, 6], charge: { shot: 100, melee: 110 },
  legs: {
    dash: 2.15, cruise: 1.86, fade: 30, veer: 1.4, halt: 0, stride: 1.3, snap: 0.8,
    light: 0.5, float: 0.45, ride: 1, steer: 0.5, low: 0.75, walk: 0.38, turn: 3.6,
  },
  cpu: { range: [80, 142], melee: 0.35, high: 0.22, hop: 0.3 },
  modes: { base: { speed: 1, dashes: 6 } },
  main: {
    base: wave({ start: 17, total: 38, dmg: 85, ammo: { max: 4, reload: 200 }, speed: 5.8, home: 0.42, radius: 1.2, grow: 0.09, life: 40, corr: 0.3, down: 1.8, from: [2.6, 12, 7], use: { for: "poke", at: [20, 200], weight: 5 }, without: ["pierce"] }),
  },
  sub: {
    base: fog({
      start: 12, total: 32, ammo: { max: 1, reload: 960 }, radius: 13, life: 360, cling: "owner", use: { for: "setup", at: [50, 228], weight: 0.99 },
      fore: lob({ start: 16, total: 42, dmg: 24, radius: 2, blast: 9, down: 0.4, hit: "stagger", from: [0, 15, 4], leave: { shot: "fog", radius: 16, life: 270, cling: "foe" }, use: { for: "poke", at: [50, 190], weight: 1.8 }, face: "follow" }),
      back: fog({ start: 12, total: 32, radius: 13, life: 360, cling: "ally", use: { for: "cover", at: [0, 400], weight: 2 } }),
    }),
  },
  spShot: wave({
    start: 24, total: 60, dmg: 72, ammo: { max: 1, reload: 640 }, speed: 4.6, home: 0.24, radius: 3, life: 30, corr: 0.2, down: 1, hit: "stun", grow: 0.16, slow: 330, use: { for: "poke", at: [20, 136], weight: 4.4 }, slip: "skid",
    side: call({ start: 9, total: 36, ammo: { max: 1, reload: 480 }, use: { for: "enter", at: [20, 136], weight: 4.5 }, assist: { unit: "fender", style: "rush", draw: "fender.main", act: "fender.spMelee.fore", from: [0, 0, 11], hp: 180, stay: 130, fire: [{ shot: "buoy", dmg: 42, at: 14, down: 1.2, corr: 0.12, from: [-3.5, 10, 6] }], speed: 3, approach: 11, shield: true, bend: 1.5, blow: { start: 1, active: 8, total: 30, reach: 13, corr: 0.25, down: 2, hit: "knock", launch: [2.6, 0.7], dmg: 92, arc: 70 } } }),
  }),
  spMelee: pulse({ start: 34, total: 66, dmg: 80, ammo: { max: 1, reload: 840 }, from: [0, 9.5, 0], armor: { from: 1, to: 34 }, use: { for: "ward", at: [0, 40], weight: 4.9 }, face: "keep" }),
  chargeShot: wave({ start: 15, total: 62, dmg: 40, n: 3, gap: 11, speed: 6.6, home: 0.34, radius: 1.8, life: 42, corr: 0.18, down: 1.7, rehome: true, use: { for: "punish", at: [40, 200], weight: 8 }, without: ["pierce"] }),
  super: wave({ start: 34, total: 124, dmg: 52, n: 10, gap: 7, speed: 6, home: 0.4, radius: 3.4, life: 46, corr: 0.07, grow: 0.12, armor: { from: 1, to: 60 }, noDash: true }),
  routes: [
    ["melee", "hit", ["spShot"]],
    ["spShot.side", "fire", ["main"]],
    ["chargeShot", "last", ["sub", "spMelee"]],
    ["spMelee", "never", ["main"]],
  ],
  branches: {
    shot: { press: "main", to: wave({ start: 12, total: 45, dmg: 110, speed: 5.2, life: 8, from: [2.6, 12, 7], grow: 0.3, without: ["pierce"] }) },
  },
});

import { beam, bolt, call, drone, ram, rules, shift } from "../vocabulary.ts";

export default rules({
  cost: 1500, kind: "duelist", hp: 470, lock: 190, gun: [2.4, 19, 2], charge: { shot: 100, melee: 110 },
  legs: {
    dash: 4.2, cruise: 1.88, fade: 7, veer: 5.6, halt: 0.25, stride: 0.9, snap: 1.35,
    light: 0.76, float: 0.12, ride: 1.2, steer: 2.2, low: 0.6, walk: 0.56, turn: 7.2,
  },
  cpu: { range: [90, 148], melee: 0.34, high: 0.36, hop: 0.55 },
  modes: { base: { speed: 1, dashes: 7 } },
  main: {
    base: beam({ start: 15, total: 34, dmg: 56, ammo: { max: 6, reload: 170 }, speed: 6.8, down: 1.8, from: [2.4, 12, 10], use: { for: "poke", at: [24, 166], weight: 7.3 }, arc: 115 }),
  },
  sub: {
    base: bolt({
      start: 14, total: 44, dmg: 46, n: 3, gap: 7, ammo: { max: 2, reload: 460 }, speed: 3.6, home: 0, radius: 1.6, life: 60, corr: 0.18, down: 1.4, over: 105, blast: 7, step: { over: 3 }, each: { from: [[0, 0, 0], [5, 0, 7], [-5, 0, -7]] }, use: { for: "poke", at: [20, 166], weight: 1.2 },
      side: call({ start: 9, total: 34, use: { for: "poke", at: [30, 130], weight: 3.3 }, slip: 0.97, assist: { unit: "fid", style: "rush", draw: "fid.main", act: "fid.f", from: [9, 1, 4], hp: 50, stay: 100, fire: [{ shot: "needle", dmg: 18, n: 3, gap: 5, at: 10, corr: 0.07, down: 0.5, from: [-3, 13, 6] }], speed: 4.6, approach: 16, bend: 2.8, blow: { start: 8, active: 5, reach: 18, down: 1.8, hit: "knock", launch: [0.7, 1.5], dmg: 56, arc: 40 } } }),
      back: call({ start: 8, total: 30, use: { for: "ward", at: [50, 200], weight: 1.6 }, slip: 0.97, assist: { unit: "limpet", style: "guard", act: "limpet.spMelee", from: [0, 0, 11], hp: 190, stay: 200, speed: 2.4, shield: true } }),
    }),
  },
  spShot: drone({
    start: 14, total: 40, n: 3, gap: 4, ammo: { max: 1, reload: 660 }, speed: 2.8, radius: 1.8, life: 480, look: "flare", seek: 40, every: 14, relay: ["sub", "sub.side", "sub.back", "again", "chargeShot"], child: { shot: "flare", dmg: 31, speed: 3.8, home: 1.6 }, use: { for: "setup", at: [40, 220], weight: 2.4 }, slip: 0.96,
    back: shift({ start: 16, total: 40, ammo: { max: 1, reload: 900 }, use: { for: "aid", at: [0, 400], weight: 1 }, slip: 0.96, aid: { boost: 0.4, ammo: 2 } }),
  }),
  spMelee: ram({
    start: 18, total: 62, ammo: { max: 1, reload: 540 }, weapon: "special", cost: 700, use: { for: "enter", at: [24, 130], weight: 2.4 }, slip: 0.94, armor: { from: 4, to: 48 }, glide: { from: 12, to: 48, speed: 3.4, toward: "enemy", lift: 0, bend: 2.6 }, blow: { active: 30, reach: 14, corr: 0.25, down: 2, hit: "knock", launch: [1.6, 1.1], dmg: 76, arc: 60 },
    fire: [{ shot: "mine", dmg: 28, n: 5, gap: 7, at: 12, look: "lob", hit: "stagger", corr: 0.1, down: 0.5, place: "toward", from: [0, 2, 28], speed: 0, radius: 0, life: 3, blast: 9 }],
  }),
  chargeShot: bolt({ start: 16, total: 48, dmg: 42, n: 5, speed: 4.2, home: 0, radius: 1.6, life: 60, corr: 0.2, down: 1.3, hit: "stagger", row: 11, from: [0, 0, 0], blast: 7, each: { over: [110, 105, 100, 105, 110] }, use: { for: "punish", at: [30, 166], weight: 2 }, slip: 0.95 }),
  super: bolt({ start: 22, total: 108, dmg: 52, n: 16, gap: 5, speed: 5, home: 0, radius: 2, life: 60, corr: 0.08, down: 0.7, over: 100, blast: 9, each: { from: [[0, 0, 0], [6.8, 0, 3.4], [-3.4, 0, 6.8], [0, 0, 0], [-10.2, 0, -10.2], [10.2, 0, 6.8], [3.4, 0, -6.8]] }, last: { from: [0, 0, 0] }, armor: { from: 1, to: 40 }, noDash: true }),
  routes: [
    ["spShot", "fire", ["main"]],
    ["spMelee", "start", ["step"]],
    ["chargeShot", "fire", ["main"]],
  ],
  branches: {
    shot: { press: "main", to: bolt({ start: 9, total: 46, dmg: 38, n: 3, gap: 4, speed: 4.4, radius: 2.4, life: 24, corr: 0.1, down: 0.5, hit: "stagger", over: 58, from: [0, 0, 0], blast: 7, last: { down: 5, hit: "hard" } }) },
    again: { from: ["sub.side"], press: "sub", when: "fire", to: call({ start: 7, total: 32, join: true, use: { for: "poke", at: [30, 130], weight: 2.9 }, slip: 0.97, feed: "sub", assist: { unit: "fid", style: "rush", draw: "fid.main", act: "fid.f", from: [-9, 1, 4], hp: 50, stay: 100, fire: [{ shot: "needle", dmg: 18, n: 3, gap: 5, at: 10, corr: 0.07, down: 0.5, from: [-3, 13, 6] }], speed: 4.6, approach: 16, bend: 2.8, blow: { start: 8, active: 5, reach: 18, down: 1.8, hit: "knock", launch: [0.7, 1.5], dmg: 56, arc: 40 } } }) },
  },
});

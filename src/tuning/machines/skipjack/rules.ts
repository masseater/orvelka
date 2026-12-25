import { beam, lamp, laser, pool, rules, skim, slide } from "../vocabulary.ts";

export default rules({
  cost: 2500, kind: "allround", hp: 600, lock: 176, gun: [3, 6, 6], charge: { shot: 85, melee: 100 },
  legs: {
    dash: 4, cruise: 1.5, fade: 46, veer: 2.4, halt: 0, stride: 0.92, snap: 1.1,
    light: 0.78, float: 0.34, ride: 3.4, steer: 1.2, low: 0.4, walk: 0.48, turn: 5.6,
  },
  cpu: { range: [48, 104], melee: 0.4, high: 0.28, hop: 0.72, fly: 0.67 },
  modes: { base: { speed: 1, dashes: 7 } },
  skip: { times: 3, lift: 0.95, keep: 0.93, push: 1.35 },
  main: {
    base: beam({ start: 14, total: 31, dmg: 78, ammo: { max: 6, reload: 165 }, from: [-2.6, 11.5, 6.4], use: { for: "poke", at: [16, 176], weight: 7.2 }, arc: 120 }),
  },
  sub: {
    base: skim({ start: 11, total: 38, dmg: 52, n: 3, gap: 6, ammo: { max: 2, reload: 420 }, from: [1.2, 5.6, 6], cost: 500, glide: { from: 3, to: 30, speed: 3, toward: "lever", lift: 0 }, use: { for: "poke", at: [26, 168], weight: 2.8 } }),
  },
  spShot: skim({
    start: 20, total: 50, dmg: 96, ammo: { max: 1, reload: 600 }, speed: 4.1, radius: 5.4, corr: 0.35, down: 3, hit: "knock", home: 40, hops: 14, hop: 0.36, renew: true, life: 150, from: [0, 7, 8], use: { for: "punish", at: [26, 176], weight: 2.6 }, slip: 0.94,
    side: laser({ start: 14, total: 68, dmg: 18, life: 43, home: 1.2, latch: 6, from: [-2.6, 11.5, 6.4], ammo: { max: 1, reload: 660 }, cost: 900, glide: { from: 4, to: 54, speed: 2.4, toward: "lever", lift: 0 }, use: { for: "poke", at: [30, 176], weight: 3 } }),
    back: pool({ start: 8, total: 26, ammo: { max: 1, reload: 840 }, radius: 14, life: 330, cling: "owner", use: { for: "setup", at: [16, 132], weight: 2 }, face: "keep" }),
  }),
  spMelee: slide({ start: 4, total: 24, ammo: { max: 1, reload: 1, mode: "land" }, use: { for: "flee", at: [0, 108], weight: 3 }, slip: 0.98, glide: { from: 2, to: 22, speed: 3.6, toward: "lever", lift: 0.5 }, without: ["cost"] }),
  chargeShot: lamp({ start: 12, total: 30, dmg: 108, from: [-1.8, 13, 6.4], use: { for: "setup", at: [14, 156], weight: 2 }, without: ["slip"] }),
  super: skim({ start: 26, total: 100, dmg: 32, n: 8, gap: 5, ways: 3, speed: 5.2, soar: 3, corr: 0.05, fan: 15, row: -3, from: [0, 6, 6], each: { yaw: [-6, 0, 6, -3, 3] }, slip: 0.88, armor: { from: 1, to: 26 }, noDash: true, fire: [{ shot: "skim", dmg: 128, at: 72, speed: 5.6, soar: 3, radius: 4.4, life: 150, corr: 0.1, hit: "hard", from: [0, 7, 8], hops: 7 }] }),
  morph: {
    speed: 2.6, burst: 3.9, climb: 0.8, dive: 1.2, cost: 700, drain: 17, slide: 20, turn: 3.2,
    main: beam({ start: 9, total: 26, dmg: 75, from: [-2.6, 4.7, 2], nose: 45, use: { for: "poke", at: [26, 180], weight: 8.1 }, feed: "main" }),
    sub: skim({ start: 8, total: 24, dmg: 52, twin: true, from: [1.4, 3, 6], nose: 30, use: { for: "punish", at: [30, 168], weight: 2 }, feed: "sub" }),
    spShot: pool({ start: 8, total: 22, radius: 14, life: 330, cling: "owner", use: { for: "setup", at: [0, 60], weight: 2 }, feed: "spShot.back" }),
  },
  routes: [
    ["main", "fire", ["melee"]],
    ["sub", "fire", ["melee"]],
    ["spShot", "fire", ["main", "morph"]],
    ["spMelee", "start", ["main", "sub", "melee"]],
    ["spMelee", 8, ["spShot", "morph"]],
    ["chargeShot", "fire", ["spShot", "melee"]],
    ["b", "fire", ["main", "spMelee"]],
    ["melee", "never", ["b"]],
    ["sub", "never", ["spShot"]],
    ["spShot", "never", ["sub"]],
  ],
  branches: {
    shot: { press: "main", to: beam({ start: 9, total: 42, dmg: 110, from: [-2.6, 11.5, 6.4] }) },
  },
});

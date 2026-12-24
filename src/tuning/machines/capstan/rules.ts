import { hook, lance, lob, ram, rules, shift } from "../vocabulary.ts";

export default rules({
  cost: 3000, kind: "gunner", hp: 790, gun: [3.6, 12, 12], charge: { shot: 105, melee: 110 },
  legs: {
    dash: 2.2, cruise: 2.7, fade: 36, veer: 1.2, halt: 0.02, stride: 1, snap: 0.9,
    light: 0.38, float: 0.3, ride: 0.8, steer: 0.5, low: 0.65, walk: 0.42, turn: 3.4,
  },
  cpu: { range: [108, 184], melee: 0.2, high: 0.32, hop: 0.46, fly: 0.58 },
  modes: {
    base: { speed: 0.98, dashes: 8 },
    one: { speed: 0.98, dashes: 8 },
    two: { speed: 0.98, dashes: 8 },
    three: { speed: 0.98, dashes: 8 },
    reverse: { speed: 1.1, dashes: 9, legs: { dash: 3.4, cruise: 2.45, fade: 20, veer: 1.7, turn: 4.6 } },
  },
  main: {
    base: lance({ start: 15, total: 38, dmg: 90, ammo: { max: 4, reload: 240, regain: { sub: 1 } }, speed: 8.4, use: { for: "poke", at: [24, 225], weight: 2.4 }, kick: 0.12, arc: 85 }),
    one: lance({ start: 16, total: 40, dmg: 114, radius: 1.5, down: 2.5, use: { for: "poke", at: [24, 225], weight: 5 }, kick: 0.3, mode: { set: "base" }, arc: 85 }),
    two: lance({ start: 17, total: 43, dmg: 138, speed: 9.6, home: 0.38, radius: 1.8, corr: 0.35, down: 3, hit: "knock", use: { for: "poke", at: [24, 225], weight: 5 }, kick: 0.5, mode: { set: "base" }, arc: 85 }),
    three: lance({ start: 18, total: 47, dmg: 166, speed: 10.2, home: 0.36, radius: 2.2, corr: 0.4, down: 4, hit: "knock", use: { for: "poke", at: [24, 225], weight: 5 }, kick: 0.8, mode: { set: "base" }, arc: 85 }),
    reverse: lance({ start: 12, total: 29, dmg: 90, speed: 8.8, home: 0.46, use: { for: "poke", at: [24, 225], weight: 2.9 }, arc: 110 }),
  },
  sub: {
    base: ram({ start: 15, total: 36, weapon: "special", cost: 600, mode: { wind: "three" }, use: { for: "power", at: [44, 400], weight: 1.4 }, slip: 0.95, face: "keep", blow: { start: 8, active: 8, total: 36, reach: 16, down: 2, hit: "knock", launch: [2, 0.8], dmg: 66 },
      back: ram({ start: 10, total: 44, weapon: "special", cost: 500, use: { for: "ward", at: [0, 21], weight: 3 }, slip: 0.94, face: "follow", barrier: { from: 2, to: 24, around: true }, blow: { active: 14, total: 44, reach: 19, down: 2, hit: "hard", launch: [1.4, 1.5], dmg: 72 } }),
    }),
  },
  spShot: hook({
    start: 13, total: 40, dmg: 48, ammo: { max: 1, reload: 480 }, speed: 6, home: 0.9, radius: 1.4, down: 0.8, from: [-3, 12, 5], slow: 300, use: { for: "poke", at: [20, 170], weight: 3.9 },
    side: lob({ start: 14, total: 40, dmg: 44, ammo: { max: 2, reload: 540, mode: "each" }, look: "hook", speed: 4.8, home: 0.3, radius: 2.2, life: 110, corr: 0.15, down: 1, hit: "stagger", blast: 8, from: [-3, 13, 5], leave: { shot: "drone", look: "hook", radius: 2.4, hp: 70, life: 900, speed: 0, home: 0, relay: ["sub", "sub.back", "fly.sub"], child: { shot: "hook", dmg: 60, speed: 6.4, home: 1.5, radius: 1.8, life: 70, corr: 0.2, down: 1.2, hit: "pull" } }, use: { for: "setup", at: [30, 230], weight: 2.4 }, slip: 0.95 }),
  }),
  spMelee: shift({ start: 7, total: 22, cost: 500, mode: { release: "reverse", frames: 210 }, use: { for: "power", at: [0, 206], weight: 2 } }),
  chargeShot: lance({ start: 16, total: 54, dmg: 122, speed: 10.4, home: 0.16, radius: 1.4, corr: 0.35, down: 3, hit: "knock", pierce: true, use: { for: "punish", at: [50, 242], weight: 9.6 } }),
  super: lance({ start: 30, total: 132, dmg: 70, n: 8, gap: 9, home: 0.5, corr: 0.08, down: 0.6, last: { corr: 0.1, down: 5, hit: "hard", speed: 9.4, radius: 2.2, dmg: 140, home: 0.4 }, slip: 0.88, armor: { from: 1, to: 30 }, noDash: true }),
  morph: {
    speed: 2.95, burst: 4.2, climb: 0.8, dive: 1.2, cost: 680, drain: 17, slide: 20, turn: 1.8,
    main: lance({ start: 11, total: 34, dmg: 96, speed: 8.8, from: [0, 2.6, 12.3], nose: 12, use: { for: "poke", at: [40, 230], weight: 4 }, kick: 0.2, feed: "main" }),
    sub: shift({ start: 14, total: 30, cost: 300, mode: { wind: "three" }, use: { for: "power", at: [60, 400], weight: 2 }, pace: 0.88 }),
  },
  routes: [
    ["sub", "fire", ["sub", "morph"]],
    ["spShot", "fire", ["main"]],
    ["spMelee", "fire", ["melee", "morph"]],
    ["chargeShot", "fire", ["main"]],
    ["melee", "hit", ["spMelee"]],
  ],
  branches: {
    shot: { press: "main", to: lance({ start: 12, total: 46, dmg: 124, speed: 8.8, from: [3, 11, 9], kick: 3 }) },
  },
});

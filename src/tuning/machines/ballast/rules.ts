import { lob, ram, rules, shift, tracer } from "../vocabulary.ts";

export default rules({
  cost: 1500, kind: "allround", hp: 540, lock: 180, gun: [2.6, 11, 9.6], charge: { shot: 110, melee: 110 },
  legs: {
    dash: 2.1, cruise: 1.96, fade: 22, veer: 1.2, halt: 0.03, stride: 0.72, snap: 0.85,
    light: 0.08, float: 0, ride: 0.8, steer: 0.5, low: 0.7, walk: 0.4, turn: 3.6,
  },
  cpu: { range: [68, 136], melee: 0.26, high: 0.24, hop: 0.4, fly: 0.3 },
  modes: {
    base: { speed: 0.97, dashes: 6 },
    aft: { speed: 0.99, dashes: 6, legs: { dash: 3, cruise: 1.9, fade: 15, veer: 2.4, halt: 0.25, stride: 1, snap: 0.9, light: 0.22, float: 0.6, ride: 0.9, steer: 1, turn: 4.4 } },
    light: { speed: 1.13, dashes: 8, legs: { dash: 3.7, cruise: 1.95, fade: 8, veer: 4.2, halt: 0, stride: 1.02, snap: 1.2, light: 0.95, float: 0.62, ride: 0.7, steer: 1.9, turn: 6.6 } },
  },
  main: {
    base: tracer({ start: 9, total: 27, dmg: 14, ammo: { max: 60, reload: 330, mode: "all", regain: { spShot: 60 } }, use: { for: "poke", at: [16, 178], weight: 5 }, loop: { from: 9, to: 14, least: 3, swap: true }, arc: 115 }),
    aft: tracer({ start: 9, total: 26, dmg: 14, speed: 6.8, home: 0.55, life: 34, use: { for: "poke", at: [16, 208], weight: 5 }, loop: { from: 9, to: 13, least: 3, swap: true }, arc: 100 }),
    light: tracer({ start: 8, total: 24, dmg: 11, life: 24, down: 0.34, flinch: 0.25, use: { for: "poke", at: [16, 154], weight: 3.5 }, face: "keep", kick: 0.07, loop: { from: 8, to: 12, least: 3, swap: true } }),
  },
  sub: {
    base: tracer({ start: 12, total: 48, dmg: 16, n: 7, gap: 3, ammo: { max: 2, reload: 360 }, home: 0.3, life: 26, corr: 0.06, down: 0.5, twin: true, yaw: -30, flinch: 0.5, step: { yaw: 5 }, use: { for: "poke", at: [24, 154], weight: 3.8 }, slip: 0.94 }),
  },
  spShot: shift({
    start: 7, total: 20, use: { for: "power", at: [0, 400], weight: 0.34 }, mode: { toggle: true },
    back: lob({ start: 13, total: 40, dmg: 40, n: 4, ammo: { max: 1, reload: 720 }, speed: 4.8, home: 0.4, radius: 2, life: 110, down: 1.1, hit: "stagger", blast: 8, fan: 7, row: -1.4, from: [0, 9, 3], leave: { shot: "drone", look: "lob", radius: 2.4, hp: 60, life: 720, speed: 0, home: 0, relay: ["spShot", "spMelee"], child: { shot: "lob", kind: "shot", dmg: 48, speed: 5.2, home: 1.1, radius: 2.2, life: 100, corr: 0.12, down: 1.4 } }, each: { at: [13, 16] }, use: { for: "poke", at: [20, 110], weight: 2 }, slip: 0.95, mode: { set: "light", frames: 720 } }),
  }),
  spMelee: ram({ start: 20, total: 60, ammo: { max: 1, reload: 420 }, weapon: "special", cost: 600, use: { for: "enter", at: [20, 110], weight: 2.4 }, slip: 0.94, armor: { from: 3, to: 48 }, glide: { from: 14, to: 48, speed: 3.2, toward: "enemy", lift: 0, bend: 2 }, blow: { active: 28, reach: 13.5, corr: 0.3, down: 3, hit: "knock", launch: [2.2, 1], dmg: 92, arc: 70 } }),
  chargeShot: lob({ start: 12, total: 44, dmg: 90, speed: 5.8, home: 0.34, radius: 2.2, life: 44, corr: 0.35, down: 3, from: [3, 14, 6], kind: "shot", blast: 8, use: { for: "punish", at: [14, 166], weight: 3.4 } }),
  super: lob({ start: 26, total: 92, dmg: 78, n: 4, gap: 9, speed: 5.4, radius: 4, life: 60, corr: 0.12, hit: "stagger", over: 112, kind: "shot", blast: 13, each: { from: [[0, 0, 0], [7, 0, 4], [-7, 0, 4], [0, 0, 0]] }, last: { down: 5, hit: "hard", dmg: 120 }, use: { for: "punish", at: [16, 180], weight: 1.5 }, armor: { from: 1, to: 40 }, noDash: true }),
  morph: {
    speed: 2.14, burst: 3.2, climb: 0.72, dive: 1, cost: 650, drain: 17, slide: 18, turn: 2.4,
    main: tracer({ start: 6, total: 20, dmg: 11, home: 0.42, twin: true, from: [2.7, 5.6, 5], nose: 45, use: { for: "poke", at: [30, 166], weight: 5 }, loop: { from: 6, to: 11, least: 2 }, feed: "main" }),
  },
  routes: [
    ["sub", "fire", ["morph"]],
    ["spShot", "fire", ["main"]],
    ["spMelee", "fire", ["morph"]],
    ["chargeShot", "fire", ["main", "spShot"]],
    ["chargeShot", "never", ["spMelee"]],
  ],
  branches: {
    shot: { press: "main", to: lob({ start: 11, total: 44, dmg: 102, speed: 4.8, from: [0, 11, 6], kind: "shot", blast: 7 }) },
  },
});

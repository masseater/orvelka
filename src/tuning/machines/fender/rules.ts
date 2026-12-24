import { boomerang, buoy, drone, fin, guard, pounce, ram, rules } from "../vocabulary.ts";

export default rules({
  cost: 2000, kind: "duelist", hp: 630, gun: [-4, 11, 4], charge: { shot: 90, melee: 100 },
  legs: {
    dash: 4.1, cruise: 1.9, fade: 9, veer: 3.2, halt: 0.15, stride: 0.78, snap: 1.4,
    light: 0.96, float: 0.35, ride: 1.2, steer: 1, low: 0.85, walk: 0.48, turn: 6,
  },
  cpu: { range: [40, 86], melee: 0.72, high: 0.18, hop: 0.35 },
  modes: { base: { speed: 1, dashes: 7 } },
  main: {
    base: buoy({ start: 15, total: 36, dmg: 74, ammo: { max: 4, reload: 190, regain: { block: 2 } }, speed: 4, corr: 0.3, from: [-3.5, 10, 6], use: { for: "poke", at: [18, 150], weight: 5 } }),
  },
  sub: {
    base: fin({ start: 13, total: 42, dmg: 52, ammo: { max: 1, reload: 340 }, speed: 4.1, home: 2.6, radius: 2.4, life: 100, corr: 0.2, down: 1.3, twin: true, from: [4, 10, 3], look: "buoy", yaw: -48, use: { for: "poke", at: [24, 132], weight: 12 }, slip: 0.96 }),
  },
  spShot: boomerang({ start: 19, total: 48, dmg: 80, ammo: { max: 1, reload: 540 }, speed: 3, home: 0.8, radius: 6.4, life: 92, down: 2.4, hit: "knock", from: [0, 11, 8], look: "buoy", use: { for: "poke", at: [24, 122], weight: 2 }, slip: 0.94 }),
  spMelee: guard({
    start: 3, total: 44, ammo: { max: 2, reload: 300, mode: "each" }, cost: 500, use: { for: "ward", at: [0, 166], weight: 2.5 }, slip: 0.92, face: "snap", counter: { from: 3, to: 34 }, barrier: { from: 3, to: 34 },
    fore: ram({ start: 12, total: 58, ammo: { max: 1, reload: 360 }, use: { for: "enter", at: [20, 100], weight: 4 }, slip: 0.92, armor: { from: 4, to: 40 }, glide: { from: 8, to: 40, speed: 3.3, toward: "enemy", lift: 0, bend: 2.2 }, blow: { active: 28, reach: 13, corr: 0.3, down: 3, hit: "hard", launch: [2.4, 1.3], dmg: 100, arc: 60 } }),
    back: guard({ start: 6, total: 64, cost: 700, use: { for: "cover", at: [0, 400], weight: 2 }, slip: 0.9, barrier: { from: 6, to: 54, around: true, dome: 17 }, glide: { from: 2, to: 34, speed: 4.2, toward: "ally", lift: 0.05 } }),
  }),
  chargeShot: drone({ start: 15, total: 42, n: 3, look: "buoy", speed: 0, home: 0, radius: 3, life: 480, row: 16, place: "toward", from: [0, 9, 34], relay: ["main"], child: { shot: "buoy", dmg: 58, speed: 4.8, home: 1.3, corr: 0.14 }, use: { for: "setup", at: [20, 150], weight: 2.4 } }),
  super: buoy({ start: 30, total: 104, dmg: 48, n: 12, gap: 5, home: 2.2, radius: 2.8, down: 0.6, swap: true, from: [4, 11, 4], each: { yaw: [-10, 6, 3, -6, 0, 10, -3] }, armor: { from: 1, to: 60 }, noDash: true }),
  counterBack: ram({ start: 14, total: 44, slip: 0.9, armor: { from: 0, to: 20 }, glide: { from: 2, to: 14, speed: 1.6, toward: "enemy", lift: 0, bend: 12 }, blow: { active: 6, reach: 18, corr: 0.3, down: 3, hit: "hard", launch: [2.6, 1.3], dmg: 120, arc: 90 } }),
  counterShot: pounce({ up: 14, lift: 4.8, along: 3, speed: 3.6, sink: 5, bounce: 1.9, toward: "lever", barrier: { from: 0, to: 12, around: true }, blow: { reach: 18, down: 1.8, dmg: 84, arc: 180 }, without: ["cost", "use"] }),
  routes: [
    ["main", "fire", ["melee"]],
    ["sub", "fire", ["melee"]],
    ["spShot", "fire", ["main"]],
    ["spMelee", "start", ["step"]],
    ["spMelee.back", "fire", ["sub", "melee"]],
    ["spMelee", "never", ["main", "sub", "spShot"]],
    ["n", "hit", ["main"]],
    ["s", "hit", ["main"]],
  ],
});

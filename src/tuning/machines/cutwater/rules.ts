import { boomerang, call, flurry, guard, hook, ram, rules, shell, wall } from "../vocabulary.ts";

export default rules({
  cost: 2500, kind: "melee", hp: 680, lock: 134, gun: [-3, 12, 6], charge: { shot: 80, melee: 100 },
  legs: {
    dash: 4.5, cruise: 2, fade: 21, veer: 1.4, halt: 0.03, stride: 0.8, snap: 1.25,
    light: 0.5, float: 0.15, ride: 1.5, steer: 0.6, low: 0.6, walk: 0.46, turn: 4.6,
  },
  cpu: { range: [34, 72], melee: 0.95, high: 0.2, hop: 0.55 },
  modes: { base: { speed: 1, dashes: 7 } },
  main: {
    base: shell({ start: 15, total: 34, dmg: 72, ammo: { max: 5, reload: 150, regain: { block: 1 } }, radius: 1.3, life: 70, down: 1.7, hit: "stagger", use: { for: "poke", at: [18, 130], weight: 4 } }),
  },
  sub: {
    base: hook({ start: 13, total: 46, dmg: 29, ammo: { max: 1, reload: 260 }, life: 22, corr: 0.1, hit: "pull", weapon: "special", use: { for: "poke", at: [20, 80], weight: 4.4 } }),
  },
  spShot: wall({
    start: 18, total: 46, dmg: 76, ammo: { max: 1, reload: 600 }, look: "surf", radius: 13, tall: 15, run: 2.6, life: 78, without: ["until"], hp: 170, corr: 0.3, down: 2, hit: "knock", from: [0, 0, 8], use: { for: "enter", at: [20, 150], weight: 2.6 },
    side: call({ start: 8, total: 34, ammo: { max: 1, reload: 440 }, use: { for: "enter", at: [30, 130], weight: 2.6 }, assist: { unit: "harpoon", style: "rush", draw: "harpoon.main.a", act: "harpoon.f", from: [9, 0, 6], hp: 70, stay: 110, speed: 4, approach: 17, bend: 2.4, fire: [{ shot: "spear", dmg: 32, n: 2, gap: 9, at: 12, corr: 0.12, down: 0.8, from: [-3, 13, 6] }], blow: { start: 9, active: 5, total: 40, reach: 20, down: 1.7, hit: "stun", launch: [0.5, 0.1], dmg: 54, arc: 34 } } }),
    back: boomerang({ start: 17, total: 48, dmg: 54, ammo: { max: 1, reload: 540 }, from: [3, 13, 5], use: { for: "poke", at: [40, 130], weight: 1.1 } }),
  }),
  spMelee: guard({
    start: 8, total: 44, ammo: { max: 2, reload: 420, mode: "each" }, use: { for: "enter", at: [34, 105], weight: 1.9 }, face: "snap", barrier: { from: 6, to: 34, split: { shot: "surf", dmg: 44 } }, glide: { from: 4, to: 34, speed: 3.5, toward: "enemy", lift: 0, bend: 2.4 }, without: ["slip"],
    side: guard({ start: 6, total: 34, cost: 800, use: { for: "ward", at: [20, 90], weight: 4.7 }, face: "follow", barrier: { from: 4, to: 24, split: { shot: "surf", dmg: 44 } }, glide: { from: 3, to: 24, speed: 3.4, toward: "lever", lift: 0 }, without: ["slip"] }),
  }),
  chargeShot: shell({ start: 13, total: 46, dmg: 26, n: 5, home: 0.12, life: 26, corr: 0.12, down: 0.4, hit: "stagger", fan: 4.5, row: 0.675, from: [0, 12, 6], use: { for: "ward", at: [12, 60], weight: 0.4 }, slip: "drift", face: "snap" }),
  chargeMelee: ram({ start: 30, total: 66, green: "turn", use: { for: "punish", at: [20, 62], weight: 0.94 }, slip: "brake", armor: { from: 2, to: 34 }, glide: { from: 8, to: 32, speed: 2.7, toward: "enemy", lift: 0, bend: 2 }, blow: { active: 6, corr: 0.4, down: 5, hit: "hard", launch: [2.6, 0.7], dmg: 145, arc: 95 } }),
  super: flurry({
    brace: 12, stretch: 190, track: 170, early: 3, ramp: 8, speed: 5.2, bend: 4, armor: true, noDash: true,
    stages: [
      { way: "around", start: 12, via: [[-6, -20, 22, 1]], spot: [26, 8, 0], leave: 7, exit: [34, 14, 0], total: 56, dmg: 44, corr: 0.04, reach: 16.5, arc: 115, stop: 7, launch: [4.2, 0.6] },
      { way: "around", start: 12, via: [[-6, 8, 26, 2]], spot: [-28, 8, 0], leave: 7, exit: [-36, 14, 0], dmg: 44, corr: 0.04, reach: 16.5, arc: 115, stop: 7, launch: [4.2, 0.6] },
      { way: "around", start: 12, via: [[-6, -8, 26, 2]], spot: [28, 8, 0], leave: 7, exit: [36, 14, 0], dmg: 46, corr: 0.04, reach: 16.5, arc: 115, stop: 7, launch: [4.2, 0.6] },
      { way: "rise", start: 13, via: [[-6, 0, 24, 0]], spot: [0, 8, 1], leave: 9, exit: [0, 14, 4], dmg: 50, corr: 0.04, reach: 16.5, hit: "knock", launch: [3, 1.8], pin: 70, stop: 8 },
      { way: "around", start: 28, via: [[-17, 60, 26, 0], [-9, 150, 30, 0]], spot: [180, 9, 0], leave: 14, exit: [180, 11, 0], total: 66, dmg: 140, reach: 17.5, arc: 120, launch: [2.8, 0.9], stop: 16 },
    ],
  }),
  routes: [
    ["spShot.side", "fire", ["main"]],
    ["spMelee", "start", ["melee", "step"]],
    ["chargeMelee", "start", ["step"]],
    ["melee", "hit", ["sub"]],
    ["sub", "never", ["main", "spShot"]],
    ["spMelee", "never", ["spShot"]],
    ["chargeShot", "never", ["sub"]],
  ],
  branches: {
    shot: { from: ["n", "s", "reel"], press: "main", to: shell({ start: 9, total: 42, dmg: 106 }) },
  },
});

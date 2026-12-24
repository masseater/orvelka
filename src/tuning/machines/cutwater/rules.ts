import { boomerang, call, guard, hook, ram, rules, shell, wall } from "../vocabulary.ts";

export default rules({
  cost: 2500, kind: "melee", hp: 650, lock: 134, gun: [-3, 12, 6], charge: { shot: 80, melee: 100 },
  legs: {
    dash: 4.5, cruise: 2, fade: 21, veer: 1.4, halt: 0.03, stride: 0.8, snap: 1.25,
    light: 0.5, float: 0.15, ride: 1.5, steer: 0.6, low: 0.6, walk: 0.46, turn: 4.6,
  },
  cpu: { range: [34, 72], melee: 0.95, high: 0.2, hop: 0.55 },
  modes: { base: { speed: 1, dashes: 7 } },
  main: {
    base: shell({ start: 15, total: 34, dmg: 68, ammo: { max: 5, reload: 170, regain: { block: 1 } }, radius: 1.3, life: 70, down: 1.7, hit: "stagger", use: { for: "poke", at: [18, 130], weight: 4 } }),
  },
  sub: {
    base: hook({ start: 13, total: 46, dmg: 29, ammo: { max: 1, reload: 260 }, life: 22, corr: 0.1, hit: "pull", weapon: "special", use: { for: "poke", at: [20, 80], weight: 4.4 } }),
  },
  spShot: wall({
    start: 18, total: 46, dmg: 76, ammo: { max: 1, reload: 600 }, look: "surf", radius: 13, tall: 15, run: 2.6, life: 78, hp: 170, corr: 0.3, down: 2, hit: "knock", from: [0, 0, 8], use: { for: "enter", at: [20, 150], weight: 2.6 },
    side: call({ start: 8, total: 34, ammo: { max: 1, reload: 440 }, use: { for: "enter", at: [30, 130], weight: 2.6 }, assist: { unit: "harpoon", style: "rush", draw: "harpoon.main.a", act: "harpoon.f", from: [9, 0, 6], hp: 70, stay: 110, speed: 4, approach: 17, bend: 2.4, fire: [{ shot: "spear", dmg: 32, n: 2, gap: 9, at: 12, corr: 0.12, down: 0.8, from: [-3, 13, 6] }], blow: { start: 9, active: 5, total: 40, reach: 20, down: 1.7, hit: "stun", launch: [0.5, 0.1], dmg: 54, arc: 34 } } }),
    back: boomerang({ start: 17, total: 48, dmg: 54, ammo: { max: 1, reload: 540 }, from: [3, 13, 5], use: { for: "poke", at: [40, 130], weight: 1.1 } }),
  }),
  spMelee: guard({
    start: 8, total: 44, ammo: { max: 2, reload: 420, mode: "each" }, use: { for: "enter", at: [34, 105], weight: 1.9 }, face: "snap", barrier: { from: 6, to: 34, split: { shot: "surf", dmg: 44 } }, glide: { from: 4, to: 34, speed: 3.5, toward: "enemy", lift: 0, bend: 2.4 }, without: ["slip"],
    side: guard({ start: 6, total: 34, cost: 800, use: { for: "ward", at: [20, 90], weight: 4.7 }, face: "follow", barrier: { from: 4, to: 24, split: { shot: "surf", dmg: 44 } }, glide: { from: 3, to: 24, speed: 3.4, toward: "lever", lift: 0 }, without: ["slip"] }),
  }),
  chargeShot: shell({ start: 13, total: 46, dmg: 26, n: 5, home: 0.12, life: 26, corr: 0.12, down: 0.4, hit: "stagger", fan: 4.5, row: 0.675, from: [0, 12, 6], use: { for: "ward", at: [12, 60], weight: 0.4 }, slip: 0.94, face: "snap" }),
  chargeMelee: ram({ start: 30, total: 66, use: { for: "punish", at: [20, 62], weight: 0.94 }, slip: 0.9, armor: { from: 2, to: 34 }, glide: { from: 8, to: 32, speed: 2.7, toward: "enemy", lift: 0, bend: 2 }, blow: { active: 6, corr: 0.4, down: 5, hit: "hard", launch: [2.6, 0.7], dmg: 145, arc: 95 } }),
  super: ram({ start: 26, total: 110, armor: { from: 1, to: 60 }, noDash: true, glide: { from: 6, to: 60, speed: 3.9, toward: "enemy", lift: 0, bend: 4 }, blow: { active: 60, corr: 0.05, down: 0.35, hit: "stagger", launch: [0.6, 0.15], dmg: 28, hits: 12, every: 5, end: { dmg: 86, down: 5, hit: "hard", launch: [2.8, 0.9] }, arc: 120 } }),
  routes: [
    ["main", "fire", ["melee"]],
    ["spShot.side", "fire", ["main", "melee"]],
    ["spMelee", "start", ["melee", "step"]],
    ["chargeShot", "fire", ["melee"]],
    ["chargeMelee", "start", ["step"]],
    ["melee", "hit", ["sub", "spMelee"]],
    ["sub", "never", ["main", "spShot"]],
    ["spMelee", "never", ["spShot"]],
    ["chargeShot", "never", ["sub"]],
  ],
  branches: {
    shot: { from: ["n", "s", "reel"], press: "main", to: shell({ start: 9, total: 42, dmg: 106 }) },
  },
});

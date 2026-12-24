import { fin, flurry, needle, ram, rules, shift, slide, spear } from "../vocabulary.ts";

export default rules({
  cost: 3000, kind: "melee", hp: 750, lock: 152, gun: [-3, 13, 6], charge: { shot: 85, melee: 100 },
  legs: {
    dash: 4.3, cruise: 2.2, fade: 12, veer: 3, halt: 0, stride: 1.3, snap: 1.3,
    light: 0.84, float: 0.12, ride: 8, steer: 1.9, low: 0.5, walk: 0.52, turn: 6.4,
  },
  cpu: { range: [30, 66], melee: 0.95, high: 0.24, hop: 0.7 },
  modes: { base: { speed: 1, dashes: 8 } },
  main: {
    base: needle({ start: 13, total: 32, dmg: 64, ammo: { max: 5, reload: 160, regain: { melee: 1 } }, speed: 7, use: { for: "poke", at: [16, 125], weight: 3.6 }, arc: 125 }),
  },
  sub: {
    base: needle({ start: 14, total: 40, dmg: 30, ammo: { max: 1, reload: 400 }, home: 0.7, radius: 1.3, life: 48, corr: 0.15, down: 0.5, hit: "stun", use: { for: "poke", at: [18, 110], weight: 1.4 } }),
  },
  spShot: fin({
    start: 14, total: 42, dmg: 33, n: 5, ammo: { max: 1, reload: 560 }, speed: 4.6, home: 3.2, radius: 1.2, life: 80, corr: 0.1, down: 0.8, fan: 26, row: 1.4, from: [0, 15, 2], look: "needle", each: { pitch: [14, 20, 26, 20, 14] }, use: { for: "poke", at: [24, 120], weight: 8.8 }, slip: 0.96,
    leave: { shot: "drone", look: "needle", radius: 1.4, hp: 24, life: 480, speed: 0, home: 0, relay: ["spShot.back"], child: { shot: "needle", dmg: 22, home: 0.6, radius: 1.2, down: 0.7, corr: 0.08 } },
    back: shift({ start: 8, total: 24, ammo: { max: 1, reload: 150 }, use: { for: "setup", at: [0, 125], weight: 2.6 }, slip: 0.95 }),
  }),
  spMelee: slide({
    start: 4, total: 22, ammo: { max: 2, reload: 330, mode: "each" }, cost: 760, use: { for: "enter", at: [26, 110], weight: 1.6 }, slip: 0.9, glide: { from: 2, to: 15, speed: 4.1, toward: "lever", lift: 0 },
    back: slide({ start: 5, total: 30, use: { for: "flee", at: [0, 34], weight: 2 }, slip: 0.95, glide: { from: 2, to: 21, speed: 2.8, toward: "lever", lift: 1.5 } }),
  }),
  chargeShot: spear({ start: 13, total: 46, dmg: 72, home: 0.2, radius: 1.3, corr: 0.25, down: 1.6, hit: "stun", from: [2.6, 13, 9], pierce: true, use: { for: "punish", at: [40, 125], weight: 3.8 }, slip: 0.94 }),
  super: flurry({
    brace: 12, stretch: 200, track: 180, early: 3, ramp: 8, speed: 5.4, bend: 4.4, armor: true, noDash: true,
    stages: [
      { way: "through", start: 10, spot: [0, 8, 0], leave: 8, exit: [0, -32, 15], total: 54, dmg: 34, reach: 16.5, stop: 3, launch: [0.1, 1.3] },
      { way: "through", start: 9, via: [[-4, 36, -32, 17]], spot: [48, -8, 3], leave: 8, exit: [48, 32, -9], dmg: 34, reach: 16.5, stop: 3, launch: [0.1, 1.3] },
      { way: "through", start: 9, via: [[-4, 84, 32, -7]], spot: [96, 8, 0], leave: 8, exit: [96, -32, 17], dmg: 34, reach: 16.5, stop: 3, launch: [0.1, 1.3] },
      { way: "through", start: 9, via: [[-4, 132, -32, 19]], spot: [144, -8, 3], leave: 8, exit: [144, 32, -9], dmg: 34, reach: 16.5, stop: 3, launch: [0.1, 1.3] },
      { way: "through", start: 9, via: [[-4, 180, 32, -7]], spot: [192, 8, 0], leave: 9, exit: [192, -26, 26], dmg: 36, reach: 16.5, stop: 4, launch: [0.1, 1.5] },
      { way: "drop", start: 20, via: [[-10, 192, -14, 42]], spot: [192, -8, 5], exit: [192, -7.5, -40], by: 14, total: 60, dmg: 128, reach: 17.5, launch: [0.5, -1.7], stop: 14 },
    ],
  }),
  routes: [
    ["spMelee", "start", ["melee", "step"]],
    ["melee", "start", ["spMelee"]],
    ["melee", "hit", ["jump"]],
    ["sub", "never", ["main", "spShot"]],
    ["chargeShot", "never", ["sub"]],
  ],
  branches: {
    shot: { press: "main", to: needle({ start: 8, total: 41, dmg: 34, n: 3, gap: 3, speed: 7, corr: 0.08, down: 0.5, hit: "stagger", last: { down: 5, hit: "hard" } }) },
    drop: { from: ["spMelee.back"], press: "melee", when: "start", to: ram({ start: 18, total: 48, use: { for: "enter", at: [14, 60], weight: 1.6 }, slip: 0.96, ground: true, glide: { from: 2, to: 21, speed: 3.6, toward: "enemy", lift: 0.5, bend: 3 }, blow: { active: 7, reach: 16.5, down: 1.8, hit: "knock", launch: [0.8, 1], dmg: 82, arc: 85 } }) },
  },
});

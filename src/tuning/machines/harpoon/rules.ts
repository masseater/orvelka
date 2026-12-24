import { lob, missile, net, ram, rules, shift, slide, spear, wave } from "../vocabulary.ts";

export default rules({
  cost: 2500, kind: "allround", hp: 710, lock: 186, gun: [-3, 13, 6], charge: { shot: 85, melee: 105 },
  legs: {
    dash: 3.6, cruise: 1.85, fade: 18, veer: 1.5, halt: 0.1, stride: 0.85, snap: 1.1,
    light: 0.44, float: 0.2, ride: 1, steer: 0.7, low: 0.65, walk: 0.44, turn: 4.4,
  },
  cpu: { range: [74, 134], melee: 0.4, high: 0.26, hop: 0.5 },
  modes: {
    a: { speed: 1, dashes: 7 },
    b: { speed: 1.05, dashes: 8, reach: 0.78, legs: { dash: 4, fade: 9, veer: 2.6, halt: 0.04, stride: 1.15, snap: 1, light: 0.72, float: 0.75, ride: 2.4, steer: 2, turn: 6 } },
  },
  main: {
    a: spear({ start: 15, total: 34, dmg: 76, ammo: { max: 5, reload: 175 }, speed: 6, life: 80, use: { for: "poke", at: [20, 186], weight: 4.4 } }),
    b: spear({ start: 13, total: 34, dmg: 52, n: 2, gap: 6, ammo: { max: 4, reload: 190 }, speed: 6.4, home: 0.5, life: 80, corr: 0.18, down: 1.1, swap: true, from: [-2.6, 14, 6], use: { for: "poke", at: [20, 186], weight: 4.4 } }),
  },
  sub: {
    a: wave({ start: 14, total: 42, dmg: 67, ammo: { max: 1, reload: 330 }, speed: 5, home: 0.5, radius: 2.2, life: 38, corr: 0.25, down: 2, hit: "knock", from: [0, 12, 6], grow: 0.12, use: { for: "poke", at: [14, 180], weight: 1.8 }, slip: 0.95, face: "snap" }),
    b: slide({ start: 6, total: 34, ammo: { max: 1, reload: 300 }, weapon: "special", cost: 700, use: { for: "enter", at: [24, 154], weight: 3.4 }, face: "snap", green: "turn", glide: { from: 3, to: 27, speed: 4.2, toward: "enemy", lift: 0, bend: 3 }, without: ["slip"] }),
  },
  spShot: spear({
    start: 18, total: 46, dmg: 126, ammo: { max: 1, reload: 480 }, speed: 7.4, home: 0.4, radius: 2, down: 2.5, hit: "stun", from: [3, 14, 6], pierce: true, leave: { shot: "drone", look: "spear", radius: 2.4, hp: 70, life: 540, speed: 0, home: 0, relay: ["spMelee.b"], child: { shot: "spear", dmg: 64, home: 0.6, down: 1.4, corr: 0.2 } }, use: { for: "punish", at: [40, 158], weight: 2.6 }, slip: 0.95, mode: { set: "b", frames: 540 },
    back: lob({ start: 18, total: 46, dmg: 92, radius: 2, corr: 0.3, down: 2.5, from: [3, 15, 4], look: "spear", blast: 11, leave: { shot: "drone", look: "spear", radius: 2.4, hp: 70, life: 540, speed: 0, home: 0, relay: ["spMelee.b"], child: { shot: "spear", dmg: 64, home: 0.6, down: 1.4, corr: 0.2 } }, use: { for: "poke", at: [70, 200], weight: 1.4 }, slip: 0.95, mode: { set: "b", frames: 540 } }),
  }),
  spMelee: {
    a: net({ start: 15, total: 44, dmg: 34, ammo: { max: 1, reload: 480 }, from: [0, 12, 7], slow: 240, use: { for: "poke", at: [16, 110], weight: 3 }, slip: 0.95 }),
    b: shift({ start: 9, total: 26, ammo: { max: 1, reload: 180 }, use: { for: "setup", at: [0, 186], weight: 2.4 }, mode: { set: "a" } }),
  },
  chargeShot: missile({ start: 14, total: 52, dmg: 37, n: 5, gap: 4, speed: 3.7, home: 1.8, life: 190, phases: [{ for: 36 }, { for: 20, home: 20, speed: 0.6, seek: true }, { home: 1.4, speed: 5.8 }], pitch: 62, from: [0.6, 14.4, -1], step: { pitch: -4, from: [0, -0.2, -0.85] }, each: { yaw: [10, -18, 26, -34, 42] }, use: { for: "poke", at: [44, 200], weight: 8.8 } }),
  super: ram({ start: 44, total: 92, slip: 0.97, armor: { from: 1, to: 50 }, noDash: true, ground: true, mode: { set: "a" }, glide: { from: 4, to: 46, speed: 3.4, toward: "enemy", lift: 1.5, bend: 4 }, blow: { active: 8, reach: 20, corr: 0.5, down: 5, hit: "hard", launch: [1.4, -1], dmg: 235 } }),
  routes: [
    ["main", "fire", ["melee"]],
    ["sub", "fire", ["spMelee", "melee"], "a"],
    ["sub", "start", ["melee", "step"], "b"],
    ["sub", "fire", ["main"], "b"],
    ["spShot", "fire", ["main"]],
    ["chargeShot", "fire", ["melee"]],
    ["chargeShot", "last", ["main"]],
    ["sub", "never", ["spShot"]],
    ["chargeShot", "never", ["sub"]],
  ],
  branches: {
    shot: { press: "main", mode: "a", to: spear({ start: 9, total: 42, dmg: 118, speed: 7.4, from: [3, 13, 6], mode: { set: "b", frames: 540 }, feed: "spShot" }) },
  },
});

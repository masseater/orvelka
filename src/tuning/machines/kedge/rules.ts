import { call, drone, lance, mine, rules, shell, shift, slide, tracer } from "../vocabulary.ts";

export default rules({
  cost: 1500, kind: "artillery", hp: 520, gun: [0, 11, 6], charge: { shot: 100, melee: 110 },
  legs: {
    dash: 3.6, cruise: 1.75, fade: 8, veer: 3.6, halt: 0.95, stride: 0.75, snap: 1.15,
    light: 0.34, float: 0.05, ride: 0.7, steer: 1.2, low: 0.65, walk: 0.52, turn: 5.6,
  },
  cpu: { range: [110, 180], melee: 0.16, high: 0.3, hop: 0.4 },
  modes: {
    a: { speed: 1.03, dashes: 6 },
    b: { speed: 0.92, dashes: 6, legs: { dash: 3, cruise: 1.8, veer: 1.6, halt: 1, stride: 0.6, snap: 0.95, turn: 3.2 } },
  },
  main: {
    a: tracer({ start: 10, total: 26, dmg: 18, n: 4, gap: 4, ammo: { max: 50, reload: 330, mode: "all" }, speed: 6, home: 0.5, life: 60, corr: 0.06, from: [2.4, 11, 6], use: { for: "poke", at: [24, 235], weight: 5 }, arc: 115 }),
    b: lance({ start: 18, total: 44, dmg: 76, ammo: { max: 5, reload: 54, mode: "hand" }, speed: 10.5, home: 0.16, radius: 0.9, life: 60, corr: 0.35, down: 2.5, hit: "knock", from: [2.4, 11, 10], use: { for: "poke", at: [60, 294], weight: 5 }, move: "stop", slip: 0.92, face: "follow" }),
  },
  sub: {
    a: mine({ start: 10, total: 34, dmg: 55, n: 3, gap: 3, ammo: { max: 2, reload: 420 }, radius: 7, corr: 0.2, down: 1, hit: "stun", fan: -30, row: 6, from: [0, 11, 5], look: "mine", blast: 8, pitch: 8, use: { for: "setup", at: [20, 176], weight: 2 }, slip: 0.97, face: "keep" }),
    b: shell({ start: 12, total: 42, dmg: 44, n: 5, ammo: { max: 2, reload: 320, mode: "each" }, speed: 6, home: 0.1, life: 20, corr: 0.1, down: 1.3, fan: 5, use: { for: "ward", at: [0, 60], weight: 3 }, slip: 0.95, face: "snap" }),
  },
  spShot: slide({ start: 10, total: 46, ammo: { max: 1, reload: 1020 }, weapon: "special", cost: 600, use: { for: "aid", at: [0, 400], weight: 0.67 }, face: "keep", tow: true, glide: { from: 10, to: 40, speed: 3.6, toward: "ally", lift: 0.12 }, without: ["slip"] }),
  spMelee: shift({
    start: 6, total: 20, use: { for: "power", at: [0, 400], weight: 0.31 }, mode: { toggle: true },
    side: slide({ start: 8, total: 26, use: { for: "flee", at: [0, 400], weight: 0.7 }, slip: 0.95, mode: { toggle: true }, glide: { from: 2, to: 18, speed: 3, toward: "lever", lift: 0.1 } }),
  }),
  chargeShot: call({ start: 8, total: 30, ammo: { max: 1, reload: 480 }, use: { for: "setup", at: [60, 300], weight: 1.9 }, slip: 0.97, assist: { unit: "barge", style: "follow", act: "kedge.chargeShot", from: [11, 15, -2], hp: 1, stay: 480, shots: 4, speed: 3.4, with: ["main.a", "main.b"], shot: { shot: "beam", dmg: 43, speed: 6, home: 0.42, corr: 0.2, down: 1.2 }, twin: true } }),
  super: drone({ start: 24, total: 58, n: 6, speed: 0, home: 0, radius: 2.4, look: "drone", shots: 7, child: { shot: "beam", dmg: 33, down: 0.13, home: 0.5 }, each: { from: [[-27, 14, -3], [-18, 16, -3], [-9, 18, -3], [9, 18, -3], [18, 16, -3], [27, 14, -3]], delay: [10, 15, 20, 30, 35, 40] }, use: { for: "setup", at: [40, 300], weight: 1 }, armor: { from: 1, to: 26 }, noDash: true }),
  routes: [
    ["sub", "fire", ["main"], "a"],
    ["spShot", "fire", ["main"], "a"],
    ["spShot", "start", ["sub", "step"]],
    ["spMelee.side", "start", ["step"]],
    ["chargeShot", "fire", ["main"], "a"],
    ["spShot", "never", ["spMelee"]],
  ],
  branches: {
    volley: { press: "main", mode: "a", to: tracer({ start: 8, total: 56, dmg: 17, n: 8, gap: 3, speed: 6, corr: 0.03, down: 0.05, hit: "stagger", from: [2.4, 11, 6], last: { down: 5, hit: "hard" }, without: ["flinch"] }) },
    slug: { press: "main", mode: "b", to: lance({ start: 11, total: 44, dmg: 118, speed: 10.5, life: 6, from: [2.4, 11, 8] }) },
    second: { from: ["main"], press: "main", mode: "b", when: "fire", to: lance({ start: 13, total: 42, dmg: 76, speed: 10.5, home: 0.16, radius: 0.9, life: 60, corr: 0.35, down: 2.5, hit: "knock", from: [2.4, 11, 10], use: { for: "poke", at: [60, 294], weight: 4 }, slip: 0.92, feed: "main.b" }) },
  },
});

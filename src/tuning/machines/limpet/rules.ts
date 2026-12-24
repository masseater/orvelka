import { barnacle, drone, guard, lob, mine, rules, shell } from "../vocabulary.ts";

export default rules({
  cost: 1500, kind: "artillery", hp: 570, gun: [0, 15, -4], charge: { shot: 105, melee: 110 },
  legs: {
    dash: 3, cruise: 1.6, fade: 6, veer: 2.2, halt: 0.95, stride: 0.6, snap: 0.9,
    light: 0.04, float: 0.1, ride: 0.5, steer: 0.4, low: 0.8, walk: 0.34, turn: 4, crawler: true,
  },
  cpu: { range: [108, 178], melee: 0.12, high: 0.1, hop: 0.2 },
  modes: { base: { speed: 1, dashes: 6 } },
  main: {
    base: shell({ start: 14, total: 34, dmg: 40, n: 2, gap: 4, ammo: { max: 7, reload: 175 }, speed: 5.7, home: 0.42, radius: 1.1, life: 84, corr: 0.16, hit: "stagger", swap: true, from: [3.4, 8, 5], use: { for: "poke", at: [20, 235], weight: 3 } }),
  },
  sub: {
    base: mine({
      start: 12, total: 36, dmg: 52, n: 3, gap: 3, ammo: { max: 1, reload: 480 }, speed: 1.9, radius: 5, life: 520, corr: 0.2, down: 1.3, fan: -38, row: 4, from: [0, 9, 4], crawl: 0.72, blast: 7, pitch: 12, use: { for: "poke", at: [10, 110], weight: 1.7 },
      back: mine({ start: 12, total: 32, dmg: 74, speed: 0.9, life: 900, hit: "stun", twin: true, from: [9, 3, 2], yaw: -60, use: { for: "setup", at: [0, 226], weight: 2.4 }, face: "keep" }),
    }),
  },
  spShot: lob({ start: 18, total: 52, dmg: 62, n: 4, gap: 5, ammo: { max: 1, reload: 580 }, radius: 1.5, corr: 0.2, down: 1.6, fan: 6, blast: 10, use: { for: "poke", at: [50, 235], weight: 2.2 }, slip: 0.94 }),
  spMelee: guard({
    start: 6, total: 80, ammo: { max: 1, reload: 600 }, cost: 600, use: { for: "ward", at: [30, 400], weight: 1.8 }, slip: 0.93, barrier: { from: 6, to: 70, around: true },
    side: guard({ start: 4, total: 44, cost: 900, use: { for: "flee", at: [30, 400], weight: 1.6 }, slip: 0.93, barrier: { from: 4, to: 34, around: true }, glide: { from: 3, to: 34, speed: 2.6, toward: "lever", lift: 0 } }),
  }),
  chargeShot: drone({ start: 12, total: 36, ammo: { max: 1, reload: 660 }, speed: 0, home: 0, radius: 2.4, life: 420, from: [0, 3, 7], look: "barnacle", every: 62, delay: 40, shots: 6, child: { shot: "shell", dmg: 43 }, use: { for: "setup", at: [30, 235], weight: 4.1 }, slip: 0.95, face: "keep", cuts: { spMelee: "never" } }),
  super: lob({ start: 18, total: 76, dmg: 50, n: 10, gap: 4, corr: 0.1, hit: "stagger", blast: 9, each: { yaw: [-4, 0, 4, -1, 3, -3, 1] }, last: { yaw: 0, dmg: 120, hit: "hard", blast: 18 }, use: { for: "setup", at: [20, 226], weight: 1 }, armor: { from: 1, to: 60 }, noDash: true, fire: [{ shot: "mine", dmg: 43, n: 6, gap: 3, corr: 0.2, hit: "stagger", at: 20, speed: 1.2, fan: -24, row: 2.4, from: [0, 9, 4], crawl: 0.72, blast: 7, pitch: 14 }] }),
  routes: [
    ["spMelee.side", "start", ["step"]],
    ["sub", "never", ["main"]],
    ["spMelee", "never", ["main"]],
  ],
  branches: {
    mouth: { from: ["spMelee"], press: "main", when: "fire", to: shell({ start: 12, total: 58, dmg: 88, speed: 8.4, home: 0.25, radius: 1.4, life: 60, down: 2, hit: "stagger", from: [0, 5.5, 5], use: { for: "poke", at: [24, 235], weight: 6 }, barrier: { from: 0, to: 46, around: true }, loop: { from: 8, to: 40, max: 3 }, feed: "main" }) },
    shot: { press: "main", to: barnacle({ start: 11, total: 44, dmg: 102, from: [3.4, 8, 6] }) },
  },
});

import { beam, drone, lance, laser, mine, ray, rules, star } from "#/tuning/language/index.ts";

export default rules({
  cost: 2500, kind: "gunner", hp: 610, lock: 240, gun: [2.6, 13, 7], charge: { shot: 95, melee: 110 },
  legs: {
    dash: 3.1, cruise: 1.9, fade: 14, veer: 2.1, halt: 0.1, stride: 1.05, snap: 0.8,
    light: 0.9, float: 1, ride: 0.8, steer: 1.1, low: 0.8, walk: 0.42, turn: 4.8,
  },
  cpu: { range: [118, 196], melee: 0.2, high: 0.4, hop: 0.45 },
  modes: { base: { speed: 1, dashes: 7 } },
  main: {
    base: ray({ start: 19, total: 46, dmg: 92, ammo: { max: 4, reload: 190 }, move: "stop", slip: "skid", face: "follow", steady: 7, use: { for: "punish", at: [40, 260], weight: 5 } }),
  },
  sub: {
    base: drone({
      start: 8, total: 26, ammo: { max: 2, reload: 440 }, life: 128, until: "stun", twin: true, from: [4, 18, -2], seek: 34, delay: 44, shots: 2, child: { shot: "beam", dmg: 26 }, use: { for: "poke", at: [30, 224], weight: 14 }, move: "free", face: "keep", without: ["slip"],
      back: drone({ start: 8, total: 24, speed: 4.6, life: 720, until: "stun", twin: true, from: [6, 18, 0], seek: 10, around: "owner", shots: 3, relay: ["main"], child: { shot: "beam", dmg: 30, speed: 6.8, home: 0.4, down: 0.8 }, use: { for: "setup", at: [60, 300], weight: 1.8 }, move: "free", face: "keep", without: ["slip"] }),
    }),
  },
  spShot: lance({ start: 18, total: 50, dmg: 64, n: 3, ammo: { max: 1, reload: 620 }, speed: 6.8, home: 0.3, corr: 0.25, fan: 9, use: { for: "poke", at: [40, 196], weight: 2.2 }, slip: "skid" }),
  spMelee: drone({
    start: 18, total: 46, ammo: { max: 2, reload: 480, mode: "each" }, speed: 2.6, radius: 4, hp: 60, life: 300, look: "star", from: [0, 20, 4], seek: 6, delay: 18, wary: 50, child: { shot: "star", dmg: 80, speed: 3.4, home: 1, life: 40 }, weapon: "shot", use: { for: "setup", at: [40, 230], weight: 3 }, slip: "skid",
    fore: star({ start: 20, total: 46, dmg: 92, over: 118, speed: 4.4, from: [0, 0, 0], weapon: "shot", use: { for: "poke", at: [20, 210], weight: 2 }, slip: "skid" }),
    back: mine({ start: 12, total: 46, dmg: 78, speed: 0, radius: 0, life: 4, look: "star", blast: 17, from: [0, 7, 9], weapon: "shot", cost: 300, use: { for: "ward", at: [0, 24], weight: 3.2 }, slip: "brake", glide: { from: 16, to: 34, speed: 2.5, toward: "lever", lift: 2.6 } }),
  }),
  chargeShot: laser({ start: 16, total: 68, dmg: 21, home: 0.12, from: [2.6, 13, 8], mirror: true, use: { for: "punish", at: [36, 250], weight: 0.55 }, slip: "skid" }),
  super: drone({ start: 23, total: 59, n: 4, gap: 4, until: "stun", twin: true, from: [4, 17, -2], step: { from: [2, 0, 0] }, each: { delay: [14, 17, 20, 23, 26, 29, 32, 35], life: [158, 161, 164, 167, 170, 173, 176, 179], seek: [30, 36, 42, 30, 36, 42, 30, 36] }, shots: 4, child: { shot: "beam", dmg: 33 }, use: { for: "setup", at: [30, 210], weight: 2 }, armor: { from: 1, to: 23 }, noDash: true }),
  routes: [
    ["spShot", "fire", ["main"]],
  ],
  branches: {
    shot: { press: "main", to: beam({ start: 12, total: 46, dmg: 110, glide: { from: 1, to: 24, speed: 2, toward: "away", lift: 1.3 } }) },
  },
});

import { beam, drone, lance, laser, rules, slide } from "../vocabulary.ts";

export default rules({
  cost: 2500, kind: "gunner", hp: 610, lock: 210, gun: [2.6, 13, 7], charge: { shot: 95, melee: 110 },
  legs: {
    dash: 3.1, cruise: 1.9, fade: 14, veer: 2.1, halt: 0.1, stride: 1.05, snap: 0.8,
    light: 0.9, float: 1, ride: 0.8, steer: 1.1, low: 0.8, walk: 0.42, turn: 4.8,
  },
  cpu: { range: [98, 166], melee: 0.2, high: 0.4, hop: 0.45 },
  modes: { base: { speed: 1, dashes: 7 } },
  main: {
    base: beam({ start: 16, total: 34, dmg: 70, ammo: { max: 7, reload: 150 }, radius: 1.1, use: { for: "poke", at: [24, 210], weight: 5 } }),
  },
  sub: {
    base: drone({
      start: 8, total: 26, ammo: { max: 2, reload: 400 }, life: 128, twin: true, from: [4, 18, -2], seek: 34, delay: 44, shots: 2, child: { shot: "beam", dmg: 33 }, use: { for: "poke", at: [30, 224], weight: 14 }, move: "free", face: "keep", without: ["slip"],
      back: drone({ start: 8, total: 24, speed: 4.6, life: 720, twin: true, from: [6, 18, 0], seek: 10, around: "owner", shots: 3, relay: ["main"], child: { shot: "beam", dmg: 30, speed: 6.8, home: 0.4, down: 0.8 }, use: { for: "setup", at: [60, 300], weight: 1.8 }, move: "free", face: "keep", without: ["slip"] }),
    }),
  },
  spShot: lance({ start: 18, total: 50, dmg: 64, n: 3, ammo: { max: 1, reload: 620 }, speed: 6.8, home: 0.3, corr: 0.25, fan: 9, use: { for: "poke", at: [40, 196], weight: 2.2 }, slip: 0.94 }),
  spMelee: slide({ start: 6, total: 30, ammo: { max: 2, reload: 420, mode: "each" }, use: { for: "flee", at: [0, 70], weight: 1 }, face: "lever", glide: { from: 2, to: 22, speed: 2.9, toward: "lever", lift: 1.35 } }),
  chargeShot: laser({ start: 16, total: 60, dmg: 18, home: 0.12, life: 36, from: [2.6, 13, 8], mirror: true, use: { for: "punish", at: [36, 224], weight: 0.55 }, slip: 0.92 }),
  super: drone({ start: 26, total: 62, n: 4, gap: 4, twin: true, from: [4, 17, -2], step: { from: [2, 0, 0] }, each: { delay: [16, 19, 22, 25, 28, 31, 34, 37], life: [160, 163, 166, 169, 172, 175, 178, 181], seek: [30, 36, 42, 30, 36, 42, 30, 36] }, shots: 4, child: { shot: "beam", dmg: 36, down: 0.17 }, use: { for: "setup", at: [30, 210], weight: 2 }, armor: { from: 1, to: 26 }, noDash: true }),
  routes: [
    ["spShot", "fire", ["main"]],
    ["spMelee", "start", ["melee", "step"]],
  ],
  branches: {
    shot: { press: "main", to: beam({ start: 10, total: 43, dmg: 110 }) },
  },
});

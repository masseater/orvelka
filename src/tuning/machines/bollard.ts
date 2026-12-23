import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, muzzleShot, pointBlank } from "../forms.ts";
import { type MachineSpec, shot, sides, spread, stage, swing } from "../moves.ts";

const plate = (hp: number) => shot({ look: "wall", kind: "wall", dmg: 0, corr: 0, down: 0, speed: 0, home: 0, radius: 9, life: 420, hp });
const burst = (dmg: number) => shot({ look: "lob", kind: "mine", dmg, corr: 0.25, down: 2, hit: "knock", speed: 0, home: 0, radius: 0, blast: 13, life: 3 });

export const bollard: MachineSpec = {
  id: "bollard", name: "BOLLARD", kana: "ボラード", cost: 2000, role: "射撃・地走",
  creed: "動かないことが、いちばん遠くまで届く",
  character: {
    plan: "地面を走りながら誰よりも遠くから撃ち、防材の陰から着地を撃ち抜く",
    strong: ["赤ロックが全機でいちばん長い", "地上を走るあいだは着地をしなくてよい", "防材は敵の弾だけを止め、自分と相方の弾を通す"],
    weak: ["落ちる手が一つもない。飛んだら着地を必ず見られる", "空での動きが遅い", "懐に入られると足元臼砲しかない"],
    range: [118, 172],
    beats: ["outrigger", "kedge"], fears: ["limpet", "sextant", "skipjack"],
    partner: "前へ出て、敵の目を引きつけること",
    unique: "地走機。立てた防材に砲を据えると、守られたまま重い弾を撃てる",
    assist: "呼ばない。自分が相方を後ろから撃って助ける側",
    style: { melee: 0.1, high: 0.12, hop: 0.2 },
  },
  hp: 660, dashes: 6, lock: 205, walk: 0.4, rise: 0.96, dash: 3.2, cruise: 1.92, turn: 4.4 * DEG, crawler: true,
  inertia: { hold: 0.984, push: 0.008, brake: 0.95, bend: 0.4 * DEG, low: 0.7 },
  modes: [{ name: "通常", speed: 1, dashes: 6 }],
  charge: { shot: 110, melee: 110 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee"]],
    ["sub", "fire", ["spShot", "spMelee"]],
    ["spShot", "fire", ["sub", "spMelee"]],
    ["spMelee", "fire", ["sub", "spShot"]],
  ],
  branches: [
    {
      from: ["spMelee"], press: "main", when: "fire",
      to: {
        id: "bollard.brace", label: "支え撃ち", help: "立てた防材に砲を据え、重い弾を2発撃つ。自分の弾は防材を通る", weapon: "shot", feed: "bollard.main",
        use: { for: "poke", at: [40, 205], weight: 3 },
        start: 13, total: 46, move: "stop", slip: 0.9, face: "follow", camera: cam.snipe(13, { dolly: 0.84, orbit: -9 }),
        spawns: sides((s) => ({ at: s < 0 ? 13 : 19, from: [s * 5, 15, 6], shot: shot({ look: "bolt", dmg: 70, corr: 0.2, down: 1.9, radius: 1.5, speed: 7.4, home: 0.3 * DEG }) })),
      },
    },
    { from: STRINGS, press: "main", to: pointBlank("bollard.shot", "砲口押し当て", "両方の砲を押し当てて撃つ。すぐ終わる強制ダウン", 12, sides((s) => ({ at: s < 0 ? 12 : 15, from: [s * 5, 15, 6], shot: muzzleShot({ look: "bolt", dmg: 58, corr: 0.1, down: s < 0 ? 1 : 5, hit: s < 0 ? "stagger" : "hard", speed: 5.5 }) }))) },
  ],
  actions: {
    main: [{
      id: "bollard.main", label: "連装砲", help: "重い実弾を2発。片方だけでもよろける。砲が横を向かないので射角は狭い", weapon: "shot", ammo: { max: 6, reload: 225, mode: "each" },
      use: { for: "poke", at: [24, 205], weight: 8.8 },
      start: 17, total: 38, move: "free", face: "arc", arc: 80 * DEG,
      spawns: [
        { at: 17, from: [-5, 15, 6], shot: shot({ look: "bolt", dmg: 51, corr: 0.18, down: 1.1, radius: 1.1, speed: 5.5, home: 0.34 * DEG }) },
        { at: 21, from: [5, 15, 6], shot: shot({ look: "bolt", dmg: 51, corr: 0.18, down: 1.1, radius: 1.1, speed: 5.5, home: 0.34 * DEG }) },
      ],
    }],
    sub: [{
      id: "bollard.sub", label: "回遊ミサイル", help: "遅いが曲がり続ける6発", weapon: "shot", ammo: { max: 1, reload: 390, mode: "all" },
      use: { for: "poke", at: [60, 205], weight: 6.4 },
      start: 14, total: 50, move: "stop", slip: 0.95, face: "follow", camera: cam.wide(8, 38, { rise: -4 }),
      spawns: spread(6, (i) => ({ at: 14 + i * 3, from: [i % 2 ? 5 : -5, 17, -1], yaw: (i % 2 ? -1 : 1) * (18 + i * 7) * DEG, pitch: (26 + i * 5) * DEG, shot: shot({ look: "missile", dmg: 38, corr: 0.12, down: 0.9, speed: 2.7, home: 1.55 * DEG, radius: 1, blast: 3, life: 150, hit: "stagger" }) })),
    }],
    spShot: {
      id: "bollard.spshot", label: "揃え撃ち", help: "左右の砲を同時に撃つ。曲がらないが、全機でいちばん速く届く", weapon: "shot", ammo: { max: 2, reload: 540, mode: "all" },
      use: { for: "punish", at: [80, 230], weight: 3 },
      start: 20, total: 52, move: "stop", slip: 0.93, face: "follow", camera: cam.snipe(20, { dolly: 0.86, orbit: 0, fov: -8 }),
      spawns: sides((s) => ({ at: 20, from: [s * 5, 15, 6], shot: shot({ look: "lance", dmg: 64, corr: 0.2, down: 2.5, hit: "knock", speed: 11.5, home: 0, radius: 1, life: 50 }) })),
      lever: {
        side: {
          id: "bollard.spshot.side", label: "潮待ち臼砲", help: "山なりの3発。相手の着地点をふさぐ", weapon: "shot", ammo: { max: 1, reload: 600, mode: "all" },
          use: { for: "poke", at: [70, 180], weight: 0.91 },
          start: 20, total: 56, move: "stop", slip: 0.94, face: "follow", camera: cam.wide(12, 42, { rise: 5 }),
          spawns: [-1, 0, 1].map((i) => ({ at: 20 + (i + 1) * 5, from: [i * 3, 18, 0], yaw: i * 7 * DEG, shot: shot({ look: "lob", kind: "lob", dmg: 75, corr: 0.25, down: 2, speed: 3.1, home: 0, radius: 1.6, blast: 12, life: 200, hit: "knock" }) })),
        },
        back: {
          id: "bollard.spshot.back", label: "足元臼砲", help: "足元へ撃ち込み、近づいた相手を吹き飛ばす", weapon: "shot", ammo: { max: 1, reload: 480, mode: "all" },
          use: { for: "ward", at: [0, 22], weight: 2.6 },
          start: 11, total: 48, move: "stop", slip: 0.92, face: "snap", camera: cam.burst(11, { rise: 7 }),
          spawns: [[0, 9], [-8, -4], [8, -4]].map(([x, z], i) => ({ at: 11 + i, from: [x!, 4, z!], shot: burst(64) })),
        },
      },
    },
    spMelee: {
      id: "bollard.spmelee", label: "防材", help: "味方の射撃だけを通す鋼板を立てる。主射を続けると支え撃ちになる", weapon: "special", ammo: { max: 1, reload: 900, mode: "all" },
      use: { for: "ward", at: [50, 170], weight: 0.8 },
      start: 16, total: 38, move: "stop", slip: 0.94, face: "snap", camera: cam.wide(4, 30, { dolly: 1.08 }),
      spawns: [{ at: 16, from: [0, 0, 12], shot: plate(260) }],
      lever: {
        back: {
          id: "bollard.spmelee.back", label: "貸し防材", help: "相方の前に鋼板を立てる", weapon: "special",
          use: { for: "cover", at: [0, 400], weight: 2 },
          start: 16, total: 38, move: "stop", slip: 0.94, face: "keep", camera: cam.wide(4, 30, { dolly: 1.25 }),
          spawns: [{ at: 16, from: [0, 0, 12], place: "ally", shot: plate(200) }],
        },
      },
    },
    chargeShot: {
      id: "bollard.cs", label: "係留照射", help: "太い照射。銃口がよく動く", weapon: "shot",
      use: { for: "punish", at: [80, 230], weight: 1.3 },
      start: 32, total: 104, move: "stop", slip: 0.84, face: "follow", cuts: { melee: "never" }, camera: cam.beam(32, 90, { dolly: 0.72, rise: -9 }),
      spawns: [{ at: 32, from: [0, 15, 9], shot: shot({ look: "laser", kind: "laser", dmg: 14, corr: 0.05, down: 0.38, speed: 15, home: 0.1 * DEG, radius: 2.9, life: 54, every: 3, pierce: true }) }],
    },
    super: {
      id: "bollard.super", label: "全砲開放", help: "覚醒中の一度きり。全門の一斉射", weapon: "shot",
      start: 34, total: 130, move: "stop", face: "follow", armor: { from: 1, to: 34 }, noDash: true, camera: cam.reveal(24, 96, { dolly: 1.2, fov: 9 }),
      spawns: [
        ...spread(10, (i) => ({ at: 34 + i * 4, from: [i % 2 ? 5 : -5, 15 + (i % 3), 5] as [number, number, number], yaw: ((i % 5) - 2) * 3 * DEG, shot: shot({ look: "bolt", dmg: 54, corr: 0.08, down: 0.6, radius: 1.8, speed: 6.6, home: 0.5 * DEG }) })),
        ...spread(8, (i) => ({ at: 40 + i * 3, from: [i % 2 ? 5 : -5, 17, -1] as [number, number, number], yaw: (i % 2 ? -1 : 1) * (14 + i * 6) * DEG, pitch: 34 * DEG, shot: shot({ look: "missile", dmg: 37, corr: 0.06, down: 0.5, speed: 3, home: 1.7 * DEG, radius: 1.2, blast: 3, life: 150 }) })),
      ],
    },
  },
  melee: {
    n: swing("bollard.n", "砲身打ち", [stage({ dmg: 65, corr: 0.2, down: 1.7, start: 15, camera: cam.cut(45, { rise: -5 }) }), stage({ dmg: 86, corr: 0.2, down: 1.3, start: 14, total: 48, hit: "knock", launch: [2.2, 0.6], camera: cam.finish(42, { rise: -9 }) })], { approach: 14, hold: 11.5, rush: 18, speed: 2.5 }),
    f: swing("bollard.f", "体当たり", [stage({ dmg: 91, corr: 0.25, down: 2, start: 13, total: 48, hit: "knock", launch: [2.6, 0.5], lunge: 2.4, camera: cam.finish(42, { orbit: 44, dolly: 0.8, rise: -9 }) })], { approach: 14, hold: 11.5, rush: 26, speed: 2.9 }),
    s: swing("bollard.s", "振り回し 二段", [stage({ dmg: 60, corr: 0.2, down: 1.7, start: 15, arc: 120 * DEG, camera: cam.cut(46, { rise: -6 }) }), stage({ dmg: 72, corr: 0.18, down: 1.3, start: 13, total: 48, arc: 120 * DEG, hit: "knock", launch: [1.2, 1], camera: cam.finish(40, { orbit: 52, rise: -8 }) })], { approach: 14, hold: 11.5, rush: 18, speed: 2.5 }),
    b: swing("bollard.b", "踏みつけ", [stage({ dmg: 86, corr: 0.22, down: 2, start: 17, total: 48, hit: "hard", launch: [0.4, -1], camera: cam.finish(42, { orbit: 40, dolly: 0.8, rise: -13, roll: 4 }) })], { approach: 14, hold: 11.5, rush: 14, speed: 2.4 }),
    d: swing("bollard.d", "轢き", [stage({ dmg: 84, corr: 0.22, down: 1.8, start: 15, total: 44, hit: "knock", launch: [1, 1.1], lunge: 2.6, camera: cam.finish(38, { orbit: 48, dolly: 0.84, fov: 4 }) })], { approach: 14, hold: 11.5, rush: 26, speed: 3 }),
  },
};

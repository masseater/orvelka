import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, launcher, muzzleShot, pointBlank, through } from "../forms.ts";
import { type MachineSpec, type ShotSpec, shot, sides, stage, swing } from "../moves.ts";

const lens = (o: Partial<ShotSpec> = {}): ShotSpec => shot({
  look: "lens", kind: "drone", dmg: 0, speed: 0, home: 0, radius: 2.6, life: 620, delay: 9999, shots: 4, hp: 1, relay: ["fresnel.main", "fresnel.cs"],
  child: shot({ look: "beam", dmg: 46, corr: 0.2, down: 1.2, speed: 6.4, home: 0.3 * DEG }), ...o,
});

export const fresnel: MachineSpec = {
  id: "fresnel", name: "FRESNEL", kana: "フレネル", cost: 3000, role: "射撃・交差射撃",
  creed: "光は、曲げた数だけ逃げ道を消す",
  character: {
    plan: "左右にレンズを置き、一人で三方向から撃って着地の逃げ道を消す",
    strong: ["置きレンズがあるあいだ、1発の主射が3本になる", "主射も照射も遠くまで届き、照射はレバーで横へ曲げられる", "光の像を残し、自分を狙う弾をそちらへ曲げられる"],
    weak: ["レンズは弾1発で壊れる", "像は格闘を欺けず、近づかれたときの手が閃光環しかない", "落ちる手がレンズを置いた直後だけ"],
    range: [104, 160],
    beats: ["kedge", "foghorn", "limpet"], fears: ["skipjack", "fid", "capstan"],
    partner: "近づく敵を止め、レンズを置く時間を作ること",
    unique: "置いたレンズが、自分の主射と溜め撃ちに合わせて別の角度から撃つ",
    assist: "呼ばない。レンズが二人目の射手になる",
    style: { melee: 0.14, high: 0.34, hop: 0.45 },
  },
  hp: 740, dashes: 8, lock: 190, walk: 0.45, rise: 1.1, dash: 3.52, cruise: 1.96, turn: 4.8 * DEG, crawler: false,
  inertia: { hold: 0.99, push: 0.01, brake: 0.962, bend: 0.6 * DEG, low: 0.65 },
  modes: [{ name: "通常", speed: 1, dashes: 8 }],
  charge: { shot: 95, melee: 110 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee"]],
    ["sub", "fire", ["main", "spShot", "spMelee"]],
    ["spMelee", "fire", ["sub", "spShot"]],
    ["spMelee.back", "start", ["step"]],
    ["chargeShot", "fire", ["sub", "spMelee"]],
  ],
  branches: [
    { from: STRINGS, press: "melee", lever: "back", to: launcher("fresnel.lift", "灯柱", "蹴り上げて浮かせる。落ちるまでにレンズを置ける", { dmg: 68, start: 11 }, { hold: 11.5 }) },
    { from: STRINGS, press: "main", to: pointBlank("fresnel.shot", "焦点", "銃口を押し当てて撃つ。すぐ終わる強制ダウン", 10, [{ at: 10, from: [2.6, 13, 8], shot: muzzleShot({ look: "beam", dmg: 116, speed: 7.8 }) }]) },
  ],
  actions: {
    main: [{
      id: "fresnel.main", label: "灯条ライフル", help: "置きレンズがあれば、同時に別の角度からも撃つ", weapon: "shot", ammo: { max: 7, reload: 150, mode: "each" },
      use: { for: "poke", at: [24, 190], weight: 8.8 },
      start: 16, total: 34, move: "free", face: "arc",
      spawns: [{ at: 16, from: [2.6, 13, 8], shot: shot({ look: "beam", dmg: 76, speed: 7.8, home: 0.52 * DEG, radius: 1.1 }) }],
    }],
    sub: [{
      id: "fresnel.sub", label: "置きレンズ", help: "左右に2枚置く。主射と溜め撃ちに合わせて撃つ", weapon: "special", ammo: { max: 1, reload: 480, mode: "all" },
      use: { for: "setup", at: [40, 190], weight: 2 },
      start: 12, total: 30, move: "stop", slip: 0.97, face: "keep", camera: cam.wide(2, 28, { dolly: 1.2 }),
      spawns: sides((s) => ({ at: 12, from: [s * 20, 15, 4], shot: lens() })),
      lever: {
        fore: {
          id: "fresnel.sub.fore", label: "送りレンズ", help: "敵の左右まで飛ばして止める。壊されやすい", weapon: "special",
          use: { for: "setup", at: [90, 210], weight: 2 },
          start: 12, total: 34, move: "stop", slip: 0.96, face: "keep", camera: cam.wide(4, 30),
          spawns: sides((s) => ({ at: 12, from: [s * 8, 16, 4], shot: lens({ speed: 5, seek: 42, park: 48, life: 420, shots: 3 }) })),
        },
      },
    }],
    spShot: {
      id: "fresnel.spshot", label: "灯台照射", help: "太い照射。撃っているあいだ、レバーの左右で曲がる", weapon: "shot", ammo: { max: 1, reload: 930, mode: "all" },
      use: { for: "punish", at: [60, 210], weight: 2.6 },
      start: 30, total: 96, move: "stop", slip: 0.86, face: "follow", camera: cam.beam(30, 84, { orbit: 11 }),
      spawns: [{ at: 30, from: [2.6, 13, 9], shot: shot({ look: "laser", kind: "laser", dmg: 24, corr: 0.05, down: 0.36, speed: 16, home: 0.1 * DEG, bend: 0.42 * DEG, radius: 2.5, life: 52, every: 3, pierce: true }) }],
    },
    spMelee: {
      id: "fresnel.spmelee", label: "閃光環", help: "目の前に広がる光の輪。触れた相手の足を止める", weapon: "special", ammo: { max: 1, reload: 660, mode: "all" },
      use: { for: "ward", at: [0, 46], weight: 2 },
      start: 13, total: 40, move: "stop", slip: 0.95, face: "snap", camera: cam.burst(13),
      spawns: [{ at: 13, from: [0, 13, 5], shot: shot({ look: "wave", dmg: 32, corr: 0.15, down: 0.6, hit: "stun", speed: 3.2, home: 0, radius: 2.4, grow: 0.22, life: 17, pierce: true }) }],
      lever: {
        side: {
          id: "fresnel.spmelee.side", label: "写し灯", help: "レバーの向きへ滑り、元の場所に自分の光の像を残す。3秒のあいだ、自分を狙う弾は像へ曲がる。格闘と、真上から落ちる弾は欺けない", weapon: "special", ammo: { max: 1, reload: 900, mode: "all" },
          use: { for: "ward", at: [50, 260], weight: 1.4 },
          start: 3, total: 30, move: "stop", slip: 0.97, face: "follow", camera: cam.wide(2, 26, { dolly: 1.1 }),
          glide: { from: 4, to: 24, speed: 2.9, toward: "lever", lift: 0.2 },
          spawns: [{ at: 3, from: [0, 9.5, 0], shot: shot({ look: "lens", kind: "drone", dmg: 0, speed: 0, home: 0, radius: 3.4, life: 180, hp: 90, lure: true }) }],
        },
        back: {
          id: "fresnel.spmelee.back", label: "引き環", help: "後ろへ跳びながら輪を残す", weapon: "special", cost: 700,
          use: { for: "flee", at: [0, 40], weight: 0.97 },
          start: 13, total: 40, move: "stop", slip: 0.96, face: "follow", camera: cam.wide(3, 24, { dolly: 1.08 }),
          glide: { from: 3, to: 24, speed: 2.7, toward: "lever", lift: 0.5 },
          spawns: [{ at: 13, from: [0, 13, 5], shot: shot({ look: "wave", dmg: 32, corr: 0.15, down: 0.6, hit: "stun", speed: 2.6, home: 0, radius: 2.4, grow: 0.2, life: 15, pierce: true }) }],
        },
      },
    },
    chargeShot: {
      id: "fresnel.cs", label: "集光", help: "太く速い一撃。置きレンズも同時に撃つ", weapon: "shot",
      use: { for: "punish", at: [70, 190], weight: 2 },
      start: 15, total: 52, move: "stop", slip: 0.93, face: "follow", camera: cam.snipe(15),
      spawns: [{ at: 15, from: [2.6, 13, 10], shot: shot({ look: "lance", dmg: 114, corr: 0.4, down: 4, hit: "knock", speed: 9, home: 0.18 * DEG, radius: 1.4 }) }],
    },
    super: {
      id: "fresnel.super", label: "全灯", help: "覚醒中の一度きり。光輪で束ねた光で焼き払う", weapon: "shot",
      start: 40, total: 126, move: "stop", slip: 0.85, face: "follow", armor: { from: 1, to: 40 }, noDash: true, camera: cam.reveal(28, 112, { orbit: 26, focus: 0.4 }),
      spawns: [{ at: 40, from: [0, 15, 9], shot: shot({ look: "laser", kind: "laser", dmg: 27, corr: 0.04, down: 0.29, speed: 20, home: 0.16 * DEG, bend: 0.3 * DEG, radius: 4.8, life: 60, every: 3, pierce: true }) }],
    },
  },
  melee: {
    n: swing("fresnel.n", "銃床 二段", [stage({ dmg: 62, corr: 0.2, down: 1.7, start: 13, camera: cam.cut(44) }), stage({ dmg: 80, corr: 0.18, down: 1.3, start: 12, total: 46, hit: "knock", launch: [2.1, 0.7], camera: cam.finish(40, { orbit: 56 }) })], { approach: 14, hold: 11.5, rush: 22, speed: 2.7 }),
    f: swing("fresnel.f", "押し蹴り", [stage({ dmg: 80, corr: 0.2, down: 1.8, start: 11, total: 44, hit: "knock", launch: [2.6, 0.5], lunge: 2, camera: cam.finish(38, { orbit: 50, dolly: 0.84 }) })], { approach: 14, hold: 11.5, rush: 24, speed: 2.9 }),
    s: swing("fresnel.s", "回し打ち 二段", [stage({ dmg: 60, corr: 0.2, down: 1.7, start: 13, arc: 120 * DEG, camera: cam.cut(46) }), stage({ dmg: 72, corr: 0.18, down: 1.3, start: 11, total: 46, arc: 120 * DEG, hit: "knock", launch: [1.2, 1.1], camera: cam.finish(40, { orbit: 54 }) })], { approach: 14, hold: 11.5, rush: 18, speed: 2.6, bend: 4 * DEG }),
    b: swing("fresnel.b", "蹴り上げ", [stage({ dmg: 72, corr: 0.2, down: 1.7, start: 14, total: 42, hit: "knock", launch: [0.3, 1.75], camera: cam.loft(36) })], { approach: 14, hold: 11.5, rush: 16 }),
    d: through("fresnel.d", "蹴り抜け", 3.5, { dmg: 76, corr: 0.2, start: 16, reach: 14.5, launch: [0.9, 1.1] }, { rush: 18, speed: 3.2 }),
  },
};

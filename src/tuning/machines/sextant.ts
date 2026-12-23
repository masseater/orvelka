import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, launcher, muzzleShot, pointBlank, through } from "../forms.ts";
import { type MachineSpec, type ShotSpec, shot, sides, spread, stage, swing } from "../moves.ts";

const dart = (dmg: number, shots: number, delay: number, seek: number): ShotSpec => shot({
  look: "dart", kind: "drone", dmg: 0, speed: 3.4, home: 1, seek, radius: 1.6, life: delay + shots * 30 + 24, delay, every: 30, shots, hp: 1,
  child: shot({ look: "beam", dmg, corr: 0.12, down: 0.9, speed: 6.4, home: 0.26 * DEG }),
});
const ward: ShotSpec = shot({
  look: "dart", kind: "drone", dmg: 0, speed: 4.6, home: 1, seek: 10, around: "owner", radius: 1.6, life: 720, delay: 9999, shots: 3, hp: 1, relay: ["sextant.main"],
  child: shot({ look: "beam", dmg: 30, corr: 0.12, down: 0.8, speed: 6.8, home: 0.4 * DEG }),
});

export const sextant: MachineSpec = {
  id: "sextant", name: "SEXTANT", kana: "セクスタント", cost: 2500, role: "射撃・遠隔兵装",
  creed: "三つの角度がわかれば、逃げ場所もわかる",
  character: {
    plan: "高く跳んで見下ろし、星針と自分の射撃で三方向から挟む",
    strong: ["星針は走りながら、振り向かずに出せる", "正面に盾を構える相手にも横から当たる", "緯度跳びで誰よりも早く高い所へ上がれる"],
    weak: ["耐久が低い", "1発の威力が軽い", "高く上がった分だけ、着地までが長い"],
    range: [86, 138],
    beats: ["cutwater", "bollard"], fears: ["halyard", "fid", "capstan"],
    partner: "自分が降りるあいだ、敵の目を引くこと",
    unique: "星針が敵の横へ回り込んで撃つ。後ろレバーなら手元に残り、主射に合わせて撃つ",
    assist: "呼ばない。星針が手数を足す",
    style: { melee: 0.2, high: 0.4, hop: 0.45 },
  },
  hp: 610, dashes: 7, lock: 160, walk: 0.46, rise: 1.08, dash: 3.44, cruise: 1.92, turn: 5 * DEG, crawler: false,
  inertia: { hold: 0.991, push: 0.011, brake: 0.965, bend: 0.7 * DEG, low: 0.68 },
  modes: [{ name: "通常", speed: 1, dashes: 7 }],
  charge: { shot: 95, melee: 110 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee"]],
    ["sub", "fire", ["main", "spShot", "spMelee"]],
    ["spShot", "fire", ["main", "sub", "spMelee"]],
    ["spMelee", "start", ["melee", "step"]],
    ["spMelee", "fire", ["main", "sub", "spShot"]],
    ["chargeShot", "fire", ["sub", "spMelee"]],
  ],
  branches: [
    { from: STRINGS, press: "melee", lever: "back", to: launcher("sextant.lift", "天頂", "真上へ打ち上げる。落ちるまでに星針を出せる", { dmg: 62, start: 11 }) },
    { from: STRINGS, press: "main", to: pointBlank("sextant.shot", "零距離観測", "銃口を押し当てて撃つ。すぐ終わる強制ダウン", 10, [{ at: 10, from: [2.6, 13, 7], shot: muzzleShot({ look: "beam", dmg: 106, speed: 7 }) }]) },
  ],
  actions: {
    main: [{
      id: "sextant.main", label: "測距銃", help: "足を止めない基本の射撃", weapon: "shot", ammo: { max: 7, reload: 150, mode: "each" },
      use: { for: "poke", at: [24, 160], weight: 5 },
      start: 16, total: 34, move: "free", face: "arc",
      spawns: [{ at: 16, from: [2.6, 13, 7], shot: shot({ look: "beam", dmg: 68, speed: 7, home: 0.5 * DEG, radius: 1.1 }) }],
    }],
    sub: [{
      id: "sextant.sub", label: "星針", help: "2基が相手の横へ回り込んで撃つ。足は止まらない", weapon: "shot", ammo: { max: 2, reload: 400, mode: "all" },
      use: { for: "poke", at: [30, 170], weight: 3.4 },
      start: 8, total: 26, move: "free", face: "keep",
      spawns: sides((s) => ({ at: 8, from: [s * 4, 18, -2], shot: dart(33, 2, 44, 34) })),
      lever: {
        back: {
          id: "sextant.sub.back", label: "守り星", help: "2基を手元に残す。主射のたびに一緒に撃つ", weapon: "shot",
          use: { for: "setup", at: [60, 260], weight: 1.8 },
          start: 8, total: 24, move: "free", face: "keep",
          spawns: sides((s) => ({ at: 8, from: [s * 6, 18, 0], shot: ward })),
        },
      },
    }],
    spShot: {
      id: "sextant.spshot", label: "子午線", help: "扇に開く3本。横へ逃げる相手を捕まえる", weapon: "shot", ammo: { max: 1, reload: 620, mode: "all" },
      use: { for: "poke", at: [40, 150], weight: 2.2 },
      start: 18, total: 50, move: "stop", slip: 0.94, face: "follow", camera: cam.wide(8, 34, { dolly: 1.08 }),
      spawns: [-9, 0, 9].map((a) => ({ at: 18, from: [2.6, 13, 7], yaw: a * DEG, shot: shot({ look: "lance", dmg: 62, corr: 0.25, down: 2, speed: 6.8, home: 0.3 * DEG, radius: 1.3, hit: "stagger" }) })),
    },
    spMelee: {
      id: "sextant.spmelee", label: "緯度跳び", help: "レバーの方向へ高く跳ぶ", weapon: "special", ammo: { max: 2, reload: 420, mode: "each" }, cost: 900,
      use: { for: "flee", at: [0, 70], weight: 1 },
      start: 6, total: 30, move: "stop", slip: 0.97, face: "lever", camera: cam.wide(2, 22, { dolly: 1.08 }),
      glide: { from: 2, to: 22, speed: 2.9, toward: "lever", lift: 1.35 },
    },
    chargeShot: {
      id: "sextant.cs", label: "天測照射", help: "地面へ当てて跳ね返す照射。手前の低い所と奥の高い所を、一筋の光で同時に焼く", weapon: "shot",
      use: { for: "punish", at: [36, 170], weight: 2.2 },
      start: 16, total: 60, move: "stop", slip: 0.92, face: "follow", camera: cam.beam(16, 52, { orbit: 15 }),
      spawns: [{ at: 16, from: [2.6, 13, 8], shot: shot({ look: "laser", kind: "laser", mirror: true, dmg: 18, corr: 0.05, down: 0.42, speed: 17, home: 0.12 * DEG, radius: 1.5, life: 36, every: 3, pierce: true }) }],
    },
    super: {
      id: "sextant.super", label: "全天儀", help: "覚醒中の一度きり。8基で囲んで撃ち続ける", weapon: "shot",
      use: { for: "setup", at: [30, 160], weight: 1 },
      start: 26, total: 62, move: "stop", face: "follow", armor: { from: 1, to: 26 }, noDash: true, camera: cam.reveal(20, 58, { dolly: 1.22 }),
      spawns: spread(8, (i) => ({ at: 26 + (i >> 1) * 4, from: [(i % 2 ? 1 : -1) * (4 + (i >> 1) * 2), 17, -2], shot: dart(26, 4, 46 + i * 3, 30 + (i % 3) * 6) })),
    },
  },
  melee: {
    n: swing("sextant.n", "弧刃 三段", [stage({ dmg: 60, corr: 0.2, down: 1.7, start: 12, camera: cam.cut(42) }), stage({ dmg: 51, corr: 0.14, down: 0.3, start: 9, camera: cam.cut(52) }), stage({ dmg: 74, corr: 0.14, down: 1, start: 12, total: 46, hit: "knock", launch: [2.1, 0.7], camera: cam.finish(38) })], { rush: 24 }),
    f: swing("sextant.f", "突き", [stage({ dmg: 76, corr: 0.2, down: 1.8, start: 10, total: 46, hit: "knock", launch: [2.5, 0.4], reach: 16.5, arc: 34 * DEG, lunge: 2.2, camera: cam.finish(38, { orbit: 48, dolly: 0.8, fov: -6 }) })], { rush: 26, speed: 3 }),
    s: swing("sextant.s", "弧払い", [stage({ dmg: 59, corr: 0.18, down: 1.7, start: 12, arc: 95 * DEG, camera: cam.cut(47) }), stage({ dmg: 68, corr: 0.17, down: 1, start: 11, total: 44, hit: "knock", launch: [1.1, 1.15], camera: cam.finish(38) })], { bend: 4.8 * DEG, rush: 24 }),
    b: swing("sextant.b", "見上げ", [stage({ dmg: 68, corr: 0.2, down: 1.7, start: 13, total: 40, hit: "knock", launch: [0.35, 1.75], camera: cam.loft(34) })], { rush: 18 }),
    d: through("sextant.d", "渡り", 3.6, { dmg: 72, corr: 0.2, start: 15, launch: [0.6, 1.2] }, { rush: 23, speed: 3.4 }),
  },
};

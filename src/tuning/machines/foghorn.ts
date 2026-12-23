import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, muzzleShot, pointBlank } from "../forms.ts";
import { type MachineSpec, shot, spread, stage, swing } from "../moves.ts";

const fog = (radius: number, life: number) => shot({ look: "fog", kind: "fog", dmg: 0, corr: 0, down: 0, speed: 0, home: 0, radius, life });

export const foghorn: MachineSpec = {
  id: "foghorn", name: "FOGHORN", kana: "フォグホーン", cost: 2000, role: "範囲・妨害",
  creed: "見えないときほど、よく聞こえる",
  character: {
    plan: "霧で相方を隠し、広がる音の輪で逃げ道をふさぐ",
    strong: ["音の輪は進むほど広がり、横へ歩いても避けきれない", "大霧笛が当たった敵は、痺れたあと4秒のあいだ足が遅い", "霧をまたぐと、敵は遠くから狙いを定められない"],
    weak: ["音の輪は途中で消え、遠い相手に届かない", "足が遅い", "一手ごとの溜めが長く、外したあとを狙われる"],
    range: [74, 126],
    beats: ["fender", "semaphore"], fears: ["kedge", "fresnel"],
    partner: "霧の縁に立ち、狙われないところから撃つこと",
    unique: "霧を足元、前、相方の所の三か所へ出し分け、狙いを断つ",
    assist: "FENDER を突進させる。足の遅さを、硬い前衛で補う",
    style: { melee: 0.35, high: 0.22, hop: 0.3 },
  },
  hp: 660, dashes: 6, lock: 176, walk: 0.42, rise: 1.0, dash: 3.18, cruise: 1.86, turn: 4.6 * DEG, crawler: false,
  inertia: { hold: 0.986, push: 0.009, brake: 0.955, bend: 0.5 * DEG, low: 0.7 },
  modes: [{ name: "通常", speed: 1, dashes: 6 }],
  charge: { shot: 100, melee: 110 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee"]],
    ["sub", "fire", ["main", "spShot", "spMelee"]],
    ["spShot", "fire", ["sub", "spMelee"]],
    ["spShot.side", "fire", ["main"]],
    ["spMelee", "fire", ["sub", "spShot"]],
    ["chargeShot", "last", ["sub", "spMelee"]],
  ],
  branches: [
    { from: STRINGS, press: "main", to: pointBlank("foghorn.shot", "耳元", "拡声銃を押し当てて鳴らす。すぐ終わる強制ダウン", 12, [{ at: 12, from: [2.6, 12, 7], shot: muzzleShot({ look: "wave", dmg: 105, speed: 5.2, grow: 0.3, life: 8 }) }]) },
  ],
  actions: {
    main: [{
      id: "foghorn.main", label: "拡声銃", help: "進むほど広がる音の輪。遠いと消える", weapon: "shot", ammo: { max: 4, reload: 200, mode: "each" },
      use: { for: "poke", at: [20, 176], weight: 5 },
      start: 17, total: 38, move: "free", face: "arc",
      spawns: [{ at: 17, from: [2.6, 12, 7], shot: shot({ look: "wave", dmg: 78, corr: 0.3, down: 1.8, speed: 5.2, home: 0.36 * DEG, radius: 1.2, grow: 0.05, life: 44 }) }],
    }],
    sub: [{
      id: "foghorn.sub", label: "煙霧", help: "霧をはさむと、敵は遠くから狙いを定められない", weapon: "special", ammo: { max: 1, reload: 960, mode: "all" },
      use: { for: "setup", at: [50, 200], weight: 1.6 },
      start: 12, total: 34, move: "stop", slip: 0.96, face: "keep", camera: cam.wide(4, 28, { dolly: 1.22 }),
      spawns: [{ at: 12, from: [0, 6, 4], shot: fog(30, 480) }],
      lever: {
        fore: {
          id: "foghorn.sub.fore", label: "投げ霧", help: "前へ投げ、敵を霧に包んで狙いを封じる", weapon: "special",
          use: { for: "setup", at: [50, 150], weight: 1.8 },
          start: 15, total: 38, move: "stop", slip: 0.96, face: "follow", camera: cam.wide(6, 32),
          spawns: [{ at: 15, from: [0, 6, 90], place: "toward", shot: fog(28, 360) }],
        },
        back: {
          id: "foghorn.sub.back", label: "貸し霧", help: "相方のまわりに霧を出す", weapon: "special",
          use: { for: "cover", at: [0, 400], weight: 2 },
          start: 12, total: 34, move: "stop", slip: 0.96, face: "keep", camera: cam.wide(4, 28, { dolly: 1.25 }),
          spawns: [{ at: 12, from: [0, 6, 0], place: "ally", shot: fog(30, 480) }],
        },
      },
    }],
    spShot: {
      id: "foghorn.spshot", label: "大霧笛", help: "目の前をまとめて痺れさせる太い音。当たった敵は、しばらく足が遅くなる", weapon: "shot", ammo: { max: 1, reload: 640, mode: "all" },
      use: { for: "poke", at: [20, 120], weight: 2.6 },
      start: 24, total: 60, move: "stop", slip: 0.92, face: "follow", camera: cam.beam(24, 46, { orbit: 13, rise: -9 }),
      spawns: [{ at: 24, from: [2, 16, 6], shot: shot({ look: "wave", dmg: 62, corr: 0.2, down: 1, hit: "stun", speed: 4.6, home: 0.24 * DEG, radius: 3, grow: 0.16, life: 30, pierce: true, slow: 330 }) }],
      lever: {
        side: {
          id: "foghorn.spshot.side", label: "フェンダー呼び出し", help: "弾を止めながらぶつかる突進。遅いが壊れにくい", weapon: "special", ammo: { max: 1, reload: 480, mode: "all" },
          use: { for: "enter", at: [20, 120], weight: 2.4 },
          start: 9, total: 36, move: "stop", slip: 0.97, face: "keep", camera: cam.wide(2, 28),
          assist: [{
            unit: "fender", style: "rush", act: "fender.cs", from: [0, 0, 11], hp: 180, stay: 96, speed: 3, bend: 1.5 * DEG, approach: 11, shield: true,
            blow: stage({ dmg: 84, corr: 0.25, down: 2, start: 1, active: 8, total: 30, hit: "knock", launch: [2.6, 0.7], reach: 13, arc: 70 * DEG }),
          }],
        },
      },
    },
    spMelee: {
      id: "foghorn.spmelee", label: "共鳴", help: "まわりの敵をまとめて弾き飛ばす", weapon: "special", ammo: { max: 1, reload: 540, mode: "all" },
      use: { for: "ward", at: [0, 26], weight: 3 },
      start: 12, total: 44, move: "stop", slip: 0.94, face: "keep", camera: cam.burst(12, { dolly: 1.22 }),
      spawns: [{ at: 12, from: [0, 9, 0], shot: shot({ look: "wave", dmg: 58, corr: 0.2, down: 2, hit: "knock", speed: 0.02, home: 0, radius: 4, grow: 1.1, life: 13, pierce: true }) }],
    },
    chargeShot: {
      id: "foghorn.cs", label: "三声", help: "続けて3つ鳴らす。ステップで切られても、次の一声がまた狙い直す", weapon: "shot", rehome: true,
      use: { for: "punish", at: [40, 176], weight: 2 },
      start: 15, total: 62, move: "stop", slip: 0.93, face: "follow", camera: cam.beam(15, 48, { dolly: 0.82, orbit: 9, rise: -3 }),
      spawns: [0, 1, 2].map((i) => ({ at: 15 + i * 11, from: [2, 16, 6], shot: shot({ look: "wave", dmg: 54, corr: 0.18, down: 1.7, speed: 6.6, home: 0.34 * DEG, radius: 1.8, grow: 0.05, life: 42 }) })),
    },
    super: {
      id: "foghorn.super", label: "総員起こし", help: "覚醒中の一度きり。鳴り止まない大音響", weapon: "shot",
      start: 34, total: 124, move: "stop", face: "follow", armor: { from: 1, to: 60 }, noDash: true, camera: cam.reveal(24, 108, { dolly: 1.18 }),
      spawns: spread(10, (i) => ({ at: 34 + i * 7, from: [2, 16, 6], shot: shot({ look: "wave", dmg: 49, corr: 0.07, down: 0.55, speed: 6, home: 0.4 * DEG, radius: 3.4, grow: 0.12, life: 46, pierce: true }) })),
    },
  },
  melee: {
    n: swing("foghorn.n", "殴り 二段", [stage({ dmg: 66, corr: 0.2, down: 1.7, start: 15, camera: cam.cut(45, { rise: -5 }) }), stage({ dmg: 87, corr: 0.2, down: 1.3, start: 13, total: 48, hit: "knock", launch: [2.2, 0.6], camera: cam.finish(42, { rise: -9 }) })], { approach: 14, hold: 11.5, rush: 20, speed: 2.6 }),
    f: swing("foghorn.f", "押し蹴り", [stage({ dmg: 95, corr: 0.22, down: 2, start: 13, total: 46, hit: "knock", launch: [2.7, 0.5], lunge: 2, camera: cam.finish(40, { orbit: 46, dolly: 0.74, rise: -8 }) })], { approach: 14, hold: 11.5, rush: 24, speed: 2.8 }),
    s: swing("foghorn.s", "振り回し 二段", [stage({ dmg: 66, corr: 0.2, down: 1.7, start: 14, arc: 120 * DEG, camera: cam.cut(46, { rise: -6 }) }), stage({ dmg: 78, corr: 0.18, down: 1.3, start: 13, total: 46, arc: 120 * DEG, hit: "knock", launch: [1.2, 1], camera: cam.finish(40, { orbit: 52, rise: -8 }) })], { approach: 14, hold: 11.5, rush: 21, speed: 2.7 }),
    b: swing("foghorn.b", "踏みつけ", [stage({ dmg: 85, corr: 0.22, down: 2, start: 17, total: 48, hit: "hard", launch: [0.4, -1], camera: cam.finish(42, { orbit: 40, dolly: 0.8, rise: -13, roll: 4 }) })], { approach: 14, hold: 11.5, rush: 14, speed: 2.4 }),
    d: swing("foghorn.d", "体当たり", [stage({ dmg: 83, corr: 0.22, down: 1.8, start: 15, total: 44, hit: "knock", launch: [1, 1.1], lunge: 2.6, camera: cam.finish(38, { orbit: 48, dolly: 0.84, fov: 4 }) })], { approach: 14, hold: 11.5, rush: 26, speed: 3 }),
  },
};

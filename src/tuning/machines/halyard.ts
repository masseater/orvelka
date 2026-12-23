import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, flurry, launcher, muzzleShot, pointBlank, pounce, through } from "../forms.ts";
import { type MachineSpec, shot, spread, stage, swing } from "../moves.ts";

const flare = pointBlank("halyard.shot", "接舷灯火", "銃口を押し当てて撃つ。すぐ終わる強制ダウン", 9, [{ at: 9, from: [2.6, 13, 8], shot: muzzleShot({ look: "beam", dmg: 105, speed: 7.2 }) }]);
const fin = (life = 90) => shot({ look: "fin", kind: "fin", dmg: 48, corr: 0.18, down: 1.1, speed: 5, home: 4 * DEG, radius: 2.2, life });

export const halyard: MachineSpec = {
  id: "halyard", name: "HALYARD", kana: "ハリヤード", cost: 3000, role: "万能・前衛",
  creed: "帆を張るあいだだけ、誰よりも遠くへ走る",
  character: {
    plan: "着地を取りながら展帆を溜め、開いた10秒で前へ出て落とし切る",
    strong: ["どの距離にも手がある", "双帆フィン、間切り、呼び出しのどれからも主射で落ちられる", "展帆のあいだは主射が速くなり、格闘へ直接つながる"],
    weak: ["一手の威力が軽い", "展帆が溜まるまでは、逃げる相手を捕まえにくい", "弾く技も返す技もなく、懐に入られたら間切りで離れるしかない"],
    range: [78, 128],
    beats: ["sextant", "kedge"], fears: ["fresnel"],
    partner: "展帆の10秒に合わせて、もう一人の敵を足止めすること",
    unique: "格闘を溜めると帆を張り、10秒だけ速くなって主射とサブが変わる。攻める時間を自分で決める",
    assist: "KEDGE に後ろから撃たせ、前へ出るあいだの弾数を補う",
    style: { melee: 0.32, high: 0.3, hop: 0.5 },
  },
  hp: 700, dashes: 8, lock: 172, walk: 0.46, rise: 1.12, dash: 3.62, cruise: 2.0, turn: 5 * DEG, crawler: false,
  inertia: { hold: 0.994, push: 0.012, brake: 0.965, bend: 0.8 * DEG, low: 0.65 },
  modes: [{ name: "巻帆", speed: 1, dashes: 8 }, { name: "展帆", speed: 1.1, dashes: 9 }],
  charge: { shot: 105, melee: 110 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee"]],
    ["main", "fire", ["melee"], 1],
    ["sub", "fire", ["main", "spShot", "spMelee"]],
    ["spShot.side", "fire", ["main", "spMelee"]],
    ["spMelee", "start", ["step"]],
    ["spMelee", "start", ["melee"], 1],
    ["spMelee", "fire", ["main", "sub"]],
    ["chargeShot", "fire", ["spMelee"]],
    ["chargeMelee", "fire", ["main", "sub"]],
    ["melee", "hit", ["spMelee"], 1],
    ["melee.b", "hit", ["main"]],
  ],
  branches: [
    { from: STRINGS, press: "melee", lever: "fore", to: flurry("halyard.rush", "千灯", "その場で斬り続ける。威力は最大だが、動けない", 6, { dmg: 26 }, { dmg: 95 }) },
    { from: STRINGS, press: "melee", lever: "back", to: launcher("halyard.lift", "帆上げ", "真上へ打ち上げる。続けて接舷灯火が撃てる", { dmg: 70 }) },
    { from: STRINGS, press: "main", to: flare },
    { from: ["melee.lift"], stages: [1], press: "main", to: flare },
  ],
  actions: {
    main: [{
      id: "halyard.main", label: "灯火ライフル", help: "足を止めない基本の射撃", weapon: "shot", ammo: { max: 7, reload: 155, mode: "each" },
      use: { for: "poke", at: [24, 172], weight: 5 },
      start: 16, total: 34, move: "free", face: "arc",
      spawns: [{ at: 16, from: [2.6, 13, 8], shot: shot({ look: "beam", dmg: 69, speed: 7.2, home: 0.56 * DEG, radius: 1.2 }) }],
    }, {
      id: "halyard.main.sail", label: "帆走ライフル", help: "帆を張っているあいだの主射。太く速く、格闘へ直接つながる", weapon: "shot", feed: "halyard.main",
      use: { for: "poke", at: [20, 172], weight: 5 },
      start: 13, total: 30, move: "free", face: "arc",
      spawns: [{ at: 13, from: [2.6, 13, 8], shot: shot({ look: "beam", dmg: 76, speed: 8.4, home: 0.6 * DEG, radius: 1.6 }) }],
    }],
    sub: [{
      id: "halyard.sub", label: "双帆フィン", help: "左右から挟む2枚。主射とつなぐと足が落ちる", weapon: "shot", ammo: { max: 2, reload: 390, mode: "all" },
      use: { for: "poke", at: [30, 130], weight: 3 },
      start: 12, total: 40, move: "stop", slip: 0.965, face: "follow", camera: cam.wide(6, 28),
      spawns: [
        { at: 12, from: [-6, 15, 1], yaw: 62 * DEG, shot: fin() },
        { at: 14, from: [6, 15, 1], yaw: -62 * DEG, shot: fin() },
      ],
      lever: {
        side: {
          id: "halyard.sub.side", label: "片帆", help: "レバーの方向へ滑りながら1枚。避けながら出せる", weapon: "shot",
          use: { for: "ward", at: [20, 110], weight: 2 },
          start: 10, total: 36, move: "stop", slip: 0.97, face: "follow",
          glide: { from: 2, to: 18, speed: 2.8, toward: "lever", lift: 0.2 },
          spawns: [{ at: 10, from: [-6, 15, 1], yaw: 62 * DEG, shot: fin() }],
        },
      },
    }, {
      id: "halyard.sub.sail", label: "帆打ち", help: "帆をあおり、横一列の5枚を走らせる。曲がらない代わりに、横へ逃げる相手を捕まえる", weapon: "shot", ammo: { max: 2, reload: 300, mode: "all" },
      use: { for: "poke", at: [24, 150], weight: 3 },
      start: 12, total: 38, move: "stop", slip: 0.965, face: "follow", camera: cam.wide(6, 28, { dolly: 1.2 }),
      spawns: [-16, -8, 0, 8, 16].map((x) => ({ at: 12, from: [x, 11, 6], nose: 0, shot: shot({ look: "fin", dmg: 46, corr: 0.2, down: 1.3, speed: 5.8, home: 0, radius: 2.4, life: 36 }) })),
    }],
    spShot: {
      id: "halyard.spshot", label: "潮汐照射", help: "細く長い照射。着地に合わせる", weapon: "shot", ammo: { max: 1, reload: 960, mode: "all" },
      use: { for: "punish", at: [60, 190], weight: 2.6 },
      start: 26, total: 84, move: "stop", slip: 0.86, face: "follow", camera: cam.beam(26, 74),
      spawns: [{ at: 26, from: [2.6, 13, 9], shot: shot({ look: "laser", kind: "laser", dmg: 21, corr: 0.05, down: 0.42, speed: 17, home: 0.06 * DEG, radius: 1.7, life: 44, every: 3, hit: "stagger", pierce: true }) }],
      lever: {
        side: {
          id: "halyard.spshot.side", label: "ケッジ呼び出し", help: "横に並んで連射させる。すぐ主射を撃てば落ちられる", weapon: "special", ammo: { max: 2, reload: 520, mode: "all" },
          use: { for: "poke", at: [30, 150], weight: 2.4 },
          start: 8, total: 32, move: "stop", slip: 0.97, face: "keep", camera: cam.wide(2, 26),
          assist: [{
            unit: "kedge", style: "shoot", act: "kedge.main.a", from: [10, 2, 4], hp: 1, stay: 46,
            spawns: spread(6, (i) => ({ at: 10 + i * 5, from: [2.4, 11, 6], shot: shot({ look: "tracer", dmg: 17, corr: 0.07, down: 0.4, flinch: 0.34, speed: 6.2, home: 0.5 * DEG, radius: 0.8, life: 64 }) })),
          }],
        },
      },
    },
    spMelee: {
      id: "halyard.spmelee", label: "間切り", help: "レバーの方向へ鋭く切り返す。出だしで弾の狙いを外す", weapon: "special", cost: 1300,
      use: { for: "ward", at: [20, 200], weight: 1.4 },
      start: 5, total: 30, move: "stop", slip: 0.95, face: "follow", camera: [cam.charge(2, 18, { ease: 6, back: 18, dolly: 0.94, rise: -2, fov: 6 })],
      glide: { from: 2, to: 18, speed: 3.9, toward: "lever", lift: 0.15 }, evade: { from: 1, to: 9 },
      lever: {
        back: {
          id: "halyard.spmelee.back", label: "逆帆", help: "後ろへ跳ぶ。すぐ主射を撃てば落ちられる", weapon: "special", cost: 1000,
          use: { for: "flee", at: [0, 60], weight: 1.4 },
          start: 6, total: 32, move: "stop", slip: 0.97, face: "follow",
          glide: { from: 2, to: 22, speed: 3, toward: "lever", lift: 1.1 },
        },
      },
    },
    chargeShot: {
      id: "halyard.cs", label: "帆柱狙撃", help: "太く速い一撃。強制ダウン", weapon: "shot",
      use: { for: "punish", at: [70, 172], weight: 1.8 },
      start: 14, total: 52, move: "stop", slip: 0.93, face: "follow", camera: cam.snipe(14),
      spawns: [{ at: 14, from: [2.6, 13, 10], shot: shot({ look: "lance", dmg: 95, corr: 0.4, down: 5, hit: "hard", speed: 8.6, home: 0.2 * DEG, radius: 1.5 }) }],
    },
    chargeMelee: {
      id: "halyard.cm", label: "展帆", help: "10秒間、速度とダッシュ回数が増える", weapon: "special", ammo: { max: 1, reload: 1500, mode: "all", start: 0 },
      use: { for: "power", at: [60, 400], weight: 1.6 },
      start: 14, total: 26, move: "stop", slip: 0.95, face: "keep", mode: { set: 1, frames: 600 }, camera: cam.pose(24),
    },
    super: {
      id: "halyard.super", label: "満帆照射", help: "覚醒中の一度きり。前方を焼き払う", weapon: "shot",
      start: 38, total: 120, move: "stop", slip: 0.85, face: "follow", armor: { from: 1, to: 38 }, noDash: true, camera: cam.reveal(28, 104, { orbit: 28, focus: 0.4 }),
      spawns: [{ at: 38, from: [0, 14, 9], shot: shot({ look: "laser", kind: "laser", dmg: 29, corr: 0.04, down: 0.3, speed: 20, home: 0.1 * DEG, radius: 4.2, life: 58, every: 3, hit: "stagger", pierce: true }) }],
    },
  },
  melee: {
    n: swing("halyard.n", "灯刃 三段", [
      stage({ dmg: 75, corr: 0.2, down: 1.7, start: 11, camera: cam.cut(42) }),
      stage({ dmg: 64, corr: 0.15, down: 0.3, start: 9, camera: cam.cut(52) }),
      stage({ dmg: 90, corr: 0.13, down: 1, start: 12, total: 46, hit: "knock", launch: [2.1, 0.75], camera: cam.finish(38) }),
    ]),
    f: swing("halyard.f", "突き", [
      stage({ dmg: 38, corr: 0.1, down: 1.2, start: 9, reach: 16.5, arc: 34 * DEG, lunge: 2.2, camera: cam.cut(47, { dolly: 0.84 }) }),
      stage({ dmg: 75, corr: 0.18, down: 1.2, start: 7, total: 48, hit: "knock", launch: [2.6, 0.4], reach: 17.5, lunge: 2, camera: cam.finish(40, { orbit: 48, dolly: 0.78, fov: -7 }) }),
    ], { rush: 28, speed: 3.1 }),
    s: swing("halyard.s", "回り込み", [
      stage({ dmg: 69, corr: 0.18, down: 1.7, start: 11, arc: 95 * DEG, camera: cam.cut(47) }),
      stage({ dmg: 75, corr: 0.17, down: 1, start: 10, total: 44, hit: "knock", launch: [1.1, 1.15], camera: cam.finish(36) }),
    ], { bend: 5 * DEG, rush: 26 }),
    b: pounce("halyard.b", "帆降ろし", "跳び上がり、帆を畳んで頭上から斬り下ろす。当てれば主射につながる", { lift: 1.5, speed: 3, sink: 2.6 }, { dmg: 84 }),
    d: through("halyard.d", "抜き胴", 3.7, { dmg: 85, corr: 0.2, start: 15 }, { rush: 25, speed: 3.5 }),
  },
};

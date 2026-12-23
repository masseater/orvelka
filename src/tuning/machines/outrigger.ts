import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, launcher, muzzleShot, pointBlank, through } from "../forms.ts";
import { type MachineSpec, type ShotSpec, type Spawn, shot, sides, spread, stage, swing } from "../moves.ts";

const GUN: [number, number, number] = [5.8, 10.2, 9.4];
const AWAY: [number, number, number] = [30, 11, 4];
const ray = (o: Partial<ShotSpec> = {}): ShotSpec =>
  shot({ look: "laser", kind: "laser", dmg: 15, corr: 0.045, down: 0.3, speed: 17, home: 0.42 * DEG, radius: 1.5, life: 42, every: 3, pierce: true, ...o });
const round = (o: Partial<ShotSpec> = {}): ShotSpec => shot({ look: "bolt", dmg: 52, corr: 0.24, down: 1.35, speed: 6, home: 0.44 * DEG, radius: 1.1, life: 100, ...o });
const torpedo = (o: Partial<ShotSpec> = {}): ShotSpec => shot({ look: "torpedo", dmg: 28, corr: 0.13, down: 0.8, speed: 3.2, home: 1.5 * DEG, radius: 1, life: 150, blast: 4, ...o });
const salvo = (from: [number, number, number], at: number): Spawn[] =>
  spread(3, (i) => sides((s): Spawn => ({ at: at + i * 3, from: [s * (from[0] + (i - 1) * 0.95), from[1], from[2]], yaw: -s * (26 + i * 10) * DEG, pitch: (12 + i * 8) * DEG, shot: torpedo() }))).flat();

export const outrigger: MachineSpec = {
  id: "outrigger", draft: true, name: "OUTRIGGER", kana: "アウトリガー", cost: 2000, role: "砲撃・張り出し射撃",
  creed: "横へ張り出した分だけ、波に強い",
  character: {
    plan: "押し続ける砲で道をふさぎ、左右へ張り出した浮きから挟んで逃げ道を狭める",
    strong: ["主射を押し続けて、12発まで切れ目なく撃てる", "浮きを左右へ離せば、体から離れた2か所から撃てる", "左右から閉じる照射で、横へ逃げる相手を捕まえる"],
    weak: ["足が遅く、着地を狙われやすい", "浮きを離しているあいだは、近づかれると撃ち返しにくい", "格闘の威力が低い"],
    range: [84, 148],
    beats: ["skipjack", "kedge"], fears: ["limpet", "bollard"],
    partner: "近づく敵を引き受け、撃ち続ける時間を作ること",
    unique: "両腕の浮きを30m離れた所まで送り出し、そこから撃つ",
    assist: "呼ばない。離した浮きが横から撃つ",
    style: { melee: 0.12, high: 0.3, hop: 0.36, fly: 0.74 },
  },
  hp: 610, dashes: 6, lock: 180, walk: 0.42, rise: 1, dash: 3.1, cruise: 1.86, turn: 4.4 * DEG, crawler: false,
  inertia: { hold: 0.988, push: 0.01, brake: 0.96, bend: 0.6 * DEG, low: 0.66 },
  modes: [{ name: "抱え", speed: 1, dashes: 6 }, { name: "張り出し", speed: 0.95, dashes: 6 }],
  morph: {
    name: "双胴船", speed: 2.2, burst: 3.2, turn: 2.1 * DEG, climb: 0.7, dive: 0.95, cost: 620, drain: 16, slide: 22,
    arms: {
      main: {
        id: "outrigger.fly.main", label: "舷側砲", help: "変形中。左右の浮きから交互に、前寄りの向きへ撃ち続ける", weapon: "shot", feed: "outrigger.main",
        use: { for: "poke", at: [30, 170], weight: 5 },
        start: 9, total: 26, move: "free", face: "keep", loop: { from: 9, to: 24, swap: true },
        spawns: [{ at: 9, from: [6.4, 3.4, 6.7], nose: 38 * DEG, shot: round({ dmg: 47 }) }],
      },
      sub: {
        id: "outrigger.fly.sub", label: "艇首魚雷", help: "変形中。舳先の左右から短い魚雷を放つ", weapon: "shot", feed: "outrigger.sub",
        use: { for: "poke", at: [40, 170], weight: 3.6 },
        start: 10, total: 30, move: "free", face: "keep",
        spawns: salvo([3.7, 5.6, 4.4], 10),
      },
      spShot: {
        id: "outrigger.fly.spshot", label: "投下機雷", help: "変形中。真下へ機雷を落としていく。長く残り、着地をふさぐ", weapon: "shot", ammo: { max: 2, reload: 480, mode: "all" },
        use: { for: "setup", at: [0, 90], weight: 3.3 },
        start: 8, total: 34, move: "free", face: "keep",
        spawns: spread(3, (i): Spawn => ({ at: 8 + i * 9, from: [0, 3, -4], pitch: -70 * DEG, shot: shot({ look: "mine", kind: "mine", dmg: 58, corr: 0.25, down: 1.8, hit: "knock", speed: 1.4, home: 0, radius: 9, blast: 12, life: 260 }) })),
      },
      melee: through("outrigger.fly.melee", "腕木流し", 3.2, { dmg: 68, corr: 0.2, start: 13, reach: 17, arc: 110 * DEG, launch: [1, 1] }, { rush: 18, speed: 3.1 }),
    },
  },
  charge: { shot: 100, melee: 110 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee"]],
    ["sub", "fire", ["main", "spShot", "spMelee", "morph"]],
    ["spShot", "fire", ["main", "sub", "spMelee"]],
    ["spMelee", "fire", ["main", "sub", "morph"]],
    ["chargeShot", "fire", ["main", "sub", "spMelee"]],
  ],
  branches: [
    { from: STRINGS, press: "melee", lever: "back", to: launcher("outrigger.lift", "浮き上げ", "浮きを下から当てて真上へ打ち上げる", { dmg: 62, start: 12 }) },
    { from: STRINGS, press: "main", to: pointBlank("outrigger.shot", "抱え撃ち", "両方の浮きで挟んで撃つ。すぐ終わる強制ダウン", 12, sides((s) => ({ at: 12, from: [s * 4, 11, 7], shot: muzzleShot({ look: "bolt", dmg: 54, corr: 0.05, down: 2.5, speed: 6 }) }))) },
  ],
  actions: {
    main: [{
      id: "outrigger.main", label: "交互砲", help: "押しているあいだ、足を止めずに左右の砲が交互に撃ち続ける", weapon: "shot", ammo: { max: 12, reload: 72, mode: "each" },
      use: { for: "poke", at: [20, 180], weight: 5 },
      start: 13, total: 32, move: "free", face: "arc", arc: 80 * DEG, loop: { from: 13, to: 29, swap: true },
      spawns: [{ at: 13, from: GUN, shot: round() }],
    }, {
      id: "outrigger.main.away", label: "張り出し砲", help: "浮きを離しているとき。左右30mの所から交互に撃つ", weapon: "shot", feed: "outrigger.main",
      use: { for: "poke", at: [20, 180], weight: 5 },
      start: 13, total: 32, move: "free", face: "arc", arc: 120 * DEG, loop: { from: 13, to: 29, swap: true },
      spawns: [{ at: 13, from: AWAY, shot: round({ dmg: 47, home: 0.5 * DEG }) }],
    }],
    sub: [{
      id: "outrigger.sub", label: "短魚雷", help: "左右から3本ずつ。遅いが、大きく曲がって追い続ける", weapon: "shot", ammo: { max: 2, reload: 400, mode: "each" },
      use: { for: "poke", at: [40, 180], weight: 1.9 },
      start: 13, total: 40, move: "stop", slip: 0.95, face: "follow", camera: cam.wide(6, 36),
      spawns: salvo([3.7, 13.9, 1.6], 13),
    }],
    spShot: {
      id: "outrigger.spshot", label: "浮き送り", help: "両腕の浮きを左右へ送り出す。もう一度押すと呼び戻す", weapon: "special",
      use: { for: "power", at: [60, 400], weight: 0.67 },
      start: 8, total: 24, move: "stop", slip: 0.97, face: "keep", mode: { toggle: true }, camera: cam.wide(2, 22, { dolly: 1.2 }),
      lever: {
        fore: {
          id: "outrigger.spshot.fore", label: "挟み照射", help: "左右の浮きから細い照射を外へ開いて撃ち、相手へ向けて閉じる。横へ逃げる相手を捕まえる。浮きを離していれば、離れた所から挟む", weapon: "shot", ammo: { max: 1, reload: 900, mode: "all" },
          use: { for: "punish", at: [50, 180], weight: 2.4 },
          start: 22, total: 80, move: "stop", slip: 0.88, face: "follow", camera: cam.beam(22, 66, { orbit: 8, dolly: 1.12 }),
          spawns: sides((s) => ({ at: 22, from: [s * GUN[0], GUN[1], GUN[2]], away: [s * AWAY[0], AWAY[1], AWAY[2]], yaw: -s * 9 * DEG, shot: ray() })),
        },
      },
    },
    spMelee: {
      id: "outrigger.spmelee", label: "横揺れ", help: "浮きの重さで、レバーの向きへ体を振る", weapon: "special", ammo: { max: 2, reload: 420, mode: "each" }, cost: 650,
      use: { for: "flee", at: [0, 80], weight: 1 },
      start: 5, total: 28, move: "stop", slip: 0.97, face: "follow", camera: cam.wide(2, 24, { dolly: 1.1 }),
      glide: { from: 2, to: 22, speed: 3.1, toward: "lever", lift: 0.25 },
      lever: {
        back: {
          id: "outrigger.spmelee.back", label: "腕木払い", help: "腕木を振り回し、まわりの敵を弾き飛ばす", weapon: "special", cost: 700,
          use: { for: "ward", at: [0, 20], weight: 2 },
          start: 14, total: 46, move: "stop", slip: 0.94, face: "snap", camera: cam.wide(4, 34, { dolly: 1.06 }),
          blow: stage({ dmg: 70, corr: 0.2, down: 2, start: 14, active: 6, total: 46, reach: 19, arc: 180 * DEG, hit: "knock", launch: [2.2, 0.8] }),
        },
      },
    },
    chargeShot: {
      id: "outrigger.cs", label: "挟み砲", help: "左右の浮きから撃った2発が、相手のところで交わる", weapon: "shot",
      use: { for: "punish", at: [40, 180], weight: 2.2 },
      start: 16, total: 48, move: "stop", slip: 0.93, face: "follow", camera: cam.burst(16),
      spawns: sides((s) => ({ at: 16, from: [s * GUN[0], GUN[1], GUN[2]], away: [s * AWAY[0], AWAY[1], AWAY[2]], shot: shot({ look: "shell", dmg: 66, corr: 0.3, down: 2.5, hit: "knock", speed: 7.4, home: 0.3 * DEG, radius: 1.6, blast: 5 }) })),
    },
    super: {
      id: "outrigger.super", label: "両舷斉射", help: "覚醒中の一度きり。左右へ広げた浮きと胴の砲で撃ち込み続ける", weapon: "shot",
      start: 28, total: 124, move: "stop", slip: 0.88, face: "follow", armor: { from: 1, to: 28 }, noDash: true, camera: cam.reveal(20, 114, { dolly: 1.3 }),
      spawns: spread(7, (i) => sides((s): Spawn => ({ at: 28 + i * 9, from: [s * (18 + i * 2), 11, 4], shot: round({ dmg: 48, corr: 0.05, down: 0.42, speed: 6.8, home: 0.5 * DEG, radius: 1.5 }) }))).flat()
        .concat([{ at: 92, from: [0, 11, 3], shot: shot({ look: "lance", dmg: 112, corr: 0.1, down: 5, hit: "hard", speed: 8.6, home: 0.3 * DEG, radius: 2.2 }) }]),
    },
  },
  melee: {
    n: swing("outrigger.n", "浮き打ち 二段", [stage({ dmg: 58, corr: 0.2, down: 1.7, start: 14, camera: cam.cut(44) }), stage({ dmg: 72, corr: 0.18, down: 1.3, start: 13, total: 46, hit: "knock", launch: [2.1, 0.7], camera: cam.finish(38) })], { approach: 15, hold: 12.5, rush: 18, speed: 2.5 }),
    f: swing("outrigger.f", "舷当て", [stage({ dmg: 76, corr: 0.2, down: 1.9, start: 14, total: 46, hit: "knock", launch: [2.8, 0.5], lunge: 2, camera: cam.finish(38, { orbit: 48 }) })], { approach: 15, hold: 12.5, rush: 24, speed: 2.8 }),
    s: swing("outrigger.s", "腕木回し 二段", [stage({ dmg: 52, corr: 0.2, down: 1.7, start: 14, arc: 130 * DEG, reach: 17, camera: cam.cut(46) }), stage({ dmg: 62, corr: 0.18, down: 1.3, start: 13, total: 46, arc: 130 * DEG, reach: 17, hit: "knock", launch: [1.4, 1], camera: cam.finish(38, { orbit: 54 }) })], { approach: 16, hold: 13, rush: 16, speed: 2.4, bend: 4.4 * DEG }),
    b: swing("outrigger.b", "浮き伏せ", [stage({ dmg: 72, corr: 0.2, down: 2, start: 16, total: 46, hit: "hard", launch: [0.4, -0.9], camera: cam.finish(38, { orbit: 36, dolly: 0.9, rise: -10 }) })], { approach: 15, hold: 12.5, rush: 14, speed: 2.4 }),
    d: through("outrigger.d", "流し腕木", 3.1, { dmg: 70, corr: 0.2, start: 17, reach: 17, arc: 110 * DEG, launch: [1, 1] }, { rush: 20, speed: 3 }),
  },
};

import { DEG } from "../../sim/math.ts";
import { STRINGS, launcher, pounce } from "../forms.ts";
import { type MachineSpec, shot, sides, spread, stage, swing } from "../moves.ts";

export const fender: MachineSpec = {
  id: "fender", name: "FENDER", kana: "フェンダー", cost: 2000, role: "防御・返し技",
  creed: "ぶつかるために、やわらかくできている",
  character: {
    plan: "大きく遅い浮輪で道をふさぎ、撃たれた弾の勢いで弾んで懐へ入る",
    strong: ["構えで受けた弾の勢いで跳んで踏みつけ、着地の隙もない", "格闘を受け止めれば殴り返す", "防舷突進は撃たれても止まらない"],
    weak: ["弾が遅く、離れた相手にはまず当たらない", "構えを外すと大きな隙ができる", "撃ってこない相手には、弾む手がない"],
    range: [40, 86],
    beats: ["skipjack", "fid", "cutwater"], fears: ["kedge", "foghorn"],
    partner: "敵を自分の近くへ追い込むこと",
    unique: "受けた力で動く。弾を受ければ弾み、格闘を受ければ殴り返す",
    assist: "呼ばない。自分が相方の盾になる",
    exception: "後派生は打ち上げず、叩きつけて弾ませる。離れるより、その場で相方と追撃するほうが盾役に合う。射撃派生はない。弾が遅いので、すぐ終わる強制ダウンは特殊格闘派生の投げが受け持つ",
    style: { melee: 0.72, high: 0.18, hop: 0.35 },
  },
  hp: 630, dashes: 7, lock: 136, walk: 0.47, lift: { light: 0.78, float: 0.4 }, dash: 3.5, cruise: 1.95, turn: 5.4 * DEG, crawler: false,
  inertia: { ride: 0.9, steer: 0.85, low: 0.68 },
  modes: [{ name: "通常", speed: 1, dashes: 7 }],
  charge: { shot: 90, melee: 100 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee", "melee"]],
    ["sub", "fire", ["main", "spShot", "spMelee", "melee"]],
    ["spShot", "fire", ["main", "sub", "spMelee"]],
    ["spMelee", "start", ["step"]],
    ["spMelee.back", "fire", ["sub", "melee"]],
    ["chargeShot", "start", ["step"]],
  ],
  branches: [
    {
      from: STRINGS, press: "melee", lever: "fore",
      to: swing("fender.rush", "弾み殴り", [
        stage({ dmg: 30, corr: 0.04, down: 0.05, start: 7, leave: 8, stop: 3, launch: [0.3, 0], path: { way: "back", keys: [[0, 0, 8, 0], [7, 70, 25, 5]] } }),
        stage({ dmg: 30, corr: 0.04, down: 0.05, start: 7, leave: 8, stop: 3, launch: [0.3, 0], path: { way: "over", keys: [[0, 85, 8, 3], [3, 85, -3, 17], [8, 85, -23, 13]] } }),
        stage({ dmg: 30, corr: 0.04, down: 0.05, start: 7, leave: 5, stop: 3, launch: [0, 0], path: { way: "drop", keys: [[0, 85, -8, 0], [5, 85, -10, 0]] } }),
        stage({ dmg: 36, corr: 0.05, down: 0.1, start: 8, leave: 7, stop: 5, launch: [0, 1.6], path: { way: "rise", keys: [[0, 85, -7, 2], [7, 85, -8, 7]] } }),
        stage({ dmg: 40, corr: 0.06, down: 0.2, start: 9, leave: 13, stop: 6, hit: "bounce", launch: [0.2, -2.8], path: { way: "drop", keys: [[0, 85, -6, 6], [6, 85, -12, -14], [13, 85, -34, -14]] } }),
        stage({ dmg: 40, corr: 0.05, down: 0.2, start: 15, leave: 9, stop: 4, hit: "stun", launch: [0, 0], grip: { how: "drag", at: [0, 1, 7] }, path: { way: "carry", keys: [[-8, 85, -38, -15], [0, 85, -7, 0], [9, 85, 34, 0]] } }),
        stage({ dmg: 90, corr: 0.1, down: 5, start: 5, total: 46, stop: 11, hit: "hard", launch: [3.4, 0.8], path: { way: "carry", keys: [[0, 85, 52, 0], [12, 85, 62, 0]] } }),
      ], { help: "殴った反動で次の位置へ弾み、斜め、頭上、下から殴る。最後は体ごと押し切る", rush: 0, auto: true, hold: 11.5 }),
    },
    { from: STRINGS, press: "melee", lever: "back", to: launcher("fender.slam", "叩き伏せ", "地面へ叩きつけて弾ませる", { dmg: 80, start: 12, hit: "bounce", launch: [0.3, -1.4] }, { hold: 11.5 }) },
    {
      from: STRINGS, press: "spMelee",
      to: swing("fender.throw", "背負い投げ", [
        stage({ dmg: 20, corr: 0.05, down: 0.1, start: 9, active: 4, total: 40, hit: "stun", launch: [0, 0] }),
        stage({ dmg: 250, corr: 0.2, down: 5, start: 30, active: 5, total: 66, hit: "hard", launch: [-2.6, 1] }),
      ], { help: "つかんで後ろへ投げる。フェンダーでいちばん重い一撃。終わるまで何もできない", rush: 0, auto: true, noDash: true, hold: 9 }),
    },
  ],
  actions: {
    main: [{
      id: "fender.main", label: "浮輪", help: "大きくて遅い。避けにくく、置いておける", weapon: "shot", ammo: { max: 4, reload: 190, mode: "each" },
      use: { for: "poke", at: [18, 136], weight: 5 },
      start: 15, total: 36, move: "free", face: "arc",
      spawns: [{ at: 15, from: [-3.5, 10, 6], shot: shot({ look: "buoy", dmg: 74, corr: 0.3, down: 1.8, speed: 4, home: 0.8 * DEG, radius: 2.6, life: 120 }) }],
    }],
    sub: [{
      id: "fender.sub", label: "挟み浮輪", help: "左右から弧を描いて挟む", weapon: "shot", ammo: { max: 1, reload: 340, mode: "all" },
      use: { for: "poke", at: [24, 120], weight: 8.8 },
      start: 13, total: 42, move: "stop", slip: 0.96, face: "follow",
      spawns: sides((s) => ({ at: 13, from: [s * 4, 10, 3], yaw: -s * 48 * DEG, shot: shot({ look: "buoy", kind: "fin", dmg: 52, corr: 0.2, down: 1.3, speed: 4.1, home: 2.6 * DEG, radius: 2.4, life: 100 }) })),
    }],
    spShot: {
      id: "fender.spshot", label: "大浮輪", help: "行きと戻りの両方で押し流す", weapon: "shot", ammo: { max: 1, reload: 600, mode: "all" },
      use: { for: "poke", at: [24, 110], weight: 2 },
      start: 19, total: 48, move: "stop", slip: 0.94, face: "follow",
      spawns: [{ at: 19, from: [0, 10, 7], shot: shot({ look: "buoy", kind: "boomerang", dmg: 62, corr: 0.2, down: 1.5, speed: 3, home: 0.8 * DEG, radius: 4.6, life: 92, pierce: true, hit: "stagger" }) }],
    },
    spMelee: {
      id: "fender.spmelee", label: "受け構え", help: "弾を受けると、その勢いでレバーの方向へ弾んで踏みつける。格闘を受けると殴り返す", weapon: "special", cost: 500, ammo: { max: 2, reload: 300, mode: "each" },
      use: { for: "ward", at: [0, 150], weight: 2.5 },
      start: 3, total: 44, move: "stop", slip: 0.92, face: "snap", counter: { from: 3, to: 34 }, barrier: { from: 3, to: 34 },
      lever: {
        back: {
          id: "fender.spmelee.back", label: "かばい", help: "相方の所へ飛び、まわりの弾をまとめて受け止める", weapon: "special", cost: 700,
          use: { for: "cover", at: [0, 400], weight: 2 },
          start: 6, total: 64, move: "stop", slip: 0.9, face: "keep",
          glide: { from: 2, to: 34, speed: 4.2, toward: "ally", lift: 0.05 }, barrier: { from: 6, to: 54, around: true, dome: 17 },
        },
      },
    },
    chargeShot: {
      id: "fender.cs", label: "防舷突進", help: "射撃を受けても止まらずにぶつかる", weapon: "melee",
      use: { for: "punish", at: [20, 90], weight: 4 },
      start: 12, total: 58, move: "stop", slip: 0.92, face: "snap", armor: { from: 4, to: 40 },
      glide: { from: 8, to: 40, speed: 3.3, toward: "enemy", lift: 0, bend: 2.2 * DEG },
      blow: stage({ dmg: 100, corr: 0.3, down: 3, start: 12, active: 28, hit: "knock", launch: [2.8, 0.6], reach: 13, arc: 60 * DEG }),
    },
    super: {
      id: "fender.super", label: "総出し", help: "覚醒中の一度きり。浮輪で埋め尽くす", weapon: "shot",
      start: 30, total: 104, move: "stop", face: "follow", armor: { from: 1, to: 60 }, noDash: true,
      spawns: spread(12, (i) => ({ at: 30 + i * 5, from: [i % 2 ? 4 : -4, 11, 4], yaw: (((i * 5) % 7) - 3) * 8 * DEG, shot: shot({ look: "buoy", dmg: 48, corr: 0.08, down: 0.6, speed: 4.4, home: 1.2 * DEG, radius: 2.8, life: 120 }) })),
    },
  },
  counterShot: pounce("fender.bound", "弾み返し", "受けた弾の勢いで跳ね、レバーの方向へ落ちて踏みつける。地面でもう一度弾む", { up: 14, lift: 4.8, along: 3, hold: 0, speed: 3.6, sink: 5, bounce: 1.9, toward: "lever" }, { dmg: 84, down: 1.8, reach: 18, arc: 180 * DEG }, {
    cost: undefined, use: undefined, face: "lever", barrier: { from: 0, to: 12, around: true },
  }),
  counterBack: {
    id: "fender.back", label: "返し", help: "受け止めた相手を殴り飛ばす", weapon: "melee",
    start: 14, total: 44, move: "stop", slip: 0.9, face: "snap", armor: { from: 0, to: 20 },
    glide: { from: 2, to: 14, speed: 1.6, toward: "enemy", lift: 0, bend: 12 * DEG },
    blow: stage({ dmg: 120, corr: 0.3, down: 3, start: 14, active: 6, hit: "hard", launch: [3, 0.8], reach: 18, arc: 90 * DEG }),
  },
  melee: {
    n: swing("fender.n", "殴り 三段", [stage({ dmg: 62, corr: 0.2, down: 1.7, start: 12 }), stage({ dmg: 56, corr: 0.14, down: 0.3, start: 10 }), stage({ dmg: 84, corr: 0.15, down: 1.1, start: 13, total: 46, hit: "knock", launch: [2.6, 0.6] })], { approach: 14, hold: 11.5, rush: 24, speed: 2.8 }),
    f: swing("fender.f", "押し出し", [stage({ dmg: 86, corr: 0.22, down: 2, start: 10, total: 46, hit: "knock", launch: [3, 0.4], lunge: 2.4 })], { approach: 14, hold: 11.5, rush: 28, speed: 3 }),
    s: swing("fender.s", "ぶん回し", [stage({ dmg: 58, corr: 0.2, down: 1.7, start: 12, arc: 110 * DEG }), stage({ dmg: 20, corr: 0.05, down: 0.4, start: 11, hits: 3, every: 6, active: 20, end: { dmg: 36, hit: "knock", launch: [2, 0.8] }, total: 50, arc: 180 * DEG, reach: 15 })], { approach: 14, hold: 11.5, rush: 20, speed: 2.7, bend: 4.4 * DEG }),
    b: swing("fender.b", "踏みつけ", [stage({ dmg: 82, corr: 0.2, down: 2, start: 15, total: 46, hit: "hard", launch: [0.4, -1] })], { approach: 14, hold: 11.5, rush: 16 }),
    d: swing("fender.d", "体当たり", [stage({ dmg: 78, corr: 0.2, down: 1.7, start: 13, total: 42, hit: "knock", launch: [1.2, 1.1], lunge: 2.8 })], { approach: 14, hold: 11.5, rush: 30, speed: 3.2 }),
  },
};

import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, flurry, launcher, muzzleShot, pointBlank, through } from "../forms.ts";
import { type MachineSpec, type ShotSpec, shot, spread, stage, swing } from "../moves.ts";

const LAMP: [number, number, number] = [-2.6, 11.5, 6.4];
const lamp = (o: Partial<ShotSpec> = {}): ShotSpec => shot({ look: "beam", dmg: 70, speed: 7, home: 0.5 * DEG, radius: 1, ...o });
const stone = (o: Partial<ShotSpec> = {}): ShotSpec =>
  shot({ look: "stone", kind: "skim", dmg: 47, corr: 0.2, down: 1.2, speed: 4.5, home: 26 * DEG, hops: 5, radius: 1.7, life: 130, ...o });
const tide = shot({ look: "pool", kind: "pool", dmg: 0, speed: 0, home: 0, radius: 16, life: 480, slow: 24 });

export const skipjack: MachineSpec = {
  id: "skipjack", draft: true, name: "SKIPJACK", kana: "スキップジャック", cost: 2500, role: "変則機動・水切り",
  creed: "水面は、落ちる場所ではなく跳ねる場所",
  character: {
    plan: "地面に触れても着地せずに跳ね続け、ブーストが切れてからも撃ち、斬る",
    strong: ["レバーを入れたまま落ちると着地せずに跳ねるので、着地を待つ相手は撃つ時を失う", "ブーストを使わない水切りが、跳ねるたびに戻る", "地を走る石と、足を鈍らせる潮だまりで着地を取る"],
    weak: ["2500でいちばん耐久が低い", "1発の威力が低く、まとまった威力は格闘に頼る", "跳ね終わったところの着地は長い"],
    range: [48, 104],
    beats: ["fresnel", "bollard", "capstan"], fears: ["fender", "ballast", "outrigger", "cutwater", "halyard"],
    partner: "跳ね終わりの着地を見せないこと",
    unique: "地面で3回まで跳ね返り、跳ねるたびに向きを選べる。潮だまりを張れば、その上では何度でも跳ねられる",
    assist: "呼ばない。一人で敵のあいだを跳ね回る",
    style: { melee: 0.4, high: 0.28, hop: 0.72, fly: 0.67 },
  },
  hp: 580, dashes: 7, lock: 146, walk: 0.48, rise: 1.12, dash: 3.5, cruise: 1.98, turn: 5.6 * DEG, crawler: false,
  inertia: { hold: 0.992, push: 0.012, brake: 0.962, bend: 0.8 * DEG, low: 0.7 },
  skip: { times: 3, lift: 0.95, keep: 0.93, push: 1.35 },
  modes: [{ name: "通常", speed: 1, dashes: 7 }],
  morph: {
    name: "平底船", speed: 2.6, burst: 3.9, turn: 3.2 * DEG, climb: 0.8, dive: 1.2, cost: 700, drain: 17, slide: 20,
    arms: {
      main: {
        id: "skipjack.fly.main", label: "舳先灯", help: "変形中。前寄りの広い向きへ灯を撃つ", weapon: "shot", feed: "skipjack.main",
        use: { for: "poke", at: [26, 150], weight: 8.1 },
        start: 9, total: 26, move: "free", face: "keep",
        spawns: [{ at: 9, from: [-2.6, 4.7, 2], nose: 45 * DEG, shot: lamp({ dmg: 66 }) }],
      },
      sub: {
        id: "skipjack.fly.sub", label: "撒き石", help: "変形中。船底から石を2つ、舳先の向きへ滑らせる", weapon: "shot", feed: "skipjack.sub",
        use: { for: "punish", at: [30, 140], weight: 2 },
        start: 8, total: 24, move: "free", face: "keep",
        spawns: [-1, 1].map((s) => ({ at: 8, from: [s * 1.4, 3, 6], nose: 30 * DEG, shot: stone() })),
      },
      spShot: {
        id: "skipjack.fly.spshot", label: "撒き潮", help: "変形中。飛びながら、真下の地面へ潮だまりを落とす", weapon: "special", feed: "skipjack.spshot",
        use: { for: "setup", at: [0, 60], weight: 2 },
        start: 8, total: 22, move: "free", face: "keep",
        spawns: [{ at: 8, from: [0, 2, -2], shot: tide }],
      },
      melee: through("skipjack.fly.melee", "竜骨流し", 4, { dmg: 80, corr: 0.2, start: 11, reach: 15, launch: [0.9, 1.1] }, { rush: 26, speed: 3.9, bend: 3 * DEG }),
    },
  },
  charge: { shot: 85, melee: 100 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee", "melee"]],
    ["sub", "fire", ["main", "spMelee", "melee"]],
    ["spShot", "fire", ["main", "spMelee", "morph"]],
    ["spMelee", "start", ["main", "sub", "melee"]],
    ["spMelee", 8, ["spShot", "morph"]],
    ["chargeShot", "fire", ["sub", "spShot", "spMelee", "melee"]],
    ["melee", "hit", ["spMelee"]],
    ["melee.b", "fire", ["main", "spMelee"]],
  ],
  branches: [
    { from: STRINGS, press: "melee", lever: "fore", to: flurry("skipjack.rush", "跳ね魚", "跳ね回りながら竜骨で斬り続け、最後に突き飛ばす", 6, { dmg: 24, start: 6 }, { dmg: 98 }) },
    { from: STRINGS, press: "melee", lever: "back", to: launcher("skipjack.lift", "竿釣り", "竜骨を釣り竿のように振り上げて真上へ打ち上げる", { dmg: 66 }) },
    { from: STRINGS, press: "melee", lever: "side", to: through("skipjack.pass", "舟抜け", 3.8, { dmg: 78, corr: 0.18, down: 0.8, start: 12, launch: [0.7, 1.2] }, { help: "竜骨で斬りながら敵の脇を滑り抜ける。もう一人の敵から離れられる", rush: 0 }) },
    { from: STRINGS, press: "main", to: pointBlank("skipjack.shot", "灯の口", "灯を押し当てて撃つ。すぐ終わる強制ダウン", 9, [{ at: 9, from: LAMP, shot: muzzleShot({ look: "beam", dmg: 102, speed: 7 }) }]) },
  ],
  actions: {
    main: [{
      id: "skipjack.main", label: "探り灯", help: "足を止めない細い光。水切りの途中からも撃てる", weapon: "shot", ammo: { max: 6, reload: 165, mode: "each" },
      use: { for: "poke", at: [16, 146], weight: 7.2 },
      start: 14, total: 31, move: "free", face: "arc", arc: 120 * DEG,
      spawns: [{ at: 14, from: LAMP, shot: lamp() }],
    }],
    sub: [{
      id: "skipjack.sub", label: "水切り石", help: "地面を跳ねて走る石を3つ。跳ねるたびに相手へ向き直り、着地した足元を打つ", weapon: "shot", ammo: { max: 2, reload: 420, mode: "all" },
      use: { for: "punish", at: [26, 140], weight: 2.8 },
      start: 11, total: 38, move: "stop", slip: 0.96, face: "follow", camera: cam.wide(4, 32, { dolly: 1.12 }),
      spawns: spread(3, (i) => ({ at: 11, from: [(1 - i) * 1.4 + 1.2, 5.6, 6], yaw: (i - 1) * 13 * DEG, shot: stone() })),
    }],
    spShot: {
      id: "skipjack.spshot", label: "潮だまり", help: "足元の地面に半径16mの水たまりを8秒張る。入った敵は足が鈍る。自分はその上なら何度でも跳ねられる", weapon: "special", ammo: { max: 1, reload: 780, mode: "all" },
      use: { for: "setup", at: [16, 110], weight: 2 },
      start: 8, total: 26, move: "stop", slip: 0.97, face: "keep", camera: cam.wide(2, 20, { dolly: 1.08 }),
      spawns: [{ at: 8, from: [0, 1, 0], shot: tide }],
    },
    spMelee: {
      id: "skipjack.spmelee", label: "水切り", help: "ブーストを使わずにレバーの向きへ跳ぶ。地面で跳ねるか着地すると、また使える", weapon: "special", ammo: { max: 1, reload: 1, mode: "land" },
      use: { for: "flee", at: [0, 90], weight: 3 },
      start: 4, total: 24, move: "stop", slip: 0.98, face: "follow", camera: cam.wide(2, 22, { dolly: 1.1 }),
      glide: { from: 2, to: 22, speed: 3.6, toward: "lever", lift: 0.5 },
    },
    chargeShot: {
      id: "skipjack.cs", label: "漂い灯", help: "ゆっくり追う大きな灯を浮かべる。足が止まらず、どの技の途中からでも落ちられる", weapon: "shot",
      use: { for: "setup", at: [14, 130], weight: 2 },
      start: 12, total: 30, move: "free", face: "keep",
      spawns: [{ at: 12, from: [-1.8, 13, 6.4], shot: shot({ look: "lamp", dmg: 90, corr: 0.3, down: 2, hit: "stagger", speed: 3.1, home: 1 * DEG, radius: 2.4, life: 150 }) }],
    },
    super: {
      id: "skipjack.super", label: "大水切り", help: "覚醒中の一度きり。水切り石を海面へ撒き続け、最後に大岩を滑らせる", weapon: "shot",
      start: 28, total: 112, move: "stop", slip: 0.88, face: "follow", armor: { from: 1, to: 28 }, noDash: true, camera: cam.reveal(20, 100, { dolly: 1.24, rise: -8 }),
      spawns: spread(8, (i) => spread(3, (k) => ({ at: 28 + i * 6, from: [(1 - k) * 3, 6, 6] as [number, number, number], yaw: ((k - 1) * 15 + (((i * 3) % 5) - 2) * 4) * DEG, shot: stone({ dmg: 32, corr: 0.05, down: 0.4, speed: 5.2 }) }))).flat()
        .concat([{ at: 82, from: [0, 7, 8], yaw: 0, shot: stone({ dmg: 128, corr: 0.1, down: 5, hit: "hard", speed: 5.6, hops: 7, radius: 4.4, life: 150 }) }]),
    },
  },
  melee: {
    n: swing("skipjack.n", "竜骨 三段", [stage({ dmg: 62, corr: 0.2, down: 1.7, start: 11, camera: cam.cut(44) }), stage({ dmg: 52, corr: 0.12, down: 0.3, start: 9, camera: cam.cut(52) }), stage({ dmg: 78, corr: 0.12, down: 1, start: 11, total: 44, hit: "knock", launch: [1.8, 0.9], camera: cam.finish(40) })], { rush: 26, speed: 3.2, bend: 3.6 * DEG }),
    f: swing("skipjack.f", "舳先突き", [stage({ dmg: 80, corr: 0.2, down: 1.8, start: 11, total: 44, hit: "knock", launch: [2.4, 0.5], lunge: 2.2, camera: cam.finish(38, { orbit: 50, dolly: 0.8 }) })], { rush: 30, speed: 3.5 }),
    s: swing("skipjack.s", "回り込み 二段", [stage({ dmg: 60, corr: 0.2, down: 1.7, start: 11, arc: 100 * DEG, camera: cam.cut(48) }), stage({ dmg: 72, corr: 0.15, down: 1, start: 10, total: 44, arc: 100 * DEG, hit: "knock", launch: [1, 1.1], camera: cam.finish(40, { orbit: 54 }) })], { rush: 26, speed: 3.1, bend: 4.6 * DEG }),
    b: {
      id: "skipjack.b", label: "尾びれ返し", help: "振り向きざまに竜骨で払い、その勢いで後ろへ跳ねて離れる", weapon: "melee", cost: 400,
      use: { for: "ward", at: [0, 17], weight: 1.8 },
      start: 10, total: 38, move: "stop", slip: 0.95, face: "follow", camera: cam.wide(2, 32, { dolly: 1.06 }),
      glide: { from: 14, to: 32, speed: 2.8, toward: "lever", lift: 0.6 },
      blow: stage({ dmg: 74, corr: 0.2, down: 1.7, start: 10, active: 4, total: 38, reach: 16.5, arc: 110 * DEG, hit: "knock", launch: [1.6, 0.9], camera: cam.cut(40) }),
    },
    d: through("skipjack.d", "流し竜骨", 3.8, { dmg: 80, corr: 0.18, start: 14, launch: [0.8, 1.2] }, { rush: 28, speed: 3.7 }),
  },
};

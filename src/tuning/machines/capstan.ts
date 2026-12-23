import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, flurry, launcher, muzzleShot, pointBlank, through } from "../forms.ts";
import { type ActionDef, type MachineSpec, type ShotSpec, shot, spread, stage, swing } from "../moves.ts";

const GUN: [number, number, number] = [3.6, 12, 12];
const slug = (o: Partial<ShotSpec> = {}): ShotSpec => shot({ look: "lance", dmg: 84, corr: 0.3, down: 2, speed: 8.4, home: 0.4 * DEG, radius: 1.3, ...o });
const wound = (id: string, label: string, help: string, start: number, total: number, kick: number, o: Partial<ShotSpec>): ActionDef => ({
  id, label, help, weapon: "shot", feed: "capstan.main", use: { for: "poke", at: [24, 186], weight: 5 }, start, total, move: "free", face: "arc", arc: 85 * DEG, kick, mode: { set: 0 },
  spawns: [{ at: start, from: GUN, shot: slug(o) }],
});

export const capstan: MachineSpec = {
  id: "capstan", draft: true, name: "CAPSTAN", kana: "キャプスタン", cost: 3000, role: "重射撃・巻き上げ",
  creed: "回した数だけ、重いものが動く",
  character: {
    plan: "隙を見て巻胴を巻き、重くした一発で着地を撃つ。巻いた分をほどけば、速くなって攻められる",
    strong: ["巻いた数だけ、次の主射が重く、太く、速くなる", "巻いた分をほどくと足が速くなり、反動も消える", "変形して飛んでいるあいだにも巻ける"],
    weak: ["巻いているあいだは無防備で、撃てば緩みに戻る", "巻いていない主射は平凡", "重い一発ほど、反動で後ろへ下がる"],
    range: [92, 156],
    beats: ["kedge", "fresnel", "ballast"], fears: ["skipjack"],
    partner: "巻くための数秒を、敵の目を引いて作ること",
    unique: "棒を押して巻胴を3回まで巻く。巻いた分は、次の一発の重さにも、速く動く時間にも換えられる",
    assist: "呼ばない。巻く時間を相方に頼る",
    style: { melee: 0.2, high: 0.32, hop: 0.46, fly: 0.58 },
  },
  hp: 750, dashes: 8, lock: 186, walk: 0.45, rise: 1.08, dash: 3.5, cruise: 1.95, turn: 4.6 * DEG, crawler: false,
  inertia: { hold: 0.99, push: 0.01, brake: 0.962, bend: 0.6 * DEG, low: 0.65 },
  modes: [...["緩み", "一巻き", "二巻き", "三巻き"].map((name) => ({ name, speed: 0.98, dashes: 8 })), { name: "逆巻き", speed: 1.1, dashes: 9 }],
  morph: {
    name: "砲艦", speed: 2.95, burst: 4.2, turn: 1.8 * DEG, climb: 0.8, dive: 1.2, cost: 680, drain: 17, slide: 20,
    arms: {
      main: {
        id: "capstan.fly.main", label: "舳先砲", help: "変形中。舳先の向いた先へ撃つ。向きを合わせないと当たらない。巻胴は緩まない", weapon: "shot", feed: "capstan.main",
        use: { for: "poke", at: [40, 190], weight: 4 },
        start: 11, total: 34, move: "free", face: "keep", kick: 0.2,
        spawns: [{ at: 11, from: [0, 2.6, 12.3], nose: 12 * DEG, shot: slug({ dmg: 92, speed: 8.8 }) }],
      },
      sub: {
        id: "capstan.fly.sub", label: "空巻き", help: "変形中。飛びながら巻胴を1回巻く", weapon: "special", cost: 300, mode: { wind: 3 },
        use: { for: "power", at: [60, 400], weight: 2 },
        start: 14, total: 30, move: "free", face: "keep", pace: 0.88,
      },
      melee: through("capstan.fly.melee", "舳先当て", 4.4, { dmg: 92, corr: 0.2, start: 12, reach: 16, launch: [1.6, 1] }, { rush: 30, speed: 4.1, bend: 2 * DEG }),
    },
  },
  charge: { shot: 105, melee: 110 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee"]],
    ["sub", "fire", ["main", "sub", "spShot", "spMelee", "morph"]],
    ["spShot", "fire", ["main", "sub", "spMelee"]],
    ["spMelee", "fire", ["main", "sub", "spShot", "melee", "morph"]],
    ["chargeShot", "fire", ["main", "sub", "spMelee"]],
    ["melee", "hit", ["spMelee"]],
  ],
  branches: [
    { from: STRINGS, press: "melee", lever: "fore", to: flurry("capstan.rush", "空回し", "4本の棒で打ち据え続け、最後に突き飛ばす", 5, { dmg: 29 }, { dmg: 104 }) },
    { from: STRINGS, press: "melee", lever: "back", to: launcher("capstan.lift", "巻き上げ", "棒を引っかけて真上へ巻き上げる", { dmg: 70 }) },
    { from: STRINGS, press: "main", to: pointBlank("capstan.shot", "砲口当て", "大砲を押し当てて撃つ。すぐ終わる強制ダウン", 12, [{ at: 12, from: [3, 11, 9], shot: muzzleShot({ look: "lance", dmg: 124, speed: 8.8 }) }]) },
  ],
  actions: {
    main: [
      {
        id: "capstan.main", label: "巻き砲", help: "足を止めない一発。巻胴を巻いてから撃つと重くなる", weapon: "shot", ammo: { max: 4, reload: 270, mode: "each" },
        use: { for: "poke", at: [24, 186], weight: 2.4 },
        start: 15, total: 38, move: "free", face: "arc", arc: 85 * DEG, kick: 0.12,
        spawns: [{ at: 15, from: GUN, shot: slug() }],
      },
      wound("capstan.main.one", "一巻き砲", "一巻きのとき。太く速い一発。撃つと緩む", 16, 40, 0.3, { dmg: 108, down: 2.5, speed: 9, radius: 1.5 }),
      wound("capstan.main.two", "二巻き砲", "二巻きのとき。当たれば吹き飛ばす。撃つと緩む", 17, 43, 0.5, { dmg: 130, corr: 0.35, down: 3, hit: "knock", speed: 9.6, home: 0.38 * DEG, radius: 1.8 }),
      wound("capstan.main.three", "三巻き砲", "三巻きのとき。いちばん重い一発。反動で大きく下がり、撃つと緩む", 18, 47, 0.8, { dmg: 158, corr: 0.4, down: 4, hit: "knock", speed: 10.2, home: 0.36 * DEG, radius: 2.2 }),
      {
        id: "capstan.main.reverse", label: "ほどき砲", help: "逆巻きのとき。反動が消え、出が速くなる", weapon: "shot", feed: "capstan.main",
        use: { for: "poke", at: [24, 186], weight: 2.9 },
        start: 12, total: 29, move: "free", face: "arc", arc: 110 * DEG,
        spawns: [{ at: 12, from: GUN, shot: slug({ dmg: 84, speed: 8.8, home: 0.46 * DEG }) }],
      },
    ],
    sub: [{
      id: "capstan.sub", label: "巻き込み", help: "棒を押して巻胴を1回巻く。3回まで溜まり、次の主射が重くなる。まわりの敵は棒で払う", weapon: "special", cost: 600, mode: { wind: 3 },
      use: { for: "power", at: [44, 400], weight: 1.4 },
      start: 15, total: 36, move: "stop", slip: 0.95, face: "keep", camera: cam.wide(2, 32, { dolly: 1.08 }),
      blow: stage({ dmg: 66, corr: 0.2, down: 2, start: 8, active: 8, total: 36, reach: 16, arc: 180 * DEG, hit: "knock", launch: [2, 0.8] }),
      lever: {
        side: {
          id: "capstan.sub.side", label: "巻き流し", help: "横へ滑りながら巻胴を1回巻く", weapon: "special", cost: 800, mode: { wind: 3 },
          use: { for: "flee", at: [0, 120], weight: 1.6 },
          start: 13, total: 32, move: "stop", slip: 0.97, face: "follow", camera: cam.wide(2, 28, { dolly: 1.1 }),
          glide: { from: 2, to: 24, speed: 3, toward: "lever", lift: 0.2 },
        },
      },
    }],
    spShot: {
      id: "capstan.spshot", label: "絡め綱", help: "重りの付いた綱を投げて絡める。当たった相手は5秒のあいだ足が鈍る", weapon: "shot", ammo: { max: 1, reload: 480, mode: "all" },
      use: { for: "poke", at: [20, 140], weight: 3.9 },
      start: 13, total: 40, move: "stop", slip: 0.95, face: "follow",
      spawns: [{ at: 13, from: [-3, 12, 5], shot: shot({ look: "hook", dmg: 44, corr: 0.15, down: 0.8, speed: 6, home: 0.9 * DEG, radius: 1.4, slow: 300 }) }],
    },
    spMelee: {
      id: "capstan.spmelee", label: "逆巻き", help: "巻胴がほどける勢いで、レバーの向きへ滑る。巻いてあれば、1巻きにつき3.5秒のあいだ速くなり、主射の反動が消える", weapon: "special", cost: 700, mode: { release: 4, frames: 210 },
      use: { for: "power", at: [0, 170], weight: 2 },
      start: 7, total: 28, move: "stop", slip: 0.97, face: "follow", camera: cam.wide(2, 24, { dolly: 1.1 }),
      glide: { from: 2, to: 20, speed: 3.2, toward: "lever", lift: 0.2 },
    },
    chargeShot: {
      id: "capstan.cs", label: "芯抜き", help: "二人まとめて貫く長い一発。巻胴は緩まない", weapon: "shot",
      use: { for: "punish", at: [50, 200], weight: 9.6 },
      start: 16, total: 54, move: "stop", slip: 0.93, face: "follow", camera: cam.snipe(16),
      spawns: [{ at: 16, from: GUN, shot: shot({ look: "lance", dmg: 112, corr: 0.35, down: 3, hit: "knock", speed: 10.4, home: 0.16 * DEG, radius: 1.4, pierce: true }) }],
    },
    super: {
      id: "capstan.super", label: "総巻き戻し", help: "覚醒中の一度きり。巻胴を一気に逆回転させ、重い弾を8発撃ち込む", weapon: "shot",
      start: 30, total: 132, move: "stop", slip: 0.88, face: "follow", armor: { from: 1, to: 30 }, noDash: true, camera: cam.reveal(22, 120, { orbit: 18 }),
      spawns: spread(8, (i) => ({ at: 30 + i * 9, from: GUN, shot: slug(i < 7 ? { dmg: 70, corr: 0.08, down: 0.6, home: 0.5 * DEG, speed: 9 } : { dmg: 140, corr: 0.1, down: 5, hit: "hard", home: 0.4 * DEG, speed: 9.4, radius: 2.2 }) })),
    },
  },
  melee: {
    n: swing("capstan.n", "棒打ち 三段", [stage({ dmg: 72, corr: 0.2, down: 1.7, start: 13, reach: 15.5, camera: cam.cut(44) }), stage({ dmg: 62, corr: 0.12, down: 0.3, start: 10, reach: 15.5, camera: cam.cut(52) }), stage({ dmg: 90, corr: 0.12, down: 1, start: 12, total: 46, reach: 15.5, hit: "knock", launch: [2, 0.8], camera: cam.finish(40) })], { rush: 24, speed: 2.9 }),
    f: swing("capstan.f", "押し回し", [stage({ dmg: 92, corr: 0.2, down: 1.9, start: 13, total: 46, hit: "knock", launch: [2.7, 0.5], lunge: 2.1, camera: cam.finish(38, { orbit: 48, dolly: 0.82 }) })], { rush: 28, speed: 3.1 }),
    s: swing("capstan.s", "回し棒 二段", [stage({ dmg: 66, corr: 0.2, down: 1.7, start: 13, arc: 120 * DEG, reach: 16.5, camera: cam.cut(46) }), stage({ dmg: 82, corr: 0.15, down: 1, start: 11, total: 46, arc: 120 * DEG, reach: 16.5, hit: "knock", launch: [1.2, 1.1], camera: cam.finish(40, { orbit: 54 }) })], { rush: 22, speed: 2.8, bend: 4 * DEG }),
    b: swing("capstan.b", "棒落とし", [stage({ dmg: 80, corr: 0.2, down: 2, start: 15, total: 46, hit: "bounce", launch: [0.5, -1.1], camera: cam.finish(38, { orbit: 40, dolly: 0.86, rise: -12 }) })], { rush: 18 }),
    d: through("capstan.d", "巻き抜け", 3.6, { dmg: 88, corr: 0.2, start: 15, reach: 16, launch: [0.9, 1.1] }, { rush: 24, speed: 3.4 }),
  },
};

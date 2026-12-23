import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, flurry, launcher, muzzleShot, pointBlank, pounce, through } from "../forms.ts";
import { type MachineSpec, shot, spread, stage, swing } from "../moves.ts";

export const harpoon: MachineSpec = {
  id: "harpoon", name: "HARPOON", kana: "ハープーン", cost: 2500, role: "槍・中距離",
  creed: "投げた槍は、手ぶらの理由になる",
  character: {
    plan: "打ち上げ銛と腕銛で足を止め、大銛を投げて当てたら綱を伝って飛び込む",
    strong: ["背中から打ち上げる5本の銛が、相手の頭上から追いかける", "大銛投げは貫通し、当たると痺れさせる", "格闘の届く距離が全機でいちばん長く、先に触れる"],
    weak: ["格闘の威力が低い", "槍を投げているあいだは格闘が短くなる", "手繰りを切らすと槍が戻るまで9秒待つ"],
    range: [70, 120],
    beats: ["fid", "limpet"], fears: ["fender", "bollard"],
    partner: "槍が刺さって止まった敵を、一緒に追うこと",
    unique: "槍を投げると素手になり、主射とサブが変わる。手繰りで取り戻すと元へ戻る",
    assist: "呼ばない。投げた槍と綱が次の手になる",
    exception: "射撃派生は槍を手放し、素手になる。すぐ終わる強制ダウンの代わりに、槍が戻るまで格闘が短くなる",
    style: { melee: 0.4, high: 0.26, hop: 0.5 },
  },
  hp: 690, dashes: 7, lock: 158, walk: 0.47, rise: 1.06, dash: 3.5, cruise: 1.93, turn: 5.2 * DEG, crawler: false,
  inertia: { hold: 0.992, push: 0.011, brake: 0.965, bend: 0.7 * DEG, low: 0.65 },
  modes: [{ name: "槍", speed: 1, dashes: 7 }, { name: "素手", speed: 1.05, dashes: 8, reach: 0.78 }],
  charge: { shot: 85, melee: 105 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee", "melee"]],
    ["sub", "fire", ["spMelee", "melee"], 0],
    ["sub", "start", ["melee", "step"], 1],
    ["sub", "fire", ["main"], 1],
    ["spShot", "fire", ["main", "sub", "spMelee"]],
    ["spMelee", "start", ["melee", "step"]],
    ["spMelee", "fire", ["main", "sub", "spShot"]],
    ["chargeShot", "fire", ["spMelee", "melee"]],
    ["chargeShot", "last", ["main"]],
  ],
  branches: [
    { from: STRINGS, press: "melee", lever: "fore", to: flurry("harpoon.rush", "滅多突き", "その場で突き続ける。威力は高いが、動けない", 7, { dmg: 22, corr: 0.03, reach: 18, arc: 45 * DEG }, { dmg: 100, start: 16, reach: 19, launch: [3, 0.6] }, { hold: 15 }) },
    { from: STRINGS, press: "melee", lever: "back", to: launcher("harpoon.lift", "潮吹き", "真上へ打ち上げる", { dmg: 66, start: 11, reach: 17 }, { hold: 15 }) },
    {
      from: STRINGS, press: "spMelee",
      to: swing("harpoon.deep", "深打ち", [
        stage({ dmg: 40, corr: 0.05, down: 0.1, start: 10, active: 4, total: 40, reach: 18, arc: 45 * DEG, lunge: 1.8, hit: "stun", launch: [0.1, 0], camera: cam.cut(58, { dolly: 0.8, rise: -8 }) }),
        stage({ dmg: 12, corr: 0.02, down: 0.05, start: 8, hits: 5, every: 7, active: 32, total: 54, reach: 18, hit: "stun", launch: [0, 0], camera: cam.cut(72, { ease: 26, dolly: 0.7, rise: -11, focus: 0.5 }) }),
        stage({ dmg: 180, corr: 0.2, down: 5, start: 22, active: 5, total: 62, reach: 19, hit: "hard", launch: [3, 1], camera: cam.finish(56, { ease: 6, orbit: 50, dolly: 1.02, rise: -13, fov: 7, roll: 4 }) }),
      ], { help: "槍を深く刺して持ち上げ、吹き飛ばす。ハープーンでいちばん重い一撃。終わるまで何もできない", rush: 0, auto: true, noDash: true, hold: 15 }),
    },
    { from: STRINGS, press: "main", mode: 0, to: pointBlank("harpoon.shot", "打ち込み", "槍を打ち込んで手放す。すぐ終わる強制ダウンだが、素手になる", 9, [{ at: 9, from: [3, 13, 6], shot: muzzleShot({ look: "spear", dmg: 118, speed: 7.4 }) }], { feed: "harpoon.spshot", mode: { set: 1, frames: 540 } }) },
  ],
  actions: {
    main: [{
      id: "harpoon.main.a", label: "腕銛", help: "太い銛を1本撃つ。槍はそのまま", weapon: "shot", ammo: { max: 5, reload: 175, mode: "each" },
      use: { for: "poke", at: [20, 158], weight: 4.4 },
      start: 15, total: 34, move: "free", face: "arc",
      spawns: [{ at: 15, from: [-3, 13, 6], shot: shot({ look: "spear", dmg: 79, corr: 0.3, down: 1.8, speed: 6, home: 0.44 * DEG, radius: 1.1, life: 80 }) }],
    }, {
      id: "harpoon.main.b", label: "背負い銛", help: "背中の銛を2本続けて投げる", weapon: "shot", ammo: { max: 4, reload: 190, mode: "each" },
      use: { for: "poke", at: [20, 158], weight: 4.4 },
      start: 13, total: 34, move: "free", face: "arc",
      spawns: [0, 1].map((i) => ({ at: 13 + i * 6, from: [i ? -2.6 : 2.6, 14, 6], shot: shot({ look: "spear", dmg: 52, corr: 0.18, down: 1.1, speed: 6.4, home: 0.5 * DEG, radius: 1.1, life: 80 }) })),
    }],
    sub: [{
      id: "harpoon.sub.a", label: "石突き払い", help: "扇の風圧で近い射撃戦を断つ", weapon: "shot", ammo: { max: 1, reload: 330, mode: "all" },
      use: { for: "ward", at: [14, 80], weight: 2.4 },
      start: 14, total: 42, move: "stop", slip: 0.95, face: "snap", camera: cam.burst(14),
      spawns: [{ at: 14, from: [0, 12, 6], shot: shot({ look: "wave", dmg: 67, corr: 0.25, down: 2, hit: "knock", speed: 4.4, home: 0.2 * DEG, radius: 2.2, grow: 0.1, life: 24, pierce: true }) }],
    }, {
      id: "harpoon.sub.b", label: "綱伝い", help: "刺した槍の綱をたぐって相手へ飛び込む", weapon: "special", ammo: { max: 1, reload: 300, mode: "all" }, cost: 700,
      use: { for: "enter", at: [24, 130], weight: 3.4 },
      start: 6, total: 34, move: "stop", face: "snap", camera: [cam.charge(3, 27)],
      glide: { from: 3, to: 27, speed: 4.2, toward: "enemy", lift: 0, bend: 3 * DEG },
    }],
    spShot: {
      id: "harpoon.spshot", label: "大銛投げ", help: "握った槍を投げる。取り戻すまで素手になる", weapon: "shot", ammo: { max: 1, reload: 480, mode: "all" },
      use: { for: "punish", at: [40, 135], weight: 2.6 },
      start: 18, total: 46, move: "stop", slip: 0.95, face: "follow", mode: { set: 1, frames: 540 }, camera: cam.snipe(18, { dolly: 0.74, orbit: 20, rise: -8 }),
      spawns: [{ at: 18, from: [3, 14, 6], shot: shot({ look: "spear", dmg: 132, corr: 0.3, down: 2.5, hit: "stun", speed: 7.4, home: 0.4 * DEG, radius: 2, life: 60, pierce: true }) }],
      lever: {
        back: {
          id: "harpoon.spshot.back", label: "山なり投げ", help: "障害物を越えて落とす。落ちた所で弾ける", weapon: "shot",
          use: { for: "poke", at: [70, 170], weight: 1.2 },
          start: 18, total: 46, move: "stop", slip: 0.95, face: "follow", mode: { set: 1, frames: 540 }, camera: cam.snipe(18, { dolly: 0.8, orbit: 16, rise: -12 }),
          spawns: [{ at: 18, from: [3, 15, 4], shot: shot({ look: "spear", kind: "lob", dmg: 92, corr: 0.3, down: 2.5, hit: "knock", speed: 3.1, home: 0, radius: 2, blast: 11, life: 200 }) }],
        },
      },
    },
    spMelee: {
      id: "harpoon.spmelee", label: "手繰り", help: "レバーの方向へ滑りながら、投げた槍を引き戻す", weapon: "special", ammo: { max: 2, reload: 420, mode: "each" }, cost: 700,
      use: { for: "flee", at: [0, 140], weight: 1.2 },
      start: 8, total: 26, move: "stop", slip: 0.92, face: "follow", mode: { set: 0 },
      glide: { from: 2, to: 16, speed: 3.5, toward: "lever", lift: 0 },
    },
    chargeShot: {
      id: "harpoon.cs", label: "打ち上げ銛", help: "背中から5本を空へ打ち上げる。頭上から順に相手を追いかける", weapon: "shot",
      use: { for: "poke", at: [44, 170], weight: 2.2 },
      start: 14, total: 52, move: "stop", slip: 0.95, face: "follow", camera: cam.wide(8, 42, { rise: 4 }),
      spawns: spread(5, (i) => ({ at: 14 + i * 4, from: [i % 2 ? 2.6 : -2.6, 15, -3.5], yaw: (i % 2 ? -1 : 1) * (10 + i * 8) * DEG, pitch: (62 - i * 4) * DEG, shot: shot({ look: "missile", dmg: 41, corr: 0.12, down: 0.9, speed: 3.7, home: 1.8 * DEG, radius: 1.1, blast: 3, life: 130 }) })),
    },
    super: {
      id: "harpoon.super", label: "鯨落とし", help: "覚醒中の一度きり。高く跳び、槍ごと落ちる", weapon: "melee",
      start: 44, total: 92, move: "stop", slip: 0.97, face: "snap", armor: { from: 1, to: 50 }, noDash: true, ground: true, mode: { set: 0 }, camera: [{ from: 0, to: 2, ease: 0, dolly: 0.72, orbit: 160, rise: -6, fov: -8 }, { from: 2, to: 14, ease: 24, dolly: 0.56, orbit: 146, rise: -16, fov: -6 }, { from: 14, to: 16, ease: 0, dolly: 1, orbit: 30, rise: -10 }, { from: 16, to: 44, ease: 24, dolly: 1.2, orbit: 40, rise: -4 }, ...cam.finish(78, { orbit: 62, dolly: 0.95, rise: -10, roll: 4 })],
      glide: { from: 4, to: 46, speed: 3.4, toward: "enemy", lift: 1.5, bend: 4 * DEG },
      blow: stage({ dmg: 235, corr: 0.5, down: 5, start: 44, active: 8, hit: "hard", launch: [1.4, -1], reach: 20, arc: 180 * DEG }),
    },
  },
  melee: {
    n: swing("harpoon.n", "槍 三段", [stage({ dmg: 58, corr: 0.18, down: 1.7, start: 12, reach: 17, arc: 40 * DEG, lunge: 1.8, camera: cam.cut(44) }), stage({ dmg: 48, corr: 0.13, down: 0.3, start: 9, reach: 17, arc: 95 * DEG, camera: cam.cut(53) }), stage({ dmg: 74, corr: 0.13, down: 1, start: 13, total: 48, hit: "knock", launch: [2.3, 0.7], reach: 17.5, camera: cam.finish(40, { rise: -8 }) })], { rush: 26, speed: 3.1, approach: 17, hold: 15 }),
    f: swing("harpoon.f", "長突き", [stage({ dmg: 84, corr: 0.2, down: 2, start: 11, total: 46, hit: "knock", launch: [2.8, 0.5], reach: 20, arc: 28 * DEG, lunge: 2.6, camera: cam.finish(40, { orbit: 58, dolly: 0.84, fov: -5 }) })], { rush: 34, speed: 3.4, approach: 18, hold: 15 }),
    s: swing("harpoon.s", "大払い", [stage({ dmg: 62, corr: 0.18, down: 1.7, start: 12, arc: 130 * DEG, reach: 18, camera: cam.cut(48) }), stage({ dmg: 66, corr: 0.16, down: 1, start: 12, total: 46, hit: "knock", launch: [1.2, 1.1], arc: 130 * DEG, reach: 18, camera: cam.finish(40, { orbit: 58, dolly: 0.84 }) })], { rush: 22, bend: 4 * DEG, approach: 17, hold: 15 }),
    b: pounce("harpoon.b", "銛落とし", "跳び上がり、槍を真下へ向けて落ちる", { lift: 1.5, speed: 2.9, sink: 2.7 }, { dmg: 78, reach: 17.5, arc: 60 * DEG }),
    d: through("harpoon.d", "突き抜け", 3.7, { dmg: 78, down: 1.8, start: 15, total: 42, arc: 60 * DEG, launch: [1, 1], reach: 18 }, { rush: 26, speed: 3.5 }),
  },
};

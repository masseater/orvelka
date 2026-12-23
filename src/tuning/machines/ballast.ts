import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, flurry, launcher, muzzleShot, pointBlank, pounce, through } from "../forms.ts";
import { type MachineSpec, type ShotSpec, type Spawn, shot, sides, spread, stage, swing } from "../moves.ts";

const round = (dmg: number, o: Partial<ShotSpec> = {}): ShotSpec =>
  shot({ look: "tracer", dmg, corr: 0.045, down: 0.4, flinch: 0.34, speed: 6.4, home: 0.42 * DEG, radius: 0.8, life: 28, ...o });
const weight = (dmg: number, o: Partial<ShotSpec> = {}): ShotSpec =>
  shot({ look: "lob", dmg, corr: 0.25, down: 1.8, hit: "knock", speed: 4.8, home: 0.4 * DEG, radius: 2, blast: 7, life: 44, ...o });
const cargo = shot({ look: "lob", kind: "mine", dmg: 58, corr: 0.25, down: 2, hit: "knock", speed: 0, home: 0, radius: 8, blast: 11, life: 420 });
const GUN: [number, number, number] = [2.6, 11, 9.6];
const closing = (i: number): Spawn[] => sides((s) => ({ at: 12 + i * 3, from: [s * GUN[0], GUN[1], GUN[2]], yaw: -s * (30 - i * 5) * DEG, shot: round(16, { corr: 0.06, down: 0.5, flinch: 0.5, home: 0.3 * DEG, life: 26 }) }));

export const ballast: MachineSpec = {
  id: "ballast", draft: true, name: "BALLAST", kana: "バラスト", cost: 1500, role: "連射・重心変え",
  creed: "重い船ほど、まっすぐ沈まない",
  character: {
    plan: "二丁の連射銃を撃ち続け、重りの置き場所で、沈む速さ、銃、足のどれを取るかを選ぶ",
    strong: ["連射は3発でよろけ、撃ちながらどこへでも動ける", "重りを前へ積むと速く落ち、着地までの隙が短い", "重りを投げ捨てると12秒だけ足が速くなり、捨てた重りは爆弾になって残る"],
    weak: ["弾倉が空になるまで弾が戻らない", "前積みは速く沈むぶん、高い所から攻められない", "1発ごとの威力が全機でいちばん軽く、重い一発との撃ち合いに負ける"],
    range: [62, 122],
    beats: ["skipjack", "cutwater", "fid"], fears: ["capstan"],
    partner: "連射でよろけた相手に、重い一発を合わせること",
    unique: "4つの重りを前、後ろ、投げ捨てで動かす。前は速く沈み、後ろは銃の反動を押さえ、捨てると軽くなる",
    assist: "呼ばない。二丁で撃ち続ける",
    style: { melee: 0.26, high: 0.24, hop: 0.4, fly: 0.3 },
  },
  hp: 510, dashes: 6, lock: 152, walk: 0.45, rise: 1, dash: 3.14, cruise: 1.88, turn: 5.2 * DEG, crawler: false,
  inertia: { hold: 0.988, push: 0.011, brake: 0.96, bend: 0.7 * DEG, low: 0.66 },
  modes: [{ name: "前積み", speed: 0.97, dashes: 6, sink: 1.5 }, { name: "後ろ積み", speed: 0.99, dashes: 6 }, { name: "空船", speed: 1.13, dashes: 8 }],
  morph: {
    name: "砲台船", speed: 2.14, burst: 3.2, turn: 2.4 * DEG, climb: 0.72, dive: 1, cost: 650, drain: 17, slide: 18,
    arms: {
      main: {
        id: "ballast.fly.main", label: "舳先連射", help: "変形中。二丁をそろえて舳先の向きへ撃ち続ける", weapon: "shot", feed: "ballast.main",
        use: { for: "poke", at: [30, 140], weight: 5 },
        start: 6, total: 20, move: "free", face: "keep", loop: { from: 6, to: 11, least: 2 },
        spawns: sides((s) => ({ at: 6, from: [s * 2.7, 5.6, 5], nose: 26 * DEG, shot: round(11, { home: 0.3 * DEG }) })),
      },
      melee: {
        id: "ballast.fly.melee", label: "錨落とし", help: "変形中。重りを抱えて真下へ落ち、まわりを弾き飛ばす", weapon: "melee",
        use: { for: "enter", at: [0, 40], weight: 1.4 },
        start: 8, total: 52, move: "stop", face: "keep", slip: 0.9, camera: cam.wide(1, 40, { dolly: 1.12 }),
        dive: { from: 8, speed: 1.9, sink: 2.7 },
        blow: stage({ dmg: 84, corr: 0.2, down: 2, start: 8, active: 4, total: 40, reach: 16, arc: 180 * DEG, hit: "bounce", launch: [1.2, -1] }),
      },
    },
  },
  charge: { shot: 110, melee: 110 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee"]],
    ["sub", "fire", ["main", "spShot", "spMelee", "morph"]],
    ["spShot", "fire", ["main", "sub", "spMelee"]],
    ["spMelee", "fire", ["main", "sub", "spShot", "morph"]],
    ["chargeShot", "fire", ["main", "sub", "spShot"]],
  ],
  branches: [
    { from: STRINGS, press: "melee", lever: "fore", to: flurry("ballast.rush", "鉛の乱れ打ち", "重りを握った両手で殴り続け、最後に打ち抜く", 5, { dmg: 27 }, { dmg: 96 }) },
    { from: STRINGS, press: "melee", lever: "back", to: launcher("ballast.lift", "吊り上げ", "重りを振り上げて真上へ打ち上げる", { dmg: 64, start: 12 }) },
    { from: STRINGS, press: "main", to: pointBlank("ballast.shot", "鉛詰め", "重りを腹へ押し込んで撃ち抜く。すぐ終わる強制ダウン", 11, [{ at: 11, from: [0, 11, 6], shot: muzzleShot({ look: "lob", dmg: 102, speed: 4.8, blast: 7 }) }]) },
  ],
  actions: {
    main: [{
      id: "ballast.main", label: "二丁連射", help: "押しているあいだ、走りながら撃ち続ける。3発でよろける", weapon: "shot", ammo: { max: 60, reload: 330, mode: "all" },
      use: { for: "poke", at: [16, 150], weight: 5 },
      start: 9, total: 27, move: "free", face: "arc", arc: 115 * DEG, loop: { from: 9, to: 14, least: 3, swap: true },
      spawns: [{ at: 9, from: GUN, shot: round(14) }],
    }, {
      id: "ballast.main.aft", label: "据え撃ち", help: "後ろ積みのとき。反動が消え、速く正確に撃ち続ける", weapon: "shot", feed: "ballast.main",
      use: { for: "poke", at: [16, 176], weight: 5 },
      start: 9, total: 26, move: "free", face: "arc", arc: 100 * DEG, loop: { from: 9, to: 13, least: 3, swap: true },
      spawns: [{ at: 9, from: GUN, shot: round(14, { home: 0.55 * DEG, speed: 6.8, life: 34 }) }],
    }, {
      id: "ballast.main.light", label: "空撃ち", help: "空船のとき。どの向きへも撃てるが軽く、反動で後ろへ流れる", weapon: "shot", feed: "ballast.main",
      use: { for: "poke", at: [16, 130], weight: 5 },
      start: 8, total: 24, move: "free", face: "keep", kick: 0.07, loop: { from: 8, to: 12, least: 3, swap: true },
      spawns: [{ at: 8, from: GUN, shot: round(11, { flinch: 0.25, down: 0.34, life: 24 }) }],
    }],
    sub: [{
      id: "ballast.sub", label: "閉じ撃ち", help: "足を止め、左右の外側から正面へ弾の壁を閉じていく。横へ逃げる相手を捕まえる", weapon: "shot", ammo: { max: 2, reload: 420, mode: "all" },
      use: { for: "poke", at: [24, 130], weight: 2.6 },
      start: 12, total: 48, move: "stop", slip: 0.94, face: "follow", camera: cam.wide(6, 40, { dolly: 1.12 }),
      spawns: spread(7, closing).flat(),
    }],
    spShot: {
      id: "ballast.spshot", label: "積み替え", help: "重りを前と後ろで動かす。前は落ちるのが速くなり、後ろは銃が強くなる。空船のあいだは重りを呼び戻す", weapon: "special",
      use: { for: "power", at: [0, 400], weight: 0.5 },
      start: 7, total: 20, move: "stop", slip: 0.97, face: "keep", mode: { toggle: true }, camera: cam.pose(14, { ease: 6, back: 18, dolly: 0.84, orbit: -18, rise: -5, fov: 0 }),
      lever: {
        back: {
          id: "ballast.spshot.back", label: "投げ荷", help: "4つの重りをまとめて投げ捨てる。12秒だけ身軽になる。重りは地面に7秒残り、近づいた敵の足元で弾ける", weapon: "shot", ammo: { max: 1, reload: 720, mode: "all" },
          use: { for: "poke", at: [20, 110], weight: 1.4 },
          start: 13, total: 40, move: "stop", slip: 0.95, face: "follow", mode: { set: 2, frames: 720 }, camera: cam.burst(13),
          spawns: [-15, -5, 5, 15].map((a, i) => ({ at: 13 + (i % 2) * 3, from: [-a * 0.14, 9, 3], yaw: a * DEG, shot: weight(52, { kind: "lob", blast: undefined, life: 110, leave: cargo }) })),
        },
      },
    },
    spMelee: {
      id: "ballast.spmelee", label: "錘引き", help: "重りを放り、引かれる勢いでレバーの向きへ跳ぶ。跳んだ先に敵がいれば、重りごとぶつかる", weapon: "special", ammo: { max: 2, reload: 420, mode: "each" }, cost: 600,
      use: { for: "flee", at: [0, 80], weight: 1.8 },
      start: 6, total: 32, move: "stop", slip: 0.96, face: "lever", camera: cam.wide(2, 26, { dolly: 1.1 }),
      glide: { from: 2, to: 22, speed: 3.3, toward: "lever", lift: 0.2 },
      blow: stage({ dmg: 72, corr: 0.2, down: 2, start: 6, active: 16, total: 32, hit: "knock", launch: [1.4, 1], reach: 12.5, arc: 80 * DEG }),
      lever: {
        back: {
          id: "ballast.spmelee.back", label: "反動跳び", help: "二丁の反動でレバーの向きへ跳び退きながら撃つ", weapon: "shot", cost: 800,
          use: { for: "flee", at: [0, 70], weight: 1.4 },
          start: 5, total: 30, move: "stop", slip: 0.97, face: "follow", camera: cam.wide(2, 24, { dolly: 1.1 }),
          glide: { from: 2, to: 20, speed: 2.7, toward: "lever", lift: 1.25 },
          spawns: spread(3, (i) => sides((s): Spawn => ({ at: 5 + i * 4, from: [s * GUN[0], GUN[1], GUN[2]], shot: round(14, { flinch: 0.5 }) }))).flat(),
        },
      },
    },
    chargeShot: {
      id: "ballast.cs", label: "鉛玉", help: "重りを1つ振りかぶって投げつける。連射で止めた相手へつながる", weapon: "shot",
      use: { for: "punish", at: [14, 140], weight: 2.2 },
      start: 12, total: 44, move: "stop", slip: 0.93, face: "follow", camera: cam.burst(12),
      spawns: [{ at: 12, from: [3, 14, 6], shot: weight(90, { corr: 0.35, down: 3, speed: 5.8, home: 0.34 * DEG, radius: 2.2, blast: 8 }) }],
    },
    super: {
      id: "ballast.super", label: "総投錨", help: "覚醒中の一度きり。4つの重りが巨大な錘になって頭上から落ちる", weapon: "shot",
      use: { for: "punish", at: [16, 152], weight: 1 },
      start: 26, total: 92, move: "stop", face: "follow", armor: { from: 1, to: 40 }, noDash: true, camera: cam.reveal(20, 84, { dolly: 1.24, rise: -6 }),
      spawns: spread(4, (i) => ({ at: 26 + i * 9, over: 112, from: [[0, 7, -7, 0][i]!, 0, [0, 4, 4, 0][i]!], shot: weight(i < 3 ? 78 : 120, { corr: 0.12, down: i < 3 ? 0.9 : 5, hit: i < 3 ? "stagger" : "hard", speed: 5.4, home: 0, radius: 4, blast: 13, life: 60 }) })),
    },
  },
  melee: {
    n: swing("ballast.n", "鉛拳 二段", [stage({ dmg: 62, corr: 0.2, down: 1.7, start: 13, camera: cam.cut(44) }), stage({ dmg: 78, corr: 0.18, down: 1.3, start: 12, total: 45, hit: "knock", launch: [2.1, 0.7], camera: cam.finish(38) })], { approach: 14, hold: 11.5, rush: 22, speed: 2.8 }),
    f: swing("ballast.f", "錘突き", [stage({ dmg: 81, corr: 0.22, down: 1.9, start: 13, total: 46, hit: "knock", launch: [2.6, 0.4], lunge: 2.2, camera: cam.finish(38, { orbit: 48, dolly: 0.8 }) })], { approach: 14, hold: 11.5, rush: 25, speed: 3 }),
    s: swing("ballast.s", "振り子 二段", [stage({ dmg: 54, corr: 0.2, down: 1.7, start: 14, arc: 110 * DEG, reach: 15.5, camera: cam.cut(48) }), stage({ dmg: 66, corr: 0.18, down: 1.3, start: 12, total: 45, arc: 110 * DEG, reach: 15.5, hit: "knock", launch: [1.2, 1.1], camera: cam.finish(38, { orbit: 54 }) })], { approach: 14, hold: 11.5, rush: 18, speed: 2.6, bend: 4.4 * DEG }),
    b: pounce("ballast.b", "底荷落とし", "跳び上がり、重りを足元へ束ねて相手の上へ落ちる", { lift: 1.4, speed: 2.4, sink: 3.3 }, { dmg: 80, reach: 14.5 }),
    d: through("ballast.d", "流し錘", 3.4, { dmg: 73, corr: 0.2, start: 16, reach: 14.5, launch: [0.9, 1] }, { rush: 20, speed: 3.2, approach: 44 }),
  },
};

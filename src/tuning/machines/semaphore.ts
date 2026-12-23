import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, launcher, pointBlank, through } from "../forms.ts";
import { type AssistSpec, type MachineSpec, type ShotSpec, type Spawn, shot, spread, stage, swing } from "../moves.ts";

const raider = (from: [number, number, number]): AssistSpec => ({
  unit: "fid", style: "rush", act: "fid.f", from, hp: 50, stay: 60, speed: 4.6, bend: 2.8 * DEG, approach: 16,
  blow: stage({ dmg: 56, corr: 0.2, down: 1.8, start: 8, active: 5, total: 34, hit: "knock", launch: [0.7, 1.5], reach: 18, arc: 40 * DEG }),
});
const shell = (i: number, x: number, z: number, dmg: number): Spawn => ({ at: 14 + i * 7, over: 105 + i * 3, from: [x, 0, z], shot: shot({ look: "bolt", dmg, corr: 0.18, down: 1.4, speed: 3.6, home: 0, radius: 1.6, blast: 7, life: 60, hit: "stagger" }) });

const flare: ShotSpec = shot({
  look: "flare", kind: "drone", dmg: 0, speed: 4.4, home: 1, seek: 22, park: 70, radius: 1.8, life: 480, delay: 9999, hp: 1,
  relay: ["semaphore.sub", "semaphore.sub.side", "semaphore.sub.back", "semaphore.again", "semaphore.cs"],
  child: shot({ look: "flare", dmg: 31, corr: 0.15, down: 1, speed: 4.4, home: 2.4 * DEG, radius: 1.5, blast: 4, life: 90 }),
});

export const semaphore: MachineSpec = {
  id: "semaphore", name: "SEMAPHORE", kana: "セマフォア", cost: 1500, role: "指揮・高機動",
  creed: "合図ひとつで、空が落ちてくる",
  character: {
    plan: "号令で砲撃と味方を動かし、二人で三人分の手数を出す",
    strong: ["砲撃、突撃、盾の三つの号令を、敵と相方の位置で使い分けられる", "敵の頭上に浮かべた信号弾が、どの号令でも一斉に落ちる", "相方のブーストと弾を戻せる"],
    weak: ["自分の弾は主射しかない", "号令は1つの弾倉を分け合うので、続けては出せない", "耐久が全機でいちばん低く、懐に入られると持たない"],
    range: [90, 148],
    beats: ["limpet"], fears: ["cutwater", "fid"],
    partner: "号令に合わせて前へ出ること",
    unique: "信号弾を先に浮かべ、号令と一緒に落とす。攻める瞬間を自分で決める",
    assist: "FID の突撃と LIMPET の盾を呼び分ける。呼ぶことそのものが役割",
    exception: "射撃派生は銃を押し当てず、目の前へ砲撃を落とさせる。攻め手を号令でそろえるため",
    style: { melee: 0.34, high: 0.36, hop: 0.55 },
  },
  hp: 470, dashes: 7, lock: 166, walk: 0.5, rise: 1.1, dash: 3.36, cruise: 1.92, turn: 5.8 * DEG, crawler: false,
  inertia: { hold: 0.993, push: 0.013, brake: 0.965, bend: 1 * DEG, low: 0.65 },
  modes: [{ name: "通常", speed: 1, dashes: 7 }],
  charge: { shot: 100, melee: 110 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee"]],
    ["sub", "fire", ["main", "spShot", "spMelee"]],
    ["spShot", "fire", ["main", "sub", "spMelee"]],
    ["spMelee", "start", ["melee", "step"]],
    ["spMelee", "fire", ["main", "sub", "spShot"]],
    ["chargeShot", "fire", ["main", "sub", "spMelee"]],
  ],
  branches: [
    { from: STRINGS, press: "melee", lever: "back", to: launcher("semaphore.lift", "旗揚げ", "旗竿で真上へ打ち上げる", { dmg: 58, start: 10, reach: 15.5 }) },
    {
      from: STRINGS, press: "main",
      to: pointBlank("semaphore.shot", "直上砲撃", "旗を振り下ろし、目の前へ3発落とさせる。最後の1発で強制ダウン", 9, [0, 1, 2].map((i) => ({
        at: 9 + i * 4, over: 58, from: [0, 0, 0], shot: shot({ look: "bolt", dmg: 38, corr: 0.1, down: i < 2 ? 0.5 : 5, hit: i < 2 ? "stagger" : "hard", speed: 4.4, home: 0, radius: 2.4, blast: 7, life: 24 }),
      })), { total: 46 }),
    },
    {
      from: ["sub.side"], press: "sub", when: "fire",
      to: {
        id: "semaphore.again", label: "挟み撃ちの合図", help: "突撃の合図の途中でもう一度押すと、反対側からもフィッドが斬り込む", weapon: "special", feed: "semaphore.sub", join: true,
        use: { for: "poke", at: [30, 130], weight: 2.9 },
        start: 7, total: 32, move: "stop", slip: 0.97, face: "keep", camera: cam.wide(2, 26, { dolly: 1.2 }),
        assist: [raider([-9, 1, 4])],
      },
    },
  ],
  actions: {
    main: [{
      id: "semaphore.main", label: "旗先銃", help: "旗竿の先から撃つ", weapon: "shot", ammo: { max: 6, reload: 170, mode: "each" },
      use: { for: "poke", at: [24, 166], weight: 7.3 },
      start: 15, total: 34, move: "free", face: "arc", arc: 115 * DEG,
      spawns: [{ at: 15, from: [2.4, 12, 10], shot: shot({ look: "beam", dmg: 56, corr: 0.3, down: 1.8, speed: 6.8, home: 0.5 * DEG, radius: 1 }) }],
    }],
    sub: [{
      id: "semaphore.sub", label: "砲撃の合図", help: "相手の真上へ3発落とさせる", weapon: "shot", ammo: { max: 2, reload: 460, mode: "all" },
      use: { for: "poke", at: [20, 166], weight: 1.8 },
      start: 14, total: 44, move: "stop", slip: 0.96, face: "follow", camera: cam.wide(8, 40, { rise: -5 }),
      spawns: [shell(0, 0, 0, 46), shell(1, 5, 7, 46), shell(2, -5, -7, 46)],
      lever: {
        side: {
          id: "semaphore.sub.side", label: "突撃の合図", help: "フィッドが斬り込み、当てると打ち上げる", weapon: "special",
          use: { for: "poke", at: [30, 130], weight: 3.3 },
          start: 9, total: 34, move: "stop", slip: 0.97, face: "keep", camera: cam.wide(2, 28),
          assist: [raider([9, 1, 4])],
        },
        back: {
          id: "semaphore.sub.back", label: "盾の合図", help: "リンペットが前に立ち、弾を受け止める", weapon: "special",
          use: { for: "ward", at: [50, 200], weight: 1.6 },
          start: 8, total: 30, move: "stop", slip: 0.97, face: "keep", camera: cam.wide(2, 26),
          assist: [{ unit: "limpet", style: "guard", act: "limpet.spmelee", from: [0, 0, 11], hp: 190, stay: 200, speed: 2.4, shield: true }],
        },
      },
    }],
    spShot: {
      id: "semaphore.spshot", label: "信号弾", help: "3発を打ち上げ、敵の頭上に浮かべておく。次に号令を出すと一斉に落ちて追いかける", weapon: "shot", ammo: { max: 1, reload: 660, mode: "all" },
      use: { for: "setup", at: [40, 200], weight: 2.4 },
      start: 14, total: 40, move: "stop", slip: 0.96, face: "follow", camera: cam.wide(6, 34, { rise: 4 }),
      spawns: spread(3, (i) => ({ at: 14 + i * 4, from: [2.4, 19, 2], shot: flare })),
      lever: {
        back: {
          id: "semaphore.spshot.back", label: "補給の合図", help: "相方のブーストと弾を回復する", weapon: "special", ammo: { max: 1, reload: 900, mode: "all" },
          use: { for: "aid", at: [0, 400], weight: 1 },
          start: 16, total: 40, move: "stop", slip: 0.96, face: "keep", aid: { boost: 0.4, ammo: 2 }, camera: cam.pose(32, { ease: 12, dolly: 0.82, orbit: 24, rise: -7 }),
        },
      },
    },
    spMelee: {
      id: "semaphore.spmelee", label: "旗返し", help: "旗を翻して弾の狙いを外しながら、レバーの方向へ流れる", weapon: "special", ammo: { max: 2, reload: 400, mode: "each" }, cost: 800,
      use: { for: "ward", at: [0, 200], weight: 1.4 },
      start: 4, total: 26, move: "stop", slip: 0.92, face: "follow", evade: { from: 1, to: 10 },
      glide: { from: 2, to: 17, speed: 3.6, toward: "lever", lift: 0 },
    },
    chargeShot: {
      id: "semaphore.cs", label: "一斉砲撃", help: "相手を中心に5発が横一列に落ちる", weapon: "shot",
      use: { for: "punish", at: [30, 166], weight: 2 },
      start: 16, total: 48, move: "stop", slip: 0.95, face: "follow", camera: cam.wide(6, 42, { rise: -5 }),
      spawns: [-2, -1, 0, 1, 2].map((i) => ({ at: 16, over: 100 + Math.abs(i) * 5, from: [i * 11, 0, 0], shot: shot({ look: "bolt", dmg: 48, corr: 0.25, down: 2, speed: 4.2, home: 0, radius: 1.6, blast: 7, life: 60, hit: "knock" }) })),
    },
    super: {
      id: "semaphore.super", label: "全艦に告ぐ", help: "覚醒中の一度きり。空から降り注ぐ艦砲射撃", weapon: "shot",
      start: 26, total: 112, move: "stop", face: "follow", armor: { from: 1, to: 40 }, noDash: true, camera: cam.reveal(20, 104, { dolly: 1.25, rise: -7 }),
      spawns: spread(16, (i) => ({ at: 26 + i * 5, over: 100, from: [(((i * 5) % 7) - 3) * 3.4, 0, (((i * 3) % 7) - 3) * 3.4], shot: shot({ look: "bolt", dmg: 52, corr: 0.08, down: 0.7, speed: 5, home: 0, radius: 2, blast: 9, life: 60 }) })),
    },
  },
  melee: {
    n: swing("semaphore.n", "旗打ち 三段", [stage({ dmg: 50, corr: 0.18, down: 1.7, start: 11, reach: 15.5, camera: cam.cut(44) }), stage({ dmg: 44, corr: 0.13, down: 0.3, start: 8, reach: 15.5, camera: cam.cut(53) }), stage({ dmg: 66, corr: 0.14, down: 1, start: 12, total: 44, hit: "knock", launch: [2, 0.8], reach: 15.5, camera: cam.finish(38) })], { rush: 27, speed: 3.25, approach: 16, hold: 14 }),
    f: swing("semaphore.f", "竿突き", [stage({ dmg: 66, corr: 0.2, down: 1.8, start: 9, total: 44, hit: "knock", launch: [2.5, 0.4], reach: 17.5, arc: 32 * DEG, lunge: 2.2, camera: cam.finish(38, { orbit: 50, dolly: 0.74, fov: -5 }) })], { rush: 29, speed: 3.35, approach: 16, hold: 14 }),
    s: swing("semaphore.s", "翻し 二段", [stage({ dmg: 47, corr: 0.18, down: 1.7, start: 11, arc: 115 * DEG, reach: 15.5, camera: cam.cut(46) }), stage({ dmg: 56, corr: 0.17, down: 1, start: 9, total: 42, arc: 115 * DEG, hit: "knock", launch: [1, 1.2], reach: 15.5, camera: cam.finish(36, { orbit: 56, dolly: 0.84, fov: 0 }) })], { rush: 25, speed: 3.2, bend: 5 * DEG, approach: 16, hold: 14 }),
    b: swing("semaphore.b", "掲揚", [stage({ dmg: 62, corr: 0.2, down: 1.7, start: 12, total: 40, hit: "knock", launch: [0.3, 1.8], reach: 15.5, camera: cam.loft(34) })], { rush: 18, approach: 16, hold: 14 }),
    d: through("semaphore.d", "流し旗", 3.6, { dmg: 60, corr: 0.2, start: 14, reach: 15.5, launch: [0.6, 1.2] }, { rush: 23, speed: 3.4 }),
  },
};

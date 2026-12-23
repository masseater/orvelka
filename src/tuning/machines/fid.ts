import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, flurry, launcher, muzzleShot, pointBlank, through } from "../forms.ts";
import { type MachineSpec, shot, spread, stage, swing } from "../moves.ts";

export const fid: MachineSpec = {
  id: "fid", name: "FID", kana: "フィッド", cost: 3000, role: "格闘・高機動",
  creed: "ほどけない結び目は、まだ見つかっていない",
  character: {
    plan: "抜け綱で向きを変えながら懐へ入り、格闘の途中でも抜けて相手の迎撃を空振りさせる",
    strong: ["慣性ジャンプが全機でいちばん遠くへ伸びる", "格闘が当たればジャンプで抜けて攻め直せる", "抜け綱から主射を撃てば、滑りながら落ちる"],
    weak: ["抜け綱を2回使い切ると、近づく手がダッシュだけになる", "赤ロックが全機でいちばん短い", "近い間合いで待つ相手には、踏み込みを止められる"],
    range: [30, 66],
    beats: ["limpet", "fresnel", "semaphore", "halyard"], fears: ["kedge", "cutwater", "fender", "harpoon", "ballast"],
    partner: "敵の足を止め、自分から目をそらさせること",
    unique: "抜け綱は格闘の途中からも出る。滑る向きをレバーで選び、当てる角度を作り直す",
    assist: "呼ばない。一人で敵の周りを回るのが強み",
    style: { melee: 0.95, high: 0.24, hop: 0.7 },
  },
  hp: 760, dashes: 8, lock: 128, walk: 0.5, rise: 1.14, dash: 3.68, cruise: 2.02, turn: 5.8 * DEG, crawler: false,
  inertia: { hold: 0.9965, push: 0.014, brake: 0.96, bend: 1.2 * DEG, low: 0.6 },
  modes: [{ name: "通常", speed: 1, dashes: 8 }],
  charge: { shot: 85, melee: 100 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee", "melee"]],
    ["sub", "fire", ["spMelee", "melee"]],
    ["spShot", "fire", ["sub", "spMelee", "melee"]],
    ["spMelee", "start", ["melee", "step"]],
    ["spMelee", "fire", ["main", "sub", "spShot"]],
    ["chargeShot", "fire", ["spMelee", "melee"]],
    ["melee", "start", ["spMelee"]],
    ["melee", "hit", ["jump"]],
  ],
  branches: [
    { from: STRINGS, press: "melee", lever: "fore", to: flurry("fid.rush", "千本解き", "その場で突き続ける。威力は最大だが、動けない", 4, { dmg: 15, corr: 0.016, down: 0.02, hits: 3, every: 3, active: 9, reach: 16.5 }, { dmg: 98, start: 13, reach: 16.5 }) },
    { from: STRINGS, press: "melee", lever: "back", to: launcher("fid.lift", "結び上げ", "真上へ打ち上げる。ジャンプで追いかけられる", { dmg: 64, start: 9, reach: 15.5 }) },
    { from: STRINGS, press: "melee", lever: "side", to: through("fid.pass", "すり抜け", 4, { dmg: 72, corr: 0.15, down: 0.8, start: 8, reach: 15.5 }, { help: "斬りながら敵の後ろへ抜ける。もう一人の敵から離れられる", rush: 0 }) },
    { from: STRINGS, press: "main", to: pointBlank("fid.shot", "打ち付け針", "針を3本打ち込む。すぐ終わる強制ダウン", 8, [0, 1, 2].map((i) => ({ at: 8 + i * 3, from: [-3, 13, 6], shot: muzzleShot({ look: "needle", dmg: 34, corr: 0.08, down: i < 2 ? 0.5 : 5, hit: i < 2 ? "stagger" : "hard", speed: 7 }) }))) },
    {
      from: ["spMelee.back"], press: "melee", when: "start",
      to: {
        id: "fid.drop", label: "落とし解き", help: "跳んだ所から斬り下ろす", weapon: "melee",
        use: { for: "enter", at: [14, 60], weight: 1.6 },
        start: 18, total: 48, move: "stop", slip: 0.96, face: "snap", ground: true, camera: [cam.charge(2, 18, { orbit: 30, rise: -9 }), ...cam.finish(42)],
        glide: { from: 2, to: 21, speed: 3.6, toward: "enemy", lift: 0.5, bend: 3 * DEG },
        blow: stage({ dmg: 82, corr: 0.2, down: 1.8, start: 18, active: 7, hit: "knock", launch: [0.8, 1], reach: 16.5, arc: 85 * DEG }),
      },
    },
  ],
  actions: {
    main: [{
      id: "fid.main", label: "投げ針", help: "細く速い針。横や後ろの敵にも足を止めずに撃てる", weapon: "shot", ammo: { max: 5, reload: 160, mode: "each" },
      use: { for: "poke", at: [16, 125], weight: 3.6 },
      start: 13, total: 32, move: "free", face: "arc", arc: 125 * DEG,
      spawns: [{ at: 13, from: [-3, 13, 6], shot: shot({ look: "needle", dmg: 64, corr: 0.25, down: 1.6, speed: 7, home: 0.4 * DEG, radius: 0.8, life: 70 }) }],
    }],
    sub: [{
      id: "fid.sub", label: "縫い止め", help: "当たると縫い付けて動きを止める", weapon: "shot", ammo: { max: 1, reload: 400, mode: "all" },
      use: { for: "poke", at: [18, 110], weight: 2.8 },
      start: 14, total: 40, move: "stop", slip: 0.96, face: "follow", camera: cam.snipe(14, { dolly: 0.88, orbit: 0, fov: -5 }),
      spawns: [{ at: 14, from: [-3, 13, 6], shot: shot({ look: "needle", dmg: 30, corr: 0.15, down: 0.5, hit: "stun", speed: 6.6, home: 0.7 * DEG, radius: 1.3, life: 48 }) }],
    }],
    spShot: {
      id: "fid.spshot", label: "散らし針", help: "5本が開いてから相手へ集まる", weapon: "shot", ammo: { max: 1, reload: 560, mode: "all" },
      use: { for: "poke", at: [24, 120], weight: 8.8 },
      start: 14, total: 42, move: "stop", slip: 0.96, face: "follow", camera: cam.wide(6, 32),
      spawns: spread(5, (n) => n - 2).map((i) => ({ at: 14, from: [i * 1.4, 15, 2], yaw: i * 26 * DEG, pitch: (26 - Math.abs(i) * 6) * DEG, shot: shot({ look: "needle", kind: "fin", dmg: 33, corr: 0.1, down: 0.8, speed: 4.6, home: 3.2 * DEG, radius: 1.2, life: 80 }) })),
    },
    spMelee: {
      id: "fid.spmelee", label: "抜け綱", help: "レバーの方向へ鋭く滑る。格闘の途中からも出せる", weapon: "special", ammo: { max: 2, reload: 330, mode: "each" }, cost: 760,
      use: { for: "enter", at: [26, 110], weight: 1.6 },
      start: 4, total: 22, move: "stop", slip: 0.9, face: "follow", camera: [cam.charge(2, 15, { ease: 6, back: 18, dolly: 0.94, rise: -2, fov: 6 })],
      glide: { from: 2, to: 15, speed: 4.1, toward: "lever", lift: 0 },
      lever: {
        back: {
          id: "fid.spmelee.back", label: "解き返り", help: "後ろへ高く跳んで格闘の上を抜ける", weapon: "special", cost: 900,
          use: { for: "flee", at: [0, 34], weight: 2 },
          start: 5, total: 30, move: "stop", slip: 0.95, face: "follow", camera: cam.wide(2, 22, { dolly: 1.1 }),
          glide: { from: 2, to: 21, speed: 2.8, toward: "lever", lift: 1.5 },
        },
      },
    },
    chargeShot: {
      id: "fid.cs", label: "通し針", help: "壁際まで貫く一本", weapon: "shot",
      use: { for: "punish", at: [40, 125], weight: 3.8 },
      start: 13, total: 46, move: "stop", slip: 0.94, face: "follow", camera: cam.snipe(13),
      spawns: [{ at: 13, from: [2.6, 13, 9], shot: shot({ look: "spear", dmg: 104, corr: 0.35, down: 3, hit: "knock", speed: 8.4, home: 0.2 * DEG, radius: 1.3, life: 60, pierce: true }) }],
    },
    super: {
      id: "fid.super", label: "総解き", help: "覚醒中の一度きり。すれ違いながら斬り続ける", weapon: "melee",
      start: 24, total: 106, move: "stop", face: "snap", armor: { from: 1, to: 58 }, noDash: true, camera: [...cam.reveal(14, 46, { orbit: 36, dolly: 1.05 }), { from: 46, to: 96, ease: 20, back: 34, orbit: 70, dolly: 1.05, rise: -4, focus: 0.5, hit: true }],
      glide: { from: 6, to: 58, speed: 4.1, toward: "enemy", lift: 0, bend: 4.4 * DEG },
      blow: stage({ dmg: 25, corr: 0.045, down: 0.33, start: 24, active: 60, hits: 12, every: 5, end: { dmg: 76, down: 5, hit: "hard", launch: [2.8, 0.9] }, hit: "stagger", launch: [0.6, 0.15], reach: 17.5, arc: 120 * DEG }),
    },
  },
  melee: {
    n: swing("fid.n", "解き 四段", [
      stage({ dmg: 68, corr: 0.18, down: 1.7, start: 9, reach: 15.5, camera: cam.cut(44) }),
      stage({ dmg: 48, corr: 0.12, down: 0.3, start: 7, reach: 15.5, camera: cam.cut(55) }),
      stage({ dmg: 25, corr: 0.04, down: 0.15, start: 7, hits: 3, every: 4, active: 13, total: 34, reach: 16.5, lunge: 1.6, camera: cam.cut(68, { ease: 14, dolly: 0.84, focus: 0.5 }) }),
      stage({ dmg: 84, corr: 0.12, down: 1, start: 12, total: 44, hit: "knock", launch: [2.2, 0.8], reach: 16.5, camera: cam.finish(38, { ease: 8, orbit: 44, dolly: 0.98, fov: 6 }) }),
    ], { rush: 30, speed: 3.4, bend: 4 * DEG }),
    f: swing("fid.f", "貫き", [
      stage({ dmg: 36, corr: 0.08, down: 1, start: 7, reach: 18, arc: 32 * DEG, lunge: 2.6, camera: cam.cut(48, { dolly: 0.9 }) }),
      stage({ dmg: 78, corr: 0.16, down: 1.2, start: 8, total: 44, hit: "knock", launch: [2.7, 0.4], reach: 18, lunge: 2, camera: cam.finish(38, { orbit: 56, dolly: 0.74, fov: -6 }) }),
    ], { rush: 34, speed: 3.6 }),
    s: swing("fid.s", "巻き込み", [
      stage({ dmg: 66, corr: 0.18, down: 1.7, start: 9, arc: 105 * DEG, reach: 15.5, camera: cam.cut(50) }),
      stage({ dmg: 72, corr: 0.16, down: 1, start: 10, total: 42, hit: "knock", launch: [1, 1.2], arc: 105 * DEG, reach: 15.5, camera: cam.finish(36, { orbit: 64 }) }),
    ], { rush: 28, speed: 3.3, bend: 6.4 * DEG }),
    b: swing("fid.b", "すくい上げ", [stage({ dmg: 68, corr: 0.18, down: 1.7, start: 11, total: 38, hit: "knock", launch: [0.3, 1.9], reach: 15.5, camera: cam.loft(32) })], { rush: 20 }),
    d: through("fid.d", "すれ違い", 4.1, { dmg: 80, start: 13, total: 38, reach: 15.5, launch: [0.6, 1.3] }, { rush: 30, speed: 3.9 }),
  },
};

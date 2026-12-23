import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, flurry, launcher, muzzleShot, pointBlank, pounce, through } from "../forms.ts";
import { type MachineSpec, type MoveKey, shot, stage, swing } from "../moves.ts";

const wake = shot({ look: "surf", dmg: 44, corr: 0.15, down: 1, speed: 5, home: 0, radius: 2.4, life: 26, pierce: true });
const chain: readonly MoveKey[] = [...STRINGS, "melee.reel"];

export const cutwater: MachineSpec = {
  id: "cutwater", name: "CUTWATER", kana: "カットウォーター", cost: 2500, role: "格闘・切り込み",
  creed: "舳先は波を割るためにある",
  character: {
    plan: "波切りで弾を割って正面から入り、錨で引き寄せて逃がさない",
    strong: ["正面の射撃を割りながら前へ出られる", "割った弾は左右へ走る波になり、横にいるもう一人の敵へ当たる", "引き錨が当たれば、離れた相手も格闘の間合いになる"],
    weak: ["弾を割れるのは正面だけ。横、後ろ、真上からの弾は通る", "割れる時間は短く、撃ち続ける連射は受けきれない", "掌砲が遅く短いので、撃ち合いには勝てない"],
    range: [34, 72],
    beats: ["semaphore", "fid", "limpet", "skipjack"], fears: ["kedge", "fender", "ballast"],
    partner: "横から撃つ敵を引き受け、正面の一対一を作ること",
    unique: "弾を受け止めるのではなく割る。割れた弾は波になって左右へ走る",
    assist: "HARPOON に槍で突かせる。痺れて止まった相手へ自分が入る",
    style: { melee: 0.95, high: 0.2, hop: 0.55 },
  },
  hp: 710, dashes: 7, lock: 134, walk: 0.48, rise: 1.08, dash: 3.58, cruise: 1.95, turn: 5.4 * DEG, crawler: false,
  inertia: { hold: 0.994, push: 0.012, brake: 0.965, bend: 0.8 * DEG, low: 0.65 },
  modes: [{ name: "通常", speed: 1, dashes: 7 }],
  charge: { shot: 80, melee: 100 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee", "melee"]],
    ["sub", "fire", ["spMelee"]],
    ["spShot", "fire", ["sub", "spMelee"]],
    ["spShot.side", "fire", ["main", "melee"]],
    ["spMelee", "start", ["melee", "step"]],
    ["spMelee", "fire", ["main", "sub"]],
    ["chargeShot", "fire", ["spMelee", "melee"]],
    ["chargeMelee", "start", ["step"]],
    ["melee", "hit", ["sub", "spMelee"]],
  ],
  branches: [
    { from: chain, press: "melee", lever: "fore", to: flurry("cutwater.rush", "荒波", "大剣を振り回し続ける。威力は最大だが、動けない", 5, { dmg: 30, start: 9, active: 4, reach: 15.5, arc: 95 * DEG }, { dmg: 108, start: 18, reach: 16.5, launch: [2.4, 0.9] }) },
    { from: chain, press: "melee", lever: "back", to: launcher("cutwater.lift", "潮柱", "真上へ高く打ち上げる", { dmg: 68, start: 11, reach: 15.5, launch: [0.3, 1.95] }) },
    { from: chain, press: "melee", lever: "side", to: through("cutwater.pass", "波抜け", 3.8, { dmg: 74, corr: 0.15, down: 0.8, start: 9, reach: 15.5 }, { help: "斬りながら敵の後ろへ抜ける。もう一人の敵から離れられる", rush: 0 }) },
    { from: chain, press: "main", to: pointBlank("cutwater.shot", "零距離掌砲", "掌を当てて撃つ。すぐ終わる強制ダウン", 9, [{ at: 9, from: [-3, 12, 6], shot: muzzleShot({ look: "shell", dmg: 106, speed: 5.6 }) }]) },
    {
      from: ["sub"], press: "melee",
      to: swing("cutwater.reel", "錨たぐり", [
        stage({ dmg: 60, corr: 0.18, down: 1.7, start: 8, reach: 15.5, camera: cam.cut(44) }),
        stage({ dmg: 76, corr: 0.15, down: 1, start: 12, total: 46, hit: "knock", launch: [2, 0.8], reach: 16.5, camera: cam.finish(40) }),
      ], { help: "引き寄せた敵へ踏み込んで斬る。ほかの派生へもつながる", rush: 30, speed: 3 }),
    },
  ],
  actions: {
    main: [{
      id: "cutwater.main", label: "掌砲", help: "短い射程の実弾。格闘へつながる", weapon: "shot", ammo: { max: 5, reload: 170, mode: "each" },
      use: { for: "poke", at: [18, 130], weight: 4 },
      start: 15, total: 34, move: "free", face: "arc",
      spawns: [{ at: 15, from: [-3, 12, 6], shot: shot({ look: "shell", dmg: 68, corr: 0.3, down: 1.6, speed: 5.6, home: 0.45 * DEG, radius: 1.3, life: 70 }) }],
    }],
    sub: [{
      id: "cutwater.sub", label: "引き錨", help: "当たると目の前へ引き寄せる。格闘の途中からも出せる", weapon: "special", ammo: { max: 1, reload: 260, mode: "all" },
      use: { for: "poke", at: [20, 80], weight: 4.4 },
      start: 13, total: 46, move: "stop", slip: 0.95, face: "follow", camera: cam.snipe(13, { dolly: 0.88, orbit: 6, fov: -4 }),
      spawns: [{ at: 13, from: [-3, 12, 6], shot: shot({ look: "hook", dmg: 29, corr: 0.1, down: 0.4, hit: "pull", speed: 5.6, home: 1.1 * DEG, radius: 2.6, life: 22 }) }],
    }],
    spShot: {
      id: "cutwater.spshot", label: "竜骨投げ", help: "大剣を投げる。行きと戻りの両方に当たる", weapon: "shot", ammo: { max: 1, reload: 540, mode: "all" },
      use: { for: "poke", at: [40, 130], weight: 1.1 },
      start: 17, total: 48, move: "stop", slip: 0.95, face: "follow", camera: cam.wide(14, 44),
      spawns: [{ at: 17, from: [3, 13, 5], shot: shot({ look: "blade", kind: "boomerang", dmg: 54, corr: 0.2, down: 1.4, speed: 3.7, home: 0.9 * DEG, radius: 3.4, life: 88, pierce: true }) }],
      lever: {
        side: {
          id: "cutwater.spshot.side", label: "ハープーン呼び出し", help: "槍で突進させる。当たると痺れる", weapon: "special", ammo: { max: 1, reload: 440, mode: "all" },
          use: { for: "enter", at: [30, 120], weight: 2.6 },
          start: 8, total: 34, move: "stop", slip: 0.97, face: "keep", camera: cam.wide(2, 28),
          assist: [{
            unit: "harpoon", style: "rush", act: "harpoon.f", from: [9, 0, 6], hp: 70, stay: 66, speed: 4, bend: 2.4 * DEG, approach: 17,
            blow: stage({ dmg: 54, corr: 0.2, down: 1.2, start: 9, active: 5, total: 40, hit: "stun", reach: 20, arc: 34 * DEG }),
          }],
        },
      },
    },
    spMelee: {
      id: "cutwater.spmelee", label: "波切り", help: "正面の射撃を割りながら突進する。割った弾は左右へ走る波になる", weapon: "special", ammo: { max: 2, reload: 420, mode: "each" }, cost: 1000,
      use: { for: "enter", at: [34, 105], weight: 1.9 },
      start: 8, total: 44, move: "stop", face: "snap", camera: [cam.charge(4, 34)],
      glide: { from: 4, to: 34, speed: 3.5, toward: "enemy", lift: 0, bend: 2.4 * DEG }, barrier: { from: 6, to: 34, split: wake },
      lever: {
        side: {
          id: "cutwater.spmelee.side", label: "斜め波", help: "敵へ舳先を向けたまま横へ流れ、来た弾を割る", weapon: "special", cost: 800,
          use: { for: "ward", at: [20, 90], weight: 4.7 },
          start: 6, total: 34, move: "stop", face: "follow", camera: [cam.charge(3, 24, { dolly: 0.94, rise: -3 })],
          glide: { from: 3, to: 24, speed: 3.4, toward: "lever", lift: 0 }, barrier: { from: 4, to: 24, split: wake },
        },
      },
    },
    chargeShot: {
      id: "cutwater.cs", label: "両掌砲", help: "散る5発。近いほど重い", weapon: "shot",
      use: { for: "ward", at: [12, 60], weight: 0.65 },
      start: 13, total: 46, move: "stop", slip: 0.94, face: "snap", camera: cam.burst(13),
      spawns: [-9, -4.5, 0, 4.5, 9].map((a) => ({ at: 13, from: [a * 0.15, 12, 6], yaw: a * DEG, shot: shot({ look: "shell", dmg: 32, corr: 0.12, down: 1.2, speed: 5.6, home: 0.12 * DEG, radius: 1, life: 26, hit: "knock" }) })),
    },
    chargeMelee: {
      id: "cutwater.cm", label: "大断ち", help: "攻撃を受けても止まらない重い一撃", weapon: "melee",
      use: { for: "punish", at: [20, 62], weight: 0.94 },
      start: 30, total: 66, move: "stop", slip: 0.9, face: "snap", armor: { from: 2, to: 34 }, camera: [cam.charge(2, 30, { ease: 18, orbit: 26, dolly: 0.78, rise: -10, fov: 0 }), ...cam.finish(56, { orbit: 66, dolly: 0.8, rise: -10, roll: 5 })],
      glide: { from: 8, to: 32, speed: 2.7, toward: "enemy", lift: 0, bend: 2 * DEG },
      blow: stage({ dmg: 145, corr: 0.4, down: 5, start: 30, active: 6, hit: "hard", launch: [2.6, 0.7], reach: 17.5, arc: 95 * DEG }),
    },
    super: {
      id: "cutwater.super", label: "全断", help: "覚醒中の一度きり。突進から連続で斬る", weapon: "melee",
      start: 26, total: 110, move: "stop", face: "snap", armor: { from: 1, to: 60 }, noDash: true, camera: [...cam.reveal(16, 48, { orbit: 34, dolly: 1.05 }), { from: 48, to: 98, ease: 20, back: 34, orbit: 66, dolly: 1.05, rise: -6, focus: 0.5, hit: true }],
      glide: { from: 6, to: 60, speed: 3.9, toward: "enemy", lift: 0, bend: 4 * DEG },
      blow: stage({ dmg: 28, corr: 0.05, down: 0.35, start: 26, active: 60, hits: 12, every: 5, end: { dmg: 86, down: 5, hit: "hard", launch: [2.8, 0.9] }, hit: "stagger", launch: [0.6, 0.15], reach: 17.5, arc: 120 * DEG }),
    },
  },
  melee: {
    n: swing("cutwater.n", "竜骨 四段", [
      stage({ dmg: 68, corr: 0.18, down: 1.7, start: 10, reach: 15.5, camera: cam.cut(40) }),
      stage({ dmg: 50, corr: 0.12, down: 0.3, start: 8, reach: 15.5, camera: cam.cut(47) }),
      stage({ dmg: 54, corr: 0.12, down: 0.3, start: 9, reach: 15.5, camera: cam.cut(53) }),
      stage({ dmg: 82, corr: 0.12, down: 1, start: 13, total: 48, hit: "hard", launch: [1.2, -1.2], reach: 16.5, camera: cam.finish(42, { orbit: 66, dolly: 0.74, rise: -11, roll: 5 }) }),
    ], { rush: 32, speed: 3.3, bend: 4 * DEG }),
    f: swing("cutwater.f", "舳先突き", [
      stage({ dmg: 28, corr: 0.08, down: 0.9, start: 8, reach: 17.5, arc: 36 * DEG, lunge: 2.4, camera: cam.cut(45) }),
      stage({ dmg: 17, corr: 0.03, down: 0.2, start: 6, hits: 4, every: 4, active: 18, total: 38, lunge: 1.8, reach: 17.5, camera: cam.cut(68, { ease: 16, dolly: 0.84, rise: -6, fov: -4, focus: 0.5 }) }),
      stage({ dmg: 75, corr: 0.13, down: 1.2, start: 10, total: 46, hit: "knock", launch: [2.8, 0.5], reach: 17.5, camera: cam.finish(40, { ease: 7, orbit: 46, dolly: 0.98, fov: 6 }) }),
    ], { rush: 36, speed: 3.6 }),
    s: swing("cutwater.s", "払い", [
      stage({ dmg: 66, corr: 0.18, down: 1.7, start: 10, arc: 115 * DEG, reach: 15.5, camera: cam.cut(44) }),
      stage({ dmg: 48, corr: 0.12, down: 0.3, start: 8, arc: 115 * DEG, reach: 15.5, camera: cam.cut(53) }),
      stage({ dmg: 70, corr: 0.13, down: 1, start: 11, total: 44, hit: "knock", launch: [1, 1.2], arc: 115 * DEG, reach: 15.5, camera: cam.finish(38, { roll: 4 }) }),
    ], { rush: 30, speed: 3.35, bend: 6 * DEG }),
    b: pounce("cutwater.b", "波落とし", "跳び上がり、大剣の重さで真っ逆さまに落ちる", { lift: 1.6, speed: 3.2, sink: 2.8 }, { dmg: 82, reach: 16.5, arc: 100 * DEG }),
    d: through("cutwater.d", "通り波", 4, { dmg: 76, start: 13, reach: 15.5 }, { rush: 32, speed: 3.9 }),
  },
};

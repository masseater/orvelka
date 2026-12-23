import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, muzzleShot, pointBlank } from "../forms.ts";
import { type MachineSpec, shot, sides, spread, stage, swing } from "../moves.ts";

const crawler = (dmg: number) => shot({ look: "barnacle", kind: "mine", dmg, corr: 0.2, down: 1.3, hit: "knock", speed: 1.9, home: 0, crawl: 0.72, radius: 5, blast: 7, life: 520 });

export const limpet: MachineSpec = {
  id: "limpet", name: "LIMPET", kana: "リンペット", cost: 1500, role: "設置・籠城",
  creed: "ここと決めたら、波のほうが退く",
  character: {
    plan: "砲台と這い貝で場所を作り、来た相手の弾を殻で弾きながら追い返す",
    strong: ["殻は全方向の射撃を弾き、閉じたまま口から撃ち返せる", "砲台と貝が、自分が逃げているあいだも撃つ", "地上を走るあいだは着地をしなくてよい"],
    weak: ["落ちる手が一つもない", "殻は格闘を防げない", "足が全機でいちばん遅い"],
    range: [92, 146],
    beats: ["outrigger", "kedge", "bollard", "foghorn"], fears: ["fid", "cutwater", "semaphore", "fresnel", "sextant"],
    partner: "作った場所へ敵を連れてくること",
    unique: "殻を閉じると、その場で砲台になる。横へ滑れば、弾の雨の中で位置を変えられる",
    assist: "呼ばない。据えた砲台がその役をする",
    style: { melee: 0.12, high: 0.1, hop: 0.2 },
  },
  hp: 570, dashes: 6, lock: 156, walk: 0.42, rise: 0.94, dash: 3.06, cruise: 1.82, turn: 4.8 * DEG, crawler: true,
  inertia: { hold: 0.984, push: 0.008, brake: 0.95, bend: 0.4 * DEG, low: 0.7 },
  modes: [{ name: "通常", speed: 1, dashes: 6 }],
  charge: { shot: 105, melee: 110 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee"]],
    ["sub", "fire", ["spShot", "spMelee"]],
    ["spShot", "fire", ["sub", "spMelee"]],
    ["spMelee", "fire", ["sub", "spShot"]],
    ["spMelee.side", "start", ["step"]],
    ["chargeShot", "fire", ["sub", "spMelee"]],
  ],
  branches: [
    {
      from: ["spMelee"], press: "main", when: "fire",
      to: {
        id: "limpet.mouth", label: "殻口砲", help: "殻を閉じたまま、口から速い弾を撃つ。押し続けると3発まで撃てる", weapon: "shot", feed: "limpet.main",
        use: { for: "poke", at: [24, 156], weight: 6 },
        start: 12, total: 58, move: "stop", slip: 0.9, face: "follow", barrier: { from: 0, to: 46, around: true }, loop: { from: 8, to: 40, max: 3 }, camera: cam.snipe(12, { dolly: 0.86, orbit: 0, fov: -5 }),
        spawns: [{ at: 12, from: [0, 5.5, 5], shot: shot({ look: "shell", dmg: 88, corr: 0.3, down: 2, speed: 8.4, home: 0.25 * DEG, radius: 1.4, life: 60 }) }],
      },
    },
    { from: STRINGS, press: "main", to: pointBlank("limpet.shot", "貝付け", "貝を押し付けて爆ぜさせる。すぐ終わる強制ダウン", 11, [{ at: 11, from: [3.4, 8, 6], shot: muzzleShot({ look: "barnacle", dmg: 102, speed: 4.6, blast: 9 }) }]) },
  ],
  actions: {
    main: [{
      id: "limpet.main", label: "双管銃", help: "左右の腕から1発ずつ", weapon: "shot", ammo: { max: 7, reload: 175, mode: "each" },
      use: { for: "poke", at: [20, 156], weight: 3 },
      start: 14, total: 34, move: "free", face: "arc",
      spawns: sides((s) => ({ at: s < 0 ? 14 : 18, from: [s * 3.4, 8, 5], shot: shot({ look: "shell", dmg: 42, corr: 0.16, down: 0.95, speed: 5.7, home: 0.42 * DEG, radius: 1.1, life: 84 }) })),
    }],
    sub: [{
      id: "limpet.sub", label: "這い貝", help: "近い敵へ這い寄って爆ぜる3つ", weapon: "shot", ammo: { max: 1, reload: 480, mode: "all" },
      use: { for: "poke", at: [10, 110], weight: 1.7 },
      start: 12, total: 36, move: "stop", slip: 0.96, face: "follow", camera: cam.wide(4, 28, { rise: 5, dolly: 1.08 }),
      spawns: [-1, 0, 1].map((i) => ({ at: 12 + (i + 1) * 3, from: [i * 4, 9, 4], yaw: -i * 38 * DEG, pitch: 12 * DEG, shot: crawler(52) })),
      lever: {
        back: {
          id: "limpet.sub.back", label: "据え貝", help: "足元に2つ埋める。動かないが長く残り、広く爆ぜる", weapon: "shot",
          use: { for: "setup", at: [0, 150], weight: 2.4 },
          start: 12, total: 32, move: "stop", slip: 0.96, face: "keep", camera: cam.wide(4, 26, { rise: 4, dolly: 1.06 }),
          spawns: sides((s) => ({ at: 12, from: [s * 9, 3, 2], yaw: -s * 60 * DEG, shot: shot({ look: "barnacle", kind: "mine", dmg: 74, corr: 0.25, down: 2, hit: "stun", speed: 0.9, home: 0, radius: 9, blast: 12, life: 900 }) })),
        },
      },
    }],
    spShot: {
      id: "limpet.spshot", label: "殻砲", help: "殻のてっぺんから山なりに4発", weapon: "shot", ammo: { max: 1, reload: 580, mode: "all" },
      use: { for: "poke", at: [50, 156], weight: 2.2 },
      start: 18, total: 52, move: "stop", slip: 0.94, face: "follow", camera: cam.wide(12, 42, { rise: 5 }),
      spawns: spread(4, (i) => ({ at: 18 + i * 5, from: [0, 15, -4], yaw: (i - 1.5) * 6 * DEG, shot: shot({ look: "lob", kind: "lob", dmg: 62, corr: 0.2, down: 1.6, speed: 3.1, home: 0, radius: 1.5, blast: 10, life: 200, hit: "knock" }) })),
    },
    spMelee: {
      id: "limpet.spmelee", label: "殻ごもり", help: "殻をかぶって全方向の射撃を弾く。主射を続けると、閉じたまま撃てる", weapon: "special", ammo: { max: 1, reload: 600, mode: "all" }, cost: 600,
      use: { for: "ward", at: [30, 400], weight: 1.8 },
      start: 6, total: 80, move: "stop", slip: 0.93, face: "keep", barrier: { from: 6, to: 70, around: true }, camera: [{ from: 2, to: 70, ease: 14, back: 24, dolly: 0.92, rise: -3 }],
      lever: {
        side: {
          id: "limpet.spmelee.side", label: "殻滑り", help: "殻をかぶったまま横へ滑る。覆う時間は短い", weapon: "special", cost: 900,
          use: { for: "flee", at: [30, 400], weight: 1.6 },
          start: 4, total: 44, move: "stop", slip: 0.93, face: "keep", barrier: { from: 4, to: 34, around: true }, camera: [cam.charge(3, 34, { dolly: 0.94, rise: -2, fov: 5 })],
          glide: { from: 3, to: 34, speed: 2.6, toward: "lever", lift: 0 },
        },
      },
    },
    chargeShot: {
      id: "limpet.cs", label: "貝砲台", help: "その場に据えて撃たせる", weapon: "shot", ammo: { max: 1, reload: 660, mode: "all" },
      use: { for: "setup", at: [30, 156], weight: 4.1 },
      start: 12, total: 36, move: "stop", slip: 0.95, face: "keep", cuts: { spMelee: "never" }, camera: cam.wide(4, 28, { dolly: 1.06 }),
      spawns: [{ at: 12, from: [0, 3, 7], shot: shot({ look: "barnacle", kind: "drone", dmg: 0, speed: 0, home: 0, radius: 2.4, life: 420, every: 62, delay: 40, shots: 6, hp: 1, child: shot({ look: "shell", dmg: 43, corr: 0.2, down: 1.3, speed: 5.4, home: 0.4 * DEG }) }) }],
    },
    super: {
      id: "limpet.super", label: "大繁殖", help: "覚醒中の一度きり。殻砲と這い貝をばらまく", weapon: "shot",
      use: { for: "setup", at: [20, 150], weight: 1 },
      start: 26, total: 84, move: "stop", face: "follow", armor: { from: 1, to: 60 }, noDash: true, camera: cam.reveal(18, 80, { dolly: 1.22 }),
      spawns: [
        ...spread(10, (i) => ({ at: 26 + i * 4, from: [0, 15, -4] as [number, number, number], yaw: (((i * 3) % 7) - 3) * 5 * DEG, shot: shot({ look: "lob", kind: "lob", dmg: 50, corr: 0.1, down: 0.9, speed: 3.1, home: 0, radius: 1.6, blast: 9, life: 200, hit: "knock" }) })),
        ...spread(6, (i) => ({ at: 28 + i * 3, from: [(i - 2.5) * 2.4, 9, 4] as [number, number, number], yaw: (2.5 - i) * 24 * DEG, pitch: 14 * DEG, shot: crawler(43) })),
      ],
    },
  },
  melee: {
    n: swing("limpet.n", "管打ち", [stage({ dmg: 54, corr: 0.2, down: 1.7, start: 14, camera: cam.cut(45) }), stage({ dmg: 68, corr: 0.18, down: 1.3, start: 12, total: 46, hit: "knock", launch: [2, 0.7], camera: cam.finish(40, { rise: -8 }) })], { approach: 14, hold: 11.5, rush: 18, speed: 2.5 }),
    f: swing("limpet.f", "頭突き", [stage({ dmg: 73, corr: 0.22, down: 2, start: 12, total: 46, hit: "knock", launch: [2.5, 0.5], lunge: 2.4, camera: cam.finish(40, { orbit: 46, dolly: 0.74 }) })], { approach: 14, hold: 11.5, rush: 24, speed: 2.8 }),
    s: swing("limpet.s", "振り回し 二段", [stage({ dmg: 50, corr: 0.2, down: 1.7, start: 14, arc: 120 * DEG, camera: cam.cut(46) }), stage({ dmg: 60, corr: 0.18, down: 1.3, start: 12, total: 46, arc: 120 * DEG, hit: "knock", launch: [1.1, 1.1], camera: cam.finish(40, { orbit: 52 }) })], { approach: 14, hold: 11.5, rush: 16, speed: 2.5 }),
    b: swing("limpet.b", "踏みつけ", [stage({ dmg: 70, corr: 0.2, down: 2, start: 16, total: 46, hit: "hard", launch: [0.4, -1], camera: cam.finish(40, { orbit: 40, dolly: 0.84, rise: -12 }) })], { approach: 14, hold: 11.5, rush: 14 }),
    d: swing("limpet.d", "体当たり", [stage({ dmg: 68, corr: 0.2, down: 1.7, start: 14, total: 42, hit: "knock", launch: [1, 1.1], lunge: 2.6, camera: cam.finish(36, { orbit: 48, dolly: 0.84, fov: 4 }) })], { approach: 14, hold: 11.5, rush: 26, speed: 2.9 }),
  },
};

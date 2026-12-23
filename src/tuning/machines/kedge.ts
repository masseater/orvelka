import { DEG } from "../../sim/math.ts";
import * as cam from "../cameras.ts";
import { STRINGS, muzzleShot, pointBlank, through } from "../forms.ts";
import { type MachineSpec, shot, sides, spread, stage, swing } from "../moves.ts";

export const kedge: MachineSpec = {
  id: "kedge", name: "KEDGE", kana: "ケッジ", cost: 1500, role: "支援・換装",
  creed: "小さな錨が、大きな船を動かす",
  character: {
    plan: "曳航で散らしながら相方を助け、投錨に替えて遠くの着地を撃つ",
    strong: ["攻撃を受けている相方を引き抜ける", "寄ってくる相手を、曳航の連射でよろけさせ、投錨の散弾で撃ち落とせる", "投錨の長砲は全機の主射でいちばん速い"],
    weak: ["投錨の主射は足が止まり、もっと遠くから撃つ相手に先に狙われる", "落ちるには換装で曳航へ戻るしかなく、その途中は何も返せない", "耐久が低い"],
    range: [92, 148],
    beats: ["cutwater", "fid", "fender", "harpoon"], fears: ["fresnel", "limpet", "capstan", "bollard", "outrigger"],
    partner: "前で戦い続けること。捕まったら引き抜く",
    unique: "曳航(連射と機雷、よく動く)と投錨(長砲と散弾、足が止まる)を切り替える",
    assist: "艀を2艘、手元へ呼ぶ。主射を撃つたびに一緒に撃つ",
    style: { melee: 0.16, high: 0.3, hop: 0.4 },
  },
  hp: 520, dashes: 6, lock: 160, walk: 0.47, rise: 1.02, dash: 3.12, cruise: 1.84, turn: 5.6 * DEG, crawler: false,
  inertia: { hold: 0.989, push: 0.012, brake: 0.962, bend: 0.8 * DEG, low: 0.65 },
  modes: [{ name: "曳航", speed: 1.03, dashes: 6 }, { name: "投錨", speed: 0.92, dashes: 6 }],
  charge: { shot: 100, melee: 110 },
  routes: [
    ["main", "fire", ["sub", "spShot", "spMelee"]],
    ["sub", "fire", ["main"], 0],
    ["sub", "fire", ["spShot", "spMelee"]],
    ["spShot", "fire", ["main"], 0],
    ["spShot", "start", ["sub", "step"]],
    ["spMelee", "fire", ["main", "sub", "spShot"]],
    ["spMelee.side", "start", ["step"]],
    ["chargeShot", "fire", ["main"], 0],
    ["chargeShot", "fire", ["sub", "spMelee"]],
  ],
  branches: [
    { from: STRINGS, press: "main", mode: 0, to: pointBlank("kedge.volley", "至近連射", "弾倉を使わずに8発を浴びせる。最後の1発で強制ダウン", 8, spread(8, (i) => ({ at: 8 + i * 3, from: [2.4, 11, 6], shot: muzzleShot({ look: "tracer", dmg: 17, corr: 0.03, down: i < 7 ? 0.05 : 5, hit: i < 7 ? "stagger" : "hard", speed: 6 }) })), { total: 56 }) },
    { from: STRINGS, press: "main", mode: 1, to: pointBlank("kedge.slug", "至近長砲", "長砲を押し当てて撃つ。すぐ終わる強制ダウン", 11, [{ at: 11, from: [2.4, 11, 8], shot: muzzleShot({ look: "lance", dmg: 118, speed: 10.5, life: 6 }) }]) },
    {
      from: ["main"], press: "main", mode: 1, when: "fire",
      to: {
        id: "kedge.second", label: "二の砲", help: "長砲を撃った直後にもう一度押すと、続けて撃つ", weapon: "shot", feed: "kedge.main.b",
        use: { for: "poke", at: [60, 200], weight: 4 },
        start: 13, total: 42, move: "stop", slip: 0.92, face: "follow", camera: cam.snipe(13, { dolly: 0.84, orbit: 8, fov: -9 }),
        spawns: [{ at: 13, from: [2.4, 11, 10], shot: shot({ look: "lance", dmg: 78, corr: 0.35, down: 2.5, speed: 10.5, home: 0.16 * DEG, radius: 0.9, life: 60, hit: "knock" }) }],
      },
    },
  ],
  actions: {
    main: [{
      id: "kedge.main.a", label: "連射銃", help: "3発でよろける連射。走りながら撃つ", weapon: "shot", ammo: { max: 50, reload: 330, mode: "all" },
      use: { for: "poke", at: [24, 160], weight: 5 },
      start: 10, total: 26, move: "free", face: "arc", arc: 115 * DEG,
      spawns: spread(4, (i) => ({ at: 10 + i * 4, from: [2.4, 11, 6], shot: shot({ look: "tracer", dmg: 18, corr: 0.06, down: 0.4, flinch: 0.34, speed: 6, home: 0.5 * DEG, radius: 0.8, life: 60 }) })),
    }, {
      id: "kedge.main.b", label: "長砲", help: "射程いっぱいまで届く速い一発。足が止まる", weapon: "shot", ammo: { max: 4, reload: 310, mode: "each" },
      use: { for: "poke", at: [60, 200], weight: 5 },
      start: 18, total: 44, move: "stop", slip: 0.92, face: "follow", camera: cam.snipe(18, { dolly: 0.86, orbit: 8, fov: -9 }),
      spawns: [{ at: 18, from: [2.4, 11, 10], shot: shot({ look: "lance", dmg: 80, corr: 0.35, down: 2.5, speed: 10.5, home: 0.16 * DEG, radius: 0.9, life: 60, hit: "knock" }) }],
    }],
    sub: [{
      id: "kedge.sub.a", label: "浮標機雷", help: "その場に漂わせる。踏ませて足を止める", weapon: "shot", ammo: { max: 2, reload: 420, mode: "all" },
      use: { for: "setup", at: [20, 120], weight: 2 },
      start: 10, total: 34, move: "stop", slip: 0.97, face: "keep", camera: cam.wide(4, 26),
      spawns: [-1, 0, 1].map((i) => ({ at: 10 + (i + 1) * 3, from: [i * 6, 11, 5], yaw: -i * 30 * DEG, pitch: 8 * DEG, shot: shot({ look: "mine", kind: "mine", dmg: 55, corr: 0.2, down: 1, speed: 2.2, home: 0, radius: 7, blast: 8, life: 330, hit: "stun" }) })),
    }, {
      id: "kedge.sub.b", label: "散弾錨", help: "近づく敵を吹き飛ばす", weapon: "shot", ammo: { max: 2, reload: 320, mode: "each" },
      use: { for: "ward", at: [0, 60], weight: 3 },
      start: 12, total: 42, move: "stop", slip: 0.95, face: "snap", camera: cam.burst(12),
      spawns: [-10, -5, 0, 5, 10].map((a) => ({ at: 12, from: [0, 11, 6], yaw: a * DEG, shot: shot({ look: "shell", dmg: 44, corr: 0.1, down: 1.3, speed: 6, home: 0.1 * DEG, radius: 1, life: 20, hit: "knock" }) })),
    }],
    spShot: {
      id: "kedge.spshot", label: "曳索", help: "攻撃を受けている相方を引き抜く。無事なら相方へ飛ぶ", weapon: "special", ammo: { max: 1, reload: 1020, mode: "all" }, cost: 600,
      use: { for: "aid", at: [0, 400], weight: 0.67 },
      start: 10, total: 46, move: "stop", face: "keep", tow: true, camera: cam.wide(4, 38, { dolly: 1.25 }),
      glide: { from: 10, to: 40, speed: 3.6, toward: "ally", lift: 0.12 },
    },
    spMelee: {
      id: "kedge.spmelee", label: "換装", help: "曳航(連射と機雷)と投錨(長砲と散弾)を切り替える", weapon: "special",
      use: { for: "power", at: [0, 400], weight: 0.31 },
      start: 6, total: 20, move: "stop", slip: 0.97, face: "keep", mode: { toggle: true }, camera: cam.pose(14, { ease: 6, back: 18, dolly: 0.84, orbit: 16, rise: -5, fov: 0 }),
      lever: {
        side: {
          id: "kedge.spmelee.side", label: "滑り換装", help: "横へ流れながら切り替える", weapon: "special", cost: 900,
          use: { for: "flee", at: [0, 400], weight: 0.7 },
          start: 8, total: 26, move: "stop", slip: 0.95, face: "follow", mode: { toggle: true },
          glide: { from: 2, to: 18, speed: 3, toward: "lever", lift: 0.1 },
        },
      },
    },
    chargeShot: {
      id: "kedge.cs", label: "艀呼び", help: "2艘が付いてきて、主射のたびに一緒に撃つ", weapon: "special", ammo: { max: 1, reload: 480, mode: "all" },
      use: { for: "setup", at: [60, 220], weight: 1.9 },
      start: 8, total: 30, move: "stop", slip: 0.97, face: "keep", camera: cam.wide(2, 28),
      assist: sides((s) => ({
        unit: "barge", style: "follow", act: "kedge.cs", from: [s * 11, 15, -2], hp: 1, stay: 480, shots: 4, with: ["kedge.main.a", "kedge.main.b"], speed: 3.4,
        shot: shot({ look: "beam", dmg: 43, corr: 0.2, down: 1.2, speed: 6, home: 0.42 * DEG }),
      })),
    },
    super: {
      id: "kedge.super", label: "船団", help: "覚醒中の一度きり。六艘で撃ち続ける", weapon: "shot",
      use: { for: "setup", at: [40, 220], weight: 1 },
      start: 26, total: 60, move: "stop", face: "follow", armor: { from: 1, to: 26 }, noDash: true, camera: cam.reveal(20, 56, { dolly: 1.22 }),
      spawns: [-3, -2, -1, 1, 2, 3].map((s) => ({ at: 26, from: [s * 9, 20 - Math.abs(s) * 2, -3], shot: shot({ look: "drone", kind: "drone", dmg: 0, speed: 0, home: 0, radius: 2.4, life: 260, every: 30, delay: 14 + (s + 3) * 5, shots: 7, hp: 1, child: shot({ look: "beam", dmg: 33, corr: 0.12, down: 0.9, speed: 6.4, home: 0.5 * DEG }) }) })),
    },
  },
  melee: {
    n: swing("kedge.n", "銃床 二段", [stage({ dmg: 62, corr: 0.2, down: 1.7, start: 14, camera: cam.cut(45) }), stage({ dmg: 78, corr: 0.18, down: 1.3, start: 11, total: 44, hit: "knock", launch: [2, 0.8], camera: cam.finish(38) })], { approach: 14, hold: 11.5, rush: 22, speed: 2.7 }),
    f: swing("kedge.f", "錨突き", [stage({ dmg: 82, corr: 0.22, down: 1.9, start: 12, total: 44, hit: "knock", launch: [2.4, 0.5], reach: 16.5, lunge: 2.1, camera: cam.finish(38, { orbit: 50, dolly: 0.84 }) })], { approach: 14, hold: 11.5, rush: 26, speed: 2.9 }),
    s: swing("kedge.s", "回り込み鎖", [stage({ dmg: 52, corr: 0.2, down: 1.7, start: 14, arc: 110 * DEG, reach: 15.5, camera: cam.cut(46) }), stage({ dmg: 22, corr: 0.06, down: 0.5, start: 12, hits: 3, every: 6, active: 20, total: 50, arc: 180 * DEG, reach: 18.5, hit: "stun", camera: cam.finish(44, { orbit: 56, dolly: 0.84, fov: 0 }) })], { approach: 14, hold: 11.5, rush: 18, speed: 2.5, bend: 4.4 * DEG }),
    b: swing("kedge.b", "跳ね上げ", [stage({ dmg: 72, corr: 0.2, down: 1.7, start: 15, total: 42, hit: "knock", launch: [0.3, 1.7], camera: cam.loft(36) })], { approach: 14, hold: 11.5, rush: 16 }),
    d: through("kedge.d", "蹴り抜け", 3.4, { dmg: 77, corr: 0.2, start: 16, reach: 14.5, launch: [0.9, 1] }, { rush: 18, speed: 3.1, approach: 44 }),
  },
};

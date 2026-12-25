import { ST, climbOf, type Climb, type Fighter } from "#/sim/index.ts";
import { rig, type Rig } from "#/trials/index.ts";
import { MACHINES, REACTIONS, SYSTEM, type BurstId } from "#/tuning/index.ts";
import { DASH, HIGH, slip } from "./motion/measure.ts";

type Row = readonly [trait: string, known: string, got: string];

const COSTS = [3000, 2500, 2000, 1500];
const durability = (cost: number): string => {
  const hp = MACHINES.filter((m) => m.cost === cost).map((m) => m.hp);
  return `${Math.min(...hp)}〜${Math.max(...hp)}`;
};
const solo = (m: number, foe = 0, dist = 100, o: { burst?: BurstId } = {}): Rig =>
  rig([m, null, foe, null], { dist, ...o });
const count = (r: Rig, script: string, extra: number, test: (f: Fighter) => boolean): number => {
  let n = 0;
  r.play([script], extra, (w) => {
    if (test(w.fighters[0]!)) n++;
  });
  return n;
};
const landing = (script: string, m = 0): number =>
  count(solo(m), script, 500, (f) => f.state === ST.land);
const dashes = (m: number, one: string): number => {
  const r = solo(m, 0, 900);
  r.play([Array<string>(12).fill(one).join(" ")]);
  const land = r.log.find((e) => e.a === 0 && e.t === "land")?.f ?? 1e9;
  return r.log.filter((e) => e.t === "dash" && e.a === 0 && e.f < land).length;
};
const chain = (): { hits: number[]; forced: boolean; start: number } => {
  const r = solo(0, 0, 90);
  r.play(["A 5*17 8C 8 8C 5*3 A 5*17 8C 8 8C 5*3 A 5*17"], 60);
  return {
    hits: r.log.filter((e) => e.t === "hit").map((e) => e.v),
    forced: r.log.some((e) => e.t === "forced"),
    start: r.log.find((e) => e.t === "shoot")!.f,
  };
};
const meleeStart = (m: number): number | undefined => {
  const r = solo(m, 0, 12);
  r.play(["6B 6*2"], 50);
  return r.log.find((e) => e.t === "hit")?.f;
};
const wake = (after: string): number => {
  const r = solo(0, 0, 90);
  const v = r.w.fighters[1]!;
  v.state = ST.down;
  v.stateFrame = 0;
  v.yellowLock = 1;
  let free = 0;
  let end = 0;
  r.play([undefined, undefined, `5*50 8 5*31 ${after}`], 120, (w) => {
    if (v.state === ST.fall && !free) free = w.frame;
    if (v.invincibleLeft === 0 && free && !end) end = w.frame;
  });
  return end - free;
};
const recovery = (
  st: number,
  script: string,
  o: { y?: number; boost?: number } = {},
): { at: number; frames: number; boost: number; moved: number } => {
  const r = solo(0, 0, 90);
  const f = r.w.fighters[0]!;
  Object.assign(f, {
    y: o.y ?? 0,
    vy: o.y ? 0.8 : 0,
    grounded: o.y ? 0 : 1,
    state: st,
    stateFrame: 0,
    boost: o.boost ?? SYSTEM.boostMax,
  });
  const up = st === ST.down ? ST.getUp : ST.ukemi;
  const got = { at: 0, frames: 0, boost: 0, moved: 0 };
  let from = 0;
  r.play([script], 260, (w) => {
    if (f.state === up && !got.at) {
      Object.assign(got, { at: w.frame, boost: f.boost / SYSTEM.boostMax });
      from = f.x;
    }
    if (f.state === up) got.frames++;
    if (got.at && f.state !== ST.ground) got.moved = Math.round(f.x - from);
  });
  return got;
};
const burst = (ex: number, b: BurstId): number => {
  const r = solo(0, 0, 100, { burst: b });
  r.w.fighters[0]!.ex = ex;
  return count(r, "ABC", 1200, (f) => f.burstLeft > 0) / 60;
};
const respawn = (gauge: number): number => {
  const r = rig([0, 2, 0, 0]);
  r.w.gauge[0] = gauge;
  r.w.fighters[0]!.hp = 0;
  r.play([], 400);
  return r.w.fighters[0]!.hp;
};
const speed = (): string => {
  const r = solo(0, 0, 1200);
  const v: number[] = [];
  r.play(["6C 6 6C*60"], 0, (w) => v.push(Math.hypot(w.fighters[0]!.vx, w.fighters[0]!.vz)));
  return `${Math.max(...v).toFixed(1)} / ${v.at(-1)!.toFixed(1)}`;
};
const cut = (): number => {
  const r = solo(0, 0, 130);
  r.play(["A", undefined, "5*22 6 5 6 6*60"], 40);
  return r.log.filter((e) => e.t === "hit").length;
};
const lockRange = (d: number): number => {
  const r = solo(0, 0, d);
  r.play(["A", undefined, "6*90"], 90);
  return r.log.filter((e) => e.t === "hit").length;
};
const stagger = (): number => {
  const r = solo(0, 0, 90);
  let n = 0;
  r.play(["A"], 140, () => {
    if (r.w.fighters[1]!.state === ST.stagger) n++;
  });
  return n;
};
const hop = (after: string): { reach: number; top: number; turn: number } => {
  const r = solo(0, 0, 1200);
  const f = r.w.fighters[0]!;
  let from = 0;
  let to = 0;
  let top = 0;
  let turn = 0;
  let n = 0;
  r.play([`6C 6 6C 6*10 ${after}`], 300, () => {
    if (to) return;
    if (++n === 13) from = f.x;
    if (r.log.some((e) => e.t === "land" && e.a === 0)) to = f.x;
    top = Math.max(top, f.y);
    if (f.y > 0.5) turn = (Math.atan2(Math.abs(f.vz), f.vx) * 180) / Math.PI;
  });
  return { reach: Math.round(to - from), top: Math.round(top), turn: Math.round(turn) };
};
const AIR = "5C*40 5 ";
const drift = (before: string, act: string): { far: number; half: number; full: number } => {
  const r = solo(0, 0, 1200);
  const f = r.w.fighters[0]!;
  r.play([before]);
  const [x, v] = [f.x, Math.hypot(f.vx, f.vz)];
  const kept: number[] = [];
  let far = 0;
  let down = false;
  r.play([act], 200, () => {
    kept.push(Math.round((Math.hypot(f.vx, f.vz) / v) * 100));
    down ||= f.state === ST.land;
    if (!down || f.state === ST.land) far = f.x - x;
  });
  return { far: Math.round(far), half: kept[29]!, full: kept[59]! };
};
const repeat = (): number => {
  const r = solo(0, 0, 900);
  r.play(["6 5 ".repeat(40)]);
  const [first, second] = r.log.filter((e) => e.t === "step").map((e) => e.f);
  return second! - first!;
};
const climb = (key: keyof Climb): string => {
  const all = MACHINES.map((m) => Math.round(climbOf(m, 0)[key] * 60)).sort((a, b) => a - b);
  return [all[0], Math.round(climbOf(MACHINES[0]!, 0)[key] * 60), all.at(-1)].join(" / ");
};
const tap = (): number => {
  const r = solo(0);
  let top = 0;
  r.play(["5C 5*60"], 0, (w) => {
    top = Math.max(top, w.fighters[0]!.y);
  });
  return Math.round(top);
};
const measured = (c: ReturnType<typeof chain>): readonly Row[] => [
  [
    "ブーストダッシュの回数 3000/2500/2000/1500",
    "8 / 7 / 6 / 6",
    [0, 1, 2, 3].map((m) => dashes(m, "C 5 C 5*11")).join(" / "),
  ],
  [
    "後ろへのダッシュの回数",
    "7 / 6 / 6 / 6",
    [0, 1, 2, 3].map((m) => dashes(m, "2C 2 2C 5*11")).join(" / "),
  ],
  [
    "ダッシュを押し続けた長さ(秒)",
    "約4.3",
    (count(solo(0, 0, 1200), "6C 6 6C*400", 0, (f) => f.state === ST.dash) / 60).toFixed(1),
  ],
  [
    "上昇を押し続けた長さ(秒)",
    "約2.5",
    (count(solo(0), "C*200", 0, (f) => f.boost > 0 && f.state === ST.rise) / 60).toFixed(1),
  ],
  [
    "上昇の速さ いちばん遅い機体 / HALYARD / いちばん速い機体(m/秒)",
    "数値の出典なし",
    climb("rise"),
  ],
  [
    "落下の速さの上限 いちばん遅い機体 / HALYARD / いちばん速い機体(m/秒)",
    "数値の出典なし",
    climb("sink"),
  ],
  ["ジャンプを1F だけ押した高さ(m)", "数値の出典なし", String(tap())],
  ["着地硬直 残り半分以上(F)", "19 / 20 / 26", String(landing("C*20 5"))],
  ["着地硬直 残りわずか(F)", "28 / 30", String(landing("C*146 5"))],
  ["着地硬直 使い切り(F)", "40 / 41 / 42", String(landing("C*200 5"))],
  ["ダッシュの初速と巡航(m/F)", "数値の出典なし", speed()],
  [
    "慣性ジャンプの距離 離す / 進む向き / 逆(m)",
    "数値の出典なし",
    ["5C*20 5*200", "5C*4 6C*16 6*200", "5C*4 4C*16 4*200"].map((s) => hop(s).reach).join(" / "),
  ],
  [
    "慣性ジャンプの0.5秒後 / 1秒後に残る速さ(%)",
    "数値の出典なし",
    (["half", "full"] as const).map((k) => drift(DASH, "5C*20")[k]).join(" / "),
  ],
  [
    "ダッシュを離してから止まるまで 地面の近く / 空中(m)",
    "数値の出典なし",
    [DASH, AIR + DASH].map((s) => drift(s, "5").far).join(" / "),
  ],
  [
    "空中ダッシュから足の止まる射撃を出して滑る距離(m)",
    "数値の出典なし",
    String(drift(AIR + DASH, "5S").far),
  ],
  [
    "慣性ジャンプの高さ 離す / 入れたまま(m)",
    "数値の出典なし",
    ["5C*20 5*200", "6C*20 6*200"].map((s) => hop(s).top).join(" / "),
  ],
  ["慣性ジャンプが横で曲がる角度(度)", "数値の出典なし", String(hop("5C*4 8C*16 8*200").turn)],
  ["主射の発生(F)", "16", String(c.start)],
  ["主射3発の威力", "75、53、30", c.hits.join("、")],
  ["主射3発で強制ダウン", "する", c.forced ? "する" : "しない"],
  [
    "ステップの速さ 止まった所から / 走りながら / 入れたまま(m/F)",
    "数値の出典なし",
    [SYSTEM.step.kick, slip(0, false, { before: `${DASH} 5` }).speeds[0]!, SYSTEM.step.holdSpeed]
      .map((v) => v.toFixed(2))
      .join(" / "),
  ],
  [
    "ステップの距離 レバーを離す / 入れたまま(m)",
    "数値の出典なし",
    [false, true].map((held) => Math.round(slip(0, held).step)).join(" / "),
  ],
  [
    "ステップの距離に、止まるまで流れる分を足す 地上 / 空中(m)",
    "数値の出典なし",
    ["", HIGH].map((before) => Math.round(slip(0, false, { before }).total)).join(" / "),
  ],
  ["同じ方向のステップをもう一度出せるまで(F)", "数値の出典なし", String(repeat())],
  ["ステップで誘導が切れる", "切れる", cut() ? "切れない" : "切れる"],
  [
    "歩く相手への命中 赤ロック / 緑ロック",
    "当たる / 当たらない",
    [130, 260].map((d) => (lockRange(d) ? "当たる" : "当たらない")).join(" / "),
  ],
  ["横格闘の発生(F) 3000/2500/2000/1500", "11〜21", [0, 1, 2, 3].map(meleeStart).join(" / ")],
  ["主射のよろけ(F)", "数値の出典なし", String(stagger())],
  ...Object.values(REACTIONS).map((r): [string, string, string] => [
    `${r.name}から動けるまで(F)`,
    "数値の出典なし",
    r.state === "knock" ? (r.ukemi ? `${r.ukemi}（受け身）` : "受け身不可") : String(r.frames),
  ]),
  [
    "ブーストが空のときの受け身で戻る量",
    "半分まで",
    `${recovery(ST.knock, "6C", { y: 10, boost: 0 }).boost * 100}%`,
  ],
  [
    "受け身の移動 跳ぶ / 滑る / レバーなし(m)",
    "数値の出典なし",
    (
      [
        ["6C 6*60", 40],
        ["6C 6*60", 0],
        ["C", 40],
      ] as const
    )
      .map(([s, y]) => recovery(ST.knock, s, { y }).moved)
      .join(" / "),
  ],
  [
    "起き上がり 放っておく / 跳ね起き(F)",
    "41 / 31",
    ["5", "5*50 C"].map((s) => recovery(ST.down, s).frames).join(" / "),
  ],
  [
    "跳ね起きの移動 レバーあり / なし(m)",
    "数値の出典なし",
    ["5*50 6*40", "5*50 C"].map((s) => recovery(ST.down, s).moved).join(" / "),
  ],
  ["起き上がりの無敵 何もしない / 攻撃(F)", "47 / 14", `${wake("5")} / ${wake("A")}`],
  [
    "半覚 襲 / 走(秒)",
    "7.0 / 6.5",
    ([0, 2] as const).map((b) => burst(50, b).toFixed(1)).join(" / "),
  ],
  [
    "全覚 襲 / 走(秒)",
    "17.5 / 16.5",
    ([0, 2] as const).map((b) => burst(100, b).toFixed(1)).join(" / "),
  ],
  ["戦力1000で3000が再出撃した耐久", "3分の1", `${respawn(4000)} / ${MACHINES[0]!.hp}`],
  ["耐久 3000/2500/2000/1500", "650 / 620 / 600 / 450", COSTS.map(durability).join(" / ")],
  ["試合時間の上限(秒)", "210", String(SYSTEM.matchFrames / 60)],
];
const same = (a: string, b: string): boolean =>
  a === b || a.split(" / ").includes(b) || a.replace("約", "") === b;
const why: Record<string, string> = {
  "ダッシュの初速と巡航(m/F)": "推定。横ダッシュが主射に当たらず、着地で当たる値",
  "上昇の速さ いちばん遅い機体 / HALYARD / いちばん速い機体(m/秒)": "推定。機体の差を大きく取る",
  "落下の速さの上限 いちばん遅い機体 / HALYARD / いちばん速い機体(m/秒)":
    "推定。遅いほど長く浮いていられる",
  "ジャンプを1F だけ押した高さ(m)": "推定。軽い機体ほど、少し押すだけで上がる",
  "慣性ジャンプの距離 離す / 進む向き / 逆(m)":
    "推定。離せば遠く、進む向きへ入れるとさらに伸び、逆で止まる",
  "慣性ジャンプの0.5秒後 / 1秒後に残る速さ(%)": "推定。着地するまで勢いが続く",
  "ダッシュを離してから止まるまで 地面の近く / 空中(m)": "推定。離しても勢いのまま流れる",
  "空中ダッシュから足の止まる射撃を出して滑る距離(m)": "推定。足は止まっても勢いは続く",
  "慣性ジャンプの高さ 離す / 入れたまま(m)": "推定。入れたままは低くなる",
  "慣性ジャンプが横で曲がる角度(度)": "推定。弧を描く",
  主射3発の威力: "減り方は同じ。もとの威力は総当たりの勝率で調整",
  "横格闘の発生(F) 3000/2500/2000/1500": "近距離で当たるまでを測ったので、踏み込みを含む",
  "ステップの速さ 止まった所から / 走りながら / 入れたまま(m/F)":
    "推定。出始めがいちばん速く、走りながら踏むと直前より速い",
  "ステップの距離 レバーを離す / 入れたまま(m)": "推定。ステップが終わるまで",
  "ステップの距離に、止まるまで流れる分を足す 地上 / 空中(m)":
    "推定。離したとき。空中は着地するまで",
  "同じ方向のステップをもう一度出せるまで(F)": "推定。レバーを同じ方向へ入れ直し続けたとき",
  "よろけ(F)": "推定",
  "吹き飛んでから受け身が出せるまで 斬られて / 撃たれて(F)":
    "推定。高く上がったときは、昇りきって落ち始めるまで。早めの一押しも、この瞬間に出る",
  ブーストが空のときの受け身で戻る量: "一致",
  "受け身の移動 跳ぶ / 滑る / レバーなし(m)":
    "推定。着地の隙が終わるまで。滑るのは、地面まで6m 未満のとき",
  "跳ね起きの移動 レバーあり / なし(m)": "推定。着地の隙が終わるまで",
  "起き上がりの無敵 何もしない / 攻撃(F)": "攻撃は入力から発生までの差",
  戦力1000で3000が再出撃した耐久: "一致。端数は切り上げ",
  "耐久 3000/2500/2000/1500": "総当たりの勝率で調整",
};

export function reportFeel(): void {
  console.table(
    measured(chain()).map(([trait, known, got]) => ({
      性質: trait,
      "EXVS2 の値": known,
      実装を動かした値: got,
      差: same(known, got) ? "一致" : (why[trait] ?? "差がある"),
    })),
  );
}

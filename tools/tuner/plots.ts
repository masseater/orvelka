import { climbOf } from "../../src/sim/lift.ts";
import { ST } from "../../src/sim/state.ts";
import { MACHINES, SYSTEM } from "../../src/tuning.ts";
import type { Grip, Plot } from "./curve.ts";
import { MARKS, type Values, shown, stopOf } from "./knobs.ts";
import { HIGH, type Still, WALL, film, gap, slip } from "./measure.ts";

export type Row = readonly [name: string, value: number, unit: string, digits?: number];
export interface Study {
  rows: Row[];
  plot: (was: Study) => Plot;
  lines: Record<string, readonly (readonly [number, number])[]>;
}

const DASH = "6C 6 6C 6*10";
const speeds = (s: readonly number[], from = 0): [number, number][] => s.map((v, i) => [i + from, v * 60]);
const cut = (f: readonly Still[], st: number): Still[] => f.slice(Math.max(0, f.findIndex((q) => q.st === st)));
const fast = (f: readonly Still[]): [number, number][] => speeds(f.map((q) => q.v));
const high = (f: readonly Still[]): [number, number][] => f.map((q, i) => [i, q.y]);
const seconds = (upTo: number, by: number): [number, string][] => Array.from({ length: Math.floor(upTo / by) + 1 }, (_, i) => [i * by, `${(i * by) / 60}秒`]);
const until = (f: readonly Still[], st: number): number => f.findIndex((q) => q.st === st);
const gone = (f: readonly Still[]): number => {
  const v = f[until(f, ST.dash)]!;
  const from = f.findIndex((q, i) => i > 0 && f[i - 1]!.st === ST.dash && q.st !== ST.dash);
  return f.at(-1)!.x - (f[from - 1] ?? v).x;
};
const landing = (f: readonly Still[]): number => f.filter((q) => q.st === ST.land).length;

function step(m: number, now: Values): Study {
  const [tap, hold, up, cut] = [slip(m, false), slip(m, true), slip(m, false, HIGH), slip(m, false, "5B 5*9")];
  const n = tap.frames;
  const far = hold.frames;
  const rest = Math.min(tap.speeds.length - 1, n + 13);
  const v = (id: string): number => shown(id, now, m);
  const mean = (v("speed") * 0.62 + v("hold") * 0.38) / 60;
  const lines = { tap: speeds(tap.speeds), hold: speeds(hold.speeds).slice(0, far) };
  const grips: Grip[] = [
    { id: "speed", name: "出始め", at: [0, v("speed")], way: "y", tag: [12, -8, "start"], pull: (y) => y },
    { id: "hold", name: "続けている時", at: [(n + far) / 2, v("hold")], way: "y", tag: [0, -20, "middle"], pull: (y) => y },
    { id: "reach", name: "離す", at: [n - 1, 0], way: "x", tag: [-10, -10, "end"], pull: (x) => Math.max(1, x) * mean },
    { id: "far", name: "入れっぱなし", at: [far - 1, 0], way: "x", tag: [2, -14, "start"], pull: (x) => v("reach") + Math.max(0, x - v("reach") / mean) * (v("hold") / 60) },
    { id: "rest", name: "慣性", at: [rest, (tap.speeds[rest] ?? 0) * 60], way: "y", tag: [12, -6, "start"], pull: (y) => (y / Math.max(1, v("hold"))) * 100 },
  ];
  return {
    lines,
    rows: [
      ["離した時の距離", tap.step, "m"], ["入れっぱなしの距離", hold.step, "m"], ["離して止まるまで（地上）", tap.total, "m"], ["離して落ちきるまで（空中）", up.total, "m"],
      ["ステップの時間", n, "コマ"], ["ステップから跳んで着地まで", hopped(m), "m"], ["格闘から出した時の距離", cut.step, "m"],
      ["同じ向きへまた出るまで", gap(m, "6 5 ".repeat(48)), "コマ"], ["別の向きへ出るまで", gap(m, `6 5 6 ${"4 5 ".repeat(30)}`), "コマ"], ["誘導が切れている長さ", v("cut"), "コマ"],
      ["満タンから続けて出せる回数", Math.floor(100 / v("stepCost")), "回"],
    ],
    plot: (was) => ({
      span: 46, top: 230, xs: [0, 10, 20, 30, 40].map((f) => [f, `${f}コマ`]), ys: [60, 120, 180], note: "縦は速さ（m/秒）、横は時間。60コマで1秒",
      lines: [
        { kind: "was", points: was.lines["tap"]! }, { kind: "was dash", points: was.lines["hold"]! }, { kind: "main", points: lines.tap.slice(0, n), fill: true },
        { kind: "drift", points: lines.tap.slice(Math.max(0, n - 1)), fill: true }, { kind: "main dash", points: lines.hold },
      ],
      grips,
    }),
  };
}

function hopped(m: number): number {
  const f = film(m, "6 5 6 5*6 5C*22", "5");
  const up = until(f, ST.rise);
  return f.at(-1)!.x - (f[up - 1]?.x ?? 0);
}

function bumped(m: number): number {
  const f = cut(film(m, `${DASH} 5C*46`, "5", "", WALL), ST.rise);
  const hit = f.findIndex((q, i) => i > 1 && q.y > 1 && q.x - f[i - 1]!.x < (f[i - 1]!.x - f[i - 2]!.x) * 0.5);
  return hit < 0 ? Infinity : f[Math.min(f.length - 1, hit + 12)]!.v * 60;
}

function inertia(m: number, now: Values): Study {
  const free = cut(film(m, `${DASH} 5C*20`, "5"), ST.dash);
  const on = cut(film(m, `${DASH} 5C*4 6C*16`, "6"), ST.dash);
  const back = cut(film(m, `${DASH} 5C*4 4C*16`, "4"), ST.dash);
  const off = film(m, DASH, "5", HIGH);
  const shot = film(m, `${DASH} 5${stopOf(m).key} 5*30`, "5", HIGH);
  const over = cut(film(m, `${DASH} 5C*4 8C*16 8*40`, "8"), ST.rise);
  const low = film(m, DASH, "5");
  const up = until(free, ST.rise);
  const late = Math.min(free.length - 1, up + 52);
  const brake = Math.min(back.length - 1, up + 20);
  const lines = { free: fast(free), on: fast(on), back: fast(back) };
  const glide = shown("glide", now, m);
  const grips: Grip[] = [
    { id: "glide", name: "慣性の速さ", at: [late, (free[late]?.v ?? 0) * 60], way: "y", tag: [0, 26, "middle"], pull: (y) => y },
    { id: "drive", name: "進む向きへ", at: [up + 34, (on[up + 34]?.v ?? 0) * 60], way: "y", tag: [0, -14, "middle"], pull: (y) => (y / glide - 1) * 100 },
    { id: "against", name: "逆へ", at: [brake, (back[brake]?.v ?? 0) * 60], way: "y", tag: [12, 4, "start"], pull: (y) => 100 * Math.min(1, y / Math.max(1, (back[up + 4]?.v ?? 1) * 60)) ** 1.8 },
  ];
  return {
    lines,
    rows: [
      ["ダッシュから跳ぶ（離す）", gone(free), "m"], ["跳んで、進む向きへ入れる", gone(on), "m"], ["跳んで、逆へ入れる", gone(back), "m"],
      ["着地する時の速さ", ((free.findLast((q) => q.st === ST.fall) ?? free.at(-1)!).v) * 60, "m/秒"],
      ["空中でダッシュを離す", gone(off), "m"], ["地面の近くで離す", gone(low), "m"], ["足を止めて撃って0.5秒で滑る", shot[43]!.x - shot[13]!.x, "m"],
      ["跳んで、横へ入れて1秒で曲がる", Math.abs(over[60]!.way - over[0]!.way) * (180 / Math.PI), "度"], ["ぶつかって0.2秒後の速さ", bumped(m), "m/秒"],
    ],
    plot: (was) => ({
      span: 100, top: 260, xs: seconds(100, 30), ys: [60, 120, 180, 240], note: "縦は速さ（m/秒）。12コマのダッシュから跳ぶ",
      lines: [
        { kind: "was", points: was.lines["free"]! }, { kind: "back", points: lines.back }, { kind: "main dash", points: lines.on.slice(up) },
        { kind: "main", points: lines.free.slice(0, up + 1), fill: true }, { kind: "drift", points: lines.free.slice(up), fill: true },
      ],
      grips,
    }),
  };
}

function dash(m: number, now: Values): Study {
  const v = (id: string): number => shown(id, now, m);
  const long = cut(film(m, "6C 6 6C 6C*399", "5"), ST.dash);
  const quick = cut(film(m, "6C 6 6C 5", "5"), ST.dash);
  const turned = cut(film(m, `${DASH} 8*90`, "5"), ST.dash);
  const bent = turned.findIndex((q) => Math.abs(q.way - turned[2]!.way) > 1.5);
  const on = long.filter((q) => q.st === ST.dash);
  const off = quick.findIndex((q) => q.st !== ST.dash);
  const at = (n: number): number => (on[Math.min(on.length - 1, n)]?.x ?? 0) - on[0]!.x;
  const lines = { on: fast(on), quick: fast(quick).slice(Math.max(0, off - 1)) };
  const fade = v("fade");
  const mid = Math.max(fade + 24, 70);
  const grips: Grip[] = [
    { id: "dash", name: "出始め", at: [0, v("dash")], way: "y", tag: [12, -6, "start"], pull: (y) => y },
    { id: "fade", name: "勢いの長さ", at: [fade, (on[Math.round(fade)]?.v ?? 0) * 60], way: "x", tag: [6, -14, "start"], pull: (x) => x },
    { id: "cruise", name: "続けている時", at: [mid, v("cruise")], way: "y", tag: [0, -14, "middle"], pull: (y) => y },
  ];
  return {
    lines,
    rows: [
      ["0.5秒で進む", at(30), "m"], ["1秒で進む", at(60), "m"], ["使い切るまでに進む", at(on.length), "m"], ["使い切るまで", on.length / 60, "秒", 1],
      ["すぐ離して止まるまで", quick.at(-1)!.x - quick[0]!.x, "m"], ["後ろへ0.5秒で進む", film(m, "2C 2 2C 2*27", "5")[29]!.x, "m"], ["歩いて1秒で進む", film(m, "6*60", "5")[59]!.x, "m"],
      ["出した時に浮く高さ", Math.max(...quick.slice(0, off).map((q) => q.y)), "m", 1], ["直角に曲がるまで", bent < 0 ? Infinity : (bent - 10) / 60, "秒", 1], ["ダッシュ1回の消費", 100 / v("dashes"), "%"],
    ],
    plot: (was) => ({
      span: 120, top: Math.max(260, v("dash") + 20), xs: seconds(120, 30), ys: [60, 120, 180, 240], note: "縦は速さ（m/秒）。青は、出してすぐ離した時",
      lines: [{ kind: "was", points: was.lines["on"]! }, { kind: "drift", points: lines.quick }, { kind: "main", points: lines.on, fill: true }],
      grips,
    }),
  };
}

const TAP = 20;
const TAGS = [{ at: 150, tag: [0, -8, "middle"] }, { at: 62, tag: [-8, 0, "end"] }, { at: 250, tag: [8, 0, "start"] }] as const;
function climbing(m: number): [number, number][][] {
  const mine = MACHINES[m]!.lift;
  const out = MARKS.map(({ light, float }) => {
    MACHINES[m]!.lift = { light, float };
    return high(cut(film(m, "5C*400", "5"), ST.rise));
  });
  MACHINES[m]!.lift = mine;
  return out;
}

function jump(m: number, now: Values): Study {
  const long = cut(film(m, "5C*400", "5"), ST.rise);
  const short = cut(film(m, `5C*${TAP}`, "5"), ST.rise);
  const [touch, dropped] = [film(m, "5C", "5"), film(m, DASH, "5", "5C*110 5*2")];
  const loose = until(dropped, ST.dashEnd);
  const [far, flat] = [cut(film(m, `${DASH} 5C*20`, "5"), ST.rise), cut(film(m, `${DASH} 6C*20`, "6"), ST.rise)];
  const peak = (f: readonly Still[]): number => Math.max(...f.map((q) => q.y));
  const apex = until(long, ST.fall);
  const down = until(long, ST.land);
  const tall = long[apex]?.y ?? 0;
  const { rise, sink } = climbOf(MACHINES[m]!, 0);
  const lines = { long: high(long).slice(0, down + 1), short: high(short).slice(0, until(short, ST.land) + 1) };
  const probe = Math.min(40, apex);
  const grips: Grip[] = [
    { id: "light", name: "軽さ", at: [probe, long[probe]?.y ?? 0], way: "y", tag: [14, 8, "start"], pull: (y) => shown("light", now, m) + (y - (long[probe]?.y ?? 0)) * 1.6 },
    { id: "climb", name: "上がり続ける時間", at: [apex, tall], way: "x", tag: tall < 100 ? [12, -2, "start"] : [0, 24, "middle"], pull: (x) => x / 60 },
    { id: "float", name: "浮き", at: [down, 0], way: "x", tag: [-10, -12, "end"], pull: (x) => shown("float", now, m) + (x - down) * 0.9 },
  ];
  const span = 330;
  return {
    lines,
    rows: [
      ["上がる速さ", rise * 60, "m/秒"], ["その9割に届くまで", long.findIndex((q, i) => i > 0 && q.y - long[i - 1]!.y >= rise * 0.9), "コマ"], ["落ちる速さ", sink * 60, "m/秒"],
      ["押し続けた時の高さ", tall, "m"], ["押し続けて着地するまで", down / 60, "秒", 1], [`${TAP}コマ押した時の高さ`, peak(short), "m"], [`${TAP}コマ押して着地するまで`, until(short, ST.land) / 60, "秒", 1],
      ["ちょんと押した時の高さ", peak(touch), "m", 1], ["ダッシュを離して0.5秒で落ちる", loose < 0 ? Infinity : dropped[loose]!.y - (dropped[loose + 30]?.y ?? 0), "m", 1],
      ["ダッシュから跳んだ高さ（離す）", peak(far), "m"], ["ダッシュから跳んだ高さ（入れたまま）", peak(flat), "m"],
    ],
    plot: (was) => ({
      span, top: 185, xs: seconds(span, 60), ys: [50, 100, 150], note: `縦は高さ（m）。青は、${TAP}コマだけ押した時`,
      lines: [
        ...climbing(m).map((points, i) => ({ kind: "mark" as const, points, name: { ...TAGS[i]!, text: MARKS[i]!.name } })), { kind: "was", points: was.lines["long"]! },
        { kind: "drift", points: lines.short }, { kind: "main", points: lines.long, fill: true },
      ],
      grips,
    }),
  };
}

function land(m: number, now: Values): Study {
  const v = (id: string): number => shown(id, now, m);
  const [base, red, out, knee] = [v("base"), v("red"), v("out"), v("knee")];
  const line: [number, number][] = [[0, base], [100 - knee, base], [100, red]];
  const spent = (frames: number): number => landing(film(m, `5C*${frames}`, "5"));
  const lines = { line, out: [[104, 0], [104, out]] as [number, number][] };
  const climb = SYSTEM.boost.riseFrames;
  const grips: Grip[] = [
    { id: "base", name: "余らせた着地", at: [12, base], way: "y", tag: [0, 26, "middle"], pull: (y) => y },
    { id: "knee", name: "増え始める残り", at: [100 - knee, base], way: "x", tag: [0, -16, "middle"], pull: (x) => 100 - x },
    { id: "red", name: "使い切る直前", at: [100, red], way: "y", tag: [-12, -8, "end"], pull: (y) => y },
    { id: "out", name: "使い切り", at: [104, out], way: "y", tag: [-12, 4, "end"], pull: (y) => y },
  ];
  return {
    lines,
    rows: [
      ["残り8割で着地", spent(Math.round(climb * 0.2)), "コマ"], ["残り3割で着地", spent(Math.round(climb * 0.7)), "コマ"], ["使い切って着地", spent(climb + 20), "コマ"],
      ["足を止めて撃てる回数の目安", 100 / Math.max(0.1, v("shoot") * 0.6), "回"], ["格闘を振れる回数の目安", 100 / Math.max(0.1, v("swing")), "回"],
      ["格闘で1秒踏み込んだ時の消費", v("chase"), "%", 1], ["盾を構え続けられる時間", 100 / Math.max(0.1, v("guard")), "秒", 1], ["使い切ってよろけたあとのブースト", v("grace"), "%"],
    ],
    plot: (was) => ({
      span: 106, top: Math.max(60, out + 12), xs: [[0, "満タン"], [50, "半分"], [96, "空"]], ys: [15, 30, 45], note: "縦は着地の硬直（コマ）、横は残っているブースト",
      lines: [{ kind: "was", points: was.lines["line"]! }, { kind: "was", points: was.lines["out"]! }, { kind: "main", points: line, fill: true }, { kind: "main", points: lines.out }],
      grips,
    }),
  };
}

const STUDIES: Record<string, (m: number, now: Values) => Study> = { step, inertia, dash, jump, land };
export const studyOf = (tab: string, machine: number, now: Values): Study => STUDIES[tab]!(machine, now);

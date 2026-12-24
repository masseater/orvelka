import { climbOf } from "../../src/sim/lift.ts";
import { DEG } from "../../src/sim/math.ts";
import { type ActionDef, type Lift, MACHINES, SYSTEM } from "../../src/tuning.ts";

export interface Knob {
  id: string;
  name: string;
  unit: string;
  help: string;
  min: number;
  max: number;
  step: number;
  fine?: true;
  own?: true;
  idle?: (machine: number) => boolean;
  to: (raw: number, machine: number) => number;
  from: (shown: number, machine: number) => number;
  get: (machine: number) => number;
  set: (raw: number, machine: number) => void;
}
export interface Group {
  id: string;
  name: string;
  knobs: Knob[];
  presets: { name: string; at: Record<string, number> }[];
}
export type Values = Record<string, number>;

const { step, inertia, move, boost, landing, lift } = SYSTEM;
const FULL = SYSTEM.boostMax;
type Rule = Record<string, number>;
type Way = Pick<Knob, "to" | "from">;
type Spot = Pick<Knob, "get" | "set">;
type Span = [min: number, max: number, by: number];

const same: Way = { to: (v) => v, from: (v) => v };
const times = (k: number): Way => ({ to: (v) => v * k, from: (v) => v / k });
const left = (v: number, frames: number): number => (Math.max(v, 1e-6) / 100) ** (1 / frames);
const ride = (m: number): number => MACHINES[m]!.inertia.ride;
const steer = (m: number): number => MACHINES[m]!.inertia.steer;
const kept = (frames: number, by: (m: number) => number = () => 1): Way => ({
  to: (v, m) => 100 * (1 - v / by(m)) ** frames, from: (v, m) => (1 - left(v, frames)) * by(m),
});
const swift = (m: number): number => (MACHINES[m]!.dash * 60 * ride(m)) / (ride(m) + inertia.heft);
const near90: Way = { to: (v) => Math.log(0.1) / Math.log(1 - v), from: (v) => 1 - 0.1 ** (1 / v) };
const fallen: Way = times((30 * 31) / 2);
const coasting: Way = {
  to: (v, m) => climbOf(MACHINES[m]!, 0).rise ** 2 / (2 * v), from: (v, m) => climbOf(MACHINES[m]!, 0).rise ** 2 / (2 * v),
};

export interface Stop {
  key: string;
  slip: number;
}
export function stopOf(m: number): Stop {
  const { sub, spShot, main } = MACHINES[m]!.actions;
  const all: [string, ActionDef | undefined][] = [["S", sub[0]], ["X", spShot], ["A", main[0]]];
  const [key, a] = all.find(([, q]) => q?.move === "stop" && !q.glide)!;
  return { key, slip: a!.slip ?? move.stopSlip };
}
const skid: Way = {
  to: (v, m) => 100 * Math.max(0, 1 - (1 - stopOf(m).slip) * v) ** 30, from: (v, m) => (1 - left(v, 30)) / (1 - stopOf(m).slip),
};

const at = (rule: object, key: string | number): Spot => ({ get: () => (rule as Rule)[key]!, set: (v) => void ((rule as Rule)[key] = v) });
const knob = (id: string, name: string, unit: string, [min, max, by]: Span, spot: Spot, way: Way, help: string): Knob => ({ id, name, unit, help, min, max, step: by, ...spot, ...way });
const fine = (k: Knob): Knob => ({ ...k, fine: true });
const own = (k: Knob): Knob => ({ ...k, own: true });
const idle = (when: (m: number) => boolean, k: Knob): Knob => ({ ...k, idle: when });
const crawls = (m: number): boolean => MACHINES[m]!.crawler;
const poised = (key: keyof Lift, end: number) => (m: number): boolean => MACHINES[m]!.lift[key] === end;
const poise = (key: keyof Lift): Spot => ({ get: (m) => MACHINES[m]!.lift[key], set: (v, m) => void (MACHINES[m]!.lift[key] = v) });

type Trait = "dash" | "cruise" | "walk";
const BASE = MACHINES.map((m) => ({ dash: m.dash, cruise: m.cruise, walk: m.walk, low: m.inertia.low, dashes: m.modes.map((q) => q.dashes) }));
const rates: Record<Trait | "low" | "dashes", number> = { dash: 1, cruise: 1, walk: 1, low: 1, dashes: 0 };
const trait = (key: Trait): Spot => ({
  get: () => rates[key],
  set: (v) => {
    rates[key] = v;
    MACHINES.forEach((m, i) => (m[key] = BASE[i]![key] * v));
  },
});
const speed = (key: Trait): Way => ({ to: (v, m) => v * BASE[m]![key] * 60, from: (v, m) => v / (BASE[m]![key] * 60) });
const low: Spot = {
  get: () => rates.low,
  set: (v) => {
    rates.low = v;
    MACHINES.forEach((m, i) => (m.inertia.low = BASE[i]!.low * v));
  },
};
const dashes: Spot = {
  get: () => rates.dashes,
  set: (v) => {
    rates.dashes = v;
    MACHINES.forEach((m, i) => m.modes.forEach((q, n) => (q.dashes = Math.max(1, BASE[i]!.dashes[n]! + v))));
  },
};
const count = (m: number): number => BASE[m]!.dashes[0]!;
const cruising = (m: number): number => FULL * (1 - 1 / Math.max(1, count(m) + rates.dashes));
const share: Way = times(100 / FULL);
const drain: Way = times((100 * 60) / FULL);

const NAMES = String(import.meta.env?.["VITE_MARKS"] ?? "重い,軽い,軽くて浮く").split(",");
export const MARKS: readonly (Lift & { name: string })[] = [{ light: 0, float: 0.2 }, { light: 0.95, float: 0.45 }, { light: 0.85, float: 1 }].map((q, i) => ({ ...q, name: NAMES[i]! }));

export const GROUPS: readonly Group[] = [
  {
    id: "step", name: "ステップ",
    knobs: [
      knob("speed", "出始めの速さ", "m/秒", [60, 300, 2], at(step, "speed"), times(60), "続けている時の速さまで落ちていく"),
      knob("hold", "続けている時の速さ", "m/秒", [10, 240, 2], at(step, "hold"), times(60), "入れっぱなしの間の速さ"),
      knob("reach", "離した時の距離", "m", [6, 60, 1], at(step, "reach"), same, "あとの慣性は含まない"),
      knob("far", "入れっぱなしの距離", "m", [6, 100, 1], at(step, "far"), same, "あとの慣性は含まない"),
      knob("rest", "終わったあとの慣性", "%", [0, 98, 1], at(step, "lose"), kept(14, ride), "14コマ後に残る勢い"),
      knob("leap", "跳ぶ時の速さ", "%", [0, 200, 2], at(step, "leap"), times(100), "跳ぶ瞬間の速さに対する割合"),
      fine(knob("stepEnd", "同じ向きへ出せない時間", "コマ", [0, 40, 1], at(step, "end"), same, "終わってから数える。空中ではこの間は硬直")),
      fine(knob("again", "別の向きへ移れる早さ", "コマ", [2, 30, 1], at(step, "again"), same, "出してから数える")),
      fine(knob("cut", "誘導を切る長さ", "コマ", [0, 20, 1], at(step, "cut"), same, "出始めから数える")),
      fine(knob("rainbow", "格闘から出した時の速さ", "%", [80, 200, 2], at(step, "rainbow"), times(100), "ふつうのステップに対する割合")),
      fine(knob("stepCost", "1回で減るブースト", "%", [0, 40, 0.5], at(boost, "step"), share, "満タンに対する割合")),
    ],
    presets: [
      { name: "鋭く短い", at: { speed: 208, hold: 120, reach: 18, far: 30, rest: 40, leap: 80 } },
      { name: "長く流れる", at: { speed: 150, hold: 120, reach: 22, far: 44, rest: 82, leap: 100 } },
    ],
  },
  {
    id: "inertia", name: "慣性",
    knobs: [
      knob("glide", "慣性の速さ", "m/秒", [40, 240, 1], at(inertia, "glide"), { to: (v, m) => v * swift(m), from: (v, m) => v / swift(m) }, "レバーを離していれば、着地まで落ちない"),
      knob("drive", "進む向きへの伸び", "%", [0, 80, 1], at(inertia, "drive"), times(100), "レバーを入れた時、慣性の速さに足す分"),
      knob("side", "横へ入れた1秒後", "%", [5, 100, 1], at(inertia.lose, "side"), kept(60, ride), "残る勢い"),
      knob("against", "逆へ入れた0.5秒後", "%", [0, 100, 1], at(inertia.lose, "against"), kept(30), "残る勢い"),
      knob("stop", "ダッシュを離した直後", "%", [5, 100, 1], at(inertia.lose, "dashEnd"), kept(12, ride), "0.2秒後に残る勢い"),
      knob("wall", "ぶつかった時", "%", [0, 90, 1], at(inertia.lose, "wall"), kept(12), "当たって0.2秒後に残る勢い"),
      knob("grip", "足を止めて撃つ時", "%", [0, 98, 1], at(move, "grip"), skid, "撃って0.5秒後に残る勢い。ほかの技も同じ割合で滑る"),
      fine(knob("push", "入れた向きへ増える速さ", "m/秒", [0, 200, 2], at(inertia, "push"), { to: (v, m) => v * steer(m) * 3600, from: (v, m) => v / (steer(m) * 3600) }, "空中で1秒入れた時")),
      fine(knob("bend", "空中の曲がりやすさ", "度/秒", [0, 160, 2], at(inertia, "bend"), { to: (v, m) => (v * steer(m) * 60) / DEG, from: (v, m) => (v * DEG) / (steer(m) * 60) }, "進む向きが変わる早さ")),
      fine(knob("over", "慣性の速さを超えた分", "%", [0, 98, 1], at(inertia.lose, "over"), kept(15), "15コマ後に残る割合")),
      fine(idle((m) => !crawls(m), knob("slide", "地上でダッシュを離した時", "%", [0, 100, 1], at(inertia.lose, "slide"), kept(20), "20コマ後に残る勢い"))),
      fine(knob("land", "着地した時", "%", [0, 98, 1], at(inertia.lose, "land"), kept(10), "10コマ後に残る勢い")),
    ],
    presets: [
      { name: "弱め", at: { glide: 90, drive: 10, side: 50, against: 30, stop: 80, wall: 0, grip: 20 } },
      { name: "強め", at: { glide: 165, drive: 20, side: 80, against: 48, stop: 96, wall: 40, grip: 55 } },
    ],
  },
  {
    id: "dash", name: "ダッシュ",
    knobs: [
      knob("dash", "出始めの速さ", "m/秒", [120, 400, 1], trait("dash"), speed("dash"), "ほかの機体も同じ割合で変わる"),
      knob("cruise", "続けている時の速さ", "m/秒", [40, 300, 1], trait("cruise"), speed("cruise"), "ほかの機体も同じ割合で変わる"),
      knob("fade", "出始めの勢いが続く長さ", "コマ", [2, 60, 1], at(move, "dashBurst"), same, "続けている時の速さに落ちるまで"),
      knob("veer", "曲がりやすさ", "度/秒", [0, 480, 6], at(move, "dashTurn"), times(60 / DEG), "続けながら向きを変える早さ"),
      knob("dashes", "出せる回数", "回", [2, 14, 1], dashes, { to: (v, m) => Math.max(1, count(m) + v), from: (v, m) => v - count(m) }, "ほかの機体も同じ数だけ増減する"),
      knob("last", "出し続けられる時間", "秒", [1, 10, 0.1], at(boost, "cruisePerFrame"), { to: (v, m) => boost.cruiseStart / 60 + cruising(m) / (v * 60), from: (v, m) => cruising(m) / (Math.max(0.1, v - boost.cruiseStart / 60) * 60) }, "満タンから1回で"),
      fine(knob("least", "最短の長さ", "コマ", [2, 30, 1], at(move, "dashMin"), same, "すぐ離しても、ここまでは進む")),
      fine(idle(crawls, knob("lift", "出した時の浮き上がり", "m", [0, 12, 0.1], at(move, "dashLift"), times(move.dashLiftFrames), "空中では高さが少し戻る"))),
      fine(knob("backward", "後ろへ出した時の速さ", "%", [40, 120, 1], at(boost.backDash, "speed"), times(100), "前や横に対する割合")),
      fine(knob("walk", "歩く速さ", "m/秒", [10, 90, 0.5], trait("walk"), speed("walk"), "ほかの機体も同じ割合で変わる")),
    ],
    presets: [
      { name: "速く短い", at: { dash: 270, cruise: 130, fade: 12, veer: 156, dashes: 8, last: 3.6 } },
      { name: "なめらか", at: { dash: 210, cruise: 138, fade: 26, veer: 240, dashes: 8, last: 4.6 } },
    ],
  },
  {
    id: "jump", name: "上昇",
    knobs: [
      own(knob("light", "軽さ", "", [0, 100, 1], poise("light"), times(100), "上がる速さと上がり始め")),
      own(knob("float", "浮き", "", [0, 100, 1], poise("float"), times(100), "落ちるのが遅いほど大きい")),
      knob("climb", "上がり続けられる時間", "秒", [0.6, 6, 0.1], at(boost, "riseFrames"), times(1 / 60), "全機同じ。高さは170m まで"),
      knob("coast", "押すのをやめた後の伸び", "m", [0.5, 40, 0.5], at(lift, "coast"), coasting, "勢いでまだ上がる高さ"),
      knob("low", "低く跳ぶ時の速さ", "%", [20, 100, 1], low, { to: (v, m) => 100 * v * BASE[m]!.low, from: (v, m) => v / (100 * BASE[m]!.low) }, "ダッシュからレバーを入れて跳ぶ時"),
      fine(idle(poised("light", 0), knob("riseLight", "軽さ100の上がる速さ", "m/秒", [40, 200, 1], at(lift.rise, 1), times(60), "全機がこの間に並ぶ"))),
      fine(idle(poised("light", 1), knob("riseHeavy", "軽さ0の上がる速さ", "m/秒", [6, 100, 1], at(lift.rise, 0), times(60), "全機がこの間に並ぶ"))),
      fine(idle(poised("light", 0), knob("kickLight", "軽さ100の上がり始め", "コマ", [1, 40, 1], at(lift.kick, 1), near90, "上がる速さの9割に届くまで"))),
      fine(idle(poised("light", 1), knob("kickHeavy", "軽さ0の上がり始め", "コマ", [1, 60, 1], at(lift.kick, 0), near90, "上がる速さの9割に届くまで"))),
      fine(idle(poised("float", 0), knob("sinkFloat", "浮き100の落ちる速さ", "m/秒", [15, 200, 1], at(lift.sink, 1), times(60), "落ち続けるとここまで速くなる"))),
      fine(idle(poised("float", 1), knob("sinkDrop", "浮き0の落ちる速さ", "m/秒", [30, 260, 1], at(lift.sink, 0), times(60), "落ち続けるとここまで速くなる"))),
      fine(idle(poised("float", 0), knob("fallFloat", "浮き100の落ち始め", "m", [2, 60, 0.5], at(lift.gravity, 1), fallen, "0.5秒で落ちる高さ"))),
      fine(idle(poised("float", 1), knob("fallDrop", "浮き0の落ち始め", "m", [4, 100, 0.5], at(lift.gravity, 0), fallen, "0.5秒で落ちる高さ"))),
      fine(knob("tap", "短く押した時の上昇", "コマ", [1, 24, 1], at(move, "riseMin"), same, "すぐ離しても、ここまでは上がる")),
      fine(knob("droop", "ダッシュを離した直後の落ち方", "%", [0, 400, 5], at(move, "dashEndSink"), times(100 / move.dashEndSink), "既定を100とした割合")),
    ],
    presets: MARKS.map((q) => ({ name: q.name, at: { light: q.light * 100, float: q.float * 100 } })),
  },
  {
    id: "land", name: "着地",
    knobs: [
      knob("base", "余らせた着地", "コマ", [4, 60, 1], at(landing, "base"), same, "60コマで1秒"),
      knob("red", "使い切る直前の着地", "コマ", [4, 80, 1], at(landing, "red"), same, "残りが少ないほど、この長さに近づく"),
      knob("out", "使い切った着地", "コマ", [4, 100, 1], at(landing, "overheat"), same, "オーバーヒート"),
      knob("knee", "硬直が増え始める残り", "%", [5, 100, 1], at(landing, "knee"), times(100), "これより多く残せば、余らせた着地"),
      knob("shoot", "足を止めて撃つ間の消費", "%/秒", [0, 60, 0.5], at(boost, "stopActionDrain"), drain, "空中で1秒続けた時"),
      knob("swing", "格闘1段で減るブースト", "%", [0, 20, 0.1], at(boost, "meleeSwing"), share, "満タンに対する割合"),
      fine(knob("chase", "格闘の踏み込みの消費", "%/秒", [0, 60, 0.5], at(boost, "meleeRushDrain"), drain, "1秒続けた時")),
      fine(knob("guard", "盾の消費", "%/秒", [0, 90, 0.5], at(boost, "guardDrain"), drain, "構え続けた1秒")),
      fine(knob("grace", "よろけのあとに戻る量", "%", [0, 60, 1], at(boost, "staggerFloor"), share, "使い切っていても、ここまで戻る")),
    ],
    presets: [
      { name: "軽い", at: { base: 14, red: 24, out: 34, knee: 40, shoot: 10, swing: 2.4 } },
      { name: "重い", at: { base: 24, red: 38, out: 52, knee: 60, shoot: 16, swing: 4 } },
    ],
  },
];

export const KNOBS: readonly Knob[] = GROUPS.flatMap((g) => g.knobs);
const BY_ID = new Map(KNOBS.map((k) => [k.id, k]));
export const knobOf = (id: string): Knob => BY_ID.get(id)!;
export const keyOf = (id: string, machine: number): string => (knobOf(id).own ? `${id}@${MACHINES[machine]!.id}` : id);
const ALL = MACHINES.map((_, i) => i);
const spots = (k: Knob): number[] => (k.own ? ALL : [0]);
export const read = (): Values => Object.fromEntries(KNOBS.flatMap((k) => spots(k).map((m) => [keyOf(k.id, m), k.get(m)])));
export function write(v: Values): void {
  for (const k of KNOBS) for (const m of spots(k)) if (Number.isFinite(v[keyOf(k.id, m)])) k.set(v[keyOf(k.id, m)]!, m);
}
export const LIVE: Values = read();
export const shown = (id: string, v: Values, machine: number): number => knobOf(id).to(v[keyOf(id, machine)]!, machine);
const plain = (o: object): object => JSON.parse(JSON.stringify(o)) as object;
export const raw = (): object => plain({ step, inertia, move, boost, landing, lift, rates, lifts: Object.fromEntries(MACHINES.map((m) => [m.id, m.lift])) });

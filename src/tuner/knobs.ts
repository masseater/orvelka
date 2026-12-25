import { DEG } from "#/math.ts";
import { SLIDES, SYSTEM, type ActionDef, type Legs } from "#/tuning/index.ts";
import type { Spread } from "./field.ts";
import { RIDERS, bodyOf, legs, rate, riderOf } from "./riders.ts";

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
  idle?: (rider: number) => boolean;
  to: (raw: number, rider: number) => number;
  from: (shown: number, rider: number) => number;
  get: (rider: number) => number | undefined;
  set: (raw: number | undefined, rider: number) => void;
}
export interface Group {
  id: string;
  name: string;
  map?: { x: string; y: string; ends: Spread["ends"]; crowd?: number };
  knobs: Knob[];
  presets: { name: string; at: Record<string, number> }[];
}
export type Values = Record<string, number>;

const { step, inertia, move, boost, landing, lift } = SYSTEM;
type Way = Pick<Knob, "to" | "from">;
type Spot = Pick<Knob, "get" | "set">;
type Span = [min: number, max: number, by: number];

const same: Way = { to: (v) => v, from: (v) => v };
const times = (k: number): Way => ({ to: (v) => v * k, from: (v) => v / k });
const speed: Way = { to: (v, r) => v * 60 * rate(r), from: (v, r) => v / (60 * rate(r)) };
const left = (v: number, frames: number): number => (Math.max(v, 1e-6) / 100) ** (1 / frames);
const ride = (r: number): number => legs(r).ride;
const steer = (r: number): number => legs(r).steer;
const kept = (frames: number, by: (r: number) => number = () => 1): Way => ({
  to: (v, r) => 100 * (1 - v / by(r)) ** frames,
  from: (v, r) => (1 - left(v, frames)) * by(r),
});
const near90: Way = { to: (v) => Math.log(0.1) / Math.log(1 - v), from: (v) => 1 - 0.1 ** (1 / v) };
const fallen: Way = times((30 * 31) / 2);
const coasting: Way = {
  to: (v, r) => climbing(r) ** 2 / (2 * v),
  from: (v, r) => climbing(r) ** 2 / (2 * v),
};
const climbing = (r: number): number =>
  (lift.rise[0]! + (lift.rise[1]! - lift.rise[0]!) * legs(r).light) * rate(r);

export interface Stop {
  key: string;
  slip: number;
}
export function stopOf(r: number): Stop {
  const { sub, spShot, main } = bodyOf(r).actions;
  const all: [string, ActionDef | undefined][] = [
    ["S", sub[0]],
    ["X", spShot[0]],
    ["A", main[0]],
  ];
  const [key, a] = all.find(([, q]) => q?.move === "stop" && !q.glide)!;
  return { key, slip: 1 - 1 / SLIDES[a!.slip ?? move.stopSlip].coast };
}
const skid: Way = {
  to: (v, r) => 100 * Math.max(0, 1 - (1 - stopOf(r).slip) * v) ** 30,
  from: (v, r) => (1 - left(v, 30)) / (1 - stopOf(r).slip),
};

const at = <K extends string | number>(rule: { [k in K]: number }, key: K): Spot => ({
  get: () => rule[key],
  set: (v) => void (rule[key] = v!),
});
const leg = (key: keyof Legs): Spot => ({
  get: (r) => (RIDERS[r]!.mode ? formOf(r)[key] : legs(r)[key]),
  set: (v, r) => {
    if (v === undefined) delete formOf(r)[key];
    else (RIDERS[r]!.mode ? formOf(r) : bodyOf(r).legs)[key] = v;
  },
});
const formOf = (r: number): Partial<Legs> => bodyOf(r).modes[RIDERS[r]!.mode]!.legs!;
const knob = (
  id: string,
  name: string,
  unit: string,
  [min, max, by]: Span,
  spot: Spot,
  way: Way,
  help: string,
): Knob => ({ id, name, unit, help, min, max, step: by, ...spot, ...way });
const own = (
  key: keyof Legs,
  name: string,
  unit: string,
  span: Span,
  way: Way,
  help: string,
): Knob => ({ ...knob(key, name, unit, span, leg(key), way, help), own: true });
const fine = (k: Knob): Knob => ({ ...k, fine: true });
const idle = (when: (r: number) => boolean, k: Knob): Knob => ({ ...k, idle: when });
const crawls = (r: number): boolean => bodyOf(r).crawler;
const poised =
  (key: "light" | "float", end: number) =>
  (r: number): boolean =>
    legs(r)[key] === end;

const dashes: Spot = {
  get: (r) => bodyOf(r).modes[RIDERS[r]!.mode]!.dashes,
  set: (v, r) => {
    const m = bodyOf(r);
    const { mode } = RIDERS[r]!;
    if (!mode) m.dashes = v!;
    m.modes.forEach((q, k) => (k === mode || (!mode && k && !q.legs) ? (q.dashes = v!) : 0));
  },
};
const cruising = (r: number): number => SYSTEM.boostMax * (1 - 1 / Math.max(1, dashes.get(r)!));
const share: Way = times(100 / SYSTEM.boostMax);
const drain: Way = times((100 * 60) / SYSTEM.boostMax);
const riding: Way = {
  to: (v) => (100 * v) / (v + inertia.halfRide),
  from: (v) => (inertia.halfRide * v) / (100 - v),
};

const NAMES = String(import.meta.env?.["VITE_MARKS"] ?? "重い,軽い,軽くて浮く").split(",");
export const MARKS: readonly (Pick<Legs, "light" | "float"> & { name: string })[] = [
  { light: 0, float: 0.2 },
  { light: 0.95, float: 0.45 },
  { light: 0.85, float: 1 },
].map((q, i) => ({ ...q, name: NAMES[i]! }));

export const GROUPS: readonly Group[] = [
  {
    id: "dash",
    name: "ダッシュ",
    map: {
      x: "dash",
      y: "cruise",
      ends: ["出足が静か", "出足が強い", "続けると遅い", "続けると速い"],
    },
    knobs: [
      own("dash", "出始めの速さ", "m/秒", [100, 290, 1], speed, "ダッシュを出した瞬間"),
      own("cruise", "続けている時の速さ", "m/秒", [75, 175, 1], speed, "変わりきったあと"),
      own("fade", "変わりきるまで", "コマ", [2, 60, 1], same, "出始めから、続けている時まで"),
      {
        ...knob("dashes", "出せる回数", "回", [2, 14, 1], dashes, same, "満タンから続けて"),
        own: true,
      },
      knob(
        "last",
        "出し続けられる時間",
        "秒",
        [1, 10, 0.1],
        at(boost, "cruisePerFrame"),
        {
          to: (v, r) => boost.cruiseStart / 60 + cruising(r) / (v * 60),
          from: (v, r) => cruising(r) / (Math.max(0.1, v - boost.cruiseStart / 60) * 60),
        },
        "満タンから1回で",
      ),
      fine(
        knob(
          "least",
          "最短の長さ",
          "コマ",
          [2, 30, 1],
          at(move, "dashMin"),
          same,
          "すぐ離しても、ここまでは進む",
        ),
      ),
      fine(
        idle(
          crawls,
          knob(
            "lift",
            "出した時の浮き上がり",
            "m",
            [0, 12, 0.1],
            at(move, "dashLift"),
            times(move.dashLiftFrames),
            "空中では高さが少し戻る",
          ),
        ),
      ),
      fine(
        knob(
          "backward",
          "後ろへ出した時の速さ",
          "%",
          [40, 120, 1],
          at(boost.backDash, "speed"),
          times(100),
          "前や横に対する割合",
        ),
      ),
    ],
    presets: [
      { name: "一気に出る", at: { dash: 250, cruise: 115, fade: 10 } },
      { name: "だんだん速く", at: { dash: 130, cruise: 160, fade: 36 } },
    ],
  },
  {
    id: "turn",
    name: "取り回し",
    map: {
      x: "veer",
      y: "halt",
      ends: ["大回り", "小回り", "離すと止まる", "離すと滑る"],
      crowd: 3,
    },
    knobs: [
      own("veer", "曲がりやすさ", "度/秒", [30, 372, 6], times(60 / DEG), "ダッシュを続けながら"),
      own(
        "halt",
        "離した時の勢い",
        "%",
        [0, 100, 1],
        { to: (v) => 100 * (1 - v), from: (v) => 1 - v / 100 },
        "0.2秒後に残る分",
      ),
      own("turn", "向き直る早さ", "度/秒", [60, 600, 6], times(60 / DEG), "歩く時と、昇る時"),
      own("walk", "歩く速さ", "m/秒", [10, 60, 0.5], speed, "地上でレバーを入れた時"),
    ],
    presets: [
      { name: "小回り", at: { veer: 336, halt: 75 } },
      { name: "止まる", at: { veer: 216, halt: 5 } },
      { name: "大回り", at: { veer: 78, halt: 98 } },
    ],
  },
  {
    id: "step",
    name: "ステップ",
    map: { x: "snap", y: "stride", ends: ["ゆっくり", "鋭い", "短い", "長い"] },
    knobs: [
      own("stride", "この機体の距離", "%", [40, 160, 1], times(100), "全機の距離に掛ける"),
      own("snap", "この機体の速さ", "%", [50, 160, 1], times(100), "距離は変わらない"),
      knob(
        "speed",
        "出始めの速さ",
        "m/秒",
        [60, 300, 2],
        at(step, "kick"),
        times(60),
        "続けている時の速さまで落ちていく",
      ),
      knob(
        "hold",
        "続けている時の速さ",
        "m/秒",
        [10, 240, 2],
        at(step, "holdSpeed"),
        times(60),
        "入れっぱなしの間の速さ",
      ),
      knob(
        "reach",
        "離した時の距離",
        "m",
        [6, 60, 1],
        at(step, "distance"),
        same,
        "あとの慣性は含まない",
      ),
      knob(
        "far",
        "入れっぱなしの距離",
        "m",
        [6, 100, 1],
        at(step, "heldDistance"),
        same,
        "あとの慣性は含まない",
      ),
      knob(
        "rest",
        "終わったあとの慣性",
        "%",
        [0, 98, 1],
        at(step, "endLoss"),
        kept(14, ride),
        "14コマ後に残る勢い",
      ),
      knob(
        "leap",
        "跳ぶ時の速さ",
        "%",
        [0, 200, 2],
        at(step, "jumpKeep"),
        times(100),
        "跳ぶ瞬間の速さに対する割合",
      ),
      fine(
        knob(
          "stepEnd",
          "同じ向きへ出せない時間",
          "コマ",
          [0, 40, 1],
          at(step, "end"),
          same,
          "終わってから数える。空中ではこの間は硬直",
        ),
      ),
      fine(
        knob(
          "again",
          "別の向きへ移れる早さ",
          "コマ",
          [2, 30, 1],
          at(step, "repeatAfter"),
          same,
          "出してから数える",
        ),
      ),
      fine(
        knob(
          "cut",
          "誘導を切る長さ",
          "コマ",
          [0, 20, 1],
          at(step, "cutFrames"),
          same,
          "出始めから数える",
        ),
      ),
      fine(
        knob(
          "rainbow",
          "格闘から出した時の速さ",
          "%",
          [80, 200, 2],
          at(step, "rainbow"),
          times(100),
          "ふつうのステップに対する割合",
        ),
      ),
      fine(
        knob(
          "stepCost",
          "1回で減るブースト",
          "%",
          [0, 40, 0.5],
          at(boost, "step"),
          share,
          "満タンに対する割合",
        ),
      ),
    ],
    presets: [
      { name: "鋭く短い", at: { stride: 75, snap: 140 } },
      { name: "長く流れる", at: { stride: 130, snap: 80 } },
    ],
  },
  {
    id: "inertia",
    name: "慣性",
    map: {
      x: "ride",
      y: "steer",
      ends: ["勢いが乗らない", "勢いが乗る", "空中で曲がらない", "空中で曲がる"],
    },
    knobs: [
      own("ride", "勢いの乗り", "%", [50, 96, 1], riding, "跳んだ時に保つ速さ"),
      own("steer", "空中のレバーの効き", "%", [30, 260, 5], times(100), "曲がる早さと、増える速さ"),
      knob(
        "glide",
        "慣性の速さ",
        "%",
        [40, 200, 1],
        at(inertia, "glide"),
        times(100),
        "続けている時のダッシュに対する割合。レバーを離していれば、着地まで落ちない",
      ),
      knob(
        "drive",
        "進む向きへの伸び",
        "%",
        [0, 80, 1],
        at(inertia, "leverGain"),
        times(100),
        "レバーを入れた時、慣性の速さに足す分",
      ),
      knob(
        "side",
        "横へ入れた1秒後",
        "%",
        [5, 100, 1],
        at(inertia.lose, "side"),
        kept(60, ride),
        "残る勢い",
      ),
      knob(
        "against",
        "逆へ入れた0.5秒後",
        "%",
        [0, 100, 1],
        at(inertia.lose, "against"),
        kept(30),
        "残る勢い",
      ),
      knob(
        "wall",
        "ぶつかった時",
        "%",
        [0, 90, 1],
        at(inertia.lose, "wall"),
        kept(12),
        "当たって0.2秒後に残る勢い",
      ),
      knob(
        "grip",
        "足を止めて撃つ時",
        "%",
        [0, 98, 1],
        at(move, "stopGrip"),
        skid,
        "撃って0.5秒後に残る勢い。ほかの技も同じ割合で滑る",
      ),
      fine(
        knob(
          "push",
          "入れた向きへ増える速さ",
          "m/秒",
          [0, 200, 2],
          at(inertia, "steerPush"),
          { to: (v, r) => v * steer(r) * 3600, from: (v, r) => v / (steer(r) * 3600) },
          "空中で1秒入れた時",
        ),
      ),
      fine(
        knob(
          "bend",
          "空中の曲がりやすさ",
          "度/秒",
          [0, 160, 2],
          at(inertia, "bend"),
          { to: (v, r) => (v * steer(r) * 60) / DEG, from: (v, r) => (v * DEG) / (steer(r) * 60) },
          "進む向きが変わる早さ",
        ),
      ),
      fine(
        knob(
          "over",
          "慣性の速さを超えた分",
          "%",
          [0, 98, 1],
          at(inertia.lose, "over"),
          kept(15),
          "15コマ後に残る割合",
        ),
      ),
      fine(
        knob(
          "land",
          "着地した時",
          "%",
          [0, 98, 1],
          at(inertia.lose, "land"),
          kept(10),
          "10コマ後に残る勢い",
        ),
      ),
    ],
    presets: [
      { name: "乗らない", at: { ride: 56, steer: 50 } },
      { name: "どこまでも", at: { ride: 95, steer: 190 } },
    ],
  },
  {
    id: "jump",
    name: "上昇",
    map: {
      x: "light",
      y: "float",
      ends: [
        "重い（ゆっくり上がる）",
        "軽い（速く上がる）",
        "すぐ落ちる",
        "浮く（ゆっくり落ちる）",
      ],
    },
    knobs: [
      own("light", "軽さ", "", [0, 100, 1], times(100), "上がる速さと上がり始め"),
      own("float", "浮き", "", [0, 100, 1], times(100), "落ちるのが遅いほど大きい"),
      own(
        "low",
        "低く跳ぶ時の速さ",
        "%",
        [20, 100, 1],
        times(100),
        "ダッシュからレバーを入れて跳ぶ時",
      ),
      knob(
        "climb",
        "上がり続けられる時間",
        "秒",
        [0.6, 6, 0.1],
        at(boost, "riseFrames"),
        times(1 / 60),
        "全機同じ。高さは170m まで",
      ),
      knob(
        "coast",
        "押すのをやめた後の伸び",
        "m",
        [0.5, 40, 0.5],
        at(lift, "releaseLoss"),
        coasting,
        "勢いでまだ上がる高さ",
      ),
      fine(
        idle(
          poised("light", 0),
          knob(
            "riseLight",
            "軽さ100の上がる速さ",
            "m/秒",
            [40, 200, 1],
            at(lift.rise, 1),
            times(60),
            "全機がこの間に並ぶ",
          ),
        ),
      ),
      fine(
        idle(
          poised("light", 1),
          knob(
            "riseHeavy",
            "軽さ0の上がる速さ",
            "m/秒",
            [6, 100, 1],
            at(lift.rise, 0),
            times(60),
            "全機がこの間に並ぶ",
          ),
        ),
      ),
      fine(
        idle(
          poised("light", 0),
          knob(
            "kickLight",
            "軽さ100の上がり始め",
            "コマ",
            [1, 40, 1],
            at(lift.kick, 1),
            near90,
            "上がる速さの9割に届くまで",
          ),
        ),
      ),
      fine(
        idle(
          poised("light", 1),
          knob(
            "kickHeavy",
            "軽さ0の上がり始め",
            "コマ",
            [1, 60, 1],
            at(lift.kick, 0),
            near90,
            "上がる速さの9割に届くまで",
          ),
        ),
      ),
      fine(
        idle(
          poised("float", 0),
          knob(
            "sinkFloat",
            "浮き100の落ちる速さ",
            "m/秒",
            [15, 200, 1],
            at(lift.sink, 1),
            times(60),
            "落ち続けるとここまで速くなる",
          ),
        ),
      ),
      fine(
        idle(
          poised("float", 1),
          knob(
            "sinkDrop",
            "浮き0の落ちる速さ",
            "m/秒",
            [30, 260, 1],
            at(lift.sink, 0),
            times(60),
            "落ち続けるとここまで速くなる",
          ),
        ),
      ),
      fine(
        idle(
          poised("float", 0),
          knob(
            "fallFloat",
            "浮き100の落ち始め",
            "m",
            [2, 60, 0.5],
            at(lift.gravity, 1),
            fallen,
            "0.5秒で落ちる高さ",
          ),
        ),
      ),
      fine(
        idle(
          poised("float", 1),
          knob(
            "fallDrop",
            "浮き0の落ち始め",
            "m",
            [4, 100, 0.5],
            at(lift.gravity, 0),
            fallen,
            "0.5秒で落ちる高さ",
          ),
        ),
      ),
      fine(
        knob(
          "tap",
          "短く押した時の上昇",
          "コマ",
          [1, 24, 1],
          at(move, "riseMin"),
          same,
          "すぐ離しても、ここまでは上がる",
        ),
      ),
      fine(
        knob(
          "droop",
          "ダッシュを離した直後の落ち方",
          "%",
          [0, 400, 5],
          at(move, "dashEndSink"),
          times(100 / move.dashEndSink),
          "既定を100とした割合",
        ),
      ),
    ],
    presets: MARKS.map((q) => ({
      name: q.name,
      at: { light: q.light * 100, float: q.float * 100 },
    })),
  },
  {
    id: "land",
    name: "着地",
    knobs: [
      knob("base", "余らせた着地", "コマ", [4, 60, 1], at(landing, "base"), same, "60コマで1秒"),
      knob(
        "red",
        "使い切る直前の着地",
        "コマ",
        [4, 80, 1],
        at(landing, "nearEmpty"),
        same,
        "残りが少ないほど、この長さに近づく",
      ),
      knob(
        "out",
        "使い切った着地",
        "コマ",
        [4, 100, 1],
        at(landing, "overheat"),
        same,
        "オーバーヒート",
      ),
      knob(
        "knee",
        "硬直が増え始める残り",
        "%",
        [5, 100, 1],
        at(landing, "growsBelow"),
        times(100),
        "これより多く残せば、余らせた着地",
      ),
      knob(
        "shoot",
        "足を止めて撃つ間の消費",
        "%/秒",
        [0, 60, 0.5],
        at(boost, "stopActionDrain"),
        drain,
        "空中で1秒続けた時",
      ),
      knob(
        "swing",
        "格闘1段で減るブースト",
        "%",
        [0, 20, 0.1],
        at(boost, "meleeSwing"),
        share,
        "満タンに対する割合",
      ),
      fine(
        knob(
          "chase",
          "格闘の踏み込みの消費",
          "%/秒",
          [0, 60, 0.5],
          at(boost, "meleeRushDrain"),
          drain,
          "1秒続けた時",
        ),
      ),
      fine(
        knob(
          "guard",
          "盾の消費",
          "%/秒",
          [0, 90, 0.5],
          at(boost, "guardDrain"),
          drain,
          "構え続けた1秒",
        ),
      ),
      fine(
        knob(
          "grace",
          "よろけのあとに戻る量",
          "%",
          [0, 60, 1],
          at(boost, "staggerFloor"),
          share,
          "使い切っていても、ここまで戻る",
        ),
      ),
    ],
    presets: [
      { name: "軽い", at: { base: 14, red: 24, out: 34, knee: 40, shoot: 10, swing: 2.4 } },
      { name: "重い", at: { base: 24, red: 38, out: 52, knee: 60, shoot: 16, swing: 4 } },
    ],
  },
];

export const KNOBS: readonly Knob[] = GROUPS.flatMap((g) => g.knobs);
const BY_ID = new Map(KNOBS.map((k) => [k.id, k]));
const ALL = RIDERS.map((_, r) => r);
const spots = (k: Knob): number[] => (k.own ? ALL : [0]);
export const knobOf = (id: string): Knob => BY_ID.get(id)!;
export const keyOf = (id: string, rider: number): string =>
  knobOf(id).own ? `${id}@${RIDERS[rider]!.id}` : id;
export const read = (): Values =>
  Object.fromEntries(
    KNOBS.flatMap((k) =>
      spots(k).flatMap((r) => {
        const v = k.get(r);
        return v === undefined ? [] : [[keyOf(k.id, r), v]];
      }),
    ),
  );
export function write(v: Values): void {
  for (const k of KNOBS) for (const r of spots(k)) k.set(v[keyOf(k.id, r)], r);
}
export const LIVE: Values = read();
export const rawOf = (id: string, v: Values, rider: number): number =>
  v[keyOf(id, rider)] ?? v[keyOf(id, riderOf(RIDERS[rider]!.machine))]!;
export const shown = (id: string, v: Values, rider: number): number =>
  knobOf(id).to(rawOf(id, v, rider), rider);
const plain = (o: object): object => JSON.parse(JSON.stringify(o)) as object;
export const raw = (): object =>
  plain({
    step,
    inertia,
    move,
    boost,
    landing,
    lift,
    legs: Object.fromEntries(RIDERS.map((q, r) => [q.id, q.mode ? formOf(r) : legs(r)])),
  });

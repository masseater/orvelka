import { DEG } from "../../src/sim/math.ts";
import { SYSTEM } from "../../src/tuning.ts";

export interface Knob {
  id: string;
  name: string;
  unit: string;
  help: string;
  min: number;
  max: number;
  step: number;
  get: () => number;
  set: (v: number) => void;
}

export interface Group {
  id: string;
  name: string;
  knobs: Knob[];
  presets: { name: string; at: Record<string, number> }[];
}

const { step, inertia, move } = SYSTEM;
type Rule = Record<string, number>;
type How = [to: (v: number) => number, from: (v: number) => number];

const same: How = [(v) => v, (v) => v];
const times = (k: number): How => [(v) => v * k, (v) => v / k];
const kept = (frames: number): How => [(v) => 100 * (1 - v) ** frames, (v) => 1 - (Math.max(v, 1e-6) / 100) ** (1 / frames)];
const held = (frames: number): How => [(v) => 100 * v ** frames, (v) => (Math.max(v, 1e-6) / 100) ** (1 / frames)];

const knob = (id: string, name: string, unit: string, [min, max, by]: [number, number, number], rule: object, key: string, [to, from]: How, help: string): Knob => ({
  id, name, unit, help, min, max, step: by,
  get: () => to((rule as Rule)[key]!),
  set: (v) => ((rule as Rule)[key] = from(v)),
});

export const GROUPS: readonly Group[] = [
  {
    id: "step", name: "ステップ",
    knobs: [
      knob("speed", "出始めの速さ", "m/秒", [60, 300, 2], step, "speed", times(60), "ダッシュの出始めは217"),
      knob("hold", "続けている時の速さ", "m/秒", [10, 240, 2], step, "hold", times(60), "ダッシュ中は120"),
      knob("reach", "離した時の距離", "m", [6, 60, 1], step, "reach", same, "あとの慣性は含まない"),
      knob("far", "入れっぱなしの距離", "m", [6, 100, 1], step, "far", same, "あとの慣性は含まない"),
      knob("rest", "終わったあとの慣性", "%", [0, 98, 1], step, "lose", kept(14), "14コマ後に残る勢い"),
      knob("leap", "跳ぶ時に持っていく勢い", "%", [0, 140, 2], step, "leap", times(100), "出始めの速さに対する割合"),
    ],
    presets: [
      { name: "鋭く短い", at: { speed: 208, hold: 120, reach: 18, far: 30, rest: 20, leap: 90 } },
      { name: "長く流れる", at: { speed: 150, hold: 120, reach: 22, far: 44, rest: 72, leap: 100 } },
    ],
  },
  {
    id: "inertia", name: "慣性",
    knobs: [
      knob("air", "空中の1秒後", "%", [5, 98, 1], inertia.lose, "air", kept(60), "離していても残る勢い"),
      knob("stop", "ダッシュを止めた時", "%", [5, 100, 1], inertia.lose, "dashEnd", kept(12), "止めて0.2秒後に残る勢い"),
      knob("wall", "ぶつかった時", "%", [0, 90, 1], inertia.lose, "wall", kept(12), "当たって0.2秒後に残る勢い"),
      knob("push", "入れた向きへ押す力", "%", [0, 400, 5], inertia, "push", times(100 / 0.0105), "空中での加速"),
      knob("against", "逆へ入れた時の減り", "%", [0, 300, 5], inertia.lose, "against", times(100 / 0.028), "進む向きと反対へ入れた時"),
      knob("bend", "空中の曲がりやすさ", "度/秒", [0, 120, 2], inertia, "bend", times(60 / DEG), "勢いは減らさずに曲がる"),
      knob("slip", "足を止めて撃つ時", "%", [0, 60, 1], move, "stopSlip", held(30), "撃って0.5秒後に残る勢い"),
    ],
    presets: [
      { name: "弱め", at: { air: 40, stop: 65, wall: 0, push: 100, against: 100, bend: 42, slip: 11 } },
      { name: "強め", at: { air: 78, stop: 90, wall: 40, push: 220, against: 110, bend: 60, slip: 30 } },
    ],
  },
];

export type Values = Record<string, number>;
export const KNOBS: readonly Knob[] = GROUPS.flatMap((g) => g.knobs);
export const read = (): Values => Object.fromEntries(KNOBS.map((k) => [k.id, Math.round(k.get() * 100) / 100]));
export function write(v: Values): void {
  for (const k of KNOBS) if (v[k.id] !== undefined) k.set(v[k.id]!);
}
export const LIVE: Values = read();
export const raw = (): object => ({ step: { ...step }, inertia: { ...inertia, lose: { ...inertia.lose } }, stopSlip: move.stopSlip });

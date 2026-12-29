import { CARDS, trunk } from "#/tuning/index.ts";
import type { Sort } from "./plan.ts";
import type { Beat, Dodge } from "./play.ts";

const PRESS: Record<string, string> = {
  main: "射撃",
  sub: "サブ射撃",
  spShot: "特殊射撃",
  spMelee: "特殊格闘",
  melee: "格闘",
  chargeShot: "射撃を溜めて離す",
  chargeMelee: "格闘を溜めて離す",
  dash: "ダッシュ",
  jump: "ジャンプ",
};
const LEVER: Record<string, string> = { fore: "前＋", side: "横＋", back: "後＋" };

export const pressOf = (key: string): string =>
  `${LEVER[key.split(".")[1] ?? ""] ?? ""}${PRESS[trunk(key)] ?? key}`;
export const beatOf = ({ do: key, mash }: Beat): string =>
  `${pressOf(key)}${mash ? "を続けて押す" : ""}`;

export const labelOf = (machine: number, key: string): string =>
  trunk(key) === "melee"
    ? "格闘"
    : ([...CARDS.values()].find((c) => c.machine === machine && c.key === key)?.def.label ?? key);

export const SORTS: Record<Sort, string> = {
  add: "つながるはずなのに、つながらない",
  cut: "つながるのに、噛み合わない",
  hit: "空振りでもつながってしまう",
  keep: "今あるルート",
};
export const TURNS: Record<Sort, string> = {
  add: "つなげる",
  cut: "つなげない",
  hit: "当たった時だけつなげる",
  keep: "そのまま残す",
};
export const SIGNS: Record<Sort, string> = {
  keep: "残す",
  add: "足す",
  cut: "消す",
  hit: "命中時",
};
export const DODGES: Record<Dodge, string> = {
  stand: "動かない",
  walk: "横へ歩く",
  step: "ステップ",
  dash: "横へダッシュ",
  flee: "後ろへ逃げる",
  guard: "盾を張る",
  shoot: "撃ち返す",
};

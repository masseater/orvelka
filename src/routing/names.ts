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
  stay: "つながってよいが、降りられすぎる",
  cut: "つながるのに、不自然",
  hit: "空振りでもつながってしまう",
  load: "弾数がなく、使い放題になる",
  keep: "今あるルート",
};
export const TURNS: Record<Sort, string> = {
  add: "つなげる",
  stay: "つなげたまま、足を止めて落ちない",
  cut: "つなげない",
  hit: "当たった時だけつなげる",
  load: "弾数を2発にし、1発7.5秒で戻す",
  keep: "そのまま残す",
};
export const SIGNS: Record<Sort, string> = {
  keep: "残す",
  add: "足す",
  stay: "落ちない",
  cut: "消す",
  hit: "命中時",
  load: "弾数",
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

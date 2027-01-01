import { MACHINES } from "#/tuning/index.ts";
import { fine, knob, same, sheet, times, type Group, type Knob, type Source } from "../sheet.ts";
import { ARMED, every, flat, lay, mean, own } from "./guns.ts";
import { MODEL, edgeTime } from "./measure.ts";

const all = (key: keyof typeof every): Source => ({
  get: () => every[key],
  set: (v) => {
    every[key] = v!;
    ARMED.forEach(lay);
  },
});
const each = (key: keyof NonNullable<(typeof own)[number]>): Source => ({
  get: (i) => own[i]?.[key],
  set: (v, i) => {
    if (!own[i]) return;
    own[i][key] = v!;
    lay(i);
  },
});

const mine = (k: Knob): Knob => ({ ...k, own: true });
const steers = (k: Knob): Knob => ({ ...k, idle: flat });

const slower =
  MODEL.edge / mean(ARMED.filter((i) => MACHINES[i]!.kind === "allround").map(edgeTime));
const pace = (k: number): number => Math.round((every.common * 60) / k);
const share = (k: number): number => Math.round(k * 100);

const GROUPS: readonly Group[] = [
  {
    id: "main",
    name: "メイン",
    knobs: [
      mine(
        knob("ratio", "弾速", "%", [40, 300, 1], each("ratio"), times(100), "全機の真ん中が100"),
      ),
      mine(
        steers(
          knob("turn", "誘導", "%", [0, 300, 1], each("home"), times(100), "全機の真ん中が100"),
        ),
      ),
      mine(
        knob("reach", "射程", "%", [40, 500, 1], each("reach"), times(100), "赤ロックの端が100"),
      ),
      knob(
        "common",
        "弾速の真ん中",
        "m/秒",
        [120, 800, 1],
        all("common"),
        times(60),
        "全機をまとめて動かす",
      ),
      knob(
        "lock",
        "赤ロックの長さ",
        "%",
        [50, 250, 1],
        all("lock"),
        times(100),
        "いまのゲームが100",
      ),
      steers(
        knob(
          "spread",
          "弾速の機体差",
          "%",
          [0, 200, 5],
          all("spread"),
          times(100),
          "0で全機が同じ弾速",
        ),
      ),
      steers(
        knob("home", "誘導の強さ", "%", [0, 300, 1], all("home"), times(100), "いまのゲームが100"),
      ),
      mine(
        fine(
          knob("start", "発生", "コマ", [4, 40, 1], each("start"), same, "押してから弾が出るまで"),
        ),
      ),
      mine(
        fine(
          knob("radius", "弾の太さ", "m", [0.4, 5, 0.1], each("radius"), same, "中心から外側まで"),
        ),
      ),
    ],
    presets: [
      { name: "赤ロックを1.5倍に", at: { lock: 150 } },
      { name: "赤ロックを手本に", at: { lock: share(slower) } },
      { name: "弾を2割遅く", at: { common: pace(1.25) } },
      { name: "弾を手本に", at: { common: pace(slower) } },
      {
        name: "両方を半分ずつ",
        at: { common: pace(Math.sqrt(slower)), lock: share(Math.sqrt(slower)) },
      },
      { name: "機体差を倍に", at: { spread: 200 } },
    ],
  },
];

export const SHEET = sheet(
  GROUPS,
  MACHINES.map((m) => m.id),
);

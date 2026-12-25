import { SHEET, raw } from "../motion/knobs.ts";
import { studyOf } from "../motion/plots.ts";
import { RIDERS, bodyOf } from "../motion/riders.ts";
import { SCENES, Walk } from "../motion/walk.ts";
import { screen } from "../screen.ts";

export default screen({
  title: "機体の動き",
  about:
    "ダッシュの出足と伸び、曲がりやすさ、ステップ、慣性、上昇と落下、着地の硬直を、機体ごと、形態ごとに決める。全機を並べた地図とグラフで比べられる。",
  form: 3,
  store: "orvelka-tuner",
  sheet: SHEET,
  names: RIDERS.map((q) => q.name),
  offered: RIDERS.flatMap((_, r) => (bodyOf(r).draft ? [] : [r])),
  scenes: SCENES,
  first: { tab: "dash", scene: "quick" },
  player: (rider) => new Walk(rider),
  study: studyOf,
  follow(mine, id, v) {
    if (id === "reach" && mine["far"]! < v) mine["far"] = v;
    if (id === "far" && mine["reach"]! > v) mine["reach"] = v;
  },
  raw,
});

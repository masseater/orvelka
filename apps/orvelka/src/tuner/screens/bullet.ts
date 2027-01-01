import { ARMED, raw } from "../bullet/guns.ts";
import { SHEET } from "../bullet/knobs.ts";
import { studyOf } from "../bullet/measure.ts";
import { Range, SCENES } from "../bullet/range.ts";
import { screen } from "../screen.ts";

export default screen({
  title: "メインの弾速",
  about:
    "メイン射撃を実際に撃ちながら、弾の速さ、誘導、射程、赤ロックの長さを決める。届くまでの秒数、ステップで避けられる距離、着地に当たる距離を、既定と全機に見比べられる。",
  sheet: SHEET,
  offered: ARMED,
  scenes: SCENES,
  first: { tab: "main", scene: "edge" },
  player: (machine) => new Range(machine),
  study: (_, target, now) => studyOf(target, (id) => SHEET.shown(id, now, target)),
  ranks: true,
  raw,
});

import { ARMS, NAMES, SHEET } from "../aim/arms.ts";
import { Lane, SCENES, reachOf } from "../aim/lane.ts";
import { screen } from "../screen.ts";

export default screen({
  title: "発生と銃口補正",
  about:
    "武装ごとに、押してから弾が出るまでの長さと、弾が出る瞬間まで敵を追って狙いを回す速さを決める。横へ走る、切り返す、ステップする敵に、どの距離で当たるかを、全武装で見比べられる。",
  sheet: SHEET,
  names: NAMES,
  offered: ARMS.map((_, i) => i),
  scenes: SCENES,
  first: { tab: "main", scene: "dash" },
  player: (arm) => new Lane(arm),
  study: (_, arm) => reachOf(arm),
  ranks: true,
});

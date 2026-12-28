import { screen } from "../screen.ts";
import { Duel, SCENES } from "../stagger/duel.ts";
import { SHEET } from "../stagger/knobs.ts";
import { studyOf } from "../stagger/links.ts";

export default screen({
  title: "よろけとメインの間隔",
  about:
    "弾が当たった敵と自分が動けない長さと、メインを撃ってから次の武装を出せるまでの時間を、撃ち続ける、ダッシュを挟んで撃つ、格闘へつなぐ、撃たれる場面で決める。短くするとつながらなくなる追撃を、全機で見比べられる。",
  sheet: SHEET,
  scenes: SCENES,
  first: { tab: "main", scene: "chain" },
  player: (machine) => new Duel(machine),
  study: (_, target, now) =>
    studyOf(target, SHEET.shown("base", now, target), SHEET.shown("extra", now, target)),
  ranks: true,
});

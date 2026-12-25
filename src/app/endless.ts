import { nextRandom } from "../sim/math.ts";
import { type Form, sortie } from "./form.ts";
import type { FrameLog } from "./framelog.ts";
import { Load } from "./load.ts";
import type { Logbook } from "./logbook.ts";
import { Lots } from "./lots.ts";
import type { Match, MatchConfig, Result } from "./match.ts";
import { REV } from "./rev.ts";
import { UNFINISHED, blank, boutOf, record } from "./series.ts";

interface Drawn extends Pick<Match, "cfg"> {
  world: { frame: number };
  ended: Pick<Result, "frames" | "winner"> | null;
  frames: Pick<FrameLog, "sheet"> | null;
}

export function fixture(form: Form, seed: number): MatchConfig {
  const dice = { seed: ~seed };
  const lots = new Lots(() => ({ own: [], rest: [] }), () => nextRandom(dice));
  return sortie("watch", lots.cast("watch", form), { seed });
}

export class Endless {
  readonly score = blank();
  readonly load = new Load();
  private readonly at = Date.now();

  constructor(private readonly form: Form, private readonly seed: number, private readonly logbook: Pick<Logbook, "add" | "draw">) {}

  get next(): MatchConfig {
    return { ...fixture(this.form, this.seed + this.score.bouts), load: this.load };
  }

  write({ cfg: { setup, levels }, world, ended, frames }: Drawn): void {
    const bout = boutOf(setup, ended?.frames ?? world.frame, ended?.winner ?? UNFINISHED);
    const key = { at: this.at, from: this.score.bouts };
    void this.logbook.add({ ...key, mode: "endless", rev: REV, levels, bouts: [bout] });
    if (frames) void this.logbook.draw({ ...key, ...frames.sheet() });
    if (ended) record(this.score, bout);
  }
}

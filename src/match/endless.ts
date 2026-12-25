import { Load, type FrameLog } from "#/frames/index.ts";
import { nextRandom } from "#/math.ts";
import { UNFINISHED, blank, boutOf, record, type Logbook } from "#/records/index.ts";
import { REV } from "#/replay/index.ts";
import { Lots, sortie, type Form, type MatchConfig } from "#/sortie/index.ts";
import type { Match, Result } from "./match.ts";

interface Drawn extends Pick<Match, "cfg"> {
  world: { frame: number };
  ended: Pick<Result, "frames" | "winner"> | null;
  frames: Pick<FrameLog, "sheet"> | null;
}

export function fixture(form: Form, seed: number): MatchConfig {
  const dice = { seed: ~seed };
  const lots = new Lots(
    () => ({ own: [], rest: [] }),
    () => nextRandom(dice),
  );
  return sortie("watch", lots.cast("watch", form), { seed });
}

export class Endless {
  private readonly form: Form;
  private readonly seed: number;
  private readonly logbook: Pick<Logbook, "add" | "draw">;
  readonly score = blank();
  readonly load = new Load();
  private readonly at = Date.now();

  constructor(form: Form, seed: number, logbook: Pick<Logbook, "add" | "draw">) {
    this.form = form;
    this.seed = seed;
    this.logbook = logbook;
  }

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

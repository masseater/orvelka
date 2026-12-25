import { nextRandom } from "../sim/math.ts";
import { type Form, sortie } from "./form.ts";
import type { Logbook } from "./logbook.ts";
import { Lots } from "./lots.ts";
import type { MatchConfig } from "./match.ts";
import { REV } from "./rev.ts";
import { type Bout, blank, boutOf, record } from "./series.ts";

export type Pairing = Pick<MatchConfig, "setup" | "levels">;
export type Verdict = [frames: number, winner: number];

const AWAKE = "orvelka.endless";
const AHEAD = 2;
const SHEAF = 10;

export function fixture(form: Form, seed: number): MatchConfig {
  const dice = { seed: ~seed };
  const lots = new Lots(() => ({ own: [], rest: [] }), () => nextRandom(dice));
  return { ...sortie("watch", lots.cast("watch", form), { seed }), brief: true };
}

export class Endless {
  readonly score = blank();
  private readonly at = Date.now();
  private readonly worker: Worker;
  private readonly sent: MatchConfig[] = [];
  private readonly unwritten: Bout[] = [];
  private readonly closed = Promise.withResolvers<void>();
  private writing = Promise.resolve();
  private written = 0;
  private asked = 0;

  constructor(
    private readonly form: Form, private readonly seed: number, private readonly logbook: Pick<Logbook, "add">, private readonly on: { written: () => void; broke: (e: Error) => void },
    hire = (): Worker => new Worker(new URL("./endless.worker.ts", import.meta.url), { type: "module" }),
  ) {
    this.worker = hire();
    this.worker.onmessage = ({ data }: MessageEvent<Verdict>) => this.judge(data);
    this.worker.onerror = (e) => {
      e.preventDefault();
      void this.close();
      on.broke(new Error(e.message));
    };
    void navigator.locks?.request(AWAKE, { mode: "shared" }, () => this.closed.promise);
    for (let i = 0; i < AHEAD; i++) this.order();
  }

  get now(): MatchConfig {
    return this.sent[0]!;
  }

  private order(): void {
    const cfg = fixture(this.form, this.seed + this.asked++);
    this.sent.push(cfg);
    this.worker.postMessage({ setup: cfg.setup, levels: cfg.levels } satisfies Pairing);
  }

  private judge([frames, winner]: Verdict): void {
    const bout = boutOf(this.sent.shift()!.setup, frames, winner);
    record(this.score, bout);
    this.unwritten.push(bout);
    this.order();
    if (this.score.bouts % SHEAF === 0) void this.write();
  }

  write(): Promise<void> {
    return (this.writing = this.writing.then(async () => {
      const bouts = [...this.unwritten];
      if (!bouts.length || !(await this.logbook.add({ at: this.at, from: this.written, mode: "endless", rev: REV, levels: this.now.levels, bouts }))) return;
      this.written += bouts.length;
      this.unwritten.splice(0, bouts.length);
      this.on.written();
    }));
  }

  close(): Promise<void> {
    this.worker.terminate();
    this.closed.resolve();
    return this.write();
  }
}

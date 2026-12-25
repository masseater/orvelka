import { middle } from "./fit.ts";
import { PER_MS } from "./frames.ts";

export type Side = "cpu" | "gpu";

const HITCH = 25 * PER_MS;
const MOST = 100 * PER_MS;
const RECENT = 60;
const MINUTE = 60000 * PER_MS;

export class Load {
  readonly recent: Record<Side, number> = { cpu: Number.NaN, gpu: Number.NaN };
  private late = 0;
  private time = 0;
  private readonly counts: Record<Side, Uint32Array> = {
    cpu: new Uint32Array(MOST + 1),
    gpu: new Uint32Array(MOST + 1),
  };
  private readonly latest: Record<Side, number[]> = { cpu: [], gpu: [] };

  pass(gap: number): void {
    this.time += gap;
    if (gap > HITCH) this.late++;
  }

  spend(side: Side, tenths: number): void {
    this.counts[side][Math.min(MOST, tenths)]!++;
    const latest = this.latest[side];
    if (latest.push(tenths) < RECENT) return;
    this.recent[side] = middle(latest.splice(0)) / PER_MS;
  }

  get hitches(): number {
    return (this.late * MINUTE) / this.time;
  }

  within(side: Side, share: number): number {
    const counts = this.counts[side];
    let left = share * counts.reduce((a, b) => a + b, 0);
    return (left ? counts.findIndex((n) => (left -= n) <= 0) : Number.NaN) / PER_MS;
  }
}

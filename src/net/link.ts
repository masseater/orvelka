import type { Reader, Writer } from "./bytes.ts";

const SPAN = 500;
const KEEP = 10;
const LEAP = 50;

interface Sample {
  at: number;
  trip: number;
  skew: number;
  worst: number;
}

export class Link {
  heard = Number.NEGATIVE_INFINITY;
  private echo = 0;
  private echoAt = 0;
  private samples: Sample[] = [];

  write(w: Writer, now: number): void {
    w.time(now);
    w.time(this.echo);
    w.time(this.echo ? now - this.echoAt : 0);
  }

  read(r: Reader, now: number): boolean {
    const sent = r.time();
    const echo = r.time();
    const held = r.time();
    const fresh = sent >= this.echo;
    this.heard = now;
    if (fresh) {
      this.echo = sent;
      this.echoAt = now;
    }
    this.time(now, sent, now - echo - held, echo > 0);
    return fresh;
  }

  private time(now: number, sent: number, trip: number, answered: boolean): void {
    if (!answered || !(trip >= 0 && trip < 20000)) return;
    const skew = sent + trip / 2 - now;
    const best = this.best();
    if (best && Math.abs(skew - best.skew) > (trip + best.trip) / 2 + LEAP) this.samples = [];
    const last = this.samples.at(-1);
    if (!last || now - last.at > SPAN) {
      this.samples.push({ at: now, trip, skew, worst: trip });
      if (this.samples.length > KEEP) this.samples.shift();
      return;
    }
    last.worst = Math.max(last.worst, trip);
    if (trip < last.trip) {
      last.trip = trip;
      last.skew = skew;
    }
  }

  private best(): Sample | null {
    let b: Sample | null = null;
    for (const s of this.samples) if (!b || s.trip < b.trip) b = s;
    return b;
  }

  get skew(): number {
    return this.best()?.skew ?? Number.NaN;
  }

  get oneWay(): number {
    return (this.best()?.trip ?? Number.NaN) / 2;
  }

  get sway(): number {
    if (!this.samples.length) return 0;
    const over = this.samples.map((s) => s.worst - s.trip).sort((a, b) => a - b);
    return over[Math.floor(over.length / 2)]!;
  }
}

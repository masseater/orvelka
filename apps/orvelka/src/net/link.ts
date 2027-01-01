import type { Reader, Writer } from "./bytes.ts";

const SAMPLE_EVERY_MS = 500;
const SAMPLES_KEPT = 10;
const CLOCK_JUMPED_MS = 50;
const LONGEST_ROUND_TRIP_MS = 20000;

interface Sample {
  at: number;
  roundTrip: number;
  clockOffset: number;
  worstRoundTrip: number;
}

export class Link {
  heardAt = Number.NEGATIVE_INFINITY;
  private newestSentAt = 0;
  private newestReceivedAt = 0;
  private samples: Sample[] = [];

  write(w: Writer, now: number): void {
    w.time(now);
    w.time(this.newestSentAt);
    w.time(this.newestSentAt ? now - this.newestReceivedAt : 0);
  }

  read(r: Reader, now: number): boolean {
    const sentAt = r.time();
    const echoOfOurs = r.time();
    const echoHeldFor = r.time();
    const isNewest = sentAt >= this.newestSentAt;
    this.heardAt = now;
    if (isNewest) {
      this.newestSentAt = sentAt;
      this.newestReceivedAt = now;
    }
    if (echoOfOurs > 0) this.measure(now, sentAt, now - echoOfOurs - echoHeldFor);
    return isNewest;
  }

  private measure(now: number, sentAt: number, roundTrip: number): void {
    if (!(roundTrip >= 0 && roundTrip < LONGEST_ROUND_TRIP_MS)) return;
    const clockOffset = sentAt + roundTrip / 2 - now;
    const { quickest } = this;
    const clockJumped =
      quickest &&
      Math.abs(clockOffset - quickest.clockOffset) >
        (roundTrip + quickest.roundTrip) / 2 + CLOCK_JUMPED_MS;
    if (clockJumped) this.samples = [];
    const last = this.samples.at(-1);
    if (!last || now - last.at > SAMPLE_EVERY_MS) {
      this.samples.push({ at: now, roundTrip, clockOffset, worstRoundTrip: roundTrip });
      if (this.samples.length > SAMPLES_KEPT) this.samples.shift();
      return;
    }
    last.worstRoundTrip = Math.max(last.worstRoundTrip, roundTrip);
    if (roundTrip < last.roundTrip) Object.assign(last, { roundTrip, clockOffset });
  }

  private get quickest(): Sample | null {
    return this.samples.reduce<Sample | null>(
      (best, s) => (best && best.roundTrip <= s.roundTrip ? best : s),
      null,
    );
  }

  get clockOffset(): number {
    return this.quickest?.clockOffset ?? Number.NaN;
  }

  get oneWay(): number {
    return (this.quickest?.roundTrip ?? Number.NaN) / 2;
  }

  get jitter(): number {
    if (!this.samples.length) return 0;
    const spreads = this.samples.map((s) => s.worstRoundTrip - s.roundTrip).sort((a, b) => a - b);
    return spreads[Math.floor(spreads.length / 2)]!;
  }
}

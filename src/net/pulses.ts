import type { Reader, Writer } from "./bytes.ts";

const COUNT_EVERY_MS = 100;
const COUNT_WRAPS_AT = 2 ** 27;

interface Pulse {
  count: number;
  heardAt: number;
  hearsHost: boolean;
  hostBeat: number;
}

export interface Beat {
  me: number;
  sender: number | undefined;
  isNewest: boolean;
  hostBeat: number;
  hostBeatCounts: boolean;
}

export class Pulses {
  private readonly pulses = new Map<number, Pulse>();

  expect(no: number, now: number): void {
    if (!this.pulses.has(no)) this.pulses.set(no, { count: 0, heardAt: now, hearsHost: false, hostBeat: 0 });
  }

  heardAt(no: number): number {
    return this.pulses.get(no)?.heardAt ?? Number.NEGATIVE_INFINITY;
  }

  hearsHost(no: number): boolean {
    return !!this.pulses.get(no)?.hearsHost;
  }

  hasHeardHostBeat(no: number, beat: number): boolean {
    return this.hearsHost(no) && this.pulses.get(no)!.hostBeat >= beat;
  }

  forgetWhoHearsHost(): void {
    for (const p of this.pulses.values()) p.hearsHost = false;
  }

  skipTime(ms: number, now: number): void {
    for (const p of this.pulses.values()) p.heardAt = Math.min(now, p.heardAt + ms);
  }

  write(w: Writer, now: number, me: number, iHearHost: boolean, relayed: readonly number[]): void {
    const write = (no: number, count: number, hearsHost: boolean): void => {
      w.count(no);
      w.count(count * 2 + Number(hearsHost));
    };
    w.byte(relayed.length + 1);
    for (const no of relayed) write(no, this.pulses.get(no)!.count, this.hearsHost(no));
    write(me, Math.floor(now / COUNT_EVERY_MS) % COUNT_WRAPS_AT, iHearHost);
  }

  read(r: Reader, now: number, { me, sender, isNewest, hostBeat, hostBeatCounts }: Beat): void {
    for (let n = r.byte(); n > 0; n--) {
      const no = r.count();
      const packed = r.count();
      const count = packed >>> 1;
      const saysHearsHost = (packed & 1) === 1;
      const isNews = no === sender ? isNewest : count > (this.pulses.get(no)?.count ?? -1);
      if (no !== me && isNews) this.pulses.set(no, { count, heardAt: now, hearsHost: hostBeatCounts && saysHearsHost, hostBeat });
    }
  }
}

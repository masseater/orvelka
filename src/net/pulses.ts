import type { Reader, Writer } from "./bytes.ts";
import type { Member } from "./table.ts";

const COUNT_EVERY_MS = 100;
const COUNT_WRAPS_AT = 2 ** 31;

interface Pulse {
  count: number;
  heardAt: number;
  heardFromHost: { reign: number; beat: number } | null;
}

export interface Beat {
  sender: string;
  isNewest: boolean;
  knownByNumber: readonly Member[];
  reign: number;
  hostBeat: number;
}

export class Pulses {
  private pulses = new Map<string, Pulse>();
  private readonly pageOpenedAt: number;

  constructor(pageOpenedAt: number) {
    this.pageOpenedAt = pageOpenedAt;
  }

  listenTo(others: readonly Member[], now: number): void {
    this.pulses = new Map(
      others.map(({ id }) => [
        id,
        this.pulses.get(id) ?? { count: 0, heardAt: now, heardFromHost: null },
      ]),
    );
  }

  heardAt(id: string): number {
    return this.pulses.get(id)?.heardAt ?? Number.NEGATIVE_INFINITY;
  }

  hasHeardHost(id: string, reign: number, sinceBeat: number): boolean {
    const heard = this.pulses.get(id)?.heardFromHost;
    return heard?.reign === reign && heard.beat >= sinceBeat;
  }

  skipTime(ms: number, now: number): void {
    for (const p of this.pulses.values()) p.heardAt = Math.min(now, p.heardAt + ms);
  }

  write(
    w: Writer,
    now: number,
    iHearHost: boolean,
    relayed: readonly Member[],
    hearsHost: (id: string) => boolean,
  ): void {
    const writePulse = (count: number, heardHost: boolean): void =>
      w.count(count * 2 + Number(heardHost));
    writePulse(Math.floor((this.pageOpenedAt + now) / COUNT_EVERY_MS) % COUNT_WRAPS_AT, iHearHost);
    w.byte(relayed.length);
    for (const { no, id } of relayed) {
      w.count(no);
      writePulse(this.pulses.get(id)!.count, hearsHost(id));
    }
  }

  read(r: Reader, now: number, { sender, isNewest, knownByNumber, reign, hostBeat }: Beat): void {
    const readPulse = (): Pulse => {
      const packed = r.count();
      return {
        count: packed >>> 1,
        heardAt: now,
        heardFromHost: packed & 1 ? { reign, beat: hostBeat } : null,
      };
    };
    const own = readPulse();
    if (isNewest && this.pulses.has(sender)) this.pulses.set(sender, own);
    for (let n = r.byte(); n > 0; n--) {
      const no = r.count();
      const relayed = readPulse();
      const id = knownByNumber.find((m) => m.no === no)?.id ?? "";
      const known = this.pulses.get(id);
      if (known && relayed.count > known.count) this.pulses.set(id, relayed);
    }
  }
}

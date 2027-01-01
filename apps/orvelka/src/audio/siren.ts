import { AGAIN, type Threat } from "#/threats/index.ts";

export const DODGE = { shot: 20, missile: 22, laser: 24, melee: 27 } as const;
const NIGH = 14;
const LAPSE = 0.4;
const HUSH = 0.15;
const SPENT = 8;

export type Attack = keyof typeof DODGE;
type Alarm = Threat & { kind: Attack };
export interface Shout {
  threat: Alarm;
  now: boolean;
}

const rings = (t: Threat): t is Alarm => t.kind in DODGE && !t.mute;
const returns = (key: string): boolean => key.endsWith(AGAIN);

export class Siren {
  private readonly told = new Map<string, { stage: number; seen: number; turn: number }>();
  private readonly rung = new Map<string, number>();

  watch(threats: readonly Threat[], t: number): Shout[] {
    const out: Shout[] = [];
    for (const threat of threats) {
      if (!rings(threat)) continue;
      const { kind, key, by, due, wait, turn } = threat;
      const was = this.told.get(key);
      const kept = was && was.turn === turn && t - was.seen < LAPSE ? was.stage : 0;
      const stage = !wait && due <= DODGE[kind] + (kept || returns(key) ? 0 : NIGH) ? 2 : 1;
      this.told.set(key, { stage: Math.max(kept, stage), seen: t, turn });
      const voice = `${kind}${by}${stage}`;
      if (
        stage <= kept ||
        (stage === 1 && returns(key)) ||
        t - (this.rung.get(voice) ?? -SPENT) < HUSH
      )
        continue;
      this.rung.set(voice, t);
      out.push({ threat, now: stage === 2 });
    }
    for (const [key, { seen }] of this.told) if (t - seen > SPENT) this.told.delete(key);
    return out;
  }
}

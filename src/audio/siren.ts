import { AGAIN, type Threat } from "../ui/threats.ts";

export interface Shout {
  threat: Threat;
  now: boolean;
}

export const DODGE = { shot: 20, missile: 22, laser: 24, melee: 27 } as const;
const NIGH = 14;
const LAPSE = { lock: 1.5, attack: 0.4 };
const HUSH = { lock: 6, attack: 0.15 };
const SPENT = 8;

type Attack = keyof typeof DODGE;
const isAttack = (kind: Threat["kind"]): kind is Attack => kind in DODGE;
const faint = ({ kind, wait }: Threat): boolean => kind === "lock" || (!!wait && (kind === "shot" || kind === "missile"));
const returns = (key: string): boolean => key.endsWith(AGAIN);
const stares = ({ kind, key }: Threat): boolean => kind === "lock" || key.startsWith("b");

export class Siren {
  private readonly told = new Map<string, { stage: number; seen: number }>();
  private readonly rung = new Map<string, number>();

  watch(threats: readonly Threat[], t: number): Shout[] {
    const out: Shout[] = [];
    const heard = (key: string, lapse: number): number => {
      const was = this.told.get(key);
      return was && t - was.seen < lapse ? was.stage : 0;
    };
    const raise = (threat: Threat, key: string, voice: string, kept: number, stage: number, hush: number): void => {
      this.told.set(key, { stage: Math.max(kept, stage), seen: t });
      if (stage <= kept || (stage === 1 && returns(key)) || t - (this.rung.get(voice) ?? -SPENT) < hush) return;
      this.rung.set(voice, t);
      out.push({ threat, now: stage === 2 });
    };
    for (const threat of threats) {
      if (faint(threat)) continue;
      const { kind, key, by, due, wait } = threat;
      const kept = heard(key, LAPSE.attack);
      const stage = !wait && isAttack(kind) && due <= DODGE[kind] + (kept || returns(key) ? 0 : NIGH) ? 2 : 1;
      raise(threat, key, `${kind}${by}${stage}`, kept, stage, HUSH.attack);
    }
    const eyes = threats.filter(stares);
    const last = eyes.findLast((q) => q.kind === "lock");
    if (last && new Set(eyes.map((q) => q.by)).size > 1) raise(last, "eyes", "eyes", heard("eyes", LAPSE.lock), 1, HUSH.lock);
    for (const [key, { seen }] of this.told) if (t - seen > SPENT) this.told.delete(key);
    return out;
  }
}

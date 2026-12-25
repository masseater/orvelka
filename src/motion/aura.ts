import { lin, type V } from "#/render/index.ts";
import { ST, type Fighter } from "#/sim/index.ts";
import { throb } from "./stagger.ts";

export const BURST_TINT: readonly V[] = [
  lin(0xff5a26),
  lin(0x5fd0a8),
  lin(0xffb01e),
  lin(0xf2e6ff),
];
export const VOLT = {
  stun: [0.28, 1.5, 1.25],
  hardStun: [1.05, 0.34, 2.6],
} as const satisfies Record<string, V>;
const EMBER: V = [2.1, 0.62, 0.08];

export interface Aura {
  tone: V;
  k: number;
}

export const charged = (f: Fighter): V | null =>
  f.state !== ST.stun
    ? null
    : f.reaction === "stun" || f.reaction === "hardStun"
      ? VOLT[f.reaction]
      : null;
export const burning = (f: Fighter): number =>
  f.state === ST.stun && f.reaction === "burn"
    ? Math.min(1, f.stateFrame / 5, (f.stateLength - f.stateFrame) / 14)
    : 0;

export function auraOf(f: Fighter): Aura | null {
  const volt = charged(f);
  if (volt) return { tone: volt, k: 0.35 + 0.9 * throb(f) };
  const fire = burning(f);
  if (fire > 0)
    return {
      tone: EMBER,
      k: fire * (0.8 + 0.25 * Math.sin(f.stateFrame * 0.9) + 0.15 * Math.sin(f.stateFrame * 2.3)),
    };
  return f.burstLeft > 0 ? { tone: BURST_TINT[f.burstType]!, k: 1 } : null;
}

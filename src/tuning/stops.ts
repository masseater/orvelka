import { SYSTEM } from "./rules.ts";

export type Beat = keyof typeof SYSTEM.react.stop.rate;

export function stopFor(dmg: number, beat: Beat, heft = 1): number {
  const { base, gain, least, most, rate } = SYSTEM.react.stop;
  return Math.round(Math.min(most, Math.max(least, (base + dmg * gain) * rate[beat] * heft)));
}

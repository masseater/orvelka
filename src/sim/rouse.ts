import { SYSTEM } from "../tuning.ts";
import { ST, type Fighter } from "./state.ts";

const { react: R, sink: S, drag: D } = SYSTEM;

export const helpless = (f: Fighter): boolean => f.hard > 0 || f.yellow > 0 || f.hp <= 0;

export const rouseIn = (f: Fighter): number =>
  f.st !== ST.knock || helpless(f) ? Infinity : Math.max(0, R.knockLock - f.sf, f.sd - f.sf, Math.ceil(f.vy / R.knockGravity));

export const plunge = (f: Fighter, vy = f.vy, ahead = 0): number =>
  Math.max(f.sf + ahead < f.sd && !helpless(f) ? -R.aloft.sink : -R.knockSink, vy - R.knockGravity);

type Speed = Pick<Fighter, "vx" | "vy" | "vz">;

export function flail(f: Fighter, v: Speed = f, ahead = 0): void {
  const keep = f.st === ST.knock ? D.knock : f.st === ST.stun ? D.stun : D.stagger;
  v.vx *= keep;
  v.vz *= keep;
  if (f.st === ST.knock) v.vy = plunge(f, v.vy, ahead);
  else if (f.grounded) v.vy = 0;
  else v.vy = f.st === ST.stun ? v.vy * S.stun.keep - S.stun.gravity : Math.max(S.stagger.terminal, v.vy * S.stagger.keep - S.stagger.gravity);
}

export const limp = (f: Pick<Fighter, "st">): boolean => f.st === ST.knock || f.st === ST.stagger || f.st === ST.stun;

export function flung(f: Fighter, frames: number): { x: number; y: number; z: number } {
  const v = { vx: f.vx, vy: f.vy, vz: f.vz };
  let { x, y, z } = f;
  for (let n = 1; n <= frames; n++) {
    flail(f, v, n);
    x += v.vx;
    y += v.vy;
    z += v.vz;
  }
  return { x, y, z };
}

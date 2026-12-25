import { SYSTEM, rebounds, untechable } from "../tuning.ts";
import { type Stage, groundAt } from "./stage.ts";
import { ST, type Fighter, alive } from "./state.ts";

const { react: R, sink: S, drag: D } = SYSTEM;

export const floored = (f: Fighter): boolean => f.yellow > 0 || f.hp <= 0 || !alive(f);
export const helpless = (f: Fighter): boolean => untechable(f.hurt) || floored(f);

export const rouseIn = (f: Fighter): number =>
  f.st !== ST.knock || helpless(f) ? Infinity : Math.max(0, R.knockLock - f.sf, f.sd - f.sf, Math.ceil(f.vy / R.knockGravity));

export const plunge = (f: Fighter, vy = f.vy, ahead = 0): number =>
  Math.max(f.sf + ahead < f.sd && !helpless(f) ? -R.launched.sink : -R.knockSink, vy - R.knockGravity);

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
export const limpOrLying = (f: Fighter): boolean => limp(f) || f.st === ST.down;

export function flung(stage: Stage, f: Fighter, frames: number): { x: number; y: number; z: number } {
  const v = { vx: f.vx, vy: f.vy, vz: f.vz };
  let { x, y, z } = f;
  let floor = groundAt(stage, x, z, y);
  let bounces = rebounds(f.hurt) && !f.yellow;
  let aloft = !f.grounded;
  let lying = f.st === ST.down;
  for (let n = 1; n <= frames - f.stop; n++) {
    if (lying) {
      v.vx *= D.down;
      v.vz *= D.down;
    } else flail(f, v, n);
    x += v.vx;
    z += v.vz;
    if (!aloft) continue;
    y += v.vy;
    if (v.vy > 0 || y > floor) continue;
    floor = groundAt(stage, x, z, y - v.vy);
    if (y > floor) continue;
    y = floor;
    v.vy = R.bounce;
    aloft = bounces;
    lying = !bounces && f.st === ST.knock;
    bounces = false;
  }
  return { x, y, z };
}

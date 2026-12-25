import type { V } from "#/render/index.ts";
import { ST, UKEMI, groundAt, meleeOf, type Fighter, type World } from "#/sim/index.ts";
import { gain } from "#/vec.ts";

export const LIMBS = [
  "@head",
  "@chest",
  "@elbowL",
  "@elbowR",
  "@kneeL",
  "@kneeR",
  "@toeL",
  "@toeR",
];

export const aft = (f: Fighter, up: number): V => {
  const v = Math.max(0.01, Math.hypot(f.vx, f.vz));
  return gain([-f.vx / v, -up, -f.vz / v], 1 / Math.hypot(1, up));
};

export const pace = (f: Fighter): number => Math.hypot(f.vx, f.vy, f.vz);

export const under = (w: World, f: Fighter): number => groundAt(w.stage, f.x, f.z, f.y + 2);

export const charging = (f: Fighter): boolean =>
  f.meleeKey !== "" && f.meleePhase === 0 && f.moveFrame > (meleeOf(f)!.brace ?? 0);

export const lunging = (f: Fighter): boolean =>
  f.state === ST.act && f.hitstop === 0 && pace(f) > (charging(f) ? 1.4 : 2.6);

export const sliding = (f: Fighter): boolean =>
  f.state === ST.act && f.meleeKey === "" && f.action?.move === "stop" && !f.action.dive;

export const soaring = (f: Fighter): boolean =>
  (f.state === ST.rise || f.state === ST.fall) && Math.hypot(f.vx, f.vz) > 1.6;

export const plunging = (f: Fighter): boolean =>
  (f.state === ST.rise && f.vy > 1.2) || (f.state === ST.fall && f.vy < -1.6);

export const caught = (f: Fighter): boolean =>
  (f.state === ST.ukemi || f.state === ST.land) && f.ukemi >= UKEMI.slide && f.grounded === 1;

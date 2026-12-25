import { legsOf, limp, meleeOf, type Fighter, type SimEvent } from "#/sim/index.ts";
import { MACHINES, type Legs } from "#/tuning/index.ts";

export const gait = (f: Fighter | undefined): Legs =>
  legsOf(MACHINES[f?.machine ?? 0]!, f?.mode ?? 0);
export const weight = (f: Fighter | undefined): number => 0.9 + 0.18 * gait(f).light;
export const doing = (f: Fighter): string | undefined => (f.action ?? meleeOf(f))?.id;
export const moveOf = (f: Fighter): string =>
  `${doing(f)}|${f.meleeStage}|${limp(f) ? f.reaction : ""}`;
export const here = (f: Fighter): SimEvent => ({
  t: "swing",
  a: f.slot,
  b: -1,
  x: f.x,
  y: f.y,
  z: f.z,
  v: 1,
  s: "",
});

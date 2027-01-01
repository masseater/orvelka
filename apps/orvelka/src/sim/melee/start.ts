import { atan2, clamp, cos, len2, sin } from "#/math.ts";
import { LINK, lockIn, lockOf, rateOf, startAction, type Link } from "#/sim/action/index.ts";
import { endAction, limp, setState } from "#/sim/condition.ts";
import { recall } from "#/sim/form.ts";
import { toGoal } from "#/sim/move/index.ts";
import { goalOf } from "#/sim/shots/index.ts";
import { ST, bySlot, emit, spec, type Fighter, type World } from "#/sim/state.ts";
import {
  CARDS,
  SYSTEM,
  isMelee,
  swerve,
  type ActionDef,
  type MeleeDef,
  type MeleeKey,
} from "#/tuning/index.ts";

const meleeKey = (f: Fighter, fromDash: boolean): MeleeKey => {
  const { x, y } = f.input.ask;
  if (x !== 0) return "s";
  if (y > 0) return fromDash ? "d" : "f";
  if (y < 0) return "b";
  return fromDash ? "d" : "n";
};
export const bladeOf = (f: Fighter, fromDash: boolean): MeleeKey | "fly" =>
  f.state === ST.morph && spec(f).morph?.arms.melee ? "fly" : meleeKey(f, fromDash);

export function beginRush(w: World, f: Fighter, d: MeleeDef): void {
  const t = bySlot(w, f.moveTarget);
  f.rushPace =
    t && limp(t) ? d.speed : clamp(d.brace ? 0 : f.vx * f.dirX + f.vz * f.dirZ, d.early, d.speed);
  f.rushDistance = 0;
  f.rushFled = 0;
  f.pathSwerve = 0;
  f.pathPull = 0;
  f.pathLift = 0;
}

export function startMelee(w: World, f: Fighter, link: Link): void {
  const { melee, morph } = spec(f);
  const key = bladeOf(f, f.state === ST.dash || f.state === ST.dashEnd);
  const d: MeleeDef | ActionDef = key === "fly" ? morph!.arms.melee! : melee[key];
  if (isMelee(d)) startRush(w, f, key, d, link);
  else startAction(w, f, d, link);
}

export function startRush(w: World, f: Fighter, key: string, d: MeleeDef, link: Link): void {
  const side = f.input.ask.x;
  const caught = f.hitsLanded > 0;
  const was = lockOf(f);
  f.cancelRate = rateOf(f, CARDS.get(d.id)!.key, link);
  endAction(f);
  recall(w, f);
  f.meleeKey = key;
  f.meleeSide = side;
  f.input.rootX = f.input.x === side ? side : 0;
  f.meleePhase = 0;
  lockIn(w, f, link, was, d.green);
  if (link === LINK.route && caught) f.tracking = 1;
  if (f.invincibleLeft > 0)
    f.invincibleLeft = Math.min(f.invincibleLeft, SYSTEM.react.wakeInvincibleAttack);
  setState(f, ST.act);
  const b = toGoal(w, f);
  f.yaw = atan2(b.fx, b.fz);
  f.vy = 0;
  if (link) emit(w, "cancel", f, 0, d.id);
  const { x, z } = goalOf(w, f);
  const way = f.yaw - side * swerve(d, len2(x - f.x, z - f.z));
  f.dirX = sin(way);
  f.dirZ = cos(way);
  beginRush(w, f, d);
}

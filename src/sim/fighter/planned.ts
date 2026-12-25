import { atan2 } from "#/math.ts";
import { LINK, lockIn, lockOf, refill, startAction } from "#/sim/action/index.ts";
import { forkFor, forkOpen } from "#/sim/cancel.ts";
import { endAction, noCmd, setState } from "#/sim/condition.ts";
import { PRESS } from "#/sim/input.ts";
import { needsLoading } from "#/sim/magazine.ts";
import { beginRush, startSwing, targetIsFloored } from "#/sim/melee/index.ts";
import { toGoal } from "#/sim/move/index.ts";
import { ST, emit, meleeOf, type Fighter, type World } from "#/sim/state.ts";
import { missed } from "#/sim/timing.ts";
import { SYSTEM, charges, isMelee, type Cmd, type Fork } from "#/tuning/index.ts";

function fork(w: World, f: Fighter, b: Fork, x: number, y: number): void {
  const { to } = b;
  if (!isMelee(to)) {
    if (needsLoading(f, to)) refill(w, f, to);
    else startAction(w, f, to, LINK.fork, false, x, y);
    return;
  }
  const side = x || (to.stages[0]!.path ? 0 : f.meleeKey ? f.meleeSide : f.side);
  const caught = f.hitsLanded > 0;
  const was = lockOf(f);
  endAction(f);
  f.meleeKey = b.key.slice(b.key.indexOf(".") + 1);
  f.meleeSide = side;
  lockIn(w, f, LINK.fork, was, to.green);
  if (caught) f.tracking = 1;
  if (f.state !== ST.act) setState(f, ST.act);
  const base = toGoal(w, f);
  f.dirX = base.fx;
  f.dirZ = base.fz;
  beginRush(w, f, to);
  if (charges(to)) {
    f.yaw = atan2(base.fx, base.fz);
    return;
  }
  startSwing(w, f, to, 0, SYSTEM.melee.path.trackWithin);
  emit(w, "charge", f, 1, to.id);
}

export function runNext(w: World, f: Fighter): void {
  if (!f.plannedPress || (!f.action && !f.meleeKey)) return;
  const x = (Math.floor(f.plannedPress / 3) % 3) - 1;
  const y = (f.plannedPress % 3) - 1;
  const b = forkFor(f, PRESS[Math.floor(f.plannedPress / 9) as Cmd]!, x, y);
  if (!b || !forkOpen(f, b)) return;
  f.plannedPress = 0;
  fork(w, f, b, x, y);
}

export function plan(f: Fighter, next: number): void {
  const { cmdX, cmdY, leanAge } = f.input;
  const led =
    Math.floor(f.plannedPress / 9) === Math.floor(next / 9) &&
    f.plannedPress % 9 !== 4 &&
    leanAge <= SYSTEM.input.leanBuffer;
  if (cmdX || cmdY || !led) f.plannedPress = next;
  noCmd(f);
}

const keepPress = (f: Fighter): void => void (f.input.cmdAge = 0);

export function insteadOfPlanned(f: Fighter): void {
  keepPress(f);
  f.plannedPress = 0;
}

export function afterPlanned(w: World, f: Fighter): void {
  if (!missed(f) && (!meleeOf(f)?.auto || targetIsFloored(w, f))) keepPress(f);
}

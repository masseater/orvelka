import { atan2, outsideCone } from "#/math.ts";
import { cancelRate } from "#/sim/cancel.ts";
import { endAction, floored, retire, setState } from "#/sim/condition.ts";
import { recall } from "#/sim/form.ts";
import { startLoading } from "#/sim/magazine.ts";
import { aimAt, aimStraight, lever, spend, toGoal } from "#/sim/move/index.ts";
import { bearing, goalOf, lockOn } from "#/sim/shots/index.ts";
import { ST, ammoSlot, bySlot, emit, spec, type Fighter, type World } from "#/sim/state.ts";
import { CARDS, SYSTEM, actionsOf, beamOf, type ActionDef, type Green } from "#/tuning/index.ts";

export const LINK = { none: 0, route: 1, cut: 2, fork: 3, swap: 4 } as const;
export type Link = (typeof LINK)[keyof typeof LINK];
type Held = Pick<Fighter, "moveTarget" | "redLock" | "tracking">;

export const lockOf = (f: Fighter): Held => ({
  moveTarget: f.moveTarget,
  redLock: f.redLock,
  tracking: f.tracking,
});

export function rateOf(f: Fighter, to: string, link: Link): number {
  if (link === LINK.none) return 1;
  return link === LINK.fork || link === LINK.swap ? f.cancelRate : cancelRate(f, to);
}

export function lockIn(w: World, f: Fighter, link: Link, was: Held, green: Green): void {
  const old = link === LINK.route || link === LINK.fork ? bySlot(w, was.moveTarget) : undefined;
  const kept = old !== undefined && !floored(old);
  const { target, red } = lockOn(w, f, kept ? old : bySlot(w, f.target));
  f.moveTarget = target ? target.slot : -1;
  f.redLock = kept ? was.redLock : red ? 1 : 0;
  f.tracking = kept && link === LINK.fork ? was.tracking : f.redLock;
  if (target && (f.redLock || green === "turn")) aimAt(f, target);
  else aimStraight(f, spec(f).lock);
}

function releaseStance(f: Fighter): void {
  setState(f, f.grounded ? ST.ground : ST.fall);
  f.vy = Math.min(f.vy, 0);
}

export function foeOutsideArc(w: World, f: Fighter, a: ActionDef): boolean {
  if (a.move !== "free" || a.face !== "arc") return false;
  const g = goalOf(w, f, Infinity);
  const beam = beamOf(a);
  return outsideCone(
    f.yaw,
    g.x - f.x,
    beam ? g.y + g.heart - f.y - beam.from[1] : 0,
    g.z - f.z,
    a.arc ?? SYSTEM.lock.sideArc,
  );
}
export const stopInPlace = (f: Fighter): void => setState(f, ST.act);

export function startAction(
  w: World,
  f: Fighter,
  a: ActionDef,
  link: Link = LINK.none,
  x = f.input.ask.x,
  y = f.input.ask.y,
): boolean {
  const slot = ammoSlot(a);
  const stock = actionsOf(spec(f))[slot]?.ammo;
  if ((stock && f.ammo[slot]! < 1) || (f.boost <= 0 && a.cost && a.weapon === "special")) {
    emit(w, "empty", f);
    return false;
  }
  const lean = CARDS.get(a.id)!.lever;
  const [lx, lz] =
    lean || link === LINK.fork || a.weapon === "melee" ? lever(w, f, x, y) : lever(w, f);
  const was = lockOf(f);
  f.cancelRate = rateOf(f, CARDS.get(a.id)!.key, link);
  const timesInRow =
    link === LINK.route && (f.action?.id ?? f.restOf) === a.id ? f.timesInRow + 1 : 1;
  endAction(f);
  if (a.docks) recall(w, f);
  f.action = a;
  f.moveFrame = 0;
  f.timesInRow = timesInRow;
  f.idsBeforeMove = f.idsIssued;
  if (link !== LINK.fork) f.side = lean === "side" && x < 0 ? -1 : 1;
  lockIn(w, f, link, was, a.green);
  const aim = bearing(f, goalOf(w, f));
  const turned = foeOutsideArc(w, f, a);
  f.turnedAround = turned ? 1 : 0;
  if (a.cost) spend(f, a.cost);
  if (f.invincibleLeft > 0 && f.state !== ST.enter)
    f.invincibleLeft = Math.min(f.invincibleLeft, SYSTEM.react.wakeInvincibleAttack);
  if (a.move === "stop" || turned) {
    if (a.glide?.toward === "lever") {
      const b = toGoal(w, f);
      f.dirX = lx || lz ? lx : b.fx;
      f.dirZ = lx || lz ? lz : b.fz;
    }
    stopInPlace(f);
    if (a.face === "snap") f.yaw = aim;
    if (a.face === "lever") f.yaw = atan2(f.dirX, f.dirZ);
  } else if (f.state === ST.act) releaseStance(f);
  if (link === LINK.route || link === LINK.cut)
    emit(w, "cancel", f, link === LINK.cut ? 1 : 0, a.id);
  emit(w, a === spec(f).actions.super ? "super" : "charge", f, 0, a.id);
  return true;
}

export function refill(w: World, f: Fighter, a: ActionDef): void {
  retire(f);
  if (f.state === ST.act) releaseStance(f);
  startLoading(w, f, a);
}

export const rebound = (w: World, f: Fighter, a: ActionDef): boolean =>
  startAction(w, f, a, LINK.swap, f.input.x, f.input.y);

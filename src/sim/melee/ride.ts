import { atan2, clamp, cos, len2, sin, turnTo, wrap } from "#/math.ts";
import { alive } from "#/sim/condition.ts";
import { climbOf } from "#/sim/legs.ts";
import { aimAt, aimStraight, brakeFrom, drag, spend } from "#/sim/move/index.ts";
import {
  holds,
  openSide,
  roomAhead,
  spilled,
  spinOf,
  spotAt,
  steer,
  strideOf,
  type Leg,
} from "#/sim/path/index.ts";
import { bySlot, spec, type Fighter, type World } from "#/sim/state.ts";
import { SYSTEM, charges, leaveOf, windup, type MeleeDef, type PathKind } from "#/tuning/index.ts";

export function glideOf(d: MeleeDef, pace: number, along: number): number {
  const far = windup(d, pace);
  return along > 0 ? clamp(along, d.hold, far) : far;
}

function reachStraight(w: World, f: Fighter, d: MeleeDef): number {
  const t = bySlot(w, f.moveTarget) ?? f;
  return Math.max(
    d.hold,
    roomAhead(w, f, glideOf(d, f.rushPace, (t.x - f.x) * sin(f.yaw) + (t.z - f.z) * cos(f.yaw))),
  );
}

export function startSwing(w: World, f: Fighter, d: MeleeDef, stage: number, near: number): void {
  const { path, start } = d.stages[stage]!;
  f.meleePhase = 1;
  f.meleeStage = stage;
  f.moveFrame = 0;
  f.hitsLanded = 0;
  f.foeFell = 0;
  f.idsBeforeMove = f.idsIssued;
  spend(f, SYSTEM.boost.meleeSwing);
  const t = bySlot(w, f.moveTarget);
  if (t?.grippedBy !== f.slot) {
    if (
      t &&
      f.tracking &&
      alive(t) &&
      (!path ||
        (len2(t.x - f.x, t.z - f.z) <= near && Math.abs(t.y - f.y) < SYSTEM.melee.path.trackHeight))
    )
      aimAt(f, t);
    else {
      f.tracking = 0;
      aimStraight(
        f,
        stage || !charges(d)
          ? d.hold + SYSTEM.melee.swing.missAhead * start
          : reachStraight(w, f, d),
      );
    }
  }
  if (path && !d.stages[stage - 1]?.path) f.pathHeading = atan2(f.x - f.aimX, f.z - f.aimZ);
  f.meleeSide ||= path ? openSide(w, f) : 1;
}

const ONWARD: ReadonlySet<PathKind> = new Set<PathKind>(["through", "over", "carry"]);
const fade = (k: number): number => 1 - k * k * (3 - 2 * k);
const ease = (k: number): number => (1 - k) * (1 - k);
const steady = (k: number): number => 1 - k;
const settling = (f: Fighter, way: PathKind): ((k: number) => number) =>
  f.meleeStage ? fade : ONWARD.has(way) ? steady : ease;

export function followPath(
  w: World,
  f: Fighter,
  d: MeleeDef,
  whole: Leg,
  at: number,
  past: number,
): void {
  const s = d.stages[f.meleeStage]!;
  const t = bySlot(w, f.moveTarget);
  const loose = spilled(w, f);
  const freed = f.moveFrame > at || loose ? whole.freed : undefined;
  const leg = freed ?? whole;
  if (freed && f.moveFrame === at + 1) {
    if (t) aimAt(f, t);
    f.pathHeading = atan2(f.x - f.aimX, f.z - f.aimZ);
    f.pathSwerve = 0;
    f.pathPull = 0;
    f.pathLift = 0;
  }
  const clock = (k: number): number =>
    k < at ? ((k - at) * s.start) / at : ((k - at) * leaveOf(s)) / (past - at);
  const whirl = spinOf(w, f);
  f.yaw = wrap(f.yaw + whirl);
  const until = loose ? at : leg.last ? Infinity : past;
  if (f.moveFrame > until || leg.hit + clock(f.moveFrame) >= leg.rows.at(-1)![0]) {
    drag(f, SYSTEM.melee.brake);
    const { gravity, sink } = climbOf(spec(f), f.mode);
    f.vy = f.grounded ? 0 : leg.last ? Math.max(-sink, f.vy - gravity) : f.vy * SYSTEM.melee.sink;
    return;
  }
  if (f.moveFrame <= at && f.tracking && t && alive(t) && t.grippedBy !== f.slot) aimAt(f, t);
  if (loose) f.pathHeading = atan2(f.x - f.aimX, f.z - f.aimZ);
  const now = spotAt(w, f, leg, clock(f.moveFrame));
  steer(w, f, leg, clock(f.moveFrame + 1));
  const next = spotAt(w, f, leg, clock(f.moveFrame + 1));
  const left = settling(f, s.path!.way);
  const pushing = s.path!.way === "carry" && !s.grip;
  const keep =
    f.moveFrame < at
      ? left((f.moveFrame + 1) / at) / left(f.moveFrame / at)
      : pushing
        ? 1
        : SYSTEM.melee.path.keep;
  const was = [f.vx, f.vz] as const;
  f.vx = next.x + (f.x - now.x) * keep - f.x;
  f.vz = next.z + (f.z - now.z) * keep - f.z;
  if (!f.meleeStage && f.moveFrame < at) {
    const goal = spotAt(w, f, leg, 0);
    brakeFrom(f, was, goal.x - f.x, goal.z - f.z, 0);
  }
  f.vy = clamp(
    next.y + (f.y - now.y) * keep - f.y,
    -SYSTEM.melee.path.climbMax,
    SYSTEM.melee.path.climbMax,
  );
  const [v, most] = [len2(f.vx, f.vz), d.pace * SYSTEM.melee.path.overspeed];
  if (v > most) drag(f, most / v);
  for (
    let i = 0, n = strideOf(w, f);
    n > most && i < SYSTEM.melee.path.halvings;
    i++, n = strideOf(w, f)
  )
    drag(f, most / n);
  if (f.vy > 0.02) f.grounded = 0;
  if (whirl) return;
  const ahead = holds(w, f) || (f.moveFrame > at && ONWARD.has(s.path!.way));
  const [dx, dz] = ahead ? [f.vx, f.vz] : [f.aimX - f.x, f.aimZ - f.z];
  if (len2(dx, dz) <= (ahead ? 1 : SYSTEM.melee.path.faceFrom)) return;
  const to = atan2(dx, dz);
  const due = Math.min(
    at,
    ...(s.spawns ?? []).map((q) => at + q.at).filter((k) => k >= f.moveFrame),
  );
  f.yaw = turnTo(
    f.yaw,
    to,
    f.moveFrame > at
      ? SYSTEM.melee.path.turn
      : Math.max(SYSTEM.melee.path.turn, Math.abs(wrap(to - f.yaw)) / (due - f.moveFrame + 1)),
  );
}

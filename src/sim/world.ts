import { len2, len3, wrap } from "#/math.ts";
import { readSignals, stepFighter } from "#/sim/fighter/index.ts";
import { toss, type Hit } from "#/sim/hit/index.ts";
import { meetGround, travel } from "#/sim/move/index.ts";
import { spinOf } from "#/sim/path/index.ts";
import { muzzle, stepShots } from "#/sim/shots/index.ts";
import { MACHINES, SYSTEM, type PathKind } from "#/tuning/index.ts";
import { clearAssists, stepAssists } from "./assist.ts";
import { alive, burstReady, endAction, isReacting, recovering } from "./condition.ts";
import { NEUTRAL, chargesOf, readInput } from "./input.ts";
import { resolveHits } from "./resolve.ts";
import { holdsOut, kill, rally, respawn } from "./respawn.ts";
import { groundAt, pushOut } from "./stage.ts";
import { ST, bySlot, emit, stageOf, type Fighter, type World } from "./state.ts";
import { plough } from "./walls.ts";

const CROSSING: ReadonlySet<PathKind> = new Set<PathKind>(["through", "over"]);
const ghost = (f: Fighter): boolean =>
  !alive(f) || f.state === ST.knock || f.grip !== null || stageOf(f)?.path !== undefined;
function presses(f: Fighter, v: Fighter): boolean {
  const way = stageOf(f)?.path?.way;
  return (
    way !== undefined &&
    !CROSSING.has(way) &&
    f.moveTarget === v.slot &&
    alive(v) &&
    v.grip === null
  );
}

function separate(w: World, shoving: boolean): void {
  const r = SYSTEM.body.radius * 1.75;
  for (let a = 0; a < w.fighters.length; a++) {
    for (let b = a + 1; b < w.fighters.length; b++) {
      const p = w.fighters[a]!;
      const q = w.fighters[b]!;
      const shared = !ghost(p) && !ghost(q);
      const [one, other] = shoving ? [q, p] : [p, q];
      const [mine, theirs] = shared
        ? shoving
          ? [0.5, 0.5]
          : [0, 0]
        : [presses(one, other) ? 1 : 0, presses(other, one) ? 1 : 0];
      if (mine + theirs === 0 || Math.abs(p.y - q.y) > SYSTEM.body.height - 2) continue;
      const dx = q.x - p.x;
      const dz = q.z - p.z;
      const d = len2(dx, dz);
      if (d >= r) continue;
      const crossed = dx * (dx - q.vx + p.vx) + dz * (dz - q.vz + p.vz) < 0;
      const [side, deep] = crossed ? [-1, r + d] : [1, r - d];
      const nx = d > 0.01 ? (side * dx) / d : 1;
      const nz = d > 0.01 ? (side * dz) / d : 0;
      p.x -= nx * deep * mine;
      p.z -= nz * deep * mine;
      q.x += nx * deep * theirs;
      q.z += nz * deep * theirs;
    }
  }
}

function haul(w: World, v: Fighter): void {
  const by = bySlot(w, v.grippedBy)!;
  if (by.state !== ST.act) {
    endAction(v);
    toss(w, v, "knock", v.vx, SYSTEM.react.push.softLift, v.vz);
    return;
  }
  const [x, y, z] = muzzle(by, v.grip!.at);
  const [dx, dy, dz] = [x - v.x, y - v.y, z - v.z];
  const whirl = spinOf(w, by);
  const most =
    SYSTEM.melee.path.tugMax +
    len3(by.vx, by.vy, by.vz) +
    Math.abs(whirl) * len2(v.grip!.at[0], v.grip!.at[2]);
  const k = Math.min(1, most / Math.max(0.01, len3(dx, dy, dz)));
  const at = { x: v.x + dx * k, y: v.y + dy * k, z: v.z + dz * k, vx: dx * k, vy: 0, vz: dz * k };
  const [ax, az] = [at.x, at.z];
  plough(w, at, by.slot);
  Object.assign(at, { vx: 0, vz: 0 });
  pushOut(w.stage, at);
  const back = Math.min(1, most / Math.max(0.01, len2(at.x - ax, at.z - az)));
  const [px, pz] = [(at.x - ax) * back, (at.z - az) * back];
  by.x += px;
  by.z += pz;
  if (whirl) {
    by.aimX += px;
    by.aimZ += pz;
    v.yaw = wrap(v.yaw + whirl);
  }
  const floor = groundAt(w.stage, at.x, at.z, Math.max(v.y, at.y));
  v.grounded = at.y <= floor ? 1 : 0;
  at.y = Math.max(at.y, floor);
  Object.assign(v, at);
}

export function stepWorld(w: World, inputs: readonly number[]): void {
  w.events = [];
  if (w.over) {
    w.over++;
    inputs = [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL];
  }
  w.frame++;
  const halted = w.halt > 0;
  for (const f of w.fighters) {
    const m = MACHINES[f.machine]!;
    readInput(f.input, inputs[f.slot] ?? NEUTRAL, {
      charges: chargesOf(m),
      morphs: m.morph !== undefined,
      burstReady: burstReady(f),
      frozen: f.state === ST.guard || f.state === ST.guardHit,
      pinned: f.state === ST.land || f.state === ST.burst,
      stopped: halted || f.hitstop > 0,
      halted,
      hurt: isReacting(f) || recovering(f),
      lifting: f.state === ST.rise || f.state === ST.dash,
    });
  }
  if (halted) {
    for (const f of w.fighters) readSignals(w, f);
    if (!--w.halt) w.haltBy = -1;
    return;
  }
  const hits: Hit[] = [];
  const order = w.frame % 2 ? w.fighters : w.fighters.slice().reverse();
  const moving = order.filter((f) => stepFighter(w, f, hits));
  for (const f of moving) travel(f);
  separate(w, true);
  for (const f of w.fighters) {
    if (f.state === ST.dead) continue;
    if (f.state === ST.knock) plough(w, f, f.lastHitBy);
    pushOut(
      w.stage,
      f,
      f.state === ST.dash ||
        f.state === ST.step ||
        f.state === ST.morph ||
        (f.state === ST.act && (f.meleeKey !== "" || !!f.action?.glide)),
    );
    meetGround(w, f);
  }
  separate(w, false);
  for (const f of w.fighters) if (f.grip) haul(w, f);
  stepAssists(w, hits);
  hits.push(...stepShots(w));
  resolveHits(w, hits);
  w.shots = w.shots.filter((s) => !s.dead);
  clearAssists(w);

  for (const f of w.fighters) {
    if (f.state !== ST.dead && f.hp <= 0) {
      if (holdsOut(w, f)) rally(w, f);
      else kill(w, f.slot);
    } else if (f.state === ST.dead) {
      f.stateFrame++;
      if (f.stateFrame >= f.stateLength && !w.over && w.gauge[f.team as 0 | 1] > 0)
        respawn(w, f.slot);
    }
  }
  if (!w.over) {
    if (!w.setup.training) w.timeLeft--;
    const [ours, theirs] = w.gauge;
    if (ours <= 0 || theirs <= 0 || w.timeLeft <= 0) {
      [w.over, w.halt, w.haltBy] = [1, 0, -1];
      w.winner = ours === theirs ? 2 : ours > theirs ? 0 : 1;
      emit(w, "over", null, w.winner);
    }
  }
}

import { clamp, cos, len2, len3, sin, turnTo } from "#/math.ts";
import { dismiss, swingHit, type Hit } from "#/sim/hit/index.ts";
import { bearing, fire, goalAt, launch, muzzle, type Goal } from "#/sim/shots/index.ts";
import { SYSTEM, machineIndex, type AssistSpec } from "#/tuning/index.ts";
import { alive } from "./condition.ts";
import { groundAt, pushOut } from "./stage.ts";
import { bySlot, emit, nextId, type Assist, type Fighter, type World } from "./state.ts";
import { cleave } from "./walls.ts";

export const DUTY = { run: 0, blow: 1, open: 2 } as const;

export function dismissAll(w: World, slot: number, gone: "done" | "lost"): void {
  for (const q of w.assists) if (q.owner === slot) dismiss(w, q, gone);
}

function seat(
  f: Fighter,
  s: AssistSpec,
  side: number,
  t: { x: number; z: number } | undefined,
): { x: number; y: number; z: number; yaw: number } {
  const yaw = t ? bearing(f, t) : f.yaw;
  const [x, y, z] = muzzle({ x: f.x, y: f.y, z: f.z, yaw }, [
    s.from[0] * side,
    s.from[1],
    s.from[2],
  ]);
  return { x, y, z, yaw };
}

export function callAssists(
  w: World,
  f: Fighter,
  source: string,
  list: readonly AssistSpec[],
  g: Goal,
  join = false,
): void {
  if (!join) dismissAll(w, f.slot, "done");
  for (const s of list) {
    const at = seat(f, s, f.side, g.slot < 0 ? undefined : g);
    const q: Assist = {
      id: nextId(f),
      spec: s,
      source,
      owner: f.slot,
      team: f.team,
      machine: machineIndex(s.unit),
      side: f.side,
      motion: s.style === "rush" ? (s.draw ?? s.act) : "",
      motionFrame: 0,
      phase: s.opens ? DUTY.open : DUTY.run,
      target: g.slot,
      tracking: g.track ? 1 : 0,
      x: at.x,
      y: at.y,
      z: at.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: at.yaw,
      hp: s.hp,
      state: "come",
      stateFrame: 0,
      gone: "",
      shots: 0,
      rate: f.cancelRate,
    };
    w.assists.push(q);
    emit(w, "call", f, f.side, `${source}|${s.unit}`, q.id, {
      x: q.x,
      y: q.y + SYSTEM.body.center,
      z: q.z,
    });
  }
}

export function echoShots(w: World, f: Fighter, source: string, g: Goal): void {
  for (const q of w.assists) {
    if (
      q.owner !== f.slot ||
      q.state !== "work" ||
      !q.spec.with?.includes(source) ||
      q.shots >= (q.spec.shots ?? 0)
    )
      continue;
    if (g.live) q.yaw = bearing(q, g);
    q.shots++;
    q.motion = q.spec.act;
    q.motionFrame = 0;
    launch(w, f, q.spec.shot!, [q.x, q.y, q.z], q.yaw, 0, 0, q.source, q.rate, g);
  }
}

function floatTo(
  q: Assist,
  x: number,
  y: number,
  z: number,
  speed: number,
  base: { vx: number; vy: number; vz: number },
): void {
  const dx = x - q.x;
  const dy = y - q.y;
  const dz = z - q.z;
  const d = Math.max(0.01, len3(dx, dy, dz));
  const v = Math.min(speed, d * SYSTEM.assist.rate);
  q.vx += (base.vx + (dx / d) * v - q.vx) * SYSTEM.assist.grip;
  q.vy += (base.vy + (dy / d) * v - q.vy) * SYSTEM.assist.grip;
  q.vz += (base.vz + (dz / d) * v - q.vz) * SYSTEM.assist.grip;
}

function fireSpawns(w: World, q: Assist, f: Fighter, t: Fighter | undefined): void {
  if (t && alive(t)) q.yaw = turnTo(q.yaw, bearing(q, t), SYSTEM.assist.turn);
  q.motionFrame++;
  for (const s of q.spec.spawns!)
    if (q.motionFrame === s.at)
      fire(w, f, s, q.source, q.rate, goalAt(q.target, t, q.tracking === 1), q);
}

function shoot(w: World, q: Assist, f: Fighter, t: Fighter | undefined): void {
  q.motion = q.spec.act;
  fireSpawns(w, q, f, t);
  if (q.motionFrame >= q.spec.stay) dismiss(w, q, "done");
}

function rush(w: World, q: Assist, f: Fighter, t: Fighter | undefined, hits: Hit[]): void {
  const s = q.spec;
  const b = s.blow!;
  if (q.phase === DUTY.open) {
    fireSpawns(w, q, f, t);
    if (q.motionFrame < s.opens!) return;
    q.phase = DUTY.run;
    q.motion = s.act;
    q.motionFrame = 0;
    return;
  }
  q.motionFrame++;
  if (q.phase === DUTY.run) {
    const live = t !== undefined && alive(t);
    if (live && q.tracking) q.yaw = turnTo(q.yaw, bearing(q, t), s.bend!);
    q.vx = sin(q.yaw) * s.speed!;
    q.vz = cos(q.yaw) * s.speed!;
    q.vy =
      live && q.tracking
        ? clamp(
            (t.y - q.y) * SYSTEM.melee.rush.climb,
            -s.speed! * SYSTEM.melee.rush.climbMax,
            s.speed! * SYSTEM.melee.rush.climbMax,
          )
        : 0;
    if (q.motionFrame >= s.stay || (live && len2(t.x - q.x, t.z - q.z) <= s.approach!)) {
      q.phase = DUTY.blow;
      q.motionFrame = 0;
    }
    return;
  }
  if (q.motionFrame < b.start && t && alive(t) && q.tracking) {
    q.yaw = turnTo(q.yaw, bearing(q, t), SYSTEM.melee.swing.turn);
    const close = clamp(
      (len2(t.x - q.x, t.z - q.z) - s.approach! * SYSTEM.assist.near) /
        (b.start - q.motionFrame + 1),
      -SYSTEM.melee.swing.backSpeed,
      b.lunge * SYSTEM.melee.swing.lunge,
    );
    q.vx = sin(q.yaw) * close;
    q.vz = cos(q.yaw) * close;
    q.vy = clamp(
      (t.y - q.y) * SYSTEM.melee.swing.climb,
      -SYSTEM.melee.swing.climbMax,
      SYSTEM.melee.swing.climbMax,
    );
  } else {
    q.vx *= SYSTEM.melee.swing.drag;
    q.vy *= SYSTEM.melee.sink;
    q.vz *= SYSTEM.melee.swing.drag;
  }
  if (q.motionFrame === Math.max(1, b.start - SYSTEM.melee.swing.warn))
    emit(w, "swing", null, b.start - q.motionFrame, q.source, q.owner, {
      x: q.x,
      y: q.y + SYSTEM.body.center,
      z: q.z,
    });
  if (q.motionFrame === b.start) cleave(w, q, b, { by: q.owner, source: q.source });
  if (
    !q.shots &&
    q.motionFrame >= b.start &&
    q.motionFrame < b.start + b.active &&
    swingHit(w, q, f, b, hits, q.source, q.rate, 1, true)
  )
    q.shots = 1;
  if (q.motionFrame >= b.total) dismiss(w, q, "done");
}

export function stepAssists(w: World, hits: Hit[]): void {
  for (const q of w.assists) {
    const f = bySlot(w, q.owner)!;
    const t = bySlot(w, q.target);
    q.stateFrame++;
    if (q.state === "come") {
      if (q.stateFrame < SYSTEM.assist.come) continue;
      q.state = "work";
      q.stateFrame = 0;
      if (t && alive(t)) q.yaw = bearing(q, t);
      continue;
    }
    if (q.state === "go") {
      q.vx *= SYSTEM.assist.drag;
      q.vy *= SYSTEM.assist.drag;
      q.vz *= SYSTEM.assist.drag;
    } else if (q.spec.style === "shoot") shoot(w, q, f, t);
    else if (q.spec.style === "rush") rush(w, q, f, t, hits);
    else {
      const at = seat(f, q.spec, q.side, bySlot(w, f.target));
      floatTo(q, at.x, at.y, at.z, q.spec.speed!, f);
      q.yaw = turnTo(q.yaw, at.yaw, SYSTEM.assist.turn);
      q.motionFrame++;
      if (q.spec.style === "guard") q.motion = q.spec.act;
      if (
        q.stateFrame >= q.spec.stay ||
        (q.spec.shots && q.shots >= q.spec.shots && q.motionFrame >= SYSTEM.assist.go)
      )
        dismiss(w, q, "done");
    }
    q.x += q.vx;
    q.y += q.vy;
    q.z += q.vz;
    pushOut(w.stage, q);
    q.y = Math.max(q.y, groundAt(w.stage, q.x, q.z, q.y));
  }
}

export function clearAssists(w: World): void {
  w.assists = w.assists.filter((q) => q.state !== "go" || q.stateFrame < SYSTEM.assist.go);
}

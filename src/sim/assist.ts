import { SYSTEM, machineIndex, type AssistSpec } from "../tuning.ts";
import { dismiss, swingHit, type Hit } from "./hit.ts";
import { atan2, clamp, cos, len2, len3, sin, turnTo } from "./math.ts";
import { fire, launch, lockState, muzzle } from "./shots.ts";
import { groundAt, pushOut } from "./stage.ts";
import { type Assist, type Fighter, type World, alive, bySlot, emit, nextId } from "./state.ts";

const R = SYSTEM.assist;
const { rush: RUSH, swing: SWING } = SYSTEM.melee;

const bearing = (a: { x: number; z: number }, b: { x: number; z: number }): number => atan2(b.x - a.x, b.z - a.z);

export function dismissAll(w: World, slot: number, gone: "done" | "lost"): void {
  for (const q of w.assists) if (q.owner === slot) dismiss(w, q, gone);
}

function seat(w: World, f: Fighter, s: AssistSpec, side: number): { x: number; y: number; z: number; yaw: number } {
  const t = bySlot(w, f.target);
  const yaw = t ? bearing(f, t) : f.yaw;
  const [x, y, z] = muzzle({ x: f.x, y: f.y, z: f.z, yaw }, [s.from[0] * side, s.from[1], s.from[2]]);
  return { x, y, z, yaw };
}

export function callAssists(w: World, f: Fighter, source: string, list: readonly AssistSpec[], join = false): void {
  if (!join) dismissAll(w, f.slot, "done");
  const lock = lockState(w, f);
  for (const s of list) {
    const at = seat(w, f, s, f.side);
    const q: Assist = {
      id: nextId(f), spec: s, source, owner: f.slot, team: f.team, machine: machineIndex(s.unit), side: f.side, act: s.style === "rush" ? s.act : "", af: 0, phase: 0,
      target: f.target, track: lock.red ? 1 : 0, x: at.x, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0, yaw: at.yaw, hp: s.hp, state: "come", sf: 0, gone: "", shots: 0,
    };
    w.assists.push(q);
    emit(w, "call", f, f.side, `${source}|${s.unit}`, q.id, { x: q.x, y: q.y + SYSTEM.body.center, z: q.z });
  }
}

export function echo(w: World, f: Fighter, source: string, track: boolean): void {
  for (const q of w.assists) {
    if (q.owner !== f.slot || q.state !== "work" || !q.spec.with?.includes(source) || q.shots >= (q.spec.shots ?? 0)) continue;
    const t = bySlot(w, f.target);
    if (t) q.yaw = bearing(q, t);
    q.shots++;
    q.act = q.spec.act;
    q.af = 0;
    launch(w, f, q.spec.shot!, [q.x, q.y, q.z], q.yaw, 0, 0, q.source, 1, track);
  }
}

function drift(q: Assist, x: number, y: number, z: number, speed: number, base: { vx: number; vy: number; vz: number }): void {
  const dx = x - q.x;
  const dy = y - q.y;
  const dz = z - q.z;
  const d = Math.max(0.01, len3(dx, dy, dz));
  const v = Math.min(speed, d * R.rate);
  q.vx += (base.vx + (dx / d) * v - q.vx) * R.grip;
  q.vy += (base.vy + (dy / d) * v - q.vy) * R.grip;
  q.vz += (base.vz + (dz / d) * v - q.vz) * R.grip;
}

function shoot(w: World, q: Assist, f: Fighter, t: Fighter | undefined): void {
  if (t && alive(t)) q.yaw = turnTo(q.yaw, bearing(q, t), R.turn);
  q.act = q.spec.act;
  q.af++;
  for (const s of q.spec.spawns!) if (q.af === s.at) fire(w, f, s, q.source, 1, q.track === 1, q);
  if (q.af >= q.spec.stay) dismiss(w, q, "done");
}

function rush(w: World, q: Assist, f: Fighter, t: Fighter | undefined, hits: Hit[]): void {
  const s = q.spec;
  const b = s.blow!;
  q.af++;
  if (q.phase === 0) {
    const live = t !== undefined && alive(t);
    if (live && q.track) q.yaw = turnTo(q.yaw, bearing(q, t), s.bend!);
    q.vx = sin(q.yaw) * s.speed!;
    q.vz = cos(q.yaw) * s.speed!;
    q.vy = live && q.track ? clamp((t.y - q.y) * RUSH.climb, -s.speed! * RUSH.climbMax, s.speed! * RUSH.climbMax) : 0;
    if (q.af >= s.stay || (live && len2(t.x - q.x, t.z - q.z) <= s.approach!)) {
      q.phase = 1;
      q.af = 0;
    }
    return;
  }
  if (q.af < b.start && t && alive(t) && q.track) {
    q.yaw = turnTo(q.yaw, bearing(q, t), SWING.turn);
    const close = clamp((len2(t.x - q.x, t.z - q.z) - s.approach! * R.near) / (b.start - q.af + 1), -SWING.back, b.lunge * SWING.lunge);
    q.vx = sin(q.yaw) * close;
    q.vz = cos(q.yaw) * close;
    q.vy = clamp((t.y - q.y) * SWING.climb, -SWING.climbMax, SWING.climbMax);
  } else {
    q.vx *= SWING.drag;
    q.vy *= SYSTEM.melee.sink;
    q.vz *= SWING.drag;
  }
  if (q.af === Math.max(1, b.start - SWING.warn)) emit(w, "swing", null, 3, q.source, q.owner, { x: q.x, y: q.y + SYSTEM.body.center, z: q.z });
  if (!q.shots && q.af >= b.start && q.af < b.start + b.active && swingHit(w, q, f, b, hits, false, q.source, 1, true)) q.shots = 1;
  if (q.af >= b.total) dismiss(w, q, "done");
}

export function stepAssists(w: World, hits: Hit[]): void {
  for (const q of w.assists) {
    const f = bySlot(w, q.owner)!;
    const t = bySlot(w, q.target);
    q.sf++;
    if (q.state === "come") {
      if (q.sf < R.come) continue;
      q.state = "work";
      q.sf = 0;
      if (t && alive(t)) q.yaw = bearing(q, t);
      continue;
    }
    if (q.state === "go") {
      q.vx *= R.drag;
      q.vy *= R.drag;
      q.vz *= R.drag;
    } else if (q.spec.style === "shoot") shoot(w, q, f, t);
    else if (q.spec.style === "rush") rush(w, q, f, t, hits);
    else {
      const at = seat(w, f, q.spec, q.side);
      drift(q, at.x, at.y, at.z, q.spec.speed!, f);
      q.yaw = turnTo(q.yaw, at.yaw, R.turn);
      q.af++;
      if (q.spec.style === "guard") q.act = q.spec.act;
      if (q.sf >= q.spec.stay || (q.spec.shots && q.shots >= q.spec.shots && q.af >= R.go)) dismiss(w, q, "done");
    }
    q.x += q.vx;
    q.y += q.vy;
    q.z += q.vz;
    pushOut(w.stage, q);
    q.y = Math.max(q.y, groundAt(w.stage, q.x, q.z, q.y));
  }
}

export function clearAssists(w: World): void {
  w.assists = w.assists.filter((q) => q.state !== "go" || q.sf < R.go);
}

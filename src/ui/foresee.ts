import { SYSTEM, gainOf, leapStep, leaveOf, swerve, windup, type ActionDef, type MeleeDef, type MeleeStage, type ShotSpec } from "../tuning.ts";
import { DUTY } from "../sim/assist.ts";
import { beat, firesAt, steadiesAt } from "../sim/cancel.ts";
import { legOf, spotAt, trace } from "../sim/course.ts";
import { glideOf, leapPace, runOf, rushRate } from "../sim/fighter.ts";
import { climbOf } from "../sim/legs.ts";
import { atan2, cos, len2, len3, sin } from "../sim/math.ts";
import { limpOrLying, plunge } from "../sim/rouse.ts";
import { type Body, type Flight, homing, muzzle, reachOf, segToBody, skip, stoke, tallOf } from "../sim/shots.ts";
import { groundAt, segmentHit } from "../sim/stage.ts";
import { ST, type Assist, type Fighter, type World, bySlot, meleeOf, spec, stepTime } from "../sim/state.ts";

export const AHEAD = 72;
const { hurt: BODY, center: HEART } = SYSTEM.body;
const D = SYSTEM.drag;
const SHOT = SYSTEM.shot;
const KEEP: Partial<Record<number, number>> = {
  [ST.act]: 0.95, [ST.land]: 1 - SYSTEM.inertia.lose.land, [ST.slide]: 0.9, [ST.guard]: D.guard, [ST.guardHit]: D.guardHit, [ST.recoil]: D.recoil,
  [ST.burst]: D.recoil, [ST.stagger]: D.stagger, [ST.stun]: D.stun, [ST.knock]: D.knock, [ST.down]: D.down,
};
const DROPS: ReadonlySet<number> = new Set([ST.fall, ST.stepEnd, ST.dashEnd, ST.knock, ST.ukemi]);

export type Road = readonly Body[];

export function roadOf(w: World, me: Fighter, halt = false): Road {
  const { gravity, sink } = climbOf(spec(me), me.mode);
  const floor = groundAt(w.stage, me.x, me.z, me.y);
  const keep = halt ? 0.86 : (KEEP[me.st] ?? 1);
  const ends = me.st === ST.step ? stepTime(me) : AHEAD;
  const drops = halt || DROPS.has(me.st);
  const fall = (v: number, n: number): number => (me.st === ST.knock ? plunge(me, v, n) : Math.max(-sink, v - gravity));
  let { x, y, z, vx, vy, vz } = me;
  return Array.from({ length: AHEAD + 1 }, (_, n) => {
    const at: Body = { st: me.st, x, y, z };
    x += vx;
    z += vz;
    y = Math.max(floor, y + vy);
    const k = n > ends ? 0.9 : keep;
    vx *= k;
    vz *= k;
    vy = drops ? fall(vy, n + 1) : vy * 0.94;
    return at;
  });
}

const slack = (due: number): number => 1.5 + due * 0.16;
const { skim: SKIM, boomerang: BOOMERANG } = SHOT;

function nudge(w: World, s: Flight, goal: Body, home: Readonly<Record<"x" | "y" | "z", number>>): void {
  const { kind } = s.spec;
  if (stoke(s)) s.track = 1;
  if (kind === "lob") s.vy -= SHOT.gravity;
  else if (kind === "skim") s.vy -= SKIM.gravity;
  else if (kind === "boomerang" && s.age >= BOOMERANG.turn) {
    if (s.age === BOOMERANG.turn) [s.vx, s.vy, s.vz] = [-s.vx, -s.vy, -s.vz];
    homing(s, home, BOOMERANG.steer);
  } else if (s.track && kind !== "mine") homing(s, { x: goal.x, y: goal.y + HEART, z: goal.z });
  s.x += s.vx;
  s.y += s.vy;
  s.z += s.vz;
  if (kind !== "skim" || s.vy > 0) return;
  const floor = groundAt(w.stage, s.x, s.z, s.y + 1);
  if (s.y > floor) return;
  s.y = floor + 0.2;
  if (s.spec.renew) s.track = 1;
  skip(s, s.track ? { x: goal.x, y: goal.y + HEART, z: goal.z } : undefined);
}

export function flies(w: World, shot: Flight, road: Road, wait = 0, spare = 1, goal = road): number {
  const s = { ...shot };
  const d = s.spec;
  const home = { x: shot.x - shot.vx * shot.age, y: shot.y, z: shot.z - shot.vz * shot.age };
  const r = (d.blast ?? 0) * 0.8;
  let best = Infinity;
  let due = Infinity;
  for (let n = wait + 1; n <= AHEAD && s.age < d.life; n++) {
    const { x, y, z } = s;
    s.age++;
    nudge(w, s, goal[n]!, home);
    const off = segToBody(x, y, z, s.x, s.y, s.z, road[n]!).d - Math.max(r, reachOf(s)) - BODY;
    if (off < best) [best, due] = [off, n];
    if (off <= 0 || off > best + 16) break;
  }
  if (best > slack(due) * spare) return Infinity;
  if (d.kind !== "lob" && d.kind !== "skim" && segmentHit(w.stage, shot.x, shot.y, shot.z, s.x, s.y, s.z) >= 0) return Infinity;
  return due;
}

export function sweeps(w: World, shot: Flight & { length: number }, road: Road, spare = 1, goal = road): number {
  const s = { ...shot };
  const d = s.spec;
  for (let n = 1; n <= AHEAD && s.age < d.life; n++) {
    s.age++;
    const { x, y, z } = goal[n]!;
    if (s.track) homing(s, { x, y: y + HEART, z });
    const long = Math.min(SHOT.laserLength, shot.length + d.speed * n);
    const at = road[n]!;
    const near = segToBody(s.x, s.y, s.z, s.x + s.vx * long, s.y + s.vy * long, s.z + s.vz * long, at);
    if (near.d > d.radius + BODY + slack(n) * spare) continue;
    const k = near.t * long;
    return segmentHit(w.stage, s.x, s.y, s.z, s.x + s.vx * k, s.y + s.vy * k, s.z + s.vz * k) >= 0 ? Infinity : n;
  }
  return Infinity;
}

export function rolls(s: Flight & { length: number }, road: Road): number {
  const { life, radius, run = 0 } = s.spec;
  const [sn, cs] = [sin(s.length), cos(s.length)];
  for (let n = 1; n < road.length && s.age + n <= life; n++) {
    const at = road[n]!;
    const [dx, dz] = [at.x - s.x - s.vx * n, at.z - s.z - s.vz * n];
    const ahead = dx * sn + dz * cs;
    if (ahead < -BODY - run) return Infinity;
    if (ahead <= BODY + run && Math.abs(dx * cs - dz * sn) <= radius + BODY && at.y - s.y <= tallOf(s.spec)) return n;
  }
  return Infinity;
}

export interface Muzzle {
  shot: ShotSpec;
  wait: number;
  track: number;
  x: number; y: number; z: number;
  over?: number | undefined;
  aim?: { x: number; y: number; z: number } | number;
  apart?: true;
  lurk?: { near: number; vx: number; vz: number };
}

const HARMLESS: ReadonlySet<string> = new Set(["drone", "wall", "fog", "pool"]);
const FUSE = 20;

export function shoots(w: World, m: Muzzle, road: Road): number {
  const { shot, wait, track, over = 0, aim = wait, lurk } = m;
  if (lurk) {
    const [x, z] = [(n: number): number => m.x + lurk.vx * n, (n: number): number => m.z + lurk.vz * n];
    const n = road.findIndex((at, k) => k >= wait && len2(at.x - x(k), at.z - z(k)) <= lurk.near);
    return n < 0 ? Infinity : shoots(w, { shot, wait: n, track, x: x(n), y: m.y, z: z(n) }, road);
  }
  if (wait < 0 || wait >= AHEAD || (HARMLESS.has(shot.kind) && !shot.dmg)) return Infinity;
  if (shot.kind === "mine") return shot.life < FUSE ? flies(w, { ...m, spec: { ...shot, life: AHEAD }, track: 0, age: 0, vx: 0, vy: 0, vz: 0 }, road, wait + shot.life) : Infinity;
  const at = typeof aim === "number" ? road[aim]! : aim;
  const from = over ? { x: at.x, y: at.y + over, z: at.z } : m;
  const [dx, dy, dz] = [at.x - from.x, at.y + HEART - from.y, at.z - from.z];
  const far = Math.max(0.01, len3(dx, dy, dz));
  if (shot.kind === "wall") {
    const k = shot.run! / Math.max(0.01, len2(dx, dz));
    return wait + rolls({ ...from, spec: shot, y: from.y - HEART, length: atan2(dx, dz), track: 0, age: 0, vx: dx * k, vy: 0, vz: dz * k }, road.slice(wait));
  }
  const plain = shot.kind === "lob" || shot.kind === "skim";
  const v = (shot.kind === "lob" ? far / SHOT.lobFrames : shot.speed) / far;
  return flies(w, { ...from, spec: plain ? { ...shot, kind: "shot" } : shot, track, age: 0, vx: dx * v, vy: dy * v, vz: dz * v }, road, wait);
}

export function muzzlesOf(w: World, f: Fighter): (Muzzle & { source: string })[] {
  const out: (Muzzle & { source: string })[] = [];
  const a = f.act;
  const at = { x: f.x, y: f.y + HEART, z: f.z };
  const next = a?.spawns?.find((q) => q.at > f.af);
  if (a && next) {
    const [x, y, z] = next.shot.kind === "mine" ? muzzle(f, next.from) : [at.x, at.y, at.z];
    const wait = next.at - f.af;
    const track = a.rehome ? f.red : f.actTrack;
    const foe = bySlot(w, f.mark);
    const still = foe && limpOrLying(foe) ? wait : steadiesAt(a) - f.af;
    const aim = track && still > 0 ? Math.min(wait, still) : { x: f.aimX, y: f.aimY, z: f.aimZ };
    out.push({ shot: next.shot, wait, track: aim === wait ? track : 0, x, y, z, over: next.over, aim, source: a.id });
  }
  const cue = a ? firesAt(a) - f.af : -1;
  for (const s of w.shots) {
    const { kind, child, relay, wary, shots = 1, delay = 0, every = 40 } = s.spec;
    if (kind !== "drone" || s.owner !== f.slot || s.dead || !child || s.hits >= shots) continue;
    const { x, y, z, source } = s;
    if (relay) {
      if (s.fuse) out.push({ shot: child, wait: s.fuse, track: 1, x, y, z, source });
      else if (a && cue > 0 && relay.includes(a.id)) out.push({ shot: child, wait: cue, track: f.actTrack, x, y, z, source });
      continue;
    }
    const age = s.age - delay;
    const wait = age < 0 ? -age : wary ? 0 : every - (age % every);
    out.push({ shot: child, wait, track: 1, x, y, z, source, apart: true, ...(wary && { lurk: { near: wary, vx: s.vx, vz: s.vz } }) });
  }
  for (const q of w.assists) {
    if (q.owner !== f.slot || q.state === "go") continue;
    const { x, z, source, track } = q;
    const y = q.y + HEART;
    if (q.spec.style === "shoot" || q.phase === DUTY.open) {
      const age = q.state === "come" ? q.sf - SYSTEM.assist.come : q.af;
      const shot = q.spec.spawns!.find((s) => s.at > age);
      if (shot) out.push({ shot: shot.shot, wait: shot.at - age, track, x, y, z, source, apart: true });
    } else if (a && cue > 0 && q.spec.with?.includes(a.id) && q.shots < (q.spec.shots ?? 0)) out.push({ shot: q.spec.shot!, wait: cue, track: f.actTrack, x, y, z, source });
  }
  return out;
}

interface Runner {
  x: number; y: number; z: number;
  vx: number; vz: number;
}

interface Stride {
  go: number;
  homesFor: number;
}

const evenly = (go: number, led: boolean, frames: number): Stride[] => Array.from({ length: Math.min(AHEAD, frames) }, () => ({ go, homesFor: led ? Infinity : 0 }));

function lunge(f: Fighter, d: MeleeDef): Stride[] {
  const [led, far] = [runOf(f, d, d.track), runOf(f, d, d.stretch)];
  const [rate, track, brace] = [rushRate(f), f.actTrack > 0, d.brace ?? 0];
  const out = evenly(0, false, Math.max(0, brace - f.af));
  let [ran, pace] = [f.mRan, f.mPace];
  for (let spare = 2; spare > 0 && out.length < AHEAD; ran += pace, pace = Math.min(d.speed, pace + gainOf(d))) {
    if (track ? ran >= far : f.af + out.length - brace >= SYSTEM.melee.rush.noTargetFrames) spare--;
    out.push({ go: pace * rate, homesFor: track ? led - ran : 0 });
  }
  return out;
}

interface Run {
  met: number;
  x: number; z: number;
  way: readonly [number, number];
}

const straight = (): number => 0;

function run(f: Runner, road: Road, strides: readonly Stride[], near: number, veer: (far: number, left: number) => number = straight): Run {
  let { x, z } = f;
  const v = len2(f.vx, f.vz);
  let way = v < 0.1 ? undefined : ([f.vx / v, f.vz / v] as const);
  for (const [i, { go, homesFor }] of strides.entries()) {
    const at = road[i + 1]!;
    const [dx, dz] = [at.x - x, at.z - z];
    const d = len2(dx, dz);
    if (d <= near) return { met: i + 1, x, z, way: way ?? [0, 0] };
    if (homesFor > 0 || !way) {
      const turn = veer(d, homesFor);
      const [ahead, aside] = [Math.cos(turn) / d, Math.sin(turn) / d];
      way = [dx * ahead + dz * aside, dz * ahead - dx * aside];
    }
    x += way[0] * go;
    z += way[1] * go;
  }
  return { met: Infinity, x, z, way: way ?? [0, 0] };
}

const runs = (f: Runner, road: Road, strides: readonly Stride[], near: number): number => run(f, road, strides, near).met;

const during = ({ active }: MeleeStage): number[] => [0, active / 2, active - 1];

function rushes(f: Fighter, road: Road, d: MeleeDef, scale: number, blade: number): number {
  const [strides, leg, first] = [lunge(f, d), legOf(d, 0), d.stages[0]!];
  const { met, x, z, way } = run({ x: f.x, y: f.y, z: f.z, vx: f.dirX, vz: f.dirZ }, road, strides, windup(d, f.mPace) * scale + 2, (far, left) => -f.mSide * swerve(d, Math.min(far, d.hold + left)));
  const due = Math.min(met, strides.length) + first.start;
  if (met < Infinity && f.actTrack) return due;
  const here = road[Math.min(AHEAD, due)]!;
  const [dx, dz] = [here.x - x, here.z - z];
  const [on, off] = [dx * way[0] + dz * way[1], dx * way[1] - dz * way[0]];
  const far = glideOf(d, strides.at(-1)!.go, on);
  const outs = first.far ? [0] : leg ? during(first).map((k) => trace(leg, k)[1]) : [d.hold];
  return outs.some((out) => len2(on - far + out, off) <= blade) ? due : Infinity;
}

function astray(w: World, f: Fighter, d: MeleeDef): Pick<Body, "x" | "z">[] {
  const [leg, s] = [legOf(d, f.mStage), d.stages[f.mStage]!];
  if (leg && !s.far) return during(s).map((k) => spotAt(w, f, leg, k));
  const out = s.far ? 0 : d.hold;
  return [{ x: f.aimX - sin(f.yaw) * out, z: f.aimZ - cos(f.yaw) * out }];
}

function falls(w: World, f: Fighter, a: ActionDef, road: Road): number {
  const { start, reach } = a.blow!;
  const q = { at: f.af, vy: f.vy };
  const [rate, share] = leapPace(w, f, a, q);
  let { x, y, z } = f;
  for (const [i, at] of road.slice(1).entries()) {
    const go = leapStep(a, q, share) * rate;
    const floor = groundAt(w.stage, x, z, y);
    x += f.dirX * go;
    y = Math.max(floor, y + q.vy);
    z += f.dirZ * go;
    if (q.at >= start && len2(at.x - x, at.z - z) <= reach + 3 && Math.abs(at.y - y) <= SYSTEM.melee.bladeTall) return i + 1;
    if (q.at >= start && y === floor) return Infinity;
  }
  return Infinity;
}

export function cuts(w: World, f: Fighter, road: Road): number {
  const d = meleeOf(f);
  const sure = f.actTrack > 0;
  if (d) {
    const scale = spec(f).modes[f.mode]!.reach ?? 1;
    const s = d.stages[f.mStage]!;
    const blade = s.reach * scale + 3;
    if (f.mPhase === 0) return rushes(f, road, d, scale, blade);
    const { at } = beat(f);
    const due = at - f.af;
    if (due < -(s.spawns ? leaveOf(s) : s.active)) return Infinity;
    const here = road[Math.max(0, Math.min(AHEAD, due))]!;
    const reach = !sure ? blade : s.path ? SYSTEM.melee.path.trackWithin + 3 : blade + s.lunge * SYSTEM.melee.swing.lunge * Math.max(0, due);
    const spots = sure || due <= 0 ? [f] : astray(w, f, d);
    return spots.some((q) => len2(here.x - q.x, here.z - q.z) <= reach) && Math.abs(here.y - f.y) < SYSTEM.melee.path.trackHeight ? Math.max(0, due) : Infinity;
  }
  const a = f.act;
  const b = a?.blow;
  if (!a || !b || f.af > b.start + b.active) return Infinity;
  if (a.dive) return falls(w, f, a, road);
  const fast = Math.max(len2(f.vx, f.vz), a.glide?.speed ?? 0, b.lunge);
  const wait = Math.max(0, b.start - f.af);
  const due = runs(f, road, evenly(fast, sure, wait + b.active), b.reach + 3);
  return due === Infinity ? due : Math.max(due, wait);
}

export function rams(q: Assist, road: Road): number {
  const b = q.spec.blow!;
  if (q.phase === DUTY.blow) return q.af > b.start + b.active ? Infinity : Math.max(0, b.start - q.af);
  const wait = Math.min(AHEAD, (q.state === "come" ? SYSTEM.assist.come - q.sf : 0) + (q.phase === DUTY.open ? q.spec.opens! - q.af : 0));
  return runs(q, road.slice(wait), evenly(q.spec.speed!, q.track > 0, AHEAD - wait), q.spec.approach! + 2) + b.start + wait;
}

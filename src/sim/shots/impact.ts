import { atan2, clamp, len2, len3 } from "#/math.ts";
import { alive } from "#/sim/condition.ts";
import { hurtAssist, hurtShot, type Hit } from "#/sim/hit/index.ts";
import { groundAt } from "#/sim/stage.ts";
import { bySlot, emit, serial, type Fighter, type Shot, type World } from "#/sim/state.ts";
import { erode } from "#/sim/walls.ts";
import {
  FALLS,
  REACTIONS,
  SYSTEM,
  launches,
  type Fall,
  type Fells,
  type ShotSpec,
} from "#/tuning/index.ts";
import type { Block } from "./collide.ts";
import { homingRate, radiusOf } from "./flight.ts";
import { addShot } from "./launch.ts";

export const LASER_TICK = 3;

const STATIONARY: readonly string[] = ["mine", "fog", "pool"];
const keepsTicking = ({ spec, age }: Shot): boolean =>
  spec.kind === "laser" && age + (spec.every ?? LASER_TICK) <= spec.life;

function willReach(s: Shot, v: Fighter): boolean {
  const { kind, child, shots = 1, life, blast = 0 } = s.spec;
  if (child) return s.hits < shots;
  if (kind === "laser") return keepsTicking(s);
  if (STATIONARY.includes(kind) || s.hitMask & (1 << v.slot)) return false;
  const [dx, dz] = [v.x - s.x, v.z - s.z];
  const wide = radiusOf(s) + blast + SYSTEM.body.hurt;
  const pace = len2(s.vx, s.vz);
  if (pace < 0.05) return s.vy < 0 && s.y > v.y && len2(dx, dz) <= wide;
  const along = (dx * s.vx + dz * s.vz) / pace;
  const turn = s.tracking ? Math.min(1, (along * homingRate(s)) / (2 * pace)) : 0;
  return (
    along > 0 &&
    s.age + along / pace <= life &&
    Math.abs(dx * s.vz - dz * s.vx) / pace <= wide + along * turn
  );
}

export const inbound = (
  w: World,
  owner: number,
  source: string,
  v: Fighter,
  counts: (s: Shot) => boolean = () => true,
): boolean =>
  w.shots.some(
    (s) => !s.dead && s.owner === owner && s.source === source && counts(s) && willReach(s, v),
  );

const closes = ({ freeze, child }: ShotSpec): boolean => !!(freeze || child?.last?.freeze);

function fellsNow(w: World, s: Shot, v: Fighter): Fells | undefined {
  const { fells, hit, kind } = s.spec;
  if (fells !== "must" || (launches(hit) && kind !== "laser")) return fells;
  const o = bySlot(w, s.owner)!;
  const outweighs = (next: ShotSpec): boolean => !closes(s.spec) || closes(next);
  const queued =
    o.action?.id === s.source &&
    o.action.spawns?.some(
      ({ at, shot }) => at > o.moveFrame && !STATIONARY.includes(shot.kind) && outweighs(shot),
    );
  const left = inbound(w, s.owner, s.source, v, (q) => q !== s && outweighs(q.spec));
  return queued || keepsTicking(s) || left ? "never" : "must";
}

export const spared = (s: Shot, v: Fighter): boolean =>
  v.slot === s.owner ||
  !!(s.hitMask & (1 << v.slot)) ||
  !alive(v) ||
  v.invincibleLeft > 0 ||
  !!v.yellowLock;

const HARD = 8;
const RAPID = 1;
const fallBy = ({ kind, blast, flinch = RAPID, speed }: ShotSpec): Fall => {
  if (kind === "laser") return "sweep";
  if (blast) return "hurl";
  if (speed >= HARD) return "pierce";
  return flinch < RAPID || STATIONARY.includes(kind) ? "slump" : "drill";
};

export function hitBy(
  w: World,
  s: Shot,
  v: Fighter,
  x: number,
  y: number,
  z: number,
  scale = 1,
): Hit {
  const a = bySlot(w, s.owner)!;
  const plumb = len2(s.vx, s.vz) < 0.05;
  const above = plumb && s.vy < -1;
  const from = above ? a : s;
  const dx = plumb ? v.x - from.x : s.vx;
  const dz = plumb ? v.z - from.z : s.vz;
  const l = Math.max(0.001, len2(dx, dz));
  const { hit } = s.spec;
  const fall = fallBy(s.spec);
  const [push, lift] = (hit === "knock" || hit === "float" ? FALLS[fall] : REACTIONS[hit]).launch;
  const fells = fellsNow(w, s, v);
  return {
    victim: v,
    attacker: a,
    dmg: s.spec.dmg * scale * (v.team === s.team ? SYSTEM.damage.onAlly : 1),
    corr: s.spec.corr,
    down: s.spec.down,
    hit,
    fall,
    freeze: fells === "never" ? 0 : s.spec.freeze,
    fells,
    flinch: s.spec.flinch ?? 1,
    slow: s.spec.slow ?? 0,
    unblockable: s.spec.unblockable,
    fromX: v.x - (dx / l) * 20,
    fromZ: v.z - (dz / l) * 20,
    above,
    dirX: dx / l,
    dirZ: dz / l,
    push,
    lift,
    held: s.spec.kind === "laser",
    melee: false,
    rate: s.damageRate,
    remote: false,
    source: s.source,
    shot: serial(s.id),
    x,
    y,
    z,
  };
}

export const wears = ({
  spec: { dmg },
  owner,
  source,
}: Shot): { harm: number; by: number; source: string } => ({ harm: dmg, by: owner, source });

export const armourOf = (w: World, v: Fighter): Shot | undefined =>
  w.shots.find(
    (q) => q.bearer === v.slot && q.spec.kind === "wall" && q.team === v.team && !q.dead,
  );

export function explode(w: World, s: Shot, hits: Hit[]): void {
  emit(w, "blast", null, s.spec.blast ?? 0, s.spec.look, s.owner, s);
  const r = s.spec.blast ?? 0;
  if (!r) return;
  erode(w, s, s, r, wears(s));
  for (const v of w.fighters) {
    if (v.slot === s.owner || s.hitMask & (1 << v.slot)) continue;
    const cy = clamp(s.y, v.y + 1, v.y + SYSTEM.body.height);
    if (len3(v.x - s.x, cy - s.y, v.z - s.z) <= r + SYSTEM.body.hurt) {
      s.hitMask |= 1 << v.slot;
      const armour = armourOf(w, v);
      if (armour) hurtShot(w, armour, v.team === s.team ? 0 : s.spec.dmg);
      else hits.push(hitBy(w, s, v, s.x, s.y, s.z));
    }
  }
  for (const q of w.assists) {
    if (q.team === s.team || q.state !== "work") continue;
    if (
      len3(q.x - s.x, clamp(s.y, q.y, q.y + SYSTEM.assist.height) - s.y, q.z - s.z) <=
      r + SYSTEM.assist.radius
    )
      hurtAssist(w, q, s.spec.dmg * SYSTEM.assist.blast);
  }
  for (const q of w.shots)
    if (
      q.team !== s.team &&
      q.spec.kind === "drone" &&
      len3(q.x - s.x, q.y - s.y, q.z - s.z) <= r + q.spec.radius
    )
      hurtShot(w, q, s.spec.dmg);
}

export function hurtObstacle(
  w: World,
  s: Shot,
  b: Block,
  at: { x: number; y: number; z: number },
): void {
  if (b.wall) {
    hurtShot(w, b.wall, b.wall.team === s.team ? 0 : s.spec.dmg);
    if (b.wall.bearer >= 0) emit(w, "deflect", bySlot(w, b.wall.bearer)!, 0, "", s.owner, at);
  }
  if (b.unit) hurtAssist(w, b.unit, s.spec.dmg);
  if (b.dome) emit(w, "deflect", b.dome, 0, "", s.owner, at);
}

export function leaveBehind(w: World, s: Shot, caught?: Fighter): void {
  const { leave } = s.spec;
  if (!leave) return;
  const left = addShot(
    w,
    bySlot(w, s.owner)!,
    leave,
    s.source,
    s.damageRate,
    { x: s.x, y: groundAt(w.stage, s.x, s.z, s.y) + SYSTEM.shot.mine.rest, z: s.z },
    { target: s.target, length: atan2(s.vx, s.vz) },
  );
  if (leave.cling === "foe" && caught) left.bearer = caught.slot;
}

export function explodeOnHit(w: World, s: Shot, hits: Hit[], struck?: Fighter): void {
  const n = hits.length;
  if (s.spec.blast) explode(w, s, hits);
  leaveBehind(w, s, struck ?? hits[n]?.victim);
}

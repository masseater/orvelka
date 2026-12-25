import type { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { mix } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import { groundAt, muzzle, radiusOf, segmentHit, type Fighter } from "#/sim/index.ts";
import { SYSTEM, type ShotSpec, type Spawn, type Stage } from "#/tuning/index.ts";
import { SHAFT } from "./beams.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";
import { outlineOf, outlined } from "./outline.ts";

const HEART = 9.5;
const THICK = 6;
const HOOPS = 3;
const RAIL = 40;
const LAST = 5;
const PULL = 9;
const RIBS = 7;
const RIB = 30;

export const widest = (spec: ShotSpec): number => radiusOf({ spec, age: spec.life });
export const massive = ({ look, radius }: ShotSpec): boolean => look === "laser" && radius >= THICK;

export interface Omen {
  id: string;
  sp: Spawn;
  k: number;
  left: number;
}

export function omenOf(f: Fighter): Omen | null {
  const sp = f.action?.spawns?.find((q) => q.shot.look === "pulse" || massive(q.shot));
  return sp && f.moveFrame < sp.at
    ? { id: f.action!.id, sp, k: f.moveFrame / sp.at, left: sp.at - f.moveFrame }
    : null;
}

const add = (a: V, b: V, k: number): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

function gather(kit: Kit, stage: Stage, f: Fighter, { k, left }: Omen): void {
  const heart: V = [f.x, f.y + HEART, f.z];
  for (let i = 0; i < 1 + Math.round(3 * k); i++) {
    const d = kit.around(0.9);
    const r = kit.r(21, 11);
    const at: V = [heart[0] + d[0] * r, heart[1] + Math.abs(d[1]) * r - 3, heart[2] + d[2] * r];
    const v = (r - 3) / 11;
    kit.glows.add(GLOW.streak, {
      at,
      vel: [-d[0] * v, (heart[1] - at[1]) / 11, -d[2] * v],
      size: 0.17,
      color: i % 3 ? kit.sides.tone(f.team, 1.5, 0.25) : [3.4, 3, 2.2],
      life: 11,
      drag: 1,
      stretch: 2.2,
      hold: 0.85,
    });
  }
  if (f.moveFrame % 2 === 0) {
    const a = kit.r(Math.PI);
    const r = kit.r(30, 19);
    const [x, z] = [f.x + Math.sin(a) * r, f.z + Math.cos(a) * r];
    const g = groundAt(stage, x, z, f.y + 4);
    kit.clouds.add({
      at: [x, g + 1.4, z],
      vel: [-Math.sin(a) * 1.5, 0.05, -Math.cos(a) * 1.5],
      size: kit.r(2.2, 1.4),
      grow: 0.05,
      life: 26,
      tint: kit.soil([x, g, z]),
      alpha: 0.3 + 0.4 * k,
      drag: 0.95,
      lit: kit.lit(stage, x, f.y, z),
      from: 6,
    });
  }
  kit.glows.add(GLOW.orb, {
    at: heart,
    size: 2 + 2.6 * k,
    color: kit.sides.tone(f.team, 1.8 + k, 0.35),
    life: 2,
    alpha: 0.5 + 0.4 * k,
    hold: 0.55,
    spin: 0,
    front: 5,
  });
  if (left === LAST)
    kit.glows.add(GLOW.star, {
      at: heart,
      size: 7,
      grow: -0.8,
      color: kit.sides.tone(f.team, 5, 0.55),
      life: 7,
      hold: 0.6,
      front: 9,
    });
}

function charge(kit: Kit, f: Fighter, at: V, way: V, { sp, k, left }: Omen): void {
  const r = sp.shot.radius;
  for (let i = 0; i < 1 + Math.round(3 * k); i++) {
    const d = kit.around(0.9);
    const ahead = d[0] * way[0] + d[1] * way[1] + d[2] * way[2];
    const out = add(d, way, ahead < 0 ? -1.7 * ahead : 0.2);
    const far = (5 + r * 0.6) * kit.r(1.2, 0.8);
    kit.glows.add(GLOW.streak, {
      at: add(at, out, far),
      vel: [
        f.vx - (out[0] * far) / PULL,
        f.vy - (out[1] * far) / PULL,
        f.vz - (out[2] * far) / PULL,
      ],
      size: 0.13,
      color: i % 3 ? kit.sides.tone(f.team, 1.6, 0.25) : [4, 3.4, 2.4],
      life: PULL,
      drag: 1,
      stretch: 2.2,
      hold: 0.85,
    });
  }
  const swell = k ** 0.8 * (left < LAST ? 0.45 + (0.55 * left) / LAST : 1);
  kit.glows.add(GLOW.orb, {
    at,
    size: 1.6 + r * 0.7 * swell,
    color: kit.sides.tone(f.team, 1.7 + k, 0.3),
    life: 2,
    alpha: 0.5 + 0.4 * k,
    hold: 0.6,
    spin: 0,
  });
  kit.glows.add(GLOW.star, {
    at,
    size: 1.2 + r * 0.5 * swell * (f.moveFrame % 2 ? 1.12 : 0.9),
    color: [6, 5.2, 3.8],
    life: 1,
    alpha: 0.9,
    hold: 0.5,
    front: 3,
  });
  kit.lamps.flash(add(at, way, 3), kit.sides.rgb(f.team), 60 + 360 * k * k, 2);
  if (left === LAST)
    kit.glows.add(GLOW.star, {
      at,
      size: 2 + r * 0.95,
      grow: -r * 0.13,
      color: kit.sides.tone(f.team, 5, 0.6),
      life: 7,
      hold: 0.6,
      front: 5,
    });
}

export function brew(kit: Kit, stage: Stage, f: Fighter, omen: Omen, at: V, goal: V | null): void {
  if (omen.sp.shot.look === "pulse") gather(kit, stage, f, omen);
  else charge(kit, f, at, aimOf(omen, [f.x, f.y, f.z], f.yaw, f.side, goal), omen);
}

function girdle(kit: Kit, stage: Stage, at: V, { sp, k }: Omen, team: number, eye: number): void {
  const reach = widest(sp.shot);
  const tone = kit.sides.tone(team, 1.25);
  const on = clamp(k * 5, 0, 1);
  kit.hoop(stage, at, reach, Math.max(0.42, eye * 0.0035), tone, (0.45 + 0.5 * k) * on);
  for (let i = 0; i < HOOPS; i++) {
    const u = (k * 1.7 + i / HOOPS) % 1;
    kit.hoop(
      stage,
      at,
      mix(reach, 5, u ** 0.8),
      Math.max(0.3 + 0.6 * u, eye * 0.003),
      tone,
      u ** 0.5 * (1 - u ** 6) * on * 0.9,
    );
  }
}

export function aimOf(
  { sp }: Pick<Omen, "sp">,
  [x, y, z]: V,
  yaw: number,
  side: number,
  goal: V | null,
): V {
  if (!goal) return [Math.sin(yaw), 0, Math.cos(yaw)];
  const from = muzzle({ x, y, z, yaw }, [sp.from[0] * side, sp.from[1], sp.from[2]]);
  const [dx, dy, dz] = [goal[0] - from[0], goal[1] + HEART - from[1], goal[2] - from[2]];
  const far = Math.max(0.01, Math.hypot(dx, dy, dz));
  return [dx / far, dy / far, dz / far];
}

function rails(
  kit: Kit,
  stage: Stage,
  from: V,
  way: V,
  { id, sp, k }: Omen,
  team: number,
  eye: Vector3,
): void {
  const r = sp.shot.radius;
  const tip = add(from, way, SYSTEM.shot.laserLength);
  const hit = segmentHit(stage, ...from, ...tip);
  const long = SYSTEM.shot.laserLength * (hit < 0 ? 1 : hit);
  const on = clamp(k * 4, 0, 1);
  const outline = outlineOf(id);
  const gone = (p: V): number => Math.hypot(eye.x - p[0], eye.y - p[1], eye.z - p[2]);
  const line = (s: number, thick: number, tone: V, bright: number): void => {
    const pts = Array.from({ length: RAIL }, (_, i) => {
      const p = add(from, way, long * (i / (RAIL - 1)) ** 1.7);
      const v: V = [eye.x - p[0], eye.y - p[1], eye.z - p[2]];
      const out: V = [
        way[1] * v[2] - way[2] * v[1],
        way[2] * v[0] - way[0] * v[2],
        way[0] * v[1] - way[1] * v[0],
      ];
      const [x, y, z] = add(p, out, (s * r) / Math.max(0.001, Math.hypot(...out)));
      return { x, y, z, eye: Math.hypot(...v) };
    });
    const at = (t: number): number => pts[Math.round(t * (RAIL - 1))]!.eye;
    kit.trails.add(
      pts,
      (t) => Math.max(thick, at(t) * 0.002),
      tone,
      (t) =>
        bright * on * clamp((at(t) - 9) / 14, 0, 1) * clamp((1 - t) * 6 + (hit < 0 ? 0 : 1), 0, 1),
    );
  };
  const tone = kit.sides.tone(team, 1.35);
  line(0, 0.14 + 0.2 * k, kit.sides.tone(team, 1.6, 0.5), 0.55 + 0.45 * k);
  for (const s of [-1, 1]) line(s, 0.18, tone, 0.25 + 0.4 * k);
  const run = 26 * k + 150 * k ** 3;
  for (let i = 0; i < RIBS; i++) {
    const far = (run + i * RIB) % (RIBS * RIB);
    if (far > long) continue;
    const p = add(from, way, far);
    const u = far / (RIBS * RIB);
    const wide = Math.max(0.2, gone(p) * 0.002);
    const seen =
      on *
      (0.3 + 0.7 * k) *
      Math.min(1, far / 8) *
      (1 - u) ** 0.8 *
      clamp((gone(p) - 12) / 16, 0, 1);
    kit.trails.add(
      outlined(outline, p, way, r, Math.min(RIB, far)),
      () => wide,
      tone,
      () => seen,
    );
  }
}

export function foretell(
  kit: Kit,
  stage: Stage,
  f: Fighter,
  omen: Omen,
  holes: readonly V[],
  from: V,
  at: V,
  yaw: number,
  goal: V | null,
  eye: Vector3,
): void {
  if (omen.sp.shot.look === "pulse")
    return girdle(kit, stage, at, omen, f.team, eye.distanceTo({ x: at[0], y: at[1], z: at[2] }));
  if (holes.length > 1)
    for (const p of holes)
      kit.beams.put(
        p,
        from,
        0.12 + 0.3 * omen.k,
        kit.sides.tone(f.team, 1.3),
        SHAFT.blade,
        0.8,
        0.3,
      );
  rails(kit, stage, from, aimOf(omen, at, yaw, f.side, goal), omen, f.team, eye);
}

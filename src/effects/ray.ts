import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { V } from "#/render/index.ts";
import {
  firesAt,
  groundAt,
  segmentHit,
  steadiesAt,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import type { ShotSpec, Stage } from "#/tuning/index.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";
import { LINE } from "./strokes.ts";
import { frameOf } from "./torrent.ts";
import type { Spot } from "./weave.ts";

const LINGER = 22;
const FADES = 24;
const NEAR = 4;
const ENDS: ReadonlySet<string> = new Set(["hit", "wall", "deflect"]);
const CORD = 18;
const SIGHTED = 460;

interface Ray {
  id: number;
  owner: number;
  team: number;
  spec: ShotSpec;
  age: number;
  dying: number;
  prev: Vector3;
  now: Vector3;
  dir: Vector3;
}

const along = (p: V, d: V, k: number): V => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const apart = (p: V, eye: Vector3): number => Math.hypot(eye.x - p[0], eye.y - p[1], eye.z - p[2]);

export const lingers = (t: Ray): boolean => t.dying < LINGER;

export function reach(w: World, t: Ray): void {
  const { speed } = t.spec;
  const ends = w.events.flatMap((e) => {
    if (e.b !== t.owner || !ENDS.has(e.t)) return [];
    const to = new Vector3(e.x, e.y, e.z).sub(t.now);
    const ahead = to.dot(t.dir);
    return ahead >= 0 && ahead <= speed && to.addScaledVector(t.dir, -ahead).length() < NEAR
      ? [ahead]
      : [];
  });
  const last = ends.length ? Math.min(...ends) : speed;
  t.now.addScaledVector(t.dir, last);
  t.prev.copy(t.now);
  t.age += last / speed;
}

function cord(
  kit: Kit,
  eye: Vector3,
  from: V,
  way: V,
  long: number,
  wide: number,
  least: number,
  tone: V,
  alpha: (far: number) => number,
): void {
  const pts = Array.from({ length: CORD }, (_, i) => {
    const far = long * (i / (CORD - 1)) ** 1.7;
    const p = along(from, way, far);
    return { x: p[0], y: p[1], z: p[2], far, eye: apart(p, eye) };
  });
  const at = (t: number): (typeof pts)[number] => pts[Math.round(t * (CORD - 1))]!;
  kit.trails.add(
    pts,
    (t) => Math.max(wide, at(t).eye * least),
    tone,
    (t) => alpha(at(t).far) * clamp((at(t).eye - 6) / 14, 0, 1),
  );
}

export function thread(kit: Kit, t: Ray, p: Vector3, eye: Vector3, fresh: boolean): void {
  const { speed } = t.spec;
  const way: V = [t.dir.x, t.dir.y, t.dir.z];
  const tip: V = [p.x, p.y, p.z];
  const run = t.age * speed;
  const root = along(tip, way, -run);
  const pts = Array.from({ length: CORD }, (_, i) => {
    const far = run * (i / (CORD - 1)) ** 1.7;
    const [x, y, z] = along(root, way, far);
    return { x, y, z, run: far };
  });
  const old = (far: number): number => t.age + t.dying - far / speed;
  const seen = (k: Spot): number => apart([k.x, k.y, k.z], eye);
  const near = (k: Spot): number => clamp((seen(k) - 6) / 14, 0, 1);
  kit.strokes.line(
    LINE.rule,
    0.2,
    pts,
    kit.sides.tone(t.team, 1.3),
    (_, k) => Math.min(2.6, seen(k) * 0.026),
    (_, k) => clamp(1 - old(k.run) / FADES, 0, 1) ** 0.7 * near(k),
    (_, k) => clamp(1.3 - old(k.run) / 9, 0, 1),
  );
  kit.strokes.line(
    LINE.ray,
    0.3,
    pts,
    kit.sides.tone(t.team, 1.2),
    (_, k) => Math.max(0.5, seen(k) * 0.0048),
    (_, k) => clamp(1 - old(k.run) / 7, 0, 1) * near(k),
    () => 1,
  );
  if (fresh && !t.dying)
    kit.glows.add(GLOW.star, {
      at: tip,
      size: 4.2,
      color: kit.sides.tone(t.team, 4, 0.6),
      life: 2,
      hold: 0.6,
      front: 2,
    });
}

export interface Bead {
  k: number;
  held: number;
  left: number;
}

export function beadOf({ action, moveFrame }: Fighter): Bead | null {
  if (!action || action.steady === undefined || moveFrame >= firesAt(action)) return null;
  const set = steadiesAt(action);
  return {
    k: clamp(moveFrame / set, 0, 1),
    held: moveFrame - set,
    left: firesAt(action) - moveFrame,
  };
}

export function gauge(
  kit: Kit,
  f: Fighter,
  { k, held }: Bead,
  muzzle: V,
  tips: readonly V[],
): void {
  const vel: V = [f.vx, f.vy, f.vz];
  const lit = Math.floor(k * (tips.length / 2) + 0.01) * 2;
  const flash = held >= 0 ? Math.max(0, 1 - held / 5) : 0;
  tips.slice(0, lit).forEach((at) => {
    kit.glows.add(GLOW.star, {
      at,
      vel,
      size: 1.3 + 0.9 * flash,
      color: kit.sides.tone(f.team, 3 + 1.4 * flash, 0.35),
      life: 2,
      drag: 1,
      spin: 0,
      hold: 0.6,
      front: 2,
    });
    kit.glows.add(GLOW.orb, {
      at,
      vel,
      size: 1 + 0.4 * flash,
      color: kit.sides.tone(f.team, 1.4),
      life: 2,
      drag: 1,
      alpha: 0.8,
      hold: 0.85,
      front: 1,
    });
  });
  if (held === 0)
    kit.glows.add(GLOW.star, {
      at: muzzle,
      vel,
      size: 1.9,
      grow: -0.2,
      color: kit.sides.tone(f.team, 3.4, 0.4),
      life: 7,
      drag: 1,
      hold: 0.7,
      front: 2,
    });
}

export function sight(
  kit: Kit,
  stage: Stage,
  team: number,
  { k, held }: Bead,
  from: V,
  way: V,
  eye: Vector3,
): void {
  const hit = segmentHit(stage, ...from, ...along(from, way, SIGHTED));
  const long = SIGHTED * (hit < 0 ? 1 : hit);
  const on = held < 0 ? 0.28 * clamp(k * 2 - 0.6, 0, 1) : 0.8;
  const pulse = held < 0 ? 0 : Math.exp(-held / 2);
  cord(
    kit,
    eye,
    from,
    way,
    long,
    0.09 + 0.16 * pulse,
    0.0013 + 0.0014 * pulse,
    kit.sides.tone(team, 1.5, 0.12),
    (far) => on * (hit < 0 ? clamp((long - far) / 160, 0, 1) : 1),
  );
}

export function crack(kit: Kit, stage: Stage, p: V, way: V, team: number, planted: boolean): void {
  const [side, up] = frameOf(way);
  const mine = kit.sides.tone(team, 1.5, 0.08);
  const white = kit.sides.tone(team, 6, 0.75);
  const lance = (dir: V, far: number, long: number, size: number, color: V, life: number): void =>
    kit.glows.add(GLOW.streak, {
      at: along(p, dir, -0.8),
      vel: along([0, 0, 0], dir, far < 0 ? 0.4 : -0.4),
      size,
      color,
      life,
      drag: 0.9,
      stretch: long / 0.4,
      hold: 0.8,
      front: 2,
    });
  lance(way, 1, 7.5, 1.4, mine, 7);
  lance(way, 1, 5.2, 0.6, white, 5);
  for (const [dir, long] of [
    [side, 3.6],
    [up, 2.2],
  ] as const)
    for (const s of [-1, 1]) lance(along([0, 0, 0], dir, s), 1, long, 0.7, white, 5);
  kit.glows.add(GLOW.star, { at: p, size: 3.4, color: white, life: 3, hold: 0.6, front: 3 });
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const v = kit.r(2.1, 0.9) * s;
      kit.clouds.add({
        at: p,
        vel: [side[0] * v - way[0] * 0.5, kit.r(0.3, 0.02), side[2] * v - way[2] * 0.5],
        size: kit.r(1.1, 0.6),
        grow: 0.11,
        life: kit.r(26, 15),
        tint: [0.78, 0.74, 0.68],
        alpha: 0.4,
        drag: 0.82,
        from: 3,
        lit: kit.lit(stage, ...p),
      });
    }
  kit.sparks(p, 14, 3.1, {
    way,
    spread: 0.2,
    life: 13,
    size: 0.15,
    stretch: 3.4,
    color: kit.sides.tone(team, 5, 0.5),
  });
  kit.lamps.flash(along(p, way, -2), kit.sides.rgb(team), 460, 7);
  if (planted)
    kit.skirt([p[0] - way[0] * 6, groundAt(stage, p[0], p[2], p[1]), p[2] - way[2] * 6], 15, {
      stage,
      from: 4,
      tall: 2.6,
      alpha: 0.6,
      life: 38,
    });
  kit.quake(p[0], p[1], p[2], 0.75);
}

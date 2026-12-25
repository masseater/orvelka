import { Vector3 } from "three/webgpu";
import type { V } from "#/render/index.ts";
import type { World } from "#/sim/index.ts";
import type { ShotSpec } from "#/tuning/index.ts";
import { SHAFT } from "./beams.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";

const LINGER = 15;
const THIN = 0.62;
const NEAR = 4;
const ENDS: ReadonlySet<string> = new Set(["hit", "wall", "deflect"]);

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

export const lingers = (t: Ray): boolean => t.dying < LINGER;

export function reach(w: World, t: Ray): void {
  const { speed } = t.spec;
  const ends = w.events.flatMap((e) => {
    if (e.b !== t.owner || !ENDS.has(e.t)) return [];
    const to = new Vector3(e.x, e.y, e.z).sub(t.now);
    const along = to.dot(t.dir);
    return along >= 0 && along <= speed && to.addScaledVector(t.dir, -along).length() < NEAR
      ? [along]
      : [];
  });
  const last = ends.length ? Math.min(...ends) : speed;
  t.now.addScaledVector(t.dir, last);
  t.prev.copy(t.now);
  t.age += last / speed;
}

export function thread(
  { beams, glows, sides }: Kit,
  t: Ray,
  p: Vector3,
  floor: number,
  fresh: boolean,
): void {
  const k = 1 - t.dying / LINGER;
  const tip: V = [p.x, p.y, p.z];
  const root = p.clone().addScaledVector(t.dir, -t.age * t.spec.speed);
  beams.put(
    [root.x, root.y, root.z],
    tip,
    Math.max(THIN, floor) * (0.25 + 0.75 * k),
    sides.tone(t.team, 1.2),
    SHAFT.blade,
    k ** 1.4,
    t.id * 0.137,
  );
  if (fresh && !t.dying)
    glows.add(GLOW.star, {
      at: tip,
      size: 4.2,
      color: sides.tone(t.team, 4, 0.6),
      life: 2,
      hold: 0.6,
      front: 2,
    });
}

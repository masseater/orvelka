import type { World } from "#/sim/index.ts";
import { STAGES } from "#/tuning/index.ts";
import type { V3 } from "#/vec.ts";
import { solidOf, type Obstacle } from "./bulk.ts";
import { rockOf } from "./quarry.ts";

const STRIDE = 2;
const RAD = Math.PI / 180;
const GLANCES = [-0.93, -0.62, -0.31, 0, 0.31, 0.62, 0.93].flatMap((x) =>
  [-0.6, -0.2, 0.2, 0.6, 0.93].map((y) => [x, y] as const),
);

export function obstaclesIn({ stage: { id }, walls }: Pick<World, "stage" | "walls">): Obstacle {
  const stage = STAGES.find((s) => s.id === id)!;
  return solidOf(stage, rockOf(stage).bulk, (host) => walls[host - 1] !== 0);
}

export function reach(solid: Obstacle, [x, y, z]: V3, [dx, dy, dz]: V3, far: number): number {
  const long = Math.hypot(dx, dy, dz);
  for (let d = 0; d < far; d += STRIDE)
    if (solid(x + (dx / long) * d, y + (dy / long) * d, z + (dz / long) * d)) return d;
  return far;
}

export interface Glance {
  eye: V3;
  look: V3;
  fov: number;
}

export function clutter(
  solid: Obstacle,
  { eye, look, fov }: Glance,
  aspect: number,
  far: number,
): number {
  const [dx, dy, dz] = [look[0] - eye[0], look[1] - eye[1], look[2] - eye[2]];
  const flat = Math.hypot(dx, dz) || 1e-6;
  const long = Math.hypot(flat, dy);
  const ty = Math.tan((fov * RAD) / 2) * long;
  const [rx, rz] = [(-dz / flat) * ty * aspect, (dx / flat) * ty * aspect];
  return (
    GLANCES.filter(
      ([x, y]) =>
        reach(
          solid,
          eye,
          [
            dx + rx * x - (dx / flat) * (dy / long) * ty * y,
            dy + (flat / long) * ty * y,
            dz + rz * x - (dz / flat) * (dy / long) * ty * y,
          ],
          far,
        ) < far,
    ).length / GLANCES.length
  );
}

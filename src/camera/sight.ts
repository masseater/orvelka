import { Vector3 } from "three/webgpu";
import { segmentHit } from "#/sim/index.ts";
import { clutter, reach, type Obstacle } from "#/stage/index.glance.ts";
import type { Stage } from "#/tuning/index.ts";
import { xyz } from "#/vec.ts";
import type { Take } from "./camera.ts";

export interface Scenery {
  stage: Stage;
  solid: Obstacle;
  still: Obstacle;
}

export interface Mass {
  at: Vector3;
  tall: number;
  half: number;
}

const BERTH = { far: 6, ways: 8 } as const;
const BREADTH = [-0.45, 0, 0.45];
const RAYS = BREADTH.flatMap((wide) => [0.25, 0.6, 0.95].map((k) => [wide, k] as const));
const TOUCH = 0.97;
const SKIN = 2.5;
const ROOM = 9;

type Sight = Pick<Scenery, "stage" | "solid">;

export function free({ stage, solid }: Sight, from: Vector3, to: Vector3, skin = 0): number {
  const hit = segmentHit(stage, from.x, from.y, from.z, to.x, to.y, to.z);
  const wall = hit < 0 || hit > TOUCH ? 1 : hit;
  const way = to.clone().sub(from);
  const far = way.length() * wall - skin;
  const open = reach(solid, xyz(from), xyz(way), far);
  return open < far ? open / way.length() : wall;
}

export const sees = (
  { stage, still }: Scenery,
  eye: Vector3,
  points: readonly Vector3[],
): boolean => points.every((p) => free({ stage, solid: still }, eye, p, SKIN) === 1);

export const openness = (scenery: Scenery, eye: Vector3, { at, tall, half }: Mass): number =>
  RAYS.filter(([wide, k]) => {
    const off = (wide * half) / (Math.hypot(at.x - eye.x, at.z - eye.z) || 1);
    const [x, z] = [(eye.z - at.z) * off, (at.x - eye.x) * off];
    return free(scenery, eye, new Vector3(at.x + x, at.y + tall * k, at.z + z), SKIN) === 1;
  }).length / RAYS.length;

export const roomy = (scenery: Scenery, eye: Vector3): boolean =>
  Array.from({ length: BERTH.ways }, (_, i) => (i / BERTH.ways) * Math.PI * 2).every(
    (a) =>
      free(
        scenery,
        eye,
        new Vector3(eye.x + Math.sin(a) * BERTH.far, eye.y, eye.z + Math.cos(a) * BERTH.far),
      ) === 1,
  );

export const crowded = ({ solid }: Scenery, take: Take, m: Mass, aspect: number): number =>
  clutter(
    solid,
    { eye: xyz(take.eye), look: xyz(take.look), fov: take.fov },
    aspect,
    take.eye.distanceTo(m.at) - ROOM,
  );

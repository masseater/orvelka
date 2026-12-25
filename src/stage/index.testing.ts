import { Ray, Vector3, type BufferGeometry } from "three/webgpu";
import type { World } from "#/sim/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { rockOf } from "./quarry.ts";

export type Pierced = (from: Vector3, to: Vector3) => boolean;

export function facesAround(
  { stage: { id }, walls }: Pick<World, "stage" | "walls">,
  middle: Vector3,
  reach: number,
): Pierced {
  const { near, brittle } = rockOf(STAGES.find((s) => s.id === id)!);
  const faces: (readonly [Vector3, Vector3, Vector3])[] = [];
  const gather = (shape: BufferGeometry, start: number, count: number): void => {
    const [at, order] = [shape.getAttribute("position"), shape.getIndex()!];
    const corner = (i: number): Vector3 => new Vector3().fromBufferAttribute(at, order.getX(i));
    for (let i = start; i < start + count; i += 3) {
      if (corner(i).distanceTo(middle) > reach) continue;
      faces.push([corner(i), corner(i + 1), corner(i + 2)]);
    }
  };
  gather(near, 0, Math.min(near.getIndex()!.count, near.drawRange.count));
  for (const { host, start, count } of brittle.plots)
    if (walls[host - 1] !== 0) gather(brittle.shape, start, count);
  const met = new Vector3();
  return (from, to) => {
    const ray = new Ray(from, to.clone().sub(from).normalize());
    const far = from.distanceTo(to);
    return faces.some(
      ([a, b, c]) => ray.intersectTriangle(a, b, c, false, met) && met.distanceTo(from) < far,
    );
  };
}

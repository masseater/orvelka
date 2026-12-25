import { Quaternion, Vector3 } from "three/webgpu";
import type { Fold, MechModel } from "./build.ts";

const turn = new Quaternion();
const place = new Vector3();
const REST = new Quaternion();

export function share(k: number, when: Fold["when"] = [0, 1]): number {
  const t = Math.min(1, Math.max(0, (k - when[0]) / (when[1] - when[0])));
  return t * t * (3 - 2 * t);
}

export function fold(
  model: MechModel,
  k: number,
  bones: Record<string, { quaternion: Quaternion; position: Vector3 }>,
): void {
  for (const { name, parent, at } of model.bones) {
    if (!parent) continue;
    const to = model.craft?.pose[name],
      s = share(k, to?.when),
      b = bones[name]!,
      [x, y, z] = to?.at ?? [0, 0, 0];
    const goal = to?.turn ? turn.fromArray(to.turn) : turn.identity();
    if (to?.settle) b.quaternion.slerp(REST, s).premultiply(goal.slerp(REST, 1 - s));
    else b.quaternion.slerp(goal, s);
    b.position.lerp(place.set(at[0] + x, at[1] + y, at[2] + z), s);
  }
}

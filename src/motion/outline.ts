import { Vector3 } from "three/webgpu";
import type { MechRig } from "./rig.ts";

export function outlineOf(
  { model, mesh: { joints } }: MechRig,
  of: (bone: string) => boolean = () => true,
): [number, number, number][] {
  const far = model.levels.at(-1)!;
  const [at, bone] = [far.getAttribute("position"), far.getAttribute("skinIndex")];
  const moved = joints.bones.map((b, i) =>
    of(b.name) ? b.matrixWorld.clone().multiply(joints.rest[i]!) : null,
  );
  return Array.from({ length: at.count }, (_, i) => i).flatMap((i) => {
    const m = moved[bone.getX(i)];
    return m ? [new Vector3().fromBufferAttribute(at, i).applyMatrix4(m).toArray()] : [];
  });
}

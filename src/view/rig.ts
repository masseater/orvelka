import { Bone, Matrix4, Skeleton, SkinnedMesh, Sphere, Vector3 } from "three/webgpu";
import type { MechModel } from "../mech/build.ts";
import { type MechUniforms, mechMaterial } from "./material.ts";

export interface MechRig {
  model: MechModel;
  mesh: SkinnedMesh;
  bones: Record<string, Bone>;
  uniforms: MechUniforms;
}

export function createRig(model: MechModel): MechRig {
  const { material, uniforms } = mechMaterial();
  const mesh = new SkinnedMesh(model.geometry, material);
  const bones: Record<string, Bone> = {};
  const list = model.bones.map((d) => {
    const b = new Bone();
    b.name = d.name;
    b.position.set(...d.at);
    bones[d.name] = b;
    if (d.parent) bones[d.parent]!.add(b);
    else mesh.add(b);
    return b;
  });
  mesh.updateMatrixWorld(true);
  mesh.bind(new Skeleton(list), new Matrix4());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.boundingSphere = new Sphere(new Vector3(0, 9, 0), 22);
  mesh.frustumCulled = false;
  return { model, mesh, bones, uniforms };
}

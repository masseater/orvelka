import {
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Group,
} from "three/webgpu";
import { mechMaterial } from "#/motion/index.ts";
import { HAZY, pierce } from "#/render/index.ts";
import { MOVES } from "#/stage/index.ts";

const basis = new Matrix4();
const [across, front] = [new Vector3(), new Vector3()];

export function poised(up: Vector3, toward: Vector3): Quaternion {
  front.copy(toward);
  if (Math.abs(up.dot(front)) > 0.9 * up.length() * front.length()) front.set(0, 1, 0);
  across.crossVectors(up, front).normalize();
  front.crossVectors(across, up).normalize();
  return new Quaternion().setFromRotationMatrix(
    basis.makeBasis(across, up.clone().normalize(), front),
  );
}

export class Props<Name extends string> {
  private readonly meshes = new Map<string, InstancedMesh>();
  private readonly m = new Matrix4();
  private readonly s = new Vector3();

  constructor(
    group: Group,
    shapes: Readonly<Record<Name, readonly [BufferGeometry, number]>>,
    haze = HAZY,
  ) {
    const { material, uniforms } = mechMaterial(null, 1, true);
    pierce(material, haze);
    uniforms.dust.value = 0;
    uniforms.heat.value = 1;
    for (const [name, [shape, most]] of Object.entries<readonly [BufferGeometry, number]>(shapes)) {
      const mesh = new InstancedMesh(shape, material, most);
      mesh.count = 0;
      mesh.visible = mesh.frustumCulled = false;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.layers.enable(MOVES);
      group.add(mesh);
      this.meshes.set(name, mesh);
    }
  }

  begin(): void {
    for (const mesh of this.meshes.values()) mesh.count = 0;
  }

  put(name: Name, at: Vector3, q: Quaternion, x: number, y = x, z = x): void {
    const mesh = this.meshes.get(name)!;
    if (mesh.count >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(mesh.count++, this.m.compose(at, q, this.s.set(x, y, z)));
  }

  end(): void {
    for (const mesh of this.meshes.values()) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    }
  }
}

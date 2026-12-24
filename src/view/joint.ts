import { type Bone, type BufferGeometry, DataTexture, FloatType, type Material, Matrix4, Mesh, type Node, type NodeMaterial, RGBAFormat } from "three/webgpu";
import { Fn, OnObjectUpdate, attribute, cameraViewMatrix, dot, int, ivec2, normalLocal, positionLocal, positionWorld, texture, vec3, vec4 } from "three/tsl";
import { type F1, type F3, type F4, f3, f4 } from "./node.ts";

const ROWS = 3;
const BLANK = new DataTexture(new Float32Array(ROWS * 4), ROWS, 1, RGBAFormat, FloatType);
const into = new Matrix4();
const m = new Matrix4();

export class Joints {
  readonly sheet: DataTexture;
  private readonly rows: Float32Array;
  private frame = -1;

  constructor(readonly bones: readonly Bone[], readonly rest: readonly Matrix4[] = bones.map((b) => b.matrixWorld.clone().invert())) {
    this.rows = new Float32Array(bones.length * ROWS * 4);
    this.sheet = new DataTexture(this.rows, bones.length * ROWS, 1, RGBAFormat, FloatType);
  }

  pose(frame: number, root: Matrix4): void {
    if (frame === this.frame) return;
    this.frame = frame;
    into.copy(root).invert();
    this.bones.forEach((b, i) => {
      const e = m.multiplyMatrices(into, b.matrixWorld).multiply(this.rest[i]!).elements;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < 4; c++) this.rows[(i * ROWS + r) * 4 + c] = e[c * 4 + r]!;
    });
    this.sheet.needsUpdate = true;
  }

  dispose(): void {
    this.sheet.dispose();
  }
}

export class Jointed extends Mesh {
  constructor(shape: BufferGeometry, material: Material, readonly joints: Joints) {
    super(shape, material);
    this.frustumCulled = false;
  }

  dispose(): void {
    this.joints.dispose();
  }
}

export function joint<M extends NodeMaterial>(material: M, swell = 0): M {
  material.positionNode = Fn(() => {
    const sheet = texture(BLANK);
    OnObjectUpdate(({ object, frameId }) => {
      const { joints, matrixWorld } = object as Jointed;
      joints.pose(frameId, matrixWorld);
      sheet.value = joints.sheet;
    });
    const at = int(attribute("skinIndex", "uint") as unknown as F1).mul(ROWS).toConst();
    const rows = Array.from({ length: ROWS }, (_, r) => f4((sheet.load(ivec2(at.add(r), 0)) as unknown as F4).toConst()));
    const by = (v: F4): F3 => f3(vec3(...(rows.map((r) => dot(r, v)) as [F1, F1, F1])));
    normalLocal.assign(by(f4(vec4(normalLocal, 0))));
    const at0 = by(f4(vec4(positionLocal, 1)));
    return swell ? at0.add(normalLocal.mul(swell)) : at0;
  })() as unknown as Node<"vec3">;
  material.setupPositionView = () => cameraViewMatrix.mul(vec4(positionWorld, 1)).xyz as unknown as Node<"vec3">;
  return material;
}

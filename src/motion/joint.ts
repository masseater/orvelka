import {
  Fn,
  OnObjectUpdate,
  attribute,
  cameraViewMatrix,
  dot,
  int,
  ivec2,
  normalLocal,
  positionLocal,
  positionWorld,
  texture,
  vec3,
  vec4,
} from "three/tsl";
import {
  DataTexture,
  FloatType,
  Matrix4,
  Mesh,
  RGBAFormat,
  Sphere,
  Vector3,
  type Bone,
  type BufferGeometry,
  type Material,
  type Node,
  type NodeMaterial,
} from "three/webgpu";
import { f3, f4, type F1, type F3, type F4 } from "#/render/index.ts";

const ROWS = 3;
const BLANK = new DataTexture(new Float32Array(ROWS * 4), ROWS, 1, RGBAFormat, FloatType);
const into = new Matrix4();
const m = new Matrix4();
const v = new Vector3();
const BELLY = 9;
const SPARE = 1.1;

export function reachOf(shape: BufferGeometry, rest: readonly Matrix4[]): number[] {
  const [at, bone] = [shape.getAttribute("position"), shape.getAttribute("skinIndex")];
  const reach = rest.map(() => 0);
  for (let i = 0; i < at.count; i++) {
    const b = bone.getX(i);
    reach[b] = Math.max(
      reach[b]!,
      v.fromBufferAttribute(at, i).applyMatrix4(rest[b]!).length() * SPARE,
    );
  }
  return reach;
}

export class Joints {
  readonly bones: readonly Bone[];
  readonly rest: readonly Matrix4[];
  private readonly reach: readonly number[];
  readonly sheet: DataTexture;
  private readonly rows: Float32Array;
  private frame = -1;

  constructor(bones: readonly Bone[], rest: readonly Matrix4[], reach: readonly number[] = []) {
    this.bones = bones;
    this.rest = rest;
    this.reach = reach;
    this.rows = new Float32Array(bones.length * ROWS * 4);
    this.sheet = new DataTexture(this.rows, bones.length * ROWS, 1, RGBAFormat, FloatType);
  }

  pose(frame: number, root: Matrix4): void {
    if (frame === this.frame) return;
    this.frame = frame;
    into.copy(root).invert();
    this.bones.forEach((b, i) => {
      const e = m.multiplyMatrices(into, b.matrixWorld).multiply(this.rest[i]!).elements;
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < 4; c++) this.rows[(i * ROWS + r) * 4 + c] = e[c * 4 + r]!;
    });
    this.sheet.needsUpdate = true;
  }

  span(from: Vector3): number {
    const { bones, reach } = this;
    let far = 0;
    for (let i = 0; i < bones.length; i++) {
      if (!reach[i]) continue;
      const e = bones[i]!.matrixWorld.elements;
      const x = e[12]! - from.x,
        y = e[13]! - from.y,
        z = e[14]! - from.z;
      far = Math.max(
        far,
        Math.sqrt(x * x + y * y + z * z) +
          reach[i]! * Math.sqrt(e[0]! * e[0]! + e[1]! * e[1]! + e[2]! * e[2]!),
      );
    }
    return far;
  }

  dispose(): void {
    this.sheet.dispose();
  }
}

export class Jointed extends Mesh {
  readonly joints: Joints;
  boundingSphere = new Sphere(new Vector3(0, BELLY, 0), Infinity);
  private frozen = false;

  constructor(shape: BufferGeometry, material: Material, joints: Joints) {
    super(shape, material);
    this.joints = joints;
  }

  freeze(): void {
    this.frozen = false;
    this.updateMatrixWorld(true);
    this.frozen = true;
    this.boundingSphere.radius = this.joints.span(
      v.copy(this.boundingSphere.center).applyMatrix4(this.matrixWorld),
    );
  }

  override updateMatrixWorld(force?: boolean): void {
    if (!this.frozen) super.updateMatrixWorld(force);
  }

  override dispose(): void {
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
    const at = int(attribute("skinIndex", "uint") as unknown as F1)
      .mul(ROWS)
      .toConst();
    const rows = Array.from({ length: ROWS }, (_, r) =>
      f4((sheet.load(ivec2(at.add(r), 0)) as unknown as F4).toConst()),
    );
    const by = (v: F4): F3 => f3(vec3(...(rows.map((r) => dot(r, v)) as [F1, F1, F1])));
    normalLocal.assign(by(f4(vec4(normalLocal, 0))));
    const at0 = by(f4(vec4(positionLocal, 1)));
    return swell ? at0.add(normalLocal.mul(swell)) : at0;
  })() as unknown as Node<"vec3">;
  material.setupPositionView = () =>
    cameraViewMatrix.mul(vec4(positionWorld, 1)).xyz as unknown as Node<"vec3">;
  return material;
}

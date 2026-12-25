import { Bone, type BufferGeometry, type Camera, Frustum, LOD, Matrix4, Sphere, Vector3 } from "three/webgpu";
import type { MechModel } from "../mech/build.ts";
import { refine } from "../mech/index.ts";
import { uniform } from "three/tsl";
import { HAZY, pierce } from "./air.ts";
import { ghostMaterial, stamped } from "./contour.ts";
import { density } from "./density.ts";
import { Jointed, Joints, joint, reachOf } from "./joint.ts";
import { type MechUniforms, mechMaterial, prismatic } from "./material.ts";
import type { F1 } from "./node.ts";

export interface MechRig {
  model: MechModel;
  mesh: Jointed;
  bones: Record<string, Bone>;
  uniforms: MechUniforms;
  code: { value: number };
  ghost: Jointed;
  sight: Sight;
}

interface Watched {
  _onChange(told: () => void): void;
}

const CAST = 1;
const NEAR = 19;
const FAR = 9;
const SLACK = 1.12;
export const RANKS = 3;

export const isClose = (camera: Camera, at: Vector3): boolean => density(camera) > NEAR * camera.position.distanceTo(at);

const [onto, cone, bulk] = [new Matrix4(), new Frustum(), new Sphere(new Vector3(), 24)];
export function isSeen(camera: Camera, at: Vector3): boolean {
  cone.setFromProjectionMatrix(onto.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
  bulk.center.copy(at).y += 9;
  return cone.intersectsSphere(bulk);
}

export class Sight extends LOD {
  private rank = RANKS - 1;
  private readonly mesh: Jointed;
  readonly shapes: BufferGeometry[];

  constructor(mesh: Jointed, shapes: BufferGeometry[]) {
    super();
    this.mesh = mesh;
    this.shapes = shapes;
  }

  pin(rank: number): void {
    this.autoUpdate = false;
    this.rank = rank;
    this.swap();
  }

  hold(): () => void {
    const { rank } = this;
    return () => {
      this.pin(rank);
      this.autoUpdate = true;
    };
  }

  override update(camera: Camera): void {
    const e = camera.matrixWorld.elements, m = this.mesh.matrixWorld.elements;
    const scale = density(camera) / Math.max(1, Math.hypot(e[12]! - m[12]!, e[13]! - m[13]! - 9, e[14]! - m[14]!));
    const want = (k: number): number => (scale * k > NEAR ? 2 : scale * k > FAR ? 1 : 0);
    if (want(SLACK) < this.rank) this.rank = want(SLACK);
    else if (want(1 / SLACK) > this.rank) this.rank = want(1 / SLACK);
    this.swap();
  }

  private swap(): void {
    const g = this.shapes[Math.max(0, this.shapes.length - 1 - this.rank)]!;
    if (this.mesh.geometry !== g) this.mesh.geometry = g;
  }
}

export function createRig(model: MechModel): MechRig {
  const { material, uniforms } = mechMaterial(model.sheet, model.levels[0]!.getAttribute("aSurf").normalized ? 2 : 1, prismatic(model.levels.at(-1)!));
  const code = uniform(1);
  material.mrtNode = stamped(code as unknown as F1);
  pierce(material, HAZY);
  const bones: Record<string, Bone> = {};
  const list = model.bones.map((d) => {
    const b = new Bone();
    (b.quaternion as unknown as Watched)._onChange(() => {});
    b.name = d.name;
    b.position.set(...d.at);
    bones[d.name] = b;
    if (d.parent) bones[d.parent]!.add(b);
    return b;
  });
  const roots = list.filter((b) => !b.parent);
  for (const b of roots) b.updateMatrixWorld(true);
  const far = model.levels.at(-1)!;
  const rest = list.map((b) => b.matrixWorld.clone().invert());
  const joints = new Joints(list, rest, (model.reach ??= reachOf(far, rest)));
  const mesh = new Jointed(model.levels[0]!, joint(material), joints);
  mesh.add(...roots);
  mesh.receiveShadow = true;
  const caster = new Jointed(far, material, joints);
  caster.castShadow = true;
  caster.layers.set(CAST);
  const ghost = new Jointed(far, joint(ghostMaterial()), joints);
  caster.boundingSphere = ghost.boundingSphere = mesh.boundingSphere;
  mesh.add(caster, ghost);
  ghost.visible = false;
  mesh.renderOrder = 2;
  ghost.renderOrder = 3;
  const sight = new Sight(mesh, model.levels);
  mesh.add(sight);
  if (!import.meta.env.SSR) refine(model.id).catch((e: unknown) => console.warn(e));
  return { model, mesh, bones, uniforms, code: code as unknown as { value: number }, ghost, sight };
}

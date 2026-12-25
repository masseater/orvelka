import { Matrix4, Quaternion, Vector3, type Bone } from "three/webgpu";
import { clamp } from "#/math.ts";

export const SIDE = { L: 1, R: -1 } as const;
export type Side = "L" | "R";

const X = new Vector3(1, 0, 0);
const v = new Vector3();
const e = new Vector3();
const a = new Vector3();
const b = new Vector3();
const c = new Vector3();
const h = new Vector3();
const m = new Matrix4();
const m2 = new Matrix4();
const q = new Quaternion();
const q2 = new Quaternion();

export interface LegPose {
  hip: Quaternion;
  knee: number;
  foot: Quaternion;
}
export const legPose = (): LegPose => ({ hip: new Quaternion(), knee: 0, foot: new Quaternion() });

export class LegReach {
  readonly hipAt: Vector3;
  readonly kneeAt: Vector3;
  readonly ankleAt: Vector3;
  readonly thigh: number;
  readonly shin: number;
  readonly near: number;
  readonly far: number;
  constructor(hipAt: Vector3, kneeAt: Vector3, ankleAt: Vector3, tightest: number) {
    this.hipAt = hipAt;
    this.kneeAt = kneeAt;
    this.ankleAt = ankleAt;
    this.thigh = kneeAt.length();
    this.shin = ankleAt.length();
    this.near = Math.sqrt(
      this.thigh ** 2 + this.shin ** 2 + 2 * this.thigh * this.shin * Math.cos(tightest),
    );
    this.far = this.thigh + this.shin - 0.03;
  }

  solve(
    at: Vector3,
    turn: Quaternion,
    ankle: Vector3,
    foot: Quaternion,
    out: number,
    to: LegPose,
  ): void {
    v.copy(ankle).sub(at).applyQuaternion(q.copy(turn).invert());
    a.copy(this.bent(v.length(), to)).normalize();
    v.normalize();
    b.set(0, 0, 1).addScaledVector(a, -a.z).normalize();
    m.makeBasis(a, b, c.crossVectors(a, b));
    h.set(Math.cos(out), 0, -Math.sin(out));
    b.crossVectors(v, h).normalize();
    m2.makeBasis(v, b, c.crossVectors(v, b));
    to.hip.setFromRotationMatrix(m2.multiply(m.transpose()));
    this.settle(turn, foot, to);
  }

  shift(at: Vector3, turn: Quaternion, ankle: Vector3, foot: Quaternion, to: LegPose): void {
    v.copy(ankle).sub(at).applyQuaternion(q.copy(turn).invert());
    const now = this.bent(v.length(), to).applyQuaternion(to.hip);
    to.hip.premultiply(q.setFromUnitVectors(now.normalize(), v.normalize()));
    this.settle(turn, foot, to);
  }

  private bent(far: number, to: LegPose): Vector3 {
    const { thigh, shin } = this;
    const d = clamp(far, this.near, this.far);
    to.knee =
      Math.PI - Math.acos(clamp((thigh * thigh + shin * shin - d * d) / (2 * thigh * shin), -1, 1));
    return e.copy(this.ankleAt).applyQuaternion(q2.setFromAxisAngle(X, to.knee)).add(this.kneeAt);
  }

  private settle(turn: Quaternion, foot: Quaternion, to: LegPose): void {
    to.foot.copy(turn).multiply(to.hip).multiply(q2).invert().multiply(foot);
  }
}

export function chain(bone: Bone, out: Matrix4): Matrix4 {
  out.identity();
  for (let o = bone; o && o.name !== "root"; o = o.parent as Bone) {
    o.updateMatrix();
    out.premultiply(o.matrix);
  }
  return out;
}

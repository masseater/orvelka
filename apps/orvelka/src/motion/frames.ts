import { Quaternion, type Bone } from "three/webgpu";
import type { Base } from "./body.ts";
import { mix } from "./keyframes.ts";
import type { MechRig } from "./rig.ts";

const FIELDS = 8;
const Q = new Quaternion();

interface Shot extends Base {
  bones: Float32Array;
  heat: number;
}

export class Frames {
  readonly rig: MechRig;
  was: Shot;
  now: Shot;
  private readonly list: Bone[];

  constructor(rig: MechRig) {
    this.rig = rig;
    this.list = rig.model.bones.map((b) => rig.bones[b.name]!);
    const shot = (): Shot => ({
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      heat: 0,
      bones: new Float32Array(this.list.length * FIELDS),
    });
    this.was = shot();
    this.now = shot();
  }

  mirror(o: Frames): void {
    for (const k of ["was", "now"] as const) {
      const { bones, ...rest } = o[k];
      Object.assign(this[k], rest);
      this[k].bones.set(bones);
    }
  }

  base(alpha: number): Base {
    const { was: a, now: b } = this;
    return {
      x: mix(a.x, b.x, alpha),
      y: mix(a.y, b.y, alpha),
      z: mix(a.z, b.z, alpha),
      yaw: mix(a.yaw, b.yaw, alpha),
    };
  }

  protected capture(fresh: boolean): void {
    const { bones } = this.now;
    this.list.forEach((b, i) => {
      b.quaternion.toArray(bones, i * FIELDS);
      b.position.toArray(bones, i * FIELDS + 4);
      bones[i * FIELDS + 7] = b.scale.x;
    });
    if (!fresh) return;
    this.was.bones.set(bones);
    this.was.heat = this.now.heat;
  }

  apply(alpha: number): void {
    const a = this.was.bones;
    const c = this.now.bones;
    this.list.forEach((b, n) => {
      const i = n * FIELDS;
      if (alpha >= 1) b.quaternion.fromArray(c, i);
      else {
        b.quaternion.fromArray(a, i);
        b.quaternion.slerp(Q.fromArray(c, i), alpha);
      }
      b.position.set(
        mix(a[i + 4]!, c[i + 4]!, alpha),
        mix(a[i + 5]!, c[i + 5]!, alpha),
        mix(a[i + 6]!, c[i + 6]!, alpha),
      );
      b.scale.setScalar(mix(a[i + 7]!, c[i + 7]!, alpha));
    });
    this.rig.uniforms.heat.value = mix(this.was.heat, this.now.heat, alpha);
  }
}

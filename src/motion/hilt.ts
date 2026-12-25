import { Quaternion, Vector3 } from "three/webgpu";
import type { Kit } from "./kit.ts";
import type { Side } from "./leg.ts";
import type { Grip } from "./perform.ts";

const EDGE = 0.68;
const HEAD = 0.9;
const SKEW = 0.3;
const SABRE = 11;
const UP = new Vector3(0, 1, 0);

export class Hilt {
  private readonly kit: Kit;
  private readonly staff: boolean;
  private readonly edge: Record<Side, number>;

  constructor(kit: Kit) {
    this.kit = kit;
    const { muzzles, id } = kit.rig.model;
    this.staff = kit.body.butt < -4;
    this.edge = {
      R:
        ((muzzles["blade"]?.at[2] ?? 0) + (id === "halyard" ? SABRE : 0)) *
        (this.staff ? HEAD : EDGE),
      L: (muzzles["gunL"]?.at[2] ?? 0) * EDGE,
    };
  }

  to(plan: Grip, side: Side, at: Vector3): Vector3 {
    return this.kit.body.local(at).addScaledVector(this.bearing(plan), -this.edge[side]);
  }

  across(plan: Grip, off: Vector3, d: Vector3, k: number): Vector3 {
    const fix = new Quaternion().setFromUnitVectors(
      plan.d,
      off.addScaledVector(this.bearing(plan), this.edge.R).normalize(),
    );
    return d.clone().applyQuaternion(new Quaternion().slerp(fix, k)).normalize();
  }

  private bearing(plan: Grip): Vector3 {
    return this.staff ? plan.d.clone().applyAxisAngle(UP, SKEW) : plan.d;
  }
}

import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { ease } from "./keyframes.ts";
import type { Kit } from "./kit.ts";
import { SIDE, type Side } from "./leg.ts";
import type { Palm, Pressed } from "./posing.ts";

const BOTH = ["L", "R"] as const;
const PALM = 1.25;

export class Palms {
  private readonly kit: Kit;
  private readonly palm: Record<Side, Palm> = {
    L: { k: 0, out: 0, fore: 0 },
    R: { k: 0, out: 0, fore: 0 },
  };

  constructor(kit: Kit) {
    this.kit = kit;
  }

  tick(pressed: Pressed | undefined, jumped: boolean): void {
    for (const m of BOTH) {
      const { k, ...at } = pressed?.[m] ?? { k: 0 };
      const palm = this.palm[m];
      Object.assign(palm, { k: jumped ? k : palm.k + clamp(k - palm.k, -0.2, 0.25) }, at);
    }
  }

  press(floor: number): void {
    for (const m of BOTH) this.plant(m, floor);
  }

  private plant(side: Side, floor: number): void {
    const { k, out, fore } = this.palm[side];
    if (k < 0.02) return;
    const { rig, body } = this.kit;
    const root = rig.bones["root"]!;
    const { x, z } = body
      .spot(`shoulder${side}`)
      .applyQuaternion(root.quaternion)
      .add(root.position);
    body.touch(
      side,
      body.local(new Vector3(x + SIDE[side] * out, floor + PALM, z + fore)),
      ease(k),
    );
  }
}

import { Vector3 } from "three/webgpu";
import { meleeOf, type Fighter } from "#/sim/index.ts";
import type { Base } from "./body.ts";
import type { Kit } from "./kit.ts";

const DEEP = 2.3;
const HEART = 9;
const SINK = 1.5;

export class Prey {
  foe: Vector3 | null = null;
  deep = DEEP;
  readonly heart = new Vector3(0, HEART + SINK, 0);
  private readonly kit: Kit;
  private struck = false;

  constructor(kit: Kit) {
    this.kit = kit;
  }

  depth(front: boolean): number {
    return this.kit.body.depth(front);
  }

  seek(
    f: Fighter,
    t: Fighter | null,
    o: Prey | undefined,
    { me, held }: { me: Base; held: number },
  ): { mark: Vector3 | null; live: Vector3 | null } {
    const stage = f.meleePhase === 1 ? meleeOf(f)?.stages[f.meleeStage] : undefined;
    const live = t && this.centre(f, t, me, o);
    if (!stage || f.moveFrame < stage.start) this.struck = false;
    if (!t) this.foe = null;
    else if (
      !this.foe ||
      !stage ||
      (held <= 1 && (stage.active > 8 || (f.moveFrame <= stage.start && !this.struck)))
    ) {
      this.foe = live;
      this.deep = o ? o.depth(Math.cos(t.yaw - f.yaw) < 0) : DEEP;
    }
    this.struck ||= held > 0 && !!stage;
    return { mark: this.foe?.clone() ?? null, live: live?.clone() ?? null };
  }

  private centre(f: Fighter, t: Fighter, me: Base, o?: Prey): Vector3 {
    const at = o ? o.heart : { x: 0, y: HEART + SINK, z: 0 };
    const [dx, dz] = [t.x + at.x - me.x, t.z + at.z - me.z];
    const [s, c] = [Math.sin(me.yaw), Math.cos(me.yaw)];
    return new Vector3(dx * c - dz * s, t.y + at.y - SINK - f.y, dx * s + dz * c);
  }

  beat(yaw: number): void {
    const { rig, body } = this.kit;
    const root = rig.bones["root"]!;
    const { x, y, z } = body.spot("chest").applyQuaternion(root.quaternion).add(root.position);
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    this.heart.set(x * c + z * s, y, z * c - x * s);
  }
}

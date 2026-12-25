import { Matrix4, Quaternion, Vector3 } from "three/webgpu";
import { clamp, wrap } from "#/math.ts";
import { heartOf, surfaceAt, type Fighter, type World } from "#/sim/index.ts";
import { mix, settle } from "./keyframes.ts";
import type { Kit } from "./kit.ts";
import { chain } from "./leg.ts";
import type { Pose } from "./pose.ts";

export interface Sighting {
  y: number;
  p: number;
  on: number;
}

export class Gaze {
  private readonly kit: Kit;
  private readonly head = { x: 0, y: 0, k: 0, vx: 0, vy: 0 };

  constructor(kit: Kit) {
    this.kit = kit;
  }

  sight(w: World, f: Fighter, t: Fighter | undefined, yaw: number): Sighting {
    const beam =
      f.action?.move === "free" && !f.turnedAround
        ? w.shots.find(
            (s) =>
              s.owner === f.slot && s.source === f.action!.id && s.spec.kind === "laser" && !s.dead,
          )
        : undefined;
    if (beam)
      return {
        y: clamp(wrap(Math.atan2(beam.vx, beam.vz) - yaw), -2.1, 2.1),
        p: Math.atan2(beam.vy, Math.hypot(beam.vx, beam.vz)),
        on: 1,
      };
    if (!t) return { y: 0, p: 0, on: 0 };
    const dx = t.x - f.x;
    const dz = t.z - f.z;
    const eye = this.kit.body.rest["pelvis"]!.y + 3.6;
    const heart = t.y + heartOf(t);
    const high = f.action?.spawns?.[0]?.shot.mirror
      ? 2 * surfaceAt(w.stage, t.x, t.z) - heart
      : heart;
    return {
      y: clamp(wrap(Math.atan2(dx, dz) - yaw), -2.1, 2.1),
      p: Math.atan2(high - f.y - eye, Math.max(5, Math.hypot(dx, dz))),
      on: 1,
    };
  }

  turn(p: Pose, sight: Sighting, look: number): void {
    const { head: h } = this;
    const { rig, style, body } = this.kit;
    const chest = rig.bones["root"]!.quaternion.clone().multiply(
      new Quaternion().setFromRotationMatrix(chain(rig.bones["chest"]!, new Matrix4())),
    );
    const dir = new Vector3(
      Math.sin(sight.y) * Math.cos(sight.p),
      Math.sin(sight.p),
      Math.cos(sight.y) * Math.cos(sight.p),
    ).applyQuaternion(chest.invert());
    const want = {
      y: clamp(Math.atan2(dir.x, dir.z), -1.15, 1.15),
      x: clamp(-Math.asin(clamp(dir.y, -1, 1)), -0.95, 0.6),
    };
    h.k += (look * sight.on - h.k) * 0.16;
    const w0 = 17 * style.heavy;
    const [x, vx] = settle(h.x - want.x, h.vx, w0, 0.85);
    const [y, vy] = settle(h.y - want.y, h.vy, w0, 0.85);
    Object.assign(h, { x: want.x + x, y: want.y + y, vx, vy });
    const hx = mix(p.headX, h.x, h.k);
    const hy = mix(p.headY, h.y, h.k);
    body.set("neck", hx * 0.35, hy * 0.35, p.headZ * 0.4);
    body.set("head", hx * 0.65, hy * 0.65, p.headZ * 0.6);
  }
}

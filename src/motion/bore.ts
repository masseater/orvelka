import { Vector3 } from "three/webgpu";
import { clamp, wrap } from "#/math.ts";
import { lineOfFire, type Fighter, type World } from "#/sim/index.ts";
import { reachOf, trained, type ActionDef } from "#/tuning/index.ts";
import type { Sighting } from "./gaze.ts";
import type { Pose } from "./pose.ts";
import type { Aim } from "./recoil.ts";

const SWIFT = 0.45;
const TWIST = 1.3;
const HIPS = 0.35;
const WAIST = 0.45;

export class Bore {
  private of: ActionDef | null = null;
  way: Vector3 | null = null;
  private yaw = 0;
  private pitch = 0;

  sight(w: World, f: Fighter, seen: Sighting, yaw: number): Sighting {
    const fresh = f.action !== this.of;
    if (fresh) this.way = null;
    this.of = f.action;
    if (!f.action) {
      this.way = null;
      return seen;
    }
    this.way = this.line(w, f) ?? this.way;
    const { up: most, down } = reachOf(f.action);
    const [to, up] = this.way
      ? [
          Math.atan2(this.way.x, this.way.z),
          Math.atan2(this.way.y, Math.hypot(this.way.x, this.way.z)),
        ]
      : [seen.y + yaw, clamp(seen.p, -down, most)];
    this.yaw = fresh ? to : wrap(this.yaw + clamp(wrap(to - this.yaw), -SWIFT, SWIFT));
    this.pitch = fresh ? up : this.pitch + clamp(up - this.pitch, -SWIFT, SWIFT);
    return { y: wrap(this.yaw - yaw), p: this.pitch, on: 1 };
  }

  twist(p: Pose, { y, p: up, trunk, lead, arch }: Aim): void {
    if (trunk < 0.01) return;
    const own = p.waistY + p.chestY;
    const all = own + (clamp(y - lead, -TWIST - HIPS, TWIST + HIPS) || 0) * trunk;
    const most = own * (1 - trunk);
    const turn = clamp(all, -Math.max(TWIST, Math.abs(most)), Math.max(TWIST, Math.abs(most)));
    p.yaw += clamp(all - turn, -HIPS, HIPS);
    p.waistY = turn * WAIST;
    p.chestY = turn * (1 - WAIST);
    p.waistX -= up * arch * WAIST * trunk;
    p.chestX -= up * arch * (1 - WAIST) * trunk;
    const raise = up * (1 - arch) * clamp((arch - 0.2) / 0.4, 0, 1) * trunk;
    p.rx -= raise;
    p.lx -= raise;
  }

  private line(w: World, f: Fighter): Vector3 | null {
    const a = f.action;
    const beams = a
      ? w.shots.filter(
          (s) => s.owner === f.slot && s.source === a.id && s.spec.kind === "laser" && !s.dead,
        )
      : [];
    if (beams.length)
      return beams.reduce((v, s) => v.add(new Vector3(s.vx, s.vy, s.vz)), new Vector3());
    const next = a?.spawns?.find((s) => s.at >= f.moveFrame && trained(s));
    if (!next) return null;
    const { yaw: _, pitch: __, ...straight } = next;
    return new Vector3(...lineOfFire(w, f, straight).way);
  }
}

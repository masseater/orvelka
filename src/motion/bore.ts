import { Vector3 } from "three/webgpu";
import { clamp, wrap } from "#/math.ts";
import { lineOfFire, type Fighter, type World } from "#/sim/index.ts";
import { reachOf, trained, type ActionDef } from "#/tuning/index.ts";
import type { Sighting } from "./gaze.ts";
import type { Bow } from "./body.ts";
import type { Pose, Style } from "./pose.ts";
import type { Aim } from "./recoil.ts";

const SWIFT = 0.45;
const TWIST = 1.3;
const HIPS = 0.35;
const WAIST = 0.45;
const RIGID = [0.5, 0.36] as const;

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

  twist(p: Pose, { y, trunk, lead }: Aim): void {
    if (trunk < 0.01) return;
    const own = p.waistY + p.chestY;
    const all = own + (clamp(y - lead, -TWIST - HIPS, TWIST + HIPS) || 0) * trunk;
    const most = own * (1 - trunk);
    const turn = clamp(all, -Math.max(TWIST, Math.abs(most)), Math.max(TWIST, Math.abs(most)));
    p.yaw += clamp(all - turn, -HIPS, HIPS);
    p.waistY = turn * WAIST;
    p.chestY = turn * (1 - WAIST);
  }

  bow(p: Pose, { y, p: up, trunk, arch, toss }: Aim, { stoop, gunBody }: Style): Bow {
    const [back, down] = gunBody ? RIGID : [Infinity, stoop ?? Infinity];
    const bent = p.waistX + p.chestX;
    const lean = clamp(up * arch * trunk, Math.min(0, bent - down), Math.max(0, bent + back));
    const arms = (up * trunk - lean) * toss;
    return { y, waist: lean * WAIST, chest: lean * (1 - WAIST), arms };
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

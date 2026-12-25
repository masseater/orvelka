import { bySlot } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import type { Hearing } from "./hearing.ts";
import { burning } from "./impact.ts";

const SKIRT = { reach: 15, slack: 1.6, gap: 0.06, least: 0.45, keep: 512 };
const PARKED: ReadonlySet<string> = new Set(["laser", "mine", "wall", "drone", "fog", "pool"]);

export class Skirts {
  private passed = new Set<number>();

  tick({ w, desk, ears }: Hearing): void {
    for (const s of w.shots) {
      if (s.dead || PARKED.has(s.spec.kind) || this.passed.has(s.id)) continue;
      const v = Math.hypot(s.vx, s.vy, s.vz);
      if (v < 1) continue;
      for (const e of ears) {
        const f = bySlot(w, e.slot)!;
        if (f.team === s.team || f.hp <= 0 || s.hitMask & (1 << f.slot)) continue;
        const [x, y, z] = [s.x - f.x, s.y - f.y - SYSTEM.body.center, s.z - f.z];
        const past = (x * s.vx + y * s.vy + z * s.vz) / v;
        if (past < 0 || past > v * SKIRT.slack) continue;
        const [dx, dy, dz] = [x - (s.vx / v) * past, y - (s.vy / v) * past, z - (s.vz / v) * past];
        const miss = Math.hypot(dx, dy, dz);
        if (miss > SKIRT.reach) continue;
        this.passed.add(s.id);
        const hot = burning(s.source, s.spec.look);
        if (!desk.once(`skirt${hot}${e.slot}`, SKIRT.gap)) break;
        const side = -Math.sin(Math.atan2(dx, dz) - e.heading) * Math.min(1, miss / 4);
        desk.play(
          hot ? "sear" : "whizz",
          desk.bus({ pan: ears.length > 1 ? e.bias : side * 0.9, far: 0, vol: 1 }, desk.own, 0.4),
          { gain: 1 - (miss / SKIRT.reach) * (1 - SKIRT.least) },
        );
        break;
      }
    }
    if (this.passed.size > SKIRT.keep)
      this.passed = new Set([...this.passed].slice(-SKIRT.keep / 2));
  }

  clear(): void {
    this.passed.clear();
  }
}

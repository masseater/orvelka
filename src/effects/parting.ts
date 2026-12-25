import type { Actor, Floats } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import { groundAt, type Fighter, type World } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";

export function part(
  kit: Kit,
  w: World,
  f: Fighter,
  a: Actor,
  { left, docked, away }: Pick<Floats, "left" | "docked" | "away">,
  [root, arm] = ["elbow", "float"],
): void {
  if (left.length || docked.length) a.place(w, f, 1);
  for (const n of left) {
    const p = a.point(`@${root}${n}`);
    const way: V = [
      Math.sin(f.yaw + (n === "L" ? 1.2 : -1.2)),
      0.35,
      Math.cos(f.yaw + (n === "L" ? 1.2 : -1.2)),
    ];
    kit.sparks(xyz(p), 9, 1.7, { way, spread: 0.6, life: 15, size: 0.13 });
    kit.puffs(xyz(p), 5, {
      stage: w.stage,
      size: 1.5,
      speed: 0.5,
      up: 0.2,
      alpha: 0.5,
      life: 26,
    });
    kit.quake(p.x, p.y, p.z, 0.3, f.slot);
  }
  for (const n of docked) {
    const p = a.point(`@${arm}${n}`);
    kit.glows.add(GLOW.star, {
      at: xyz(p),
      size: 3.4,
      color: [7, 5.4, 3],
      life: 4,
      hold: 0.5,
      front: 2,
    });
    kit.sparks(xyz(p), 12, 1.5, {
      life: 17,
      size: 0.14,
      floor: groundAt(w.stage, p.x, p.z, p.y),
    });
    kit.quake(p.x, p.y, p.z, 0.45, f.slot);
  }
  if (away > 0.9 && w.frame % 5 === 0)
    for (const n of ["@floatL", "@floatR"]) {
      const p = a.point(n);
      const g = groundAt(w.stage, p.x, p.z, p.y);
      if (p.y - g < 16)
        kit.puffs([p.x, g, p.z], 2, {
          stage: w.stage,
          size: 1.6,
          speed: 0.5,
          alpha: 0.3,
          life: 30,
          ring: 1.4,
        });
    }
}

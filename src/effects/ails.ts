import { ease, type Actor } from "#/motion/index.ts";
import { ST, type Fighter, type World } from "#/sim/index.ts";
import { LIMBS } from "./fighters.ts";
import { scorched } from "./fire.ts";
import type { Kit } from "./kit.ts";

function zap(kit: Kit, w: World, a: Actor): void {
  const step = Math.floor(w.frame / 2);
  const dice = (k: number): number => {
    const v = Math.sin(step * 12.9898 + k * 78.233 + a.slot * 3.7) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let i = 0; i < 4; i++) {
    const p = a.point(LIMBS[Math.floor(dice(i) * LIMBS.length)]!);
    const q = a.point(LIMBS[Math.floor(dice(i + 9) * LIMBS.length)]!);
    if (p.distanceTo(q) < 2) continue;
    const pts = Array.from({ length: 7 }, (_, k) => {
      const u = k / 6;
      const jut = Math.sin(u * Math.PI) * 2.2;
      return {
        x: p.x + (q.x - p.x) * u + (dice(i * 31 + k) - 0.5) * jut,
        y: p.y + (q.y - p.y) * u + (dice(i * 37 + k) - 0.5) * jut,
        z: p.z + (q.z - p.z) * u + (dice(i * 41 + k) - 0.5) * jut,
      };
    });
    kit.trails.add(
      pts,
      () => 0.16,
      [3.4, 7.5, 6.4],
      () => 0.95,
    );
  }
}

export function ails(kit: Kit, w: World, f: Fighter, a: Actor): void {
  if (f.state !== ST.stun) return;
  if (f.reaction === "burn")
    scorched(
      kit,
      LIMBS.map((name) => a.point(name)),
      w.frame,
      a.slot * 3,
      ease(f.stateFrame / 5) * (1 - 0.7 * (f.stateFrame / f.stateLength)),
    );
  else if (f.reaction !== "kneel" && f.reaction !== "hold") zap(kit, w, a);
}

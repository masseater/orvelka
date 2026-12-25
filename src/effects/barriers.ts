import type { Actor } from "#/motion/index.ts";
import { ST, barrierOf, type Fighter, type World } from "#/sim/index.ts";
import type { Kit } from "./kit.ts";
import { ARC, type Edge } from "./trails.ts";

function ward(kit: Kit, w: World, f: Fighter, a: Actor, round: boolean): void {
  const { arcs, sides } = kit;
  if (round) {
    const rows = Array.from({ length: 25 }, (_, i): Edge => {
      const u = (i / 24) * Math.PI * 2 + w.frame * 0.04;
      const wide = 8.6 + Math.sin(u * 5) * 0.3;
      return {
        a: [a.at.x + Math.sin(u) * wide, a.at.y + 0.6, a.at.z + Math.cos(u) * wide],
        b: [a.at.x + Math.sin(u) * wide * 0.72, a.at.y + 9, a.at.z + Math.cos(u) * wide * 0.72],
      };
    });
    return arcs.add(rows, sides.tone(f.team, 1.6, 0.25), ARC.wall, 0.4, () => 0.9);
  }
  const [s, k] = [Math.sin(a.yaw), Math.cos(a.yaw)];
  for (const side of [-1, 1]) {
    const rows = Array.from({ length: 11 }, (_, i): Edge => {
      const u = i / 10;
      const y = a.at.y + 1 + u * 17;
      const sx = side * (0.6 + u * 1.6);
      const fz = 8.5 - (u - 0.45) ** 2 * 7;
      const wide = side * (4.6 + Math.sin(u * 9 + w.frame * 0.7) * 0.6);
      return {
        a: [a.at.x + s * (fz - 7) + k * wide, y, a.at.z + k * (fz - 7) - s * wide],
        b: [a.at.x + s * fz + k * sx * 0.3, y, a.at.z + k * fz - s * sx * 0.3],
      };
    });
    arcs.add(rows, sides.tone(f.team, 1.9, 0.1), ARC.wall, 0.2 + side * 0.1, () => 0.9);
  }
}

function shield({ arcs, sides }: Kit, { team }: Fighter, a: Actor, struck: boolean): void {
  const [s, k] = [Math.sin(a.yaw), Math.cos(a.yaw)];
  const rows = Array.from({ length: 13 }, (_, i): Edge => {
    const u = (i / 12) * 2 - 1;
    const o = u * 6.4;
    const z = 6.5 - u * u * 3.2;
    const [x, q] = [a.at.x + s * z + k * o, a.at.z + k * z - s * o];
    return { a: [x, a.at.y + 1.6, q], b: [x, a.at.y + 17.5, q] };
  });
  const tone = struck ? sides.tone(team, 3.4, 0.4) : sides.tone(team, 1.5, 0.1);
  arcs.add(rows, tone, ARC.wall, 0.6, () => 0.9);
}

export function barriers(kit: Kit, w: World, f: Fighter, a: Actor): void {
  const guard = barrierOf(f);
  if (guard) ward(kit, w, f, a, guard.around === true);
  if (f.state === ST.guard || f.state === ST.guardHit) shield(kit, f, a, f.state === ST.guardHit);
}

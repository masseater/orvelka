import type { Actor, BladeRow } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import type { Fighter } from "#/sim/index.ts";
import { gain, xyz } from "#/vec.ts";
import { SHAFT } from "./beams.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";
import { ARC, spaced, type Edge } from "./trails.ts";

export class Blades {
  private readonly kit: Kit;
  private readonly piercing = new Set<number>();

  constructor(kit: Kit) {
    this.kit = kit;
  }

  tick(f: Fighter, a: Actor): void {
    const row = a.blade.at(-1);
    if (!a.motion.deed?.thrust) this.piercing.delete(a.slot);
    else if (row && !this.piercing.has(a.slot)) {
      this.piercing.add(a.slot);
      this.pierce(f.team, row);
    }
  }

  draw(f: Fighter, a: Actor): void {
    const { beams, trails, arcs, sides } = this.kit;
    if (a.rig.model.id === "halyard" && a.motion.cur.blade > 0.5)
      beams.put(
        xyz(a.point("blade")),
        xyz(a.point("blade", [0, 0, 10.6])),
        0.5,
        sides.tone(f.team, 1.3),
        SHAFT.blade,
        1,
        0.5,
      );
    for (const [list, thick] of [
      [a.blade, 0.95],
      [a.pair, 0.7],
    ] as const)
      for (const n of new Set(list.map((r) => r.stroke))) {
        const rows = list.filter((r) => r.stroke === n).sort((x, y) => y.age - x.age);
        const { age, life, girth } = rows.at(-1)!;
        const fade = Math.min(1, 1.35 - age / life);
        if (girth) {
          const path = rows.map(({ b: [x, y, z] }) => ({ x, y, z }));
          trails.add(
            path,
            (t) => girth * (0.1 + 0.9 * t),
            sides.tone(f.team, 1.5, 0.2),
            (t) => t ** 1.3 * 0.8 * fade,
          );
          trails.add(
            path,
            (t) => girth * 0.36 * t,
            [4.6, 4.3, 3.9],
            (t) => t ** 1.8 * 0.9 * fade,
          );
          continue;
        }
        const root = 0.04;
        const edge = rows.map((r): Edge => ({
          a: [
            r.a[0] + (r.b[0] - r.a[0]) * root,
            r.a[1] + (r.b[1] - r.a[1]) * root,
            r.a[2] + (r.b[2] - r.a[2]) * root,
          ],
          b: r.b,
        }));
        arcs.add(
          edge,
          sides.tone(f.team, 1.7, 0.22),
          ARC.slash,
          a.slot * 0.31 + n * 0.17,
          () => thick * fade,
          5,
        );
        trails.add(
          spaced(
            rows.map((r) => r.b),
            0.6,
          ).map(([x, y, z]) => ({ x, y, z })),
          (t) => 0.08 + 0.4 * t,
          sides.tone(f.team, 1.9, 0.5),
          (t) => t ** 1.3 * thick * fade,
        );
      }
  }

  clear(): void {
    this.piercing.clear();
  }

  private pierce(team: number, { a, b }: BladeRow): void {
    const { kit } = this;
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
    const way: V = [(b[0] - a[0]) / long, (b[1] - a[1]) / long, (b[2] - a[2]) / long];
    const spot = (k: number): V => [b[0] + way[0] * k, b[1] + way[1] * k, b[2] + way[2] * k];
    kit.glows.add(GLOW.streak, {
      at: spot(10),
      vel: gain(way, 0.4),
      size: 0.95,
      color: kit.sides.tone(team, 3, 0.65),
      life: 9,
      drag: 0.92,
      stretch: 30,
      hold: 0.7,
    });
    for (const n of [0, 1])
      kit.glows.add(GLOW.ring, {
        at: spot(1 + n * 6),
        normal: way,
        vel: gain(way, 0.5),
        size: 2.4 - n * 0.9,
        grow: 0.66 - n * 0.2,
        color: kit.sides.tone(team, 1.7, 0.25),
        life: 10,
        delay: n * 2,
        spin: 0,
        hold: 0.95,
      });
  }
}

import type { V } from "#/render/index.ts";
import { GLOW } from "../glows.ts";
import type { Kit } from "../kit.ts";
import { HEAD, LINE } from "../strokes.ts";
import { left, tail, type Sign } from "./flight.ts";
import type { Track } from "./track.ts";

function hoop(kit: Kit, t: Track, normal: V, size: number, grow: number, life: number): void {
  const { x, y, z } = t.pts.at(-1)!;
  kit.glows.add(GLOW.disc, {
    at: [x, y, z],
    normal,
    size,
    grow,
    life,
    color: kit.sides.tone(t.team, 1.35, 0.2),
    alpha: 0.9,
    spin: 0,
    hold: 0.85,
  });
}

export const beam: Sign = {
  keep: 13,
  draw(f) {
    const { kit, t, p, floor, path, fade, side } = f;
    const big = t.spec.radius / 1.2;
    const wide = Math.max(0.48 * big, floor * 0.65);
    tail(
      f,
      LINE.ray,
      0.2,
      path,
      (u) => wide * (0.35 + 0.65 * u),
      (u) => left(f, u) ** 0.85,
      (u) => u ** 1.4,
    );
    const span = Math.max(1.15 * big, floor * 1.25);
    const long = Math.max(3.1 * big, floor * 3.1);
    kit.strokes.head(HEAD.dart, p, t.dir, span, long, side, fade, 1, { lag: 0.3 });
  },
};

export const lance: Sign = {
  keep: 15,
  draw(f) {
    const { kit, t, p, floor, path, fade, side } = f;
    const big = t.spec.radius / 1.2;
    const wide = Math.max(0.95 * big, floor * 1.15);
    tail(
      f,
      LINE.ray,
      0.4,
      path,
      (u) => wide * (0.5 + 0.5 * u),
      (u) => left(f, u) ** 0.7,
      (u) => 0.4 + 0.6 * u,
    );
    const size = Math.max(2.1 * big, floor * 2.3);
    kit.strokes.head(HEAD.star, p, t.dir, size, size * 1.5, side, fade, 1, { lag: 0.2 });
  },
  leave(kit, t) {
    if (t.age % 4 === 1) hoop(kit, t, [t.dir.x, t.dir.y, t.dir.z], 1.75 * t.spec.radius, 0.1, 14);
  },
};

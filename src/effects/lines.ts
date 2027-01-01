import type { V } from "#/render/index.ts";
import type { V3 } from "#/vec.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";
import { frameOf } from "./torrent.ts";

export const REST: V = [0, 0, 0];
export const FRONT = 5;
export const GLINT: V = [5.2, 4.9, 4.3];
export const CHALK: V = [1.7, 1.6, 1.42];

export const along = (p: V, d: V3, k: number): V => [
  p[0] + d[0] * k,
  p[1] + d[1] * k,
  p[2] + d[2] * k,
];

export const spokes = (kit: Kit, way: V, n: number, wild = 0.35): V[] => {
  const [side, up] = frameOf(way);
  const from = kit.r(Math.PI);
  return Array.from({ length: n }, (_, i) => {
    const a = from + ((i + kit.r(wild)) / n) * Math.PI * 2;
    return along(along(REST, side, Math.cos(a)), up, Math.sin(a));
  });
};

export const line = (
  kit: Kit,
  at: V,
  tail: V,
  size: number,
  color: V,
  life: number,
  front = 0,
): void =>
  kit.glows.add(GLOW.streak, {
    at,
    vel: along(REST, tail, -0.005),
    size,
    color,
    life,
    stretch: 100,
    hold: 0.9,
    front,
  });

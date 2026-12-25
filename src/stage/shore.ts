import { clamp } from "#/math.ts";
import type { Soil } from "./loam.ts";
import { KIND, SITE } from "./site.ts";

export type Wet = (x: number, y: number, z: number) => number;

const { cells, side, reach } = SITE;
const TEXEL = 4;
const LEVEL = 1;
const LAP = 1.2;
const POOLED: Record<Soil, (shore: number, kind: number) => number> = {
  crust: (shore, kind) => (kind < (KIND.briny + KIND.crust) / 2 ? shore : -reach),
  silt: (shore) => shore - 2.7,
  slab: () => -reach,
};

export function wetness(site: Uint8Array, soil: Soil): Wet {
  const read = (i: number, k: number, n: number): number =>
    site[(clamp(k, 0, cells - 1) * cells + clamp(i, 0, cells - 1)) * TEXEL + n]! / 255;
  return (x, y, z) => {
    if (y > LEVEL) return 0;
    const [u, v] = [x, z].map((w) => (w / side + 0.5) * cells - 0.5) as [number, number];
    const [i, k] = [Math.floor(u), Math.floor(v)];
    const [s, t] = [u - i, v - k];
    const row = (j: number): number => read(i, j, 0) * (1 - s) + read(i + 1, j, 0) * s;
    const shore = (row(k) * (1 - t) + row(k + 1) * t - 0.5) * 2 * reach;
    const deep = POOLED[soil](shore, read(Math.round(u), Math.round(v), 1));
    return clamp(0.5 + deep / LAP, 0, 1);
  };
}

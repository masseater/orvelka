import { clamp } from "#/math.ts";
import type { Pool } from "#/render/index.ts";
import { PLANE } from "./chart.ts";
import type { Soil } from "./loam.ts";
import { KIND, SITE } from "./site.ts";

export type Wet = (x: number, y: number, z: number) => number;

const { cells, side, reach } = SITE;
const TEXEL = 4;
const LEVEL = 1;
const LAP = 1.2;
const TILE = 16;

interface Shore {
  deep: (shore: number, kind: number) => number;
  mirrored?: number;
}
const SHORES: Record<Soil, Shore> = {
  crust: {
    deep: (shore, kind) => (kind < (KIND.briny + KIND.crust) / 2 ? shore : -reach),
    mirrored: 1.6,
  },
  silt: { deep: (shore) => shore - 2.7 },
  slab: { deep: () => -reach },
};

const shoreOf = (texel: number): number => (texel - 0.5) * 2 * reach;

export function wetness(site: Uint8Array, soil: Soil): Wet {
  const read = (i: number, k: number, n: number): number =>
    site[(clamp(k, 0, cells - 1) * cells + clamp(i, 0, cells - 1)) * TEXEL + n]! / 255;
  return (x, y, z) => {
    if (y > LEVEL) return 0;
    const [u, v] = [x, z].map((w) => (w / side + 0.5) * cells - 0.5) as [number, number];
    const [i, k] = [Math.floor(u), Math.floor(v)];
    const [s, t] = [u - i, v - k];
    const row = (j: number): number => read(i, j, 0) * (1 - s) + read(i + 1, j, 0) * s;
    const shore = shoreOf(row(k) * (1 - t) + row(k + 1) * t);
    const deep = SHORES[soil].deep(shore, read(Math.round(u), Math.round(v), 1));
    return clamp(0.5 + deep / LAP, 0, 1);
  };
}

export function poolsOf(site: Uint8Array, soil: Soil): Pool[] {
  const { deep, mirrored } = SHORES[soil];
  if (mirrored === undefined) return [];
  const read = (plane: number, i: number, n: number): number =>
    site[(plane * cells * cells + i) * TEXEL + n]! / 255;
  const wet = (x: number, z: number): boolean => {
    const i = z * cells + x;
    const open = read(PLANE.heights, i, 0) === 0;
    return open && deep(shoreOf(read(PLANE.shape, i, 0)), read(PLANE.shape, i, 1)) > -mirrored;
  };
  const span = (n: number): number[] =>
    Array.from({ length: TILE + 2 }, (_, i) => n * TILE + i - 1).filter((i) => i >= 0 && i < cells);
  const place = (n: number): number => ((n * TILE) / cells - 0.5) * side;
  const out: Pool[] = [];
  for (let k = 0; k < cells / TILE; k++) {
    let from = -1;
    for (let j = 0; j <= cells / TILE; j++) {
      const soaked = span(k).some((z) => span(j).some((x) => wet(x, z)));
      if (soaked && from < 0) from = j;
      if (soaked || from < 0) continue;
      out.push([place(from), place(k), place(j), place(k + 1)]);
      from = -1;
    }
  }
  return out;
}

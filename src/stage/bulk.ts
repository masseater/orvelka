import type { BufferGeometry } from "three/webgpu";
import { surfaceAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import type { V3 } from "#/vec.ts";
import type { Mosaic } from "./brittle.ts";

const CELL = 3;
const LAYERS = 24;
const MARGIN = 63;
const LOW = 1.3;
const DENSE = 0.45 * CELL ** 2;
const FINE = CELL / 2;
export const STILL = 0;

export type Obstacle = (x: number, y: number, z: number) => boolean;

export interface Heap {
  host: number;
  start: number;
  count: number;
}
export interface Bulk {
  cells: Uint32Array;
  heaps: Heap[];
}

interface Lattice {
  half: number;
  n: number;
}
const latticeOf = ({ half }: Stage): Lattice => ({
  half: half + MARGIN,
  n: Math.ceil((2 * (half + MARGIN)) / CELL),
});

const columnOf = ({ half, n }: Lattice, x: number, z: number): number =>
  Math.max(Math.abs(x), Math.abs(z)) < half
    ? Math.floor((x + half) / CELL) * n + Math.floor((z + half) / CELL)
    : -1;

export function bulkOf(stage: Stage, near: BufferGeometry, brittle: Mosaic): Bulk {
  const lattice = latticeOf(stage);
  const { half, n } = lattice;
  const middle = (i: number): number => (i + 0.5) * CELL - half;
  const floor = Float32Array.from({ length: n * n }, (_, i) =>
    surfaceAt(stage, middle(Math.floor(i / n)), middle(i % n)),
  );
  const area = new Float32Array(n * n * LAYERS);

  const heaped = (shape: BufferGeometry, start: number, count: number): number[] => {
    const [at, order] = [shape.getAttribute("position").array, shape.getIndex()!.array];
    const touched: number[] = [];
    const corner = (i: number): V3 => {
      const k = order[i]! * 3;
      return [at[k]!, at[k + 1]!, at[k + 2]!];
    };
    for (let i = start; i < start + count; i += 3) {
      const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)];
      const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const whole = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
      const long = Math.max(
        Math.hypot(ux, uy, uz),
        Math.hypot(vx, vy, vz),
        Math.hypot(ux - vx, uy - vy, uz - vz),
      );
      const parts = Math.max(1, Math.ceil(long / FINE));
      const share = whole / parts ** 2;
      for (let p = 0; p < parts; p++)
        for (let q = 0; q < 2 * (parts - p) - 1; q++) {
          const third = q % 2 ? 2 / 3 : 1 / 3;
          const [s, t] = [(p + third) / parts, (Math.floor(q / 2) + third) / parts];
          const y = a[1] + uy * s + vy * t;
          const column = columnOf(lattice, a[0] + ux * s + vx * t, a[2] + uz * s + vz * t);
          if (column < 0 || y - floor[column]! < LOW || y >= LAYERS * CELL) continue;
          const cell = column * LAYERS + Math.floor(y / CELL);
          if (!area[cell]) touched.push(cell);
          area[cell]! += share;
        }
    }
    const full = touched.filter((cell) => area[cell]! >= DENSE);
    for (const cell of touched) area[cell] = 0;
    return full.sort((a, b) => a - b);
  };

  const heaps: Heap[] = [];
  const cells: number[] = [];
  const keep = (host: number, full: readonly number[]): void => {
    heaps.push({ host, start: cells.length, count: full.length });
    for (const cell of full) cells.push(cell);
  };
  keep(STILL, heaped(near, 0, Math.min(near.getIndex()!.count, near.drawRange.count)));
  for (const { host, start, count } of brittle.plots)
    keep(host, heaped(brittle.shape, start, count));
  return { cells: Uint32Array.from(cells), heaps };
}

export function solidOf(
  stage: Stage,
  { cells, heaps }: Bulk,
  stands: (host: number) => boolean,
): Obstacle {
  const lattice = latticeOf(stage);
  const full = new Uint8Array(Math.ceil((lattice.n ** 2 * LAYERS) / 8));
  for (const { host, start, count } of heaps)
    if (host === STILL || stands(host))
      for (let i = start; i < start + count; i++) full[cells[i]! >> 3]! |= 1 << (cells[i]! & 7);
  return (x, y, z) => {
    const column = y >= 0 && y < LAYERS * CELL ? columnOf(lattice, x, z) : -1;
    if (column < 0) return false;
    const cell = column * LAYERS + Math.floor(y / CELL);
    return ((full[cell >> 3]! >> (cell & 7)) & 1) === 1;
  };
}

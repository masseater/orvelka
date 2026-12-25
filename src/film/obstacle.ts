import type { BufferGeometry } from "three/webgpu";
import { surfaceAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";

const CELL = 3;
const LAYERS = 16;
const MARGIN = 63;
const LOW = 1.3;

export type Obstacle = (x: number, y: number, z: number) => boolean;

export function obstaclesOf(stage: Stage, shapes: readonly BufferGeometry[]): Obstacle {
  const half = stage.half + MARGIN;
  const n = Math.ceil((half * 2) / CELL);
  const cell = (x: number, z: number): number =>
    Math.max(Math.abs(x), Math.abs(z)) < half
      ? Math.floor((x + half) / CELL) * n + Math.floor((z + half) / CELL)
      : -1;
  const floor = Float32Array.from({ length: n * n }, (_, i) =>
    surfaceAt(stage, (Math.floor(i / n) + 0.5) * CELL - half, ((i % n) + 0.5) * CELL - half),
  );
  const full = new Uint8Array(n * n * LAYERS);
  for (const shape of shapes) {
    const at = shape.getAttribute("position");
    const order = shape.getIndex()!;
    const corner = (i: number): [number, number, number] => {
      const k = order.getX(i);
      return [at.getX(k), at.getY(k), at.getZ(k)];
    };
    for (let i = 0; i < Math.min(order.count, shape.drawRange.count); i += 3) {
      const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)];
      const [u, v] = [b, c].map((q) => [q[0] - a[0], q[1] - a[1], q[2] - a[2]] as const) as [
        readonly [number, number, number],
        readonly [number, number, number],
      ];
      const parts = Math.max(
        1,
        Math.ceil(
          Math.max(
            Math.hypot(...u),
            Math.hypot(...v),
            Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]),
          ) / CELL,
        ),
      );
      for (let p = 0; p <= parts; p++) {
        for (let q = 0; q <= parts - p; q++) {
          const [s, t] = [p / parts, q / parts];
          const k = cell(a[0] + u[0] * s + v[0] * t, a[2] + u[2] * s + v[2] * t);
          const high = k < 0 ? 0 : a[1] + u[1] * s + v[1] * t - floor[k]!;
          if (high > LOW && high < LAYERS * CELL) full[k * LAYERS + Math.floor(high / CELL)] = 1;
        }
      }
    }
  }
  return (x, y, z) => {
    const k = cell(x, z);
    const layer = k < 0 ? -1 : Math.floor((y - floor[k]!) / CELL);
    return layer >= 0 && layer < LAYERS && full[k * LAYERS + layer] === 1;
  };
}

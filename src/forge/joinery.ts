import { TAU } from "#/math.ts";
import { cross, type V3 } from "#/vec.ts";
import { M } from "./kit.ts";
import type { Stop } from "./mesh.ts";
import {
  add,
  box,
  extrude,
  fine,
  move,
  ngon,
  paint,
  patch,
  pose,
  rect,
  turn,
  type Solid,
} from "./sdf.ts";
import { mix, turned } from "./turnery.ts";

const { steel, dark, gun } = M;

export const hexNut = (r: number): Solid =>
  fine(paint(extrude(ngon(6, r), "y", -0.012, r * 0.55), steel), 0);
interface Spot3 {
  at: V3;
  n: V3;
  fore: V3;
  down: V3;
}
export const lie = (s: Solid, p: Spot3): Solid => pose(s, cross(p.n, p.fore), p.n, p.fore, p.at);
export const louvre = (w: number, l: number, n: number, coat: number = gun): Solid =>
  add(
    paint(extrude(rect(w, l, 0.04), "y", -0.03, 0.022, 0.008), coat),
    paint(extrude(rect(w * 0.8, l * 0.86, 0.02), "y", 0, 0.026), dark),
    ...Array.from({ length: n }, (_, i) => mix(-l * 0.74, l * 0.74, i / (n - 1))).map((z) =>
      fine(
        paint(move(turn(box(w * 0.78, 0.01, (l * 0.5) / n, 0.003), 0.6, 0, 0), 0, 0.034, z), coat),
        0,
      ),
    ),
  );
export const tracer = (r: number, y: number): Solid =>
  add(
    turned(
      [
        [0, y - 0.02],
        [r, y - 0.02],
        [r, y + 0.05],
        [0, y + 0.05],
      ],
      M.heat,
    ),
    turned(
      [
        [r * 0.9, y + 0.05],
        [r * 0.94, y - 0.05, 0.01],
        [r * 1.5, y - 0.05, 0.01],
        [r * 1.75, y + 0.05],
      ],
      gun,
    ),
  );
export const wrapped = (
  r: number | ((y: number) => number),
  y0: number,
  y1: number,
  o: {
    cols: number;
    rows?: number;
    turns?: number;
    n?: number;
    ink: (col: number, row: number) => number;
  },
): Solid => {
  const { cols, rows = 1, turns = 0, n = 2, ink } = o,
    k = cols * n,
    tall = rows * Math.max(turns ? 3 : 1, Math.ceil((Math.abs(turns) * 10) / rows));
  return patch(
    (u, v) => {
      const y = mix(y0, y1, v),
        a = (u + turns * v) * TAU,
        q = typeof r === "number" ? r : r(y);
      return [Math.sin(a) * q, y, Math.cos(a) * q];
    },
    {
      u: Array.from({ length: k + 1 }, (_, i): Stop => [i / k, i % n ? 0 : 1]),
      v: Array.from({ length: tall + 1 }, (_, i): Stop => [i / tall, (i * rows) % tall ? 0 : 1]),
      ring: true,
      ink: (u, v) => ink(Math.floor(u * cols), Math.floor(v * rows)),
    },
  );
};

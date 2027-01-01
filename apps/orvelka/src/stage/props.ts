import { DOCK, MAT, hull, merge, rod, slab, tube, type Poly } from "#/mech/index.ts";
import type { Solid } from "#/tuning/index.ts";
import type { V3 } from "#/vec.ts";
import { dice } from "./dice.ts";
import type { StageBuilder } from "./stage-builder.ts";

export const { main, second, accent, frame, steel, rubber, trim, brass, mark, deep } = MAT;

export const { rnd, span, reseed } = dice(1);

export const link = (mat: number): Poly =>
  tube(
    [
      [-0.45, 0, -0.7],
      [-0.45, 0, 0.7],
      [0, 0, 1],
      [0.45, 0, 0.7],
      [0.45, 0, -0.7],
      [0, 0, -1],
      [-0.45, 0, -0.7],
    ],
    0.2,
    mat,
    4,
  );

export function crib(b: StageBuilder, s: Extract<Solid, { t: "box" }>): void {
  const cap = 1.5;
  const rows = Math.max(3, Math.round((s.y1 - cap) / 1.5));
  const h = (s.y1 - cap) / rows;
  const logs: Poly[] = [];
  for (let i = 0; i < rows; i++) {
    const along = i % 2 === 0;
    const len = along ? s.hz : s.hx;
    const wide = along ? s.hx : s.hz;
    const n = Math.max(3, Math.round(wide / 1.9));
    for (let k = 0; k < n; k++) {
      const o = -wide + 0.85 + (k * (wide * 2 - 1.7)) / (n - 1);
      const w = 1.62 + rnd() * 0.1;
      const l = len * 2 - rnd() * 0.5;
      const ring = (y: number) => ({
        y,
        w: along ? w : l,
        d: along ? l : w,
        x: along ? o : 0,
        z: along ? 0 : o,
        c: 0.16,
      });
      logs.push(
        hull([ring(i * h + 0.02), ring((i + 1) * h - 0.04)], rnd() < 0.22 ? second : DOCK.plinth),
      );
    }
  }
  b.place(merge(...logs), [s.x, 0, s.z], s.yaw, { bevel: 0.06 });
  const top = hull(
    [
      { y: s.y1 - cap, w: s.hx * 2, d: s.hz * 2, c: 0.4 },
      { y: s.y1, w: s.hx * 2, d: s.hz * 2, c: 0.4 },
    ],
    second,
  );
  for (const q of top.strips(top.pick([0, 1, 0]), [0, 0, 1], 5)) top.panel(q, 0.3, 0.12, 0.05);
  for (const d of [
    [0, 0, 1],
    [0, 0, -1],
    [1, 0, 0],
    [-1, 0, 0],
  ] as V3[])
    top
      .strips(top.pick(d), d[2] ? [1, 0, 0] : [0, 0, 1], 6)
      .forEach((q) => top.recess(q, 0.2, 0.4));
  b.place(top, [s.x, 0, s.z], s.yaw, { bevel: 0.07 });
  const ties: Poly[] = [];
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      ties.push(
        tube(
          [
            [x * s.hx * 0.62, s.y1 - cap, z * (s.hz + 0.12)],
            [x * s.hx * 0.62, 0, z * (s.hz + 0.12)],
          ],
          0.16,
          steel,
          6,
        ),
        tube(
          [
            [x * (s.hx + 0.12), s.y1 - cap, z * s.hz * 0.6],
            [x * (s.hx + 0.12), 0, z * s.hz * 0.6],
          ],
          0.16,
          steel,
          6,
        ),
      );
  b.place(merge(...ties), [s.x, 0, s.z], s.yaw, { bevel: 0.01 });
}

export function gantry(
  b: StageBuilder,
  s: Extract<Solid, { t: "box" }>,
  other: Extract<Solid, { t: "box" }>,
): void {
  const h = s.y1;
  const list: Poly[] = [];
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      list.push(
        hull(
          [
            { y: 0, w: 1.7, d: 1.7, x: x * 3.4, z: z * 3.4, c: 0.25 },
            { y: h, w: 1.3, d: 1.3, x: x * 3.0, z: z * 3.0, c: 0.25 },
          ],
          accent,
        ),
      );
  for (let y = 3; y < h - 4; y += 7) {
    for (const e of [-1, 1]) {
      list.push(
        rod([e * 3.3, y, -3.2], [e * 3.2, y + 7, 3.1], 0.28, frame, 7),
        rod([-3.2, y, e * 3.3], [3.1, y + 7, e * 3.2], 0.28, frame, 7),
      );
      list.push(
        rod([e * 3.3, y, -3.2], [e * 3.3, y, 3.2], 0.32, accent, 7),
        rod([-3.2, y, e * 3.3], [3.2, y, e * 3.3], 0.32, accent, 7),
      );
    }
  }
  const foot = hull(
    [
      { y: 0, w: 9, d: 9, c: 1 },
      { y: 2.4, w: 9, d: 9, c: 1 },
      { y: 3.2, w: 7.6, d: 7.6, c: 1 },
    ],
    DOCK.plinth,
  );
  foot.panel(foot.pick([0, 0, 1]), 0.4);
  b.place(merge(...list), [s.x, 0, s.z], s.yaw, { bevel: 0.06 });
  b.place(foot, [s.x, 0, s.z], s.yaw, { bevel: 0.1 });
  if (s.x > other.x) return;
  const dx = other.x - s.x;
  const dz = other.z - s.z;
  const len = Math.hypot(dx, dz) + 60;
  const yaw = Math.atan2(dx, dz);
  const at: V3 = [(s.x + other.x) / 2, h, (s.z + other.z) / 2];
  const g = slab(
    [
      [-len / 2, 0],
      [len / 2, 0],
      [len / 2, 5],
      [len / 2 - 6, 7],
      [-len / 2 + 6, 7],
      [-len / 2, 5],
    ],
    6,
    accent,
    { inset: 0.7 },
  );
  for (const d of [1, -1])
    for (const q of g.strips(g.pick([d, 0, 0]), [0, 0, 1], 15)) g.recess(q, 0.6, 1.6, deep);
  g.seam([0, 0.8, 0], [0, 1, 0], 0.7, trim, (n) => Math.abs(n[0]) > 0.7);
  b.place(g, at, yaw, { bevel: 0.1 });
  const cab = hull(
    [
      { y: -6, w: 5, d: 6, c: 0.7 },
      { y: -4, w: 5.6, d: 7, c: 0.7 },
      { y: 0, w: 5.6, d: 7, c: 0.7 },
    ],
    second,
  );
  for (const f of cab.pickAll([0, 0, 1], 0.6)) cab.recess(f, 0.4, 0.3, deep);
  b.place(cab, [at[0] + Math.sin(yaw) * 14, h, at[2] + Math.cos(yaw) * 14], yaw, { bevel: 0.08 });
  const hook = merge(
    rod([0, -18, 0], [0, 0, 0], 0.12, rubber, 6),
    rod([0.9, -18, 0], [0.9, 0, 0], 0.12, rubber, 6),
    hull(
      [
        { y: -21, w: 2.4, d: 1, x: 0.4, c: 0.2 },
        { y: -18, w: 2.4, d: 1, x: 0.4, c: 0.2 },
      ],
      trim,
    ),
    tube(
      [
        [0.4, -21, 0],
        [0.4, -23.5, 0],
        [-0.8, -24.6, 0],
        [-1.8, -23.6, 0],
        [-1.7, -22.8, 0],
      ],
      0.32,
      frame,
      8,
    ),
  );
  b.place(hook, [at[0] - Math.sin(yaw) * 8, h, at[2] - Math.cos(yaw) * 8], yaw, { bevel: 0.03 });
}

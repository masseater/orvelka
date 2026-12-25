import { DOCK, MAT, hull, loft, merge, rod, slab, tube, type Poly } from "#/mech/index.ts";
import type { Solid } from "#/tuning/index.ts";
import type { V2, V3 } from "#/vec.ts";
import { dice } from "./dice.ts";
import type { StageBuilder } from "./stage-builder.ts";

export const { main, second, accent, frame, steel, rubber, trim, brass, mark, deep } = MAT;

export const { rnd, span, reseed } = dice(1);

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
    accent,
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

export function skull(b: StageBuilder, s: Extract<Solid, { t: "box" }>): void {
  const { hx, hz } = s;
  const h = s.y1;
  const at: V3 = [s.x, 0, s.z];
  const soft = (p: Poly): Poly => {
    for (const f of p.faces) f.soft = true;
    return p;
  };
  const round = (n: number, f: (u: number) => V3): V3[] =>
    Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2));
  const dome = loft(
    Array.from({ length: 19 }, (_, k): V3[] => {
      const t = k / 18;
      const z = -hz * 1.15 + t * hz * 2.2;
      const w =
        hx * (0.16 + 0.86 * Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.6)) * (t > 0.9 ? 0.86 : 1);
      const top =
        h * (0.24 + 0.76 * Math.sin(Math.min(1, t * 1.2) * Math.PI * 0.6)) * (t > 0.9 ? 0.9 : 1);
      return round(28, (u) => {
        const c = Math.cos(u);
        const q = Math.sin(u);
        const socket = Math.exp(
          -(((Math.abs(c) - 0.92) / 0.2) ** 2) -
            ((t - 0.42) / 0.13) ** 2 -
            ((q - 0.05) / 0.42) ** 2,
        );
        const brow =
          Math.exp(-(((Math.abs(c) - 0.75) / 0.25) ** 2) - ((t - 0.56) / 0.12) ** 2) *
          Math.max(0, q);
        const ridge = 0.1 * Math.exp(-((c / 0.12) ** 2)) * Math.max(0, q) * Math.sin(t * Math.PI);
        const k0 = 1 - socket * 0.6 + brow * 0.12 + ridge + 0.012 * Math.sin(u * 6 + k);
        return [c * w * k0, top * 0.46 + q * top * 0.54 * k0, z];
      });
    }),
    main,
  );
  b.place(soft(dome), at, s.yaw, { bevel: 0.14 });
  const beam = (path: V3[], r: (t: number) => V2, mat: number): Poly =>
    soft(
      loft(
        path.map((v, k): V3[] => {
          const [rx, ry] = r(k / (path.length - 1));
          return round(14, (u) => [
            v[0] + Math.cos(u) * rx,
            v[1] + Math.sin(u) * ry,
            v[2] + Math.sin(u) * ry * 0.2,
          ]);
        }),
        mat,
      ),
    );
  const list: Poly[] = [];
  for (const e of [-1, 1]) {
    list.push(
      beam(
        Array.from({ length: 12 }, (_, k): V3 => [
          e * (hx * 0.42 - k * 0.42),
          h * 0.52 - k * k * 0.075,
          -hz * 0.9 - k * 3.1,
        ]).reverse(),
        (t) => [0.5 + 2.4 * t, 0.5 + 2.2 * t],
        main,
      ),
    );
    list.push(
      beam(
        Array.from({ length: 14 }, (_, k): V3 => [
          e * (hx * 1.02 + Math.sin((k / 13) * Math.PI) * 5.5 - k * 0.72),
          1.4 + (k < 2 ? (2 - k) * 1.6 : 0),
          hz * 0.3 - k * 3.6,
        ]).reverse(),
        (t) => [0.6 + 1.0 * t, 0.8 + 1.5 * t],
        second,
      ),
    );
  }
  for (const p of list) b.place(p, at, s.yaw, { bevel: 0.08 });
}

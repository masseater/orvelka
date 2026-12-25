import {
  DOCK,
  MAT,
  grille,
  hull,
  lathe,
  loft,
  merge,
  rod,
  slab,
  tube,
  type Poly,
} from "#/mech/index.ts";
import { surfaceAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import type { V2, V3 } from "#/vec.ts";
import { BERTH, hulled } from "./berth.ts";
import { dice } from "./dice.ts";
import { HAUL, PANS, rakedBeds, roomAt } from "./site.ts";
import type { StageBuilder } from "./stage-builder.ts";

const { main, second, accent, frame, steel, rubber, trim, mark, deep, eye } = MAT;

const { rnd, span, reseed } = dice(11);
const block = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  mat: number,
  c = 0.06,
): Poly =>
  hull(
    [
      { y, w, d, x, z, c },
      { y: y + h, w, d, x, z, c },
    ],
    mat,
  );

function truck(): Poly[] {
  const cab = slab(
    [
      [2.0, 0.7],
      [2.0, 2.0],
      [2.3, 3.0],
      [3.9, 3.0],
      [4.4, 1.9],
      [4.4, 0.7],
    ],
    2.3,
    accent,
    { inset: 0.12 },
  );
  for (const d of [1, -1]) cab.panel(cab.pick([d, 0, 0]), 0.3, 0.05, 0.05);
  const glass = merge(
    slab(
      [
        [3.98, 2.86],
        [4.42, 1.98],
        [4.3, 1.94],
        [3.84, 2.82],
      ],
      1.9,
      deep,
      { inset: 0 },
    ),
    block(1.17, 2, 3.1, 0.04, 0.75, 1.0, deep, 0.01),
    block(-1.17, 2, 3.1, 0.04, 0.75, 1.0, deep, 0.01),
  );
  const bed = merge(
    block(0, 0.95, -1, 2.4, 0.25, 5.8, frame),
    block(1.15, 1.2, -1, 0.1, 0.8, 5.8, second),
    block(-1.15, 1.2, -1, 0.1, 0.8, 5.8, second),
    block(0, 1.2, -3.85, 2.3, 0.8, 0.1, second),
  );
  const wheels = merge(
    ...[3.3, -1.6, -2.9].flatMap((z) =>
      [1.05, -1.05].map((x) =>
        lathe(
          [
            [0.3, -0.22],
            [0.58, -0.2],
            [0.62, 0],
            [0.58, 0.2],
            [0.3, 0.22],
          ],
          14,
          rubber,
          "x",
        ).move(x, 0.6, z),
      ),
    ),
  );
  const load = merge(
    block(0.1, 1.2, 0.6, 1.6, 1.2, 1.6, trim),
    block(-0.2, 1.2, -1.7, 1.8, 0.9, 1.4, main),
    rod([-0.8, 1.5, -3.4], [0.9, 1.5, -3.2], 0.3, steel, 10),
  );
  return [cab, glass, bed, wheels, load];
}

function lamp(h = 9): Poly[] {
  return [
    merge(
      lathe(
        [
          [0.45, 0],
          [0.45, 0.5],
          [0.2, 0.7],
          [0.12, h],
        ],
        8,
        frame,
        "y",
      ),
      rod([0, h - 0.1, 0], [1.9, h + 0.35, 0], 0.08, frame, 6),
      hull(
        [
          { y: h + 0.15, w: 1.1, d: 0.5, x: 2.1, c: 0.1 },
          { y: h + 0.45, w: 0.9, d: 0.36, x: 2.1, c: 0.1 },
        ],
        second,
      ),
      block(2.1, h + 0.1, 0, 0.8, 0.06, 0.3, eye, 0.02),
    ),
  ];
}

function pole(h = 11): Poly[] {
  return [
    merge(
      lathe(
        [
          [0.22, 0],
          [0.16, h],
        ],
        7,
        second,
        "y",
      ),
      block(0, h - 1.4, 0, 3, 0.18, 0.18, second, 0.03),
      block(0, h - 2.4, 0, 2.2, 0.16, 0.16, second, 0.03),
      ...[-1.35, -0.6, 0.6, 1.35].map((x) =>
        lathe(
          [
            [0.1, 0],
            [0.13, 0.12],
            [0.06, 0.3],
          ],
          7,
          mark,
          "y",
        ).move(x, h - 1.22, 0),
      ),
    ),
  ];
}

function drums(): Poly[] {
  const list: Poly[] = [];
  const n = 3 + Math.floor(rnd() * 5);
  for (let i = 0; i < n; i++) {
    const m = [accent, second, main, trim][Math.floor(rnd() * 4)]!;
    const d = lathe(
      [
        [0.27, 0],
        [0.3, 0.03],
        [0.3, 0.86],
        [0.27, 0.89],
      ],
      12,
      m,
      "y",
    );
    if (rnd() < 0.25) d.turn(Math.PI / 2, 0, 0).move(0, 0.3, 0);
    list.push(d.turn(0, span(0, 3), 0).move(span(-1.4, 1.4), 0, span(-1.2, 1.2)));
  }
  return [merge(...list)];
}

function spool(): Poly[] {
  const r = span(0.9, 1.5);
  const p = merge(
    lathe(
      [
        [r, -0.7],
        [r, -0.6],
        [r * 0.68, -0.58],
        [r * 0.7, 0.58],
        [r, 0.6],
        [r, 0.7],
      ],
      16,
      second,
      "x",
    ),
    lathe(
      [
        [r * 0.72, -0.5],
        [r * 0.8, -0.25],
        [r * 0.74, 0],
        [r * 0.82, 0.25],
        [r * 0.72, 0.5],
      ],
      16,
      rubber,
      "x",
    ),
  );
  return [p.move(0, r, 0)];
}

function stairs(h: number): Poly[] {
  const n = Math.round(h / 0.32);
  const list: Poly[] = [];
  for (let i = 0; i < n; i++)
    list.push(block(0, (i + 0.8) * (h / n), i * 0.36, 1.1, 0.05, 0.32, steel, 0.01));
  for (const x of [-0.6, 0.6])
    list.push(
      rod([x, 0, -0.2], [x, h, n * 0.36], 0.07, frame, 5),
      rod([x, 1, -0.2], [x, h + 1, n * 0.36], 0.04, accent, 5),
    );
  return [merge(...list)];
}

function shack(): Poly[] {
  const w = span(4, 6);
  const d = span(3.2, 4.4);
  const body = hull(
    [
      { y: 0.4, w, d, c: 0.05 },
      { y: 3.0, w, d, c: 0.05 },
    ],
    second,
  );
  for (const q of body.strips(body.pick([0, 0, 1]), [1, 0, 0], 9)) body.panel(q, 0.03, 0.04, 0.03);
  for (const q of body.strips(body.pick([1, 0, 0]), [0, 0, 1], 6)) body.panel(q, 0.03, 0.04, 0.03);
  const roof = slab(
    [
      [-d / 2 - 0.5, 3.5],
      [0, 3.75],
      [d / 2 + 0.8, 3.0],
      [d / 2 + 0.8, 2.86],
      [0, 3.58],
      [-d / 2 - 0.5, 3.34],
    ],
    w + 0.9,
    main,
    { inset: 0 },
  );
  const bits = merge(
    block(-w * 0.2, 0.4, d / 2 + 0.03, 1.0, 2.1, 0.08, frame),
    block(w * 0.24, 1.4, d / 2 + 0.03, 1.2, 0.9, 0.08, deep),
    block(w * 0.24, 1.3, d / 2 + 0.1, 1.4, 0.08, 0.2, mark),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].map((z) =>
        rod([x * w * 0.42, -0.6, z * d * 0.4], [x * w * 0.42, 0.45, z * d * 0.4], 0.12, frame, 6),
      ),
    ),
    rod([w * 0.4, 3.2, -d * 0.2], [w * 0.4, 5.4, -d * 0.2], 0.1, steel, 7),
    block(-w * 0.2, 0.1, d / 2 + 0.6, 1.4, 0.3, 0.9, trim),
  );
  return [body, roof, bits];
}

function pipes(l: number): Poly[] {
  const list: Poly[] = [];
  for (const [z, r, m] of [
    [0, 0.42, trim],
    [0.95, 0.3, second],
    [-0.8, 0.22, accent],
  ] as [number, number, number][])
    list.push(rod([-l / 2, 0.75, z], [l / 2, 0.75, z], r, m, 10));
  for (let x = -l / 2 + 1; x < l / 2; x += 4.2)
    list.push(
      block(x, 0, 0.1, 0.3, 0.4, 2.6, frame, 0.04),
      lathe(
        [
          [0.42, -0.1],
          [0.56, -0.1],
          [0.56, 0.1],
          [0.42, 0.1],
        ],
        10,
        frame,
        "x",
      ).move(x + 1.8, 0.75, 0),
    );
  return [merge(...list)];
}

function anchor(k: number): Poly[] {
  const p = merge(
    rod([0, 0, 0], [0, 5, 0], 0.32, frame, 8),
    rod([-1.5, 4.3, 0], [1.5, 4.3, 0], 0.2, frame, 8),
    tube(
      [
        [-2.3, 1.7, 0],
        [-1.5, 0.3, 0],
        [0, -0.3, 0],
        [1.5, 0.3, 0],
        [2.3, 1.7, 0],
      ],
      0.34,
      frame,
      8,
    ),
    slab(
      [
        [-2.8, 1.4],
        [-2.2, 2.7],
        [-1.7, 1.5],
      ],
      0.9,
      frame,
      { axis: "z", inset: 0 },
    ),
    slab(
      [
        [1.7, 1.5],
        [2.2, 2.7],
        [2.8, 1.4],
      ],
      0.9,
      frame,
      { axis: "z", inset: 0 },
    ),
    lathe(
      [
        [0.4, -0.12],
        [0.6, -0.12],
        [0.6, 0.12],
        [0.4, 0.12],
      ],
      12,
      steel,
      "z",
    ).move(0, 5.4, 0),
  );
  return [
    p
      .scale(k)
      .turn(1.25, 0, 0.2)
      .move(0, 0.6 * k, 0),
  ];
}

function chain(b: StageBuilder, stage: Stage, a: V2, c: V2, k: number): void {
  const n = Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / (1.5 * k));
  const list: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const x = a[0] + (c[0] - a[0]) * t + Math.sin(t * 9) * 2.2;
    const z = a[1] + (c[1] - a[1]) * t + Math.cos(t * 7) * 2.2;
    const yaw = Math.atan2(c[0] - a[0], c[1] - a[1]) + Math.cos(t * 9) * 0.35;
    const link = tube(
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
      frame,
      4,
    );
    list.push(
      link
        .scale(k)
        .turn(0, 0, i % 2 ? 0.9 : -0.35)
        .turn(0, yaw, 0)
        .move(x, surfaceAt(stage, x, z) + 0.24 * k, z),
    );
  }
  b.place(merge(...list), [0, 0, 0], 0, { bevel: 0 });
}

function heap(r: number, h: number, mat: number, n = 18): Poly {
  const seed = span(0, 9);
  return loft(
    (n < 18 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 0.93, 1]).map((t) =>
      Array.from({ length: n }, (_, i): V3 => {
        const u = (i / n) * Math.PI * 2;
        const q =
          r *
          (1 - t ** 1.15 * 0.96) *
          (1 + 0.09 * Math.sin(u * 3 + seed) + 0.05 * Math.sin(u * 7 + t * 5 + seed));
        return [Math.cos(u) * q * 1.25, -0.3 + h * t, Math.sin(u) * q];
      }),
    ),
    mat,
  );
}

function harvest(): Poly[] {
  const rows = [-9, 0, 9].filter(() => rnd() < 0.8);
  return [
    merge(
      ...rows.flatMap((x) =>
        [-14, -5, 5, 14]
          .filter(() => rnd() < 0.86)
          .map((z) =>
            heap(span(2, 2.9), span(1.5, 2.3), mark, 10).move(
              x + span(-0.6, 0.6),
              0,
              z + span(-0.8, 0.8),
            ),
          ),
      ),
    ),
  ];
}

function track(b: StageBuilder, x: number, z0: number, z1: number): void {
  const list: Poly[] = [];
  for (const o of [-2.6, 2.6])
    list.push(
      block(x + o, -0.1, (z0 + z1) / 2, 0.22, 0.42, z1 - z0, steel, 0.04),
      block(x + o, -0.1, (z0 + z1) / 2, 0.7, 0.16, z1 - z0, rubber, 0.04),
    );
  for (let z = z0 + 0.6; z < z1; z += 1.5)
    list.push(block(x, -0.2, z, 7.2, 0.32, 0.55, z % 4 < 1.4 ? frame : second, 0.05));
  b.place(merge(...list), [0, 0, 0], 0, { bevel: 0.02 });
}

function keel(b: StageBuilder, stage: Stage): void {
  const { side, pitch, wide, long } = BERTH.keel;
  const list: Poly[] = [];
  for (const x of [-side, 0, side])
    for (let i = -28; i < 30; i++) {
      const z = (i + 0.5) * pitch;
      const gone = rnd() < (x ? 0.72 : 0.42);
      if (gone || hulled(x, z) < 3 || !roomAt(stage, x, z, 2.4, 0.8)) continue;
      if (stage.spawns.some((q) => Math.hypot(x - q[0], z - q[1]) < 12)) continue;
      const turn = rnd() < 0.12 ? span(-0.7, 0.7) : span(-0.03, 0.03);
      const stack = [
        block(0, 0, 0, wide * 2, 0.62, long * 2, DOCK.plinth, 0.12),
        block(0, 0.62, 0, wide * 1.7, 0.42, long * 1.6, DOCK.timber, 0.08),
      ];
      if (rnd() < 0.6)
        stack.push(block(0, 1.04, 0, wide * 1.7, 0.3, long * 1.5, DOCK.timber, 0.08));
      list.push(
        merge(...stack)
          .turn(0, turn, 0)
          .move(x, 0, z),
      );
    }
  b.place(merge(...list), [0, 0, 0], 0, { bevel: 0.05 });
}

function screw(r: number): Poly[] {
  const list: Poly[] = [
    lathe(
      [
        [r * 0.1, -r * 0.2],
        [r * 0.2, -r * 0.16],
        [r * 0.22, r * 0.14],
        [r * 0.1, r * 0.3],
      ],
      16,
      accent,
      "z",
    ),
  ];
  for (let i = 0; i < 4; i++) {
    const blade = slab(
      [
        [-r * 0.08, r * 0.16],
        [r * 0.1, r * 0.16],
        [r * 0.42, r * 0.55],
        [r * 0.34, r * 0.92],
        [0, r],
        [-r * 0.24, r * 0.78],
        [-r * 0.2, r * 0.42],
      ],
      r * 0.05,
      accent,
      { axis: "z", inset: r * 0.02 },
    );
    list.push(blade.turn(0, 0.42, 0).turn(0, 0, (i * Math.PI) / 2 + 0.4));
  }
  return [
    merge(...list)
      .turn(-0.3, 0, 0)
      .move(0, r * 0.82, 0),
    merge(
      block(-r * 0.5, 0, 0, r * 0.3, r * 0.22, r * 0.9, main),
      block(r * 0.5, 0, 0, r * 0.3, r * 0.22, r * 0.9, main),
    ),
  ];
}

function hatch(): Poly[] {
  const n = 1 + Math.floor(rnd() * 3);
  return [
    merge(
      ...Array.from({ length: n }, (_, i) => {
        const p = block(
          span(-0.3, 0.3),
          i * 0.44,
          span(-0.3, 0.3),
          6.4,
          0.4,
          4.2,
          [second, trim, accent][Math.floor(rnd() * 3)]!,
          0.2,
        );
        for (const q of p.strips(p.pick([0, 1, 0]), [1, 0, 0], 5)) p.panel(q, 0.14, 0.05, 0.03);
        return p;
      }),
    ),
  ];
}

function vent(): Poly[] {
  return [
    merge(
      lathe(
        [
          [0.5, 0],
          [0.5, 0.2],
          [0.34, 0.3],
          [0.34, 1.1],
        ],
        12,
        second,
        "y",
      ),
      lathe(
        [
          [0.36, 0],
          [0.62, 0.5],
          [0.58, 0.52],
          [0.3, 0.06],
        ],
        14,
        accent,
        "z",
      ).move(0, 1.2, 0),
    ),
  ];
}

export function dress(b: StageBuilder, stage: Stage): void {
  reseed(401 + stage.id.length * 77);
  const k = stage.half / 230;
  const wide = (pts: V2[]): V2[] => pts.map(([x, z]) => [x * k, z * k]);
  const free = (x: number, z: number, r: number): boolean =>
    roomAt(stage, x, z, r) && stage.spawns.every((q) => Math.hypot(x - q[0], z - q[1]) > r + 7);
  const put = (list: Poly[], x: number, z: number, yaw = span(0, 6.28), bevel = 0.025): void => {
    const y = surfaceAt(stage, x, z);
    for (const p of list) b.place(p, [x, y, z], yaw, { bevel });
  };
  const near = (n: number, make: () => Poly[], gap: [number, number]): void => {
    const hosts = stage.solids.filter((s) => s.t === "box" || (s.t === "cyl" && s.r > 5));
    for (let i = 0; i < n; i++) {
      const s = hosts[Math.floor(rnd() * hosts.length)]!;
      if (s.t === "hill" || s.t === "ramp" || s.y0 > 1) continue;
      const g = span(...gap);
      if (s.t === "cyl") {
        const u = span(0, 6.28);
        put(make(), s.x + Math.cos(u) * (s.r + g), s.z + Math.sin(u) * (s.r + g));
        continue;
      }
      const side = rnd() < 0.7;
      const e = rnd() < 0.5 ? 1 : -1;
      const lx = side ? e * (s.hx + g) : span(-s.hx, s.hx);
      const lz = side ? span(-s.hz * 0.9, s.hz * 0.9) : e * (s.hz + g);
      const c = Math.cos(s.yaw);
      const q = Math.sin(s.yaw);
      const x = s.x + lx * c + lz * q;
      const z = s.z - lx * q + lz * c;
      if (
        stage.solids.some(
          (o) =>
            o !== s &&
            o.t !== "hill" &&
            Math.hypot(x - o.x, z - o.z) < ("r" in o ? o.r : Math.min(o.hx, o.hz)) + 3,
        )
      )
        continue;
      put(make(), x, z, s.yaw + (side ? 0 : Math.PI / 2) + span(-0.2, 0.2));
    }
  };
  const loose = (n: number, make: () => Poly[], r: number, lim = 0.94): void => {
    for (let i = 0, k = 0; i < n && k < n * 6; k++) {
      const x = span(-lim, lim) * stage.half;
      const z = span(-lim, lim) * stage.half;
      if (!free(x, z, r)) continue;
      put(make(), x, z);
      i++;
    }
  };
  const wire = (pts: V2[], h: number): void => {
    const list: Poly[] = [];
    pts.forEach(([x, z], i) => {
      const q = pts[i + 1];
      const p0 = pts[i - 1] ?? [x, z];
      const n = q ?? [x, z];
      put(pole(h), x, z, Math.atan2(n[0] - p0[0], n[1] - p0[1]), 0.015);
      if (!q) return;
      const yaw = Math.atan2(q[0] - x, q[1] - z);
      for (const o of [-1.35, 0.6, 1.35]) {
        const a: V3 = [
          x + Math.cos(yaw) * o,
          surfaceAt(stage, x, z) + h - 0.9,
          z - Math.sin(yaw) * o,
        ];
        const c: V3 = [
          q[0] + Math.cos(yaw) * o,
          surfaceAt(stage, q[0], q[1]) + h - 0.9,
          q[1] - Math.sin(yaw) * o,
        ];
        list.push(
          tube(
            [0, 0.2, 0.4, 0.6, 0.8, 1].map((t): V3 => [
              a[0] + (c[0] - a[0]) * t,
              a[1] + (c[1] - a[1]) * t - Math.sin(t * Math.PI) * 1.6,
              a[2] + (c[2] - a[2]) * t,
            ]),
            0.035,
            rubber,
            4,
          ),
        );
      }
    });
    b.place(merge(...list), [0, 0, 0], 0, { bevel: 0.004 });
  };
  const bounds = (step: number, make: (i: number) => Poly[], bevel = 0.06): void => {
    const e = stage.half + 4;
    let i = 0;
    for (let q = -e; q < e; q += step)
      for (const [x, z, yaw] of [
        [q, -e, 0],
        [q, e, 0],
        [-e, q, Math.PI / 2],
        [e, q, Math.PI / 2],
      ] as V3[])
        put(make(i++), x + span(-1.5, 1.5), z + span(-1.5, 1.5), yaw, bevel);
  };

  const onto = (tag: string, n: number, make: () => Poly[], rim = 0.8): void => {
    const hosts = stage.solids.filter((s) => s.t === "box" && s.tag === tag) as Extract<
      Stage["solids"][number],
      { t: "box" }
    >[];
    for (let i = 0; i < n * hosts.length; i++) {
      const s = hosts[i % hosts.length]!;
      const e = rnd() < 0.5 ? 1 : -1;
      const side = rnd() < 0.6;
      const lx = side ? e * s.hx * rim : span(-rim, rim) * s.hx;
      const lz = side ? span(-rim, rim) * s.hz : e * s.hz * rim;
      const x = s.x + lx * Math.cos(s.yaw) + lz * Math.sin(s.yaw);
      const z = s.z - lx * Math.sin(s.yaw) + lz * Math.cos(s.yaw);
      const yaw = s.yaw + (side ? 0 : Math.PI / 2);
      b.under(stage.solids.indexOf(s) + 1, () => {
        for (const p of make()) b.place(p, [x, s.y1, z], yaw + span(-0.08, 0.08), { bevel: 0.025 });
      });
    }
  };

  if (stage.id === "saltpan") {
    onto("hull", 5, vent, 0.7);
    for (const [x, z, yaw] of [
      [-252, -60, 1.3],
      [250, 90, -1.8],
    ] as V3[])
      put(screw(15), x * k, z * k, yaw, 0.08);
    bounds(19, (i) => (i % 9 === 4 ? lamp(10) : [heap(span(5, 8.5), span(2, 4.2), mark, 11)]), 0);
    wire(
      wide([
        [-205, 40],
        [-172, 50],
        [-128, 62],
        [-92, 84],
        [-60, 130],
        [-30, 212],
      ]),
      11,
    );
    wire(
      wide([
        [206, -30],
        [190, 8],
        [180, 46],
        [166, 82],
        [140, 128],
        [122, 190],
      ]),
      11,
    );
    chain(b, stage, [-88, 58], [-30, 40], 1.5);
    chain(b, stage, [196, 24], [120, 62], 1.5);
    chain(b, stage, [-88, -58], [-34, -120], 1.4);
    for (const [x, z] of rakedBeds())
      if (rnd() < 0.42 && free(x, z, 22)) put(harvest(), x, z, PANS.turn, 0);
    for (const road of HAUL)
      for (let i = 9; i + 4 < road.length; i += 13) {
        const [[x, z], next] = [road[i]!, road[i + 1]!];
        const yaw = Math.atan2(next[0] - x, next[1] - z);
        if (free(x, z, 3)) put(truck(), x + Math.cos(yaw) * 1.7, z - Math.sin(yaw) * 1.7, yaw);
      }
    near(3, truck, [2.6, 5]);
    near(15, drums, [1.6, 3.5]);
    near(9, spool, [1.8, 4]);
    near(5, () => stairs(4.4), [1.5, 2]);
    near(4, () => anchor(1.3), [5, 9]);
    loose(4, shack, 9, 0.9);
    loose(3, () => pipes(17), 13);
    loose(4, drums, 6);
  } else if (stage.id === "drydock") {
    track(b, -110, -420, -190);
    onto("quay", 5, hatch);
    onto("quay", 3, () => pipes(17).map((p) => p.turn(0, Math.PI / 2, 0)));
    onto("quay", 5, spool, 0.86);
    onto("quay", 5, drums, 0.86);
    onto("quay", 3, vent, 0.6);
    for (const [x, z, yaw] of [
      [-60, 232, 2.9],
      [64, -232, 0.2],
      [-14, 236, 3.3],
    ] as V3[])
      put(screw(x === -14 ? 11 : 17), x * k, z * k, yaw, 0.08);
    keel(b, stage);
    bounds(24, (i) =>
      i % 4 === 1 ? lamp(11) : [block(0, 0, 0, 14, 1.3, 1.4, i % 2 ? main : trim, 0.2)],
    );
    chain(b, stage, [-60, -90], [-64, 14], 1.7);
    chain(b, stage, [60, 90], [66, -12], 1.7);
    near(9, truck, [2.6, 4]);
    near(16, drums, [1.5, 3]);
    near(10, spool, [1.8, 3.5]);
    near(6, () => stairs(6), [1.6, 2]);
    near(5, () => [grille(3.4, 2.4, 1.2, 6).move(0, 1.2, 0)], [1.4, 2]);
    loose(4, () => pipes(15), 12);
    loose(4, () => anchor(1.5), 11);
    loose(
      5,
      () => [
        block(0, 0, 0, 3.4, 1.5, 1.7, second),
        block(0.6, 1.5, 0, 2, 1, 1.4, accent),
        block(-2.7, 0, 0.6, 1.4, 1.2, 1.4, trim),
      ],
      7,
    );
  } else {
    bounds(21, () => [
      lathe(
        [
          [2.2, -1],
          [2.4, 0.4],
          [1.9, 1.6],
          [2.3, 2.6],
          [1.2, 3.1],
        ],
        9,
        rnd() < 0.5 ? main : second,
        "y",
      ).scale(span(0.8, 1.7), span(0.7, 1.2), 1),
    ]);
    wire(
      wide([
        [-206, -20],
        [-170, -34],
        [-140, -12],
        [-118, 34],
        [-84, 74],
        [-66, 116],
        [-88, 186],
      ]),
      10,
    );
    wire(
      wide([
        [206, 20],
        [172, 34],
        [150, 6],
        [118, -26],
        [84, -74],
        [66, -116],
        [88, -186],
      ]),
      10,
    );
    loose(
      7,
      () => {
        const y = [shack(), [heap(1, 0.8, second).move(5, 0, 1)]].flat();
        return y;
      },
      9,
      0.9,
    );
    near(6, () => stairs(5), [1.6, 2.4]);
    near(8, drums, [1.8, 4]);
    loose(
      9,
      () => {
        const w = span(5, 9);
        const plate = slab(
          [
            [-w, -1],
            [w, -1],
            [w * 0.8, 2.6],
            [w * 0.3, 3.4],
            [-w * 0.2, 2.4],
            [-w * 0.9, 4.2],
          ],
          0.5,
          MAT.heat,
          { inset: 0.1 },
        );
        const ribs = [-0.6, -0.2, 0.2, 0.6].map((k) =>
          tube(
            [
              [k * w, -0.6, 0.4],
              [k * w, 1.4, 0.9],
              [k * w * 0.96, 2.6, 2.2],
            ],
            0.22,
            frame,
            6,
          ),
        );
        return [
          plate.turn(span(-0.5, -0.2), 0, 0),
          ...ribs,
          block(w * 0.4, 0, 3.4, 2.6, 0.6, 1.8, MAT.heat, 0.12),
        ];
      },
      10,
    );
    loose(5, drums, 6);
    loose(2, truck, 8, 0.86);
    loose(4, spool, 6);
    loose(
      10,
      () => {
        const p: Poly[] = [];
        const n = 3 + Math.floor(rnd() * 3);
        for (let i = 0; i < n; i++)
          p.push(
            tube(
              [
                [i * 1.7, -0.5, 0],
                [i * 1.7 + 0.2, 2.4, 0.3],
                [i * 1.7 + 0.1, 4.0, 1.4],
                [i * 1.7, 4.4, 2.6],
              ],
              span(0.2, 0.34),
              main,
              7,
            ),
          );
        return [merge(...p)];
      },
      7,
    );
  }
}

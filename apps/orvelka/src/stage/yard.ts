import { MAT, YARD, lathe, loft, merge, slab, type Poly } from "#/mech/index.ts";
import type { Solid } from "#/tuning/index.ts";
import { cross, sub, unit, type V2, type V3 } from "#/vec.ts";
import type { Block, Part } from "./block.ts";
import { dice } from "./dice.ts";
import { box, flat, fluted, sheet } from "./stowage.ts";

type Boxy = Extract<Solid, { t: "box" }>;
type Pillar = Extract<Solid, { t: "cyl" }>;
type Draft = Omit<Block, "stem">;

const { steel, frame, deep, mark, main, second, accent } = MAT;
const { rnd, span, reseed } = dice(71);
const seeded = ({ x, z, y1 }: Boxy | Pillar): void =>
  reseed(Math.round(x * 131 + z * 17 + y1 * 1009));
const numbered = (list: readonly Draft[], stem: (i: number) => number = (i) => i): Block[] =>
  list.map((block, i) => ({ ...block, stem: stem(i) }));
const whole = (...list: Poly[]): Part[] => [{ poly: merge(...list), bevel: 0, body: true }];

function bar(a: V3, b: V3, r: number, mat: number): Poly {
  const way = unit(sub(b, a));
  const x = unit(cross(Math.abs(way[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], way));
  const y = cross(way, x);
  const ring = (p: V3): V3[] =>
    (
      [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ] as V2[]
    ).map(([u, v]) => [
      p[0] + (x[0] * u + y[0] * v) * r,
      p[1] + (x[1] * u + y[1] * v) * r,
      p[2] + (x[2] * u + y[2] * v) * r,
    ]);
  return loft([ring(a), ring(b)], mat, [false, false]);
}

const twofold = (p: Poly): Poly => {
  const back = p.clone();
  for (const f of back.faces) f.v.reverse();
  return merge(p, back);
};

const CORNERS: readonly V2[] = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
];
const WIND = -0.7;
const VANES = 18;

export function windpump(s: Pillar): Block[] {
  seeded(s);
  const top = s.y1 - 7.5;
  const wide = (y: number): number => 3.1 - (2.2 * y) / top;
  const levels = [-0.5, ...[0.27, 0.52, 0.76, 1].map((t) => t * top)];
  const at = (i: number, y: number): V3 => [
    CORNERS[i % 4]![0] * wide(y),
    y,
    CORNERS[i % 4]![1] * wide(y),
  ];
  const storeys = levels.slice(1).map((high, k): Draft => {
    const low = levels[k]!;
    const legs = [0, 1, 2, 3].flatMap((i) => [
      bar(at(i, low), at(i, high), 0.24, frame),
      bar(at(i, high), at(i + 1, high), 0.13, steel),
      bar(at(i, Math.max(0, low)), at(i + 1, high), 0.09, steel),
      bar(at(i + 1, Math.max(0, low)), at(i, high), 0.09, steel),
    ]);
    return { parts: whole(...legs, bar([0, Math.max(0, low), 0], [0, high, 0], 0.1, mark)) };
  });
  const yaw = WIND + span(-0.12, 0.12);
  const turned = (p: Poly): Poly => p.turn(0, yaw, 0).move(0, top, 0);
  const deck = merge(
    box(4.2, 0.24, 4.2, YARD.timber).move(0, -1.6, 0),
    ...CORNERS.flatMap(([x, z], i) => [
      bar([x * 2, -1.5, z * 2], [x * 2, -0.4, z * 2], 0.07, steel),
      bar(
        [x * 2, -0.4, z * 2],
        [CORNERS[(i + 1) % 4]![0] * 2, -0.4, CORNERS[(i + 1) % 4]![1] * 2],
        0.06,
        steel,
      ),
    ]),
  );
  const vane = slab(
    [
      [-10.2, 3.2],
      [-7.4, 2.3],
      [-7.4, 0.9],
      [-10.2, 0],
      [-9.4, 1.6],
    ],
    0.14,
    second,
    { inset: 0 },
  );
  const head = turned(
    merge(
      box(1.5, 1.8, 3.2, accent).move(0, 1.4, 0.2),
      box(0.5, 1.6, 0.5, frame).move(0, 0.2, 0),
      deck,
      bar([0, 1.6, -1], [0, 1.6, -7.6], 0.15, frame),
      vane,
    ),
  );
  const blade = twofold(
    loft(
      [
        [1.5, 0.34],
        [6.1, 1.02],
      ].map(([y, w]): V3[] => [
        [-w! * 0.9, y!, 0.28 * w!],
        [w! * 0.9, y!, -0.28 * w!],
      ]),
      mark,
      [false, false],
    ),
  );
  blade.faces = blade.faces.filter((_, i) => i % 2 === 0);
  const wheel = merge(
    ...Array.from({ length: VANES }, (_, i) => blade.clone().turn(0, 0, (i / VANES) * Math.PI * 2)),
    ...[2.2, 5.1].flatMap((r) =>
      Array.from({ length: VANES }, (_, i) => {
        const spot = (k: number): V3 => [
          Math.sin((k / VANES) * Math.PI * 2) * r,
          Math.cos((k / VANES) * Math.PI * 2) * r,
          -0.16,
        ];
        return bar(spot(i), spot(i + 1), 0.08, steel);
      }),
    ),
    lathe(
      [
        [0.55, -0.5],
        [0.55, 0.3],
        [0.2, 0.62],
      ],
      8,
      accent,
      "z",
    ),
  );
  const hub = 1.6 + top;
  const facing: V3 = [Math.sin(yaw), 0, Math.cos(yaw)];
  const rotor = wheel.turn(0, yaw, 0).move(facing[0] * 2.4, hub, facing[2] * 2.4);
  return numbered(
    [...storeys, { yaw, parts: whole(head) }, { yaw, parts: whole(rotor), turns: facing }],
    (i) => (i > storeys.length ? 1 : 0),
  );
}

const SHED = { eaves: 0.91, bays: 4, plinth: 0.13, rail: 0.56, spill: 1.9 };

export function salthouse(s: Boxy): Block[] {
  seeded(s);
  const { hx, hz } = s;
  const { bays } = SHED;
  const [ridge, eaves] = [s.y1, s.y1 * SHED.eaves];
  const [plinth, rail] = [eaves * SHED.plinth, eaves * SHED.rail];
  const roofAt = (z: number): number => ridge - (Math.abs(z) / hz) * (ridge - eaves);
  const planks = (
    from: number,
    to: number,
    low: number,
    top: (u: number) => number,
    worn = 0.12,
  ): Poly => {
    const n = Math.max(2, Math.round((to - from) / 0.95));
    const w = (to - from) / n;
    return merge(
      ...Array.from({ length: n }, (_, i) => {
        const u = from + (i + 0.5) * w;
        const [foot, high] = [
          low + (rnd() < worn ? span(0.3, 1.6) : -0.2),
          top(u) - (rnd() < worn ? span(0.4, 1.8) : 0.05),
        ];
        return box(
          w * span(0.86, 0.95),
          high - foot,
          0.16,
          rnd() < 0.3 ? YARD.weathered : YARD.timber,
        )
          .turn(0, 0, span(-0.012, 0.012))
          .move(u, (high + foot) / 2, span(-0.05, 0.05));
      }),
    );
  };
  const beam = (a: number, b: number, y: number, out = 0.16): Poly =>
    box(b - a, 0.3, 0.24, YARD.weathered).move((a + b) / 2, y, out);
  const shore = (u: number): Poly =>
    merge(
      bar([u, rail, 0.2], [u, -0.4, SHED.spill], 0.2, YARD.weathered),
      bar([u, rail * 0.42, 0.1], [u, rail * 0.42, SHED.spill * 0.55], 0.11, YARD.timber),
    );
  const louvre = (a: number, b: number): Poly =>
    merge(
      ...[0, 1, 2].map((k) =>
        box(b - a - 0.5, 0.5, 0.08, YARD.weathered)
          .turn(0.7, 0, 0)
          .move((a + b) / 2, eaves - 0.55 - k * 0.5, 0.06),
      ),
    );
  const parts: Draft[] = [];
  for (const e of [1, -1]) {
    for (let i = 0; i < bays; i++) {
      const [a, b] = [-hx + (i * 2 * hx) / bays, -hx + ((i + 1) * 2 * hx) / bays];
      const open = e > 0 && i === 1;
      const vented = !open && (i + (e > 0 ? 0 : 1)) % 2 === 1;
      const lintel = eaves * 0.72;
      const head = vented ? eaves - 1.75 : eaves;
      const wall = merge(
        planks(a, b, open ? lintel : rail, () => head),
        ...(open ? [] : [planks(a, b, plinth, () => rail).move(0, 0, 0.12)]),
        ...(vented ? [louvre(a, b)] : []),
      );
      const rails = [
        ...(open ? [beam(a, b, lintel)] : [beam(a, b, rail, 0.26)]),
        beam(a, b, head - 0.1),
        ...(open
          ? []
          : [box(b - a, plinth + 0.7, 0.5, mark).move((a + b) / 2, plinth / 2 - 0.35, 0.1)]),
      ];
      const door = open
        ? [
            planks(b - 0.4, b + (b - a) * 0.7, 0.2, () => lintel + 0.2, 0).move(0, 0, 0.5),
            beam(b - 0.4, b + (b - a) * 0.7, lintel * 0.2, 0.62),
            beam(b - 0.4, b + (b - a) * 0.7, lintel * 0.8, 0.62),
          ]
        : [];
      parts.push({
        parts: whole(
          merge(wall, ...rails, ...door, ...(open ? [] : [shore(b - 0.1)]))
            .move(0, 0, hz - 0.2)
            .turn(0, e > 0 ? 0 : Math.PI, 0),
        ),
      });
    }
    for (const half of [-1, 1]) {
      const [a, b] = half < 0 ? [-hz, 0] : [0, hz];
      const gable = merge(
        planks(a, b, rail, roofAt),
        planks(a, b, plinth, () => rail).move(0, 0, 0.12),
        beam(a, b, rail, 0.26),
        box(b - a, plinth + 0.7, 0.5, mark).move((a + b) / 2, plinth / 2 - 0.35, 0.1),
        ...(half > 0 && e > 0
          ? [flat("SALT", 3, mark).move(0, (rail + eaves) / 2 + 0.2, 0.22)]
          : []),
      );
      parts.push({
        yaw: Math.PI / 2,
        parts: whole(gable.move(0, 0, hx - 0.15).turn(0, e * (Math.PI / 2), 0)),
      });
    }
  }
  const [slope, long] = [Math.atan2(ridge - eaves, hz), Math.hypot(ridge - eaves, hz) + 1];
  const w = (2 * hx + 1.2) / bays;
  const torn = Math.floor(rnd() * bays * 2);
  for (let i = 0; i < bays * 2; i++) {
    const lost = i === torn ? span(0.55, 0.7) : 1;
    const tin = twofold(
      fluted(w - 0.05, long * lost, 0.9, 0.07, rnd() < 0.3 ? YARD.tin : main),
    ).turn(-Math.PI / 2 + slope, 0, 0);
    const drop = (long * (1 - lost)) / 2;
    const middle: V3 = [
      -hx - 0.6 + ((i % bays) + 0.5) * w,
      (ridge + eaves) / 2 - 0.1 + Math.sin(slope) * (drop - 0.4),
      hz / 2 + 0.4 - Math.cos(slope) * drop,
    ];
    const purlin = [0.12, 0.4, 0.68, 0.96].map((t) =>
      box(w, 0.24, 0.24, YARD.weathered).move(middle[0], ridge - (ridge - eaves) * t - 0.3, hz * t),
    );
    parts.push({
      parts: whole(merge(tin.move(...middle), ...purlin).turn(0, i < bays ? 0 : Math.PI, 0)),
    });
  }
  const posts = [-1, -0.5, 0, 0.5, 1].flatMap((u) =>
    [1, -1].map((e) =>
      box(0.42, eaves + 0.4, 0.42, YARD.weathered).move(
        u * (hx - 0.4),
        eaves / 2 - 0.2,
        e * (hz - 0.45),
      ),
    ),
  );
  const heap = loft(
    [0, 0.3, 0.6, 0.85, 1].map((t) =>
      Array.from({ length: 14 }, (_, i): V3 => {
        const u = (i / 14) * Math.PI * 2;
        const q = (1 - t * 0.94) * (1 + 0.08 * Math.sin(u * 3 + s.x));
        return [Math.cos(u) * q * hx * 0.86, t * eaves * 0.62 - 0.3, Math.sin(u) * q * hz * 0.86];
      }),
    ),
    mark,
  );
  for (const f of heap.faces) f.soft = true;
  return numbered([
    ...parts,
    { parts: whole(...posts.slice(0, 5)) },
    { parts: whole(...posts.slice(5)) },
    { parts: whole(heap) },
  ]);
}

const LIFT = 4.5;
const BAY = 5;

export function scaffold(s: Boxy): Block[] {
  seeded(s);
  const along = s.hx >= s.hz;
  const [half, deepness, tall] = [
    Math.max(s.hx, s.hz) - 0.3,
    Math.min(s.hx, s.hz) - 0.3,
    s.y1 - s.y0,
  ];
  const [nb, nh] = [Math.round((half * 2) / BAY), Math.round(tall / LIFT)];
  const [b, h] = [(half * 2) / nb, tall / nh];
  const out: Draft[] = [];
  for (let k = 0; k < nh; k++)
    for (let side = 0; side < 2; side++) {
      const [first, last] = side ? [Math.ceil(nb / 2), nb] : [0, Math.ceil(nb / 2)];
      const [y0, y1] = [k * h - (k ? 0 : 0.6), (k + 1) * h];
      const x = (i: number): number => -half + i * b;
      const list: Poly[] = [];
      for (const z of [-deepness, deepness]) {
        for (let i = first + side; i <= last; i++)
          list.push(bar([x(i), y0, z], [x(i), y1 + (k === nh - 1 ? 0 : 0.2), z], 0.14, steel));
        for (const y of [y1 - 0.1, y1 - h * 0.62])
          list.push(bar([x(first) - 0.5, y, z * 1.02], [x(last) + 0.5, y, z * 1.02], 0.1, steel));
        const i = first + Math.floor(rnd() * (last - first));
        const lean = rnd() < 0.5 ? 0 : 1;
        list.push(
          bar([x(i + lean), k * h, z * 1.05], [x(i + 1 - lean), y1, z * 1.05], 0.09, accent),
        );
        for (let j = first; j < last; j++)
          if (rnd() < 0.55) {
            const drop = span(0.55, 1) * h;
            const sag = span(0.1, 0.4);
            const net = loft(
              [y1 - 0.15, y1 - drop].map((y, r): V3[] =>
                [0, 1, 2, 3].map((q): V3 => [
                  x(j) + (b * q) / 3,
                  y + (r ? span(-0.5, 0.5) : 0),
                  z + Math.sign(z) * (0.24 + (r ? sag : 0) + 0.08 * (q % 2)),
                ]),
              ),
              rnd() < 0.7 ? YARD.net : YARD.canvas,
              [false, false],
            );
            net.faces = net.faces.filter((_, f) => f % 4 !== 3);
            list.push(twofold(net));
          }
      }
      for (let i = first + side; i <= last; i++)
        list.push(bar([x(i), y1 - 0.12, -deepness], [x(i), y1 - 0.12, deepness], 0.1, steel));
      const summit = k === nh - 1;
      const [boards, brim] = summit ? [5, 0.4] : [3, 0];
      for (let q = 0; q < boards; q++) {
        const w = ((deepness + brim) * 2) / boards;
        if (k < nh - 1 && rnd() < 0.3) continue;
        list.push(
          box(
            x(last) - x(first) + (summit ? span(0.6, 1) : span(-0.4, 0.5)),
            0.14,
            w * (summit ? 0.96 : 0.9),
            q % 2 ? YARD.timber : YARD.weathered,
          )
            .turn(0, span(-0.01, 0.01), 0)
            .move((x(first) + x(last)) / 2, y1 - 0.07, -deepness - brim + (q + 0.5) * w),
        );
      }
      out.push({
        yaw: along ? 0 : Math.PI / 2,
        parts: whole(along ? merge(...list) : merge(...list).turn(0, Math.PI / 2, 0)),
      });
    }
  return numbered(out, (i) => i % 2);
}

function catwalk(r: number, top: number): Poly[] {
  const ring = (wide: number, y: number): V3[] =>
    Array.from({ length: 12 }, (_, i): V3 => {
      const u = ((i + 0.5) / 12) * Math.PI * 2;
      return [Math.cos(u) * wide, y, Math.sin(u) * wide];
    });
  const [edge, rail] = [ring(r, top), ring(r * 0.96, top + 0.9)];
  return [
    loft([ring(r, top - 0.3), edge], YARD.weathered),
    ...CORNERS.map(([x, z]) =>
      bar([x * 1.5, 3.6, z * 0.4], [x * 1.7, top - 0.2, z * 1.7], 0.1, frame),
    ),
    ...edge.flatMap((foot, i) => [
      ...(i % 3 ? [] : [bar(foot, rail[i]!, 0.06, steel)]),
      bar(rail[i]!, rail[(i + 1) % 12]!, 0.05, steel),
    ]),
  ];
}

export function floodlight(s: Pillar): Block[] {
  seeded(s);
  const tall = s.y1 - s.y0;
  const yaw = Math.atan2(-s.x, -s.z);
  const thick = (y: number): number => 1.15 - (0.55 * y) / tall;
  const cuts = [1.6, 0.26, 0.48, 0.7, 0.9].map((t, i) => (i ? t * tall : t));
  const mast = cuts.slice(1).map((high, k): Draft => {
    const low = cuts[k]!;
    const tube = lathe(
      [
        [thick(low) + 0.32, low],
        [thick(low) + 0.32, low + 0.4],
        [thick(low), low + 0.5],
        [thick(high), high],
      ],
      10,
      k % 2 ? mark : YARD.warning,
      "y",
    );
    const rails = [-0.35, 0.35].map((x) =>
      bar([x, low + 0.4, thick(low) + 0.42], [x, high, thick(high) + 0.42], 0.06, steel),
    );
    const n = Math.round((high - low) / 1.4);
    const rungs = Array.from({ length: n }, (_, i) => {
      const y = low + ((i + 0.5) * (high - low)) / n;
      return twofold(
        sheet(
          [
            [-0.35, 0],
            [0.35, 0],
          ],
          0.14,
          steel,
        ),
      ).move(0, y, thick(y) + 0.42);
    });
    return { yaw, parts: whole(merge(tube, ...rails, ...rungs).turn(0, yaw + Math.PI, 0)) };
  });
  const lamps = [-2.6, -0.87, 0.87, 2.6].flatMap((x) =>
    [0, 1.9].map((y) => {
      const hood = lathe(
        [
          [0.45, -0.9],
          [0.78, 0.1],
          [0.82, 0.24],
        ],
        8,
        frame,
        "z",
        [true, false],
      );
      const glass = lathe(
        [
          [0.72, 0.14],
          [0.001, 0.2],
        ],
        8,
        YARD.glass,
        "z",
        [false, false],
      );
      return merge(hood, glass)
        .turn(0.42, 0, 0)
        .move(x, y + 0.9, 0.7);
    }),
  );
  const from = cuts.at(-1)!;
  const head = merge(
    box(7.4, 0.3, 2.2, frame).move(0, 0, 0),
    ...[-0.2, 1.75, 3.6].map((y) => bar([-3.6, y, 0], [3.6, y, 0], 0.13, frame)),
    ...[-3.6, -1.2, 1.2, 3.6].map((x) => bar([x, 0, 0], [x, 3.7, 0], 0.13, frame)),
    ...lamps,
    ...catwalk(s.r, tall - from),
  );
  const foot = loft(
    [
      [0, 2.5],
      [1.2, 2.5],
      [1.7, 1.9],
    ].map(([y, r]) =>
      Array.from({ length: 8 }, (_, i): V3 => [
        Math.cos(((i + 0.5) / 8) * Math.PI * 2) * r!,
        y! - (y ? 0 : 0.6),
        Math.sin(((i + 0.5) / 8) * Math.PI * 2) * r!,
      ]),
    ),
    main,
  );
  foot.paint(deep, (n) => n[1] < -0.5);
  return numbered(
    [
      { parts: [{ poly: foot, bevel: 0.08 }] },
      ...mast,
      { yaw, parts: whole(head.move(0, from, 0).turn(0, yaw, 0)) },
    ],
    (i) => (i ? 0 : 1),
  );
}

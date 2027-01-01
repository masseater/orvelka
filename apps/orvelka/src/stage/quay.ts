import { DOCK, MAT, hull, lathe, loft, merge, rod, slab, tube, type Poly } from "#/mech/index.ts";
import type { Solid } from "#/tuning/index.ts";
import type { V2, V3 } from "#/vec.ts";
import { BERTH } from "./berth.ts";
import { dice } from "./dice.ts";
import type { StageBuilder } from "./stage-builder.ts";
import { flat } from "./stowage.ts";

type Boxy = Extract<Solid, { t: "box" }>;
type Ramp = Extract<Solid, { t: "ramp" }>;

const { second, accent, frame, steel, trim, eye } = MAT;
const { rnd, span, reseed } = dice(71);

const DEEP = 4.6;
const SILL = 1.6;
const LEDGE = { foot: 6.4, top: 7.5, out: 0.12 };
const HEAD = 12.7;
const PANEL = { low: -0.85, high: -0.5 };
const PROUD = 0.3;
const GAP = 4.4;
const BLOCK = 12.5;

const bar = ([x0, x1]: V2, [y0, y1]: V2, [z0, z1]: V2, mat: number, c = 0.1): Poly => {
  const ring = (y: number) => ({
    y,
    w: x1 - x0,
    d: z1 - z0,
    x: (x0 + x1) / 2,
    z: (z0 + z1) / 2,
    c,
  });
  return hull([ring(y0), ring(y1)], mat);
};

const course = (profile: readonly V2[], coats: readonly number[], [x0, x1]: V2): Poly => {
  const p = slab(profile, x1 - x0, coats[0]!, { inset: 0 });
  profile.forEach((_, i) => (p.faces[i]!.mat = coats[i % coats.length]!));
  return p.move((x0 + x1) / 2, 0, 0);
};

const { wall, tide, toe, coping, timber, number, leak, pit } = DOCK;

const LOWER: readonly V2[] = [
  [-DEEP, 0],
  [0.35, 0],
  [0.35, 1.1],
  [-0.05, SILL],
  [PANEL.low, SILL],
  [PANEL.low, LEDGE.foot],
  [-DEEP, LEDGE.foot],
];
const UPPER: readonly V2[] = [
  [-DEEP, LEDGE.foot],
  [PANEL.low, LEDGE.foot],
  [LEDGE.out, 6.9],
  [LEDGE.out, LEDGE.top],
  [PANEL.high, LEDGE.top],
  [PANEL.high, HEAD],
  [-DEEP, HEAD],
];

function sluice(x: number): { stout: Poly[]; slight: Poly[] } {
  const slight: Poly[] = [];
  const stout = [
    bar([x - GAP, x + GAP], [0, LEDGE.foot], [-DEEP - 0.3, -DEEP + 0.1], pit),
    bar([x - 0.6, x + 0.6], [0, LEDGE.foot], [-DEEP, -0.1], wall),
    bar([x - GAP - 0.7, x - GAP], [0, LEDGE.foot], [-1.4, 0.1], wall),
    bar([x + GAP, x + GAP + 0.7], [0, LEDGE.foot], [-1.4, 0.1], wall),
  ];
  for (const e of [-1, 1]) {
    const c = x + e * (GAP + 0.6) * 0.5;
    const low = [0.9, 2.6, 3.8][Math.floor(rnd() * 3)]!;
    const mat = rnd() < 0.5 ? second : accent;
    stout.push(bar([c - 1.8, c + 1.8], [low, LEDGE.foot + 0.1], [-1.5, -1.2], mat, 0.05));
    for (let y = low + 0.4; y < LEDGE.foot - 0.3; y += 1.2)
      stout.push(bar([c - 1.8, c + 1.8], [y, y + 0.3], [-1.2, -0.95], mat, 0.05));
    const up = LEDGE.top + 2.1;
    stout.push(bar([c - 0.42, c + 0.42], [up, up + 0.8], [PANEL.high, 0.3], frame, 0.08));
    slight.push(
      rod([c, LEDGE.top, -0.1], [c, up + 1.25, -0.1], 0.11, steel, 6),
      lathe(
        [
          [0.6, up + 1.12],
          [0.6, up + 1.24],
        ],
        10,
        trim,
      ).move(c, 0, -0.1),
    );
  }
  return { stout, slight };
}

const drip = (x: number, y: number, z: number): Poly => {
  const [w, h] = [span(0.07, 0.2), span(1.4, 4.4)];
  return slab(
    [
      [-w, 0],
      [w, 0],
      [w * 0.6, -h * 0.5],
      [w * 0.1, -h],
      [-w * 0.5, -h * 0.4],
    ],
    0.03,
    leak,
    { axis: "z", inset: 0 },
  ).move(x, y, z);
};

const door = (x: number): Poly[] => [
  bar([x - 0.95, x + 0.95], [SILL, SILL + 2.6], [PANEL.low, PANEL.low + 0.1], trim, 0.03),
  bar([x - 0.65, x + 0.65], [SILL, SILL + 2.3], [PANEL.low, PANEL.low + 0.16], second, 0.03),
  bar([x - 0.4, x + 0.4], [SILL + 2.8, SILL + 3.1], [PANEL.low, PANEL.low + 0.5], eye, 0.05),
];

const gauge = (x: number): Poly =>
  merge(
    ...Array.from({ length: 22 }, (_, i) =>
      bar(
        [x - 0.55 + (i % 2) * 0.35, x + 0.55],
        [SILL + i * 0.5, SILL + 0.5 + i * 0.5],
        [PANEL.low, 0.2],
        i % 2 ? frame : number,
        0.02,
      ),
    ),
  );

const ladder = (x: number, top: number): Poly =>
  merge(
    ...[-0.5, 0.5].map((o) => rod([x + o, 0, 0.62], [x + o, top + 1, 0.62], 0.08, steel, 5)),
    ...Array.from({ length: Math.floor(top / 0.8) }, (_, i) =>
      rod([x - 0.5, 0.6 + i * 0.8, 0.62], [x + 0.5, 0.6 + i * 0.8, 0.62], 0.05, steel, 4),
    ),
  );

function mains(long: number): Poly[] {
  const out: Poly[] = [];
  const end = long / 2 - 2;
  for (const [y, z, r, mat] of [
    [8.05, -0.1, 0.36, second],
    [8.85, -0.24, 0.2, trim],
  ] as const) {
    out.push(rod([-end, y, z], [end, y, z], r, mat, 9));
    for (let x = -end + span(3, 9); x < end; x += span(9, 15))
      out.push(
        lathe(
          [
            [r * 1.45, -0.16],
            [r * 1.45, 0.16],
          ],
          9,
          mat,
          "x",
        ).move(x, y, z),
      );
  }
  return out;
}

function facade(long: number, dockside: boolean, from: number): { stout: Poly; slight: Poly } {
  const bays = Math.round(long / BERTH.bay);
  const w = long / bays;
  const edge = (i: number): number => -long / 2 + w * i;
  const mid = (i: number): number => edge(i + 0.5);
  const mouths = dockside ? BERTH.mouths : [];
  const stout: Poly[] = [course(UPPER, [wall, wall, coping, coping, wall], [-long / 2, long / 2])];
  const slight: Poly[] = [];
  let at = -long / 2;
  for (const i of [...mouths, bays]) {
    const to = i < bays ? mid(i) - GAP : long / 2;
    stout.push(course(LOWER, [toe, toe, toe, toe, tide], [at, to]));
    if (i === bays) break;
    const { stout: s, slight: f } = sluice(mid(i));
    stout.push(...s);
    slight.push(...f);
    at = mid(i) + GAP;
  }
  for (let i = 0; i <= bays; i++) {
    const x = edge(i);
    stout.push(bar([x - 1.3, x + 1.3], [0, HEAD], [-1.5, 0.12], wall, 0.18));
    if (!dockside) continue;
    stout.push(bar([x - 0.55, x + 0.55], [2.2, 12.2], [0.1, 0.55], timber, 0.12));
    for (const y of [3.4, 7.2, 11])
      stout.push(bar([x - 0.75, x + 0.75], [y, y + 0.35], [0.1, 0.62], frame, 0.05));
  }
  for (let x = -long / 2; x < long / 2 - 1; x += BLOCK) {
    const [y, z] = [span(-0.05, 0), PROUD + span(-0.06, 0.04)];
    stout.push(bar([x + 0.05, x + BLOCK - 0.05], [HEAD, 15 + y], [-2.4, z], coping, 0.16));
    for (let u = x + 0.2 + span(0, 0.8); u < x + BLOCK - 1;) {
      const l = Math.min(span(2, 8), x + BLOCK - 0.3 - u);
      if (rnd() < 0.86)
        slight.push(bar([u, u + l], [13.9, 14.55], [z - 0.05, z + 0.025], trim, 0.01));
      u += l + span(0.05, 0.9);
    }
  }
  for (let i = 0; i < bays; i++) {
    if (mouths.includes(i)) continue;
    const x = mid(i);
    for (let k = 0; k < (dockside ? 4 : 2); k++) {
      const high = rnd() < 0.5;
      slight.push(
        drip(
          x + span(-w / 2 + 2, w / 2 - 2),
          high ? HEAD : LEDGE.foot,
          (high ? PANEL.high : PANEL.low) + 0.01,
        ),
      );
    }
    if (!dockside) continue;
    if (i % 3 === 0) {
      slight.push(flat(`${from + i / 3}`, 3.5, number).move(x, 10.9, PANEL.high + 0.03));
      stout.push(...door(x + 6));
    }
    if (i % 5 === 2) slight.push(ladder(x - 5, 15));
    if (i % 6 === 5) stout.push(gauge(x + 7));
  }
  if (dockside) slight.push(...mains(long));
  return { stout: merge(...stout), slight: merge(...slight) };
}

function rail(b: StageBuilder, a: V3, c: V3, at: V3, yaw: number): void {
  const n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / 2.4));
  const parts: Poly[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (rnd() < 0.14) continue;
    const [x, z] = [a[0] + (c[0] - a[0]) * t, a[2] + (c[2] - a[2]) * t];
    parts.push(rod([x, a[1], z], [x, a[1] + 1.15, z], 0.05, steel, 5));
  }
  for (const [y, r] of [
    [1.15, 0.05],
    [0.6, 0.035],
  ] as V2[])
    parts.push(
      tube(
        [
          [a[0], a[1] + y, a[2]],
          [c[0], c[1] + y, c[2]],
        ],
        r,
        steel,
        5,
      ),
    );
  b.place(merge(...parts), at, yaw, { bevel: 0.005 });
}

export function quay(b: StageBuilder, s: Boxy): void {
  reseed(Math.round(s.x * 7 + s.z * 3));
  const at: V3 = [s.x, 0, s.z];
  const { hx, hz, y1, yaw } = s;
  b.place(
    bar(
      [-hx + DEEP - 0.2, hx - DEEP + 0.2],
      [0, y1 - 0.06],
      [-hz + DEEP - 0.2, hz - DEEP + 0.2],
      wall,
    ),
    at,
    yaw,
    { bevel: 0.05 },
  );
  b.place(bar([-hx + 2, hx - 2], [HEAD, y1 - 0.06], [-hz + 2, hz - 2], wall), at, yaw, {
    bevel: 0.05,
  });
  const from = s.x < 0 ? 1 : 5;
  for (const [turn, long, out, dockside] of [
    [Math.PI / 2, hz * 2, hx, true],
    [0, hx * 2, hz, false],
    [-Math.PI / 2, hz * 2, hx, false],
    [Math.PI, hx * 2, hz, false],
  ] as const) {
    const { stout, slight } = facade(long, dockside, from);
    for (const [p, bevel] of [
      [stout, 0.08],
      [slight, 0.012],
    ] as const)
      b.place(p.move(0, 0, out).turn(0, turn, 0), at, yaw, { bevel });
  }
  const posts = [-1, 1].flatMap((x) =>
    [-1, 1].map((z) =>
      bar(
        [x * hx - 1.7 - x * 1.4, x * hx + 1.7 - x * 1.4],
        [0, y1 + 0.02],
        [z * hz - 1.7 - z * 1.4, z * hz + 1.7 - z * 1.4],
        wall,
        0.3,
      ),
    ),
  );
  b.place(merge(...posts), at, yaw, { bevel: 0.1 });
  rail(b, [-hx + 1, y1, -hz + 2], [-hx + 1, y1, hz - 2], at, yaw);
}

const TREAD = 0.9;

export function wedge(b: StageBuilder, s: Ramp): void {
  reseed(Math.round(s.x * 5 + s.z * 11));
  const { hx, hz, h0, h1 } = s;
  const at: V3 = [s.x, 0, s.z];
  const high = (z: number): number => h0 + ((h1 - h0) * (z + hz)) / (hz * 2);
  const ring = (x0: number, x1: number, z: number, top: number): V3[] => [
    [x0, 0, z],
    [x1, 0, z],
    [x1, Math.max(0.03, high(z) + top), z],
    [x0, Math.max(0.03, high(z) + top), z],
  ];
  const slope = (x0: number, x1: number, top: number, mat: number): Poly =>
    loft([ring(x0, x1, -hz, top), ring(x0, x1, hz, top)], mat);
  b.place(slope(-hx + 0.7, hx - 0.7, 0, wall), at, s.yaw, { bevel: 0.04 });
  const list: Poly[] = [];
  const lines: Poly[] = [];
  for (const e of [-1, 1]) {
    const [x0, x1] = e > 0 ? [hx - TREAD, hx] : [-hx, -hx + TREAD];
    list.push(slope(x0, x1, 0.16, coping));
    for (let z = -hz + 3; z < hz - 1; z += 7.4) {
      const top = high(z) - 1.1;
      if (top < 1.4) continue;
      list.push(
        bar(
          e > 0 ? [hx - 0.6, hx + 0.18] : [-hx - 0.18, -hx + 0.6],
          [0, top],
          [z - 0.9, z + 0.9],
          wall,
          0.1,
        ),
      );
    }
    const mid = (x0 + x1) / 2;
    const stripe = (z: number): V3 => [mid, high(z) + 0.17, z];
    for (let z = -hz + 0.6; z < hz - 1.5; z += 3)
      lines.push(
        loft(
          [z, z + 1.5].map((q): V3[] => {
            const [x, y] = stripe(q);
            return [
              [x - 0.32, y - 0.02, q],
              [x + 0.32, y - 0.02, q],
              [x + 0.32, y + 0.03, q],
              [x - 0.32, y + 0.03, q],
            ];
          }),
          trim,
        ),
      );
  }
  b.place(merge(...list), at, s.yaw, { bevel: 0.06 });
  b.place(merge(...lines), at, s.yaw, { bevel: 0 });
}

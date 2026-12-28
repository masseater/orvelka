import { MAT, REEF, hull, lathe, loft, merge, rod, slab, type Poly } from "#/mech/index.ts";
import type { Stage } from "#/tuning/index.ts";
import type { V2, V3 } from "#/vec.ts";
import { vertebra, type Fate } from "./carcass.ts";
import { rib } from "./growth.ts";
import { hulk, section, shed } from "./hulk.ts";
import { curved, roll } from "./plan.ts";
import { accent, frame, main, mark, second, span, trim } from "./props.ts";
import type { StageBuilder } from "./stage-builder.ts";

type Rise = (x: number, z: number, out: number) => number;

const eased = (t: number): number => Math.min(1, Math.max(0, t)) ** 2;

const RISES: Record<string, Rise> = {
  saltpan: (_x, _z, out) => Math.max(0, out - 1500) * 0.003,
  drydock: (x, z, out) =>
    eased(out / 260) * 3 * Math.sin(x * 0.007 + 1.3) * Math.cos(z * 0.006) +
    Math.max(0, out - 700) * 0.006 * (1 + 0.6 * Math.sin(x * 0.0021 + z * 0.0033)),
  whalefall: (x, z, out) =>
    eased(out / 260) *
    (8 * Math.sin(x * 0.007 + 1.3) * Math.cos(z * 0.006) +
      5 * Math.sin(x * 0.013 + z * 0.011) -
      10),
};

export function rim(stage: Stage, x: number, z: number): number {
  const out = Math.max(Math.abs(x), Math.abs(z)) - (stage.half + 12);
  return out > 0 ? (RISES[stage.id]?.(x, z, out) ?? 0) : 0;
}

const around = (turn: number, far: number): V2 => [Math.sin(turn) * far, Math.cos(turn) * far];

function stranded(plate: number): Poly {
  const list = [
    loft(
      [-150, -128, -80, 0, 50, 90, 120, 138, 150].map((z) => section(z)),
      plate,
    ),
    hull(
      [
        { y: 40, w: 20, d: 20, z: -134, c: 1 },
        { y: 96, w: 13, d: 15, z: -138, c: 1 },
      ],
      second,
    ),
    rod([0, 78, -104], [1.5, 124, -106], 1.2, frame, 5),
  ];
  for (const [w, d, y] of [
    [41, 46, 44],
    [34, 34, 58],
    [28, 22, 72],
  ] as V3[])
    list.push(
      hull(
        [
          { y, w, d, z: -106, c: 1.4 },
          { y: y + 14, w: w - 1, d: d - 1, z: -106, c: 1.4 },
        ],
        mark,
      ),
    );
  for (const z of [-46, 58])
    list.push(
      rod([-13, 44, z], [-13, 86, z], 1.5, accent, 5),
      rod([13, 44, z], [13, 86, z], 1.5, accent, 5),
      rod([-13, 78, z], [13, 78, z], 1.2, accent, 5),
      rod([13, 50, z], [17, 80, z + 44], 1.1, accent, 5),
    );
  return merge(...list);
}

const WRECKS = [
  [0.62, 1500, 2.1, -0.34, 1.5, -26],
  [1.3, 1900, 0.4, 0.12, 1.9, -16],
  [1.72, 1240, 2.7, 0.52, 1.1, -22],
  [2.62, 2250, 1.2, -0.1, 2.2, -10],
  [3.3, 1420, 0.2, 0.3, 1.2, -18],
  [3.72, 2050, 1.8, -0.24, 1.8, -24],
  [5.24, 1330, 2.3, -0.46, 1.3, -30],
  [5.72, 2350, 0.9, 0.16, 2.1, -14],
] as const;

function graveyard(b: StageBuilder, stage: Stage): void {
  const k = stage.half / 225;
  hulk(b, [-90 * k, -12, 440 * k], 1.2, 0.2, 2);
  hulk(b, [330 * k, -14, -400 * k], 2.3, -0.24, 9);
  hulk(b, [-520 * k, -14, 60 * k], 2.9, 0.16, 17);
  WRECKS.forEach(([turn, far, yaw, roll, size, sunk], i) => {
    const [x, z] = around(turn, far);
    const p = stranded(i % 3 ? main : second)
      .turn(0, 0, roll)
      .scale(size, size, size);
    b.place(p, [x, rim(stage, x, z) + sunk * size, z], yaw, { bevel: 0 });
  });
}

function silos(): Poly {
  const list: Poly[] = [];
  for (let k = 0; k < 4; k++) {
    const h = 46 + (k % 2) * 7;
    const c = lathe(
      [
        [11, 0],
        [11, h],
        [9.6, h + 3.4],
        [3, h + 6.4],
        [2.6, h + 9],
      ],
      20,
      k % 2 ? second : main,
      "y",
    );
    for (let q = 1; q < 6; q++) c.seam([0, (h * q) / 6, 0], [0, 1, 0], 0.5);
    list.push(c.move(-36 + k * 24, 0, 0));
  }
  return merge(
    ...list,
    hull(
      [
        { y: 58, w: 92, d: 5, c: 0.6 },
        { y: 64, w: 92, d: 5, c: 0.6 },
      ],
      accent,
    ),
    rod([-46, 0, 0], [-46, 74, 0], 2.4, trim, 10),
  );
}

const slewing = (): Poly =>
  merge(
    rod([-9, 0, 0], [-3, 90, 0], 1.6, accent, 7),
    rod([9, 0, 0], [3, 90, 0], 1.6, accent, 7),
    rod([-34, 84, 0], [74, 104, 0], 2.2, accent, 7),
    rod([0, 90, 0], [0, 122, 0], 1.3, accent, 7),
    rod([0, 122, 0], [70, 103, 0], 0.4, frame, 6),
    rod([0, 122, 0], [-32, 85, 0], 0.4, frame, 6),
  );

function luffing(lean: number): Poly {
  const tip: V3 = [96 * Math.cos(lean), 74 + 96 * Math.sin(lean), 0];
  const legs = ([-1, 1] as const).flatMap((e) =>
    ([-1, 1] as const).map((q) => rod([e * 17, 0, q * 13], [e * 8, 52, q * 7], 2, accent, 5)),
  );
  return merge(
    ...legs,
    rod([-17, 20, 13], [17, 20, 13], 1.5, accent, 5),
    rod([-17, 20, -13], [17, 20, -13], 1.5, accent, 5),
    hull(
      [
        { y: 52, w: 26, d: 20, c: 1 },
        { y: 74, w: 24, d: 18, c: 1 },
      ],
      main,
    ),
    rod([10, 70, 0], tip, 2.3, accent, 5),
    rod([-8, 74, 0], [-20, 128, 0], 1.8, accent, 5),
    rod([-20, 128, 0], tip, 0.6, frame, 4),
    rod([-20, 128, 0], [-30, 74, 0], 1, frame, 4),
    rod(tip, [tip[0], tip[1] - 46, 0], 0.5, frame, 4),
  );
}

const chimney = (tall: number): Poly =>
  merge(
    ...[0, 0.68, 0.76, 0.84, 0.92].map((from, i, all) => {
      const to = all[i + 1] ?? 1;
      const wide = (t: number): number => 12 - 5.5 * t;
      return lathe(
        [
          [wide(from), from * tall],
          [wide(to), to * tall],
        ],
        12,
        i % 2 ? trim : main,
        "y",
      );
    }),
  );

function sawtooth(teeth: number): Poly {
  const [bay, eaves, high] = [26, 34, 50];
  const line: V2[] = [[(-teeth * bay) / 2, 0]];
  for (let i = 0; i < teeth; i++) {
    const x = (i - teeth / 2) * bay;
    line.push([x, high], [x + bay, eaves]);
  }
  return slab([[(teeth * bay) / 2, 0], ...line.toReversed()], 90, second, { axis: "z", inset: 0 });
}

const spheres = (): Poly =>
  merge(
    ...[-34, 0, 34].flatMap((x, k) => {
      const r = 15 - k * 1.5;
      const ball = lathe(
        Array.from({ length: 11 }, (_, i): V2 => {
          const a = (i / 10 - 0.5) * Math.PI;
          return [Math.max(0.3, Math.cos(a) * r), r + 7 + Math.sin(a) * r];
        }),
        18,
        mark,
        "y",
      );
      for (const f of ball.faces) f.soft = true;
      const legs = Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        const [c, q] = [Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94];
        return rod([x + c, 0, q], [x + c, r + 7, q], 0.7, frame, 6);
      });
      return [ball.move(x, 0, 0), ...legs, rod([x, 0, r], [x + 6, r * 2 + 8, 0], 0.5, accent, 5)];
    }),
  );

const berthed = (plate: number) => (): Poly => stranded(plate).scale(1.25, 1.1, 1.25);

const HARBOUR = [
  [1.02, 1150, 2.4, (): Poly => luffing(0.9)],
  [1.16, 1190, 2.2, (): Poly => luffing(0.55)],
  [1.32, 1240, 2.7, (): Poly => luffing(1.05)],
  [1.98, 1500, 0.3, (): Poly => chimney(250)],
  [2.05, 1560, 0, (): Poly => chimney(215)],
  [1.92, 1330, 0.5, (): Poly => sawtooth(9)],
  [0.86, 1290, 2.6, berthed(second)],
  [4.62, 1330, 3.1, berthed(accent)],
  [2.9, 1420, 3.3, (): Poly => luffing(0.7)],
  [3.02, 1390, 3.6, (): Poly => luffing(1)],
  [3.5, 1700, 0, (): Poly => chimney(290)],
  [3.46, 1400, 0.2, (): Poly => sawtooth(12)],
  [4.36, 1180, 5, (): Poly => luffing(0.8)],
  [4.5, 1220, 4.7, (): Poly => luffing(0.45)],
  [4.98, 1600, 0, (): Poly => chimney(240)],
] as const;

const PLANTS: Partial<Record<number, () => Poly>> = { 3: spheres, 9: silos, 14: spheres };

function harbour(b: StageBuilder, stage: Stage): void {
  const far = stage.half;
  const k = far / 225;
  hulk(b, [-60 * k, -10, 430 * k], 1.75, 0.1, 5);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * 6.283 + 0.2;
    const r = far * span(1.45, 1.9);
    if (Math.abs(a - 6.15) < 0.55 || a < 0.5) continue;
    const [x, z] = around(a, r);
    const at: V3 = [x, rim(stage, x, z) - 6, z];
    const plant = PLANTS[i];
    if (plant) b.place(plant(), at, a, { bevel: 0.2 });
    else shed(b, at, a, [0, 1, 0, 2][i % 4]!, i);
  }
  for (const [x, z] of [
    [-420 * k, -260 * k],
    [380 * k, -390 * k],
    [90 * k, 470 * k],
  ] as V2[])
    b.place(slewing(), [x, rim(stage, x, z) - 3, z], span(0, 6), { bevel: 0.1 });
  for (const [turn, r, yaw, build] of HARBOUR) {
    const [x, z] = around(turn, r);
    b.place(build(), [x, rim(stage, x, z) - 4, z], yaw, { bevel: 0 });
  }
}

const STRATA = [
  [-172, -0.05, REEF.silt],
  [-118, 0.07, REEF.silt],
  [-66, 0.2, REEF.silt],
  [-26, 0.34, frame],
  [-16, 0.55, REEF.pale],
  [-9, 0.57, trim],
  [-6, 0.63, REEF.pale],
  [-1, 0.645, accent],
  [5, 0.86, REEF.pale],
  [11, 0.875, frame],
  [15, 0.985, REEF.lip],
  [40, 1, REEF.silt],
  [250, 0.97, REEF.silt],
  [262, -0.05, REEF.silt],
] as const;
const FOOT = 4;
const TOP = 11;

interface Scarp {
  from: number;
  to: number;
  far: number;
  tall: number;
  seed: number;
}

const SCARPS: readonly Scarp[] = [
  { from: 0.3, to: 1.72, far: 1420, tall: 236, seed: 1 },
  { from: 2.06, to: 2.46, far: 1180, tall: 128, seed: 5 },
  { from: 2.72, to: 3.52, far: 1900, tall: 262, seed: 9 },
  { from: 3.8, to: 4.12, far: 1260, tall: 118, seed: 13 },
  { from: 4.4, to: 5.32, far: 1650, tall: 214, seed: 17 },
  { from: 5.66, to: 5.96, far: 1100, tall: 104, seed: 21 },
];

function scarp({ from, to, far, tall, seed }: Scarp): Poly {
  const n = Math.round(((to - from) * far) / 13);
  const gorge = (s: number, wide: number, salt: number): number =>
    Math.max(0, 1 - Math.abs(roll(s, seed * 97, wide, salt)) * 3.4);
  const p = loft(
    Array.from({ length: n + 1 }, (_, i): V3[] => {
      const turn = from + ((to - from) * i) / n;
      const s = turn * far;
      const end = Math.min(1, Math.min(i, n - i) / 7);
      const cut = 62 * gorge(s, 330, 71) + 30 * gorge(s, 118, 72) + 17 * gorge(s, 47, 73);
      const line = 80 * roll(s, seed * 53, 420, 74) + 20 * roll(s, seed * 53, 96, 75);
      const high =
        tall *
        (0.93 + 0.07 * roll(s, seed, 190, 76)) *
        (1 - cut / 380) *
        (0.62 + 0.38 * end ** 0.6);
      return STRATA.map(([back, up], k): V3 => {
        const lower = Math.min(1, k / FOOT);
        const fan = k < FOOT ? (1 - lower) * 0.7 : 0;
        const recess = k > TOP ? 0 : cut * (k < FOOT ? lower * 1.1 - fan : 1.1);
        const rough = k > TOP ? 0 : (k < FOOT ? 9 : 5) * roll(s, k * 61 + seed * 7, 27, 77);
        const r = far + back + line + recess + rough + (1 - end) ** 2 * 130 * (k > TOP ? -0.6 : 1);
        const y = up * high + (k > 1 && k < TOP ? 3 * roll(s, k * 37 + seed, 64, 78) : 0);
        return [Math.sin(turn) * r, y - 12, Math.cos(turn) * r];
      });
    }),
    second,
  );
  p.faces.forEach((f, i) => {
    if (f.tag[0] === "r") f.mat = STRATA[i % STRATA.length]![2];
    f.rnd = 0.5;
    f.soft = true;
  });
  return p;
}

const BACKBONE = {
  way: [
    [-262, -592],
    [-150, -566],
    [-20, -598],
    [96, -628],
    [206, -590],
    [270, -540],
  ] as readonly V2[],
  head: { hx: 15, hz: 14, h: 32 },
  tail: 0.36,
  slack: 5,
};
const FATES: readonly (Fate | null)[] = [
  { spine: 1, wings: [1, 1], lean: [0.05, 0.04, 0.06] },
  { spine: 1, wings: [1, 0.4], lean: [-0.03, -0.09, 0.12] },
  { spine: 0.5, wings: [1, 1], lean: [0.1, 0.12, -0.1] },
  { spine: 1, wings: [0.3, 1], lean: [-0.08, -0.05, 0.2] },
  null,
  { spine: 0.2, wings: [0.5, 0], lean: [0.3, 0.7, 0.5] },
  { spine: 1, wings: [1, 1], lean: [0.04, 0.02, -0.14] },
  { spine: 1, wings: [0, 1], lean: [-0.06, 0.16, -0.22] },
  { toppled: true, spine: 0, wings: [0.4, 1], lean: [0.22, 0.4, 0.1] },
  { spine: 0.8, wings: [1, 0.5], lean: [0.08, -0.1, 0.05] },
  { spine: 0.35, wings: [0, 0], lean: [-0.1, 0.2, 0.16] },
  { spine: 0.8, wings: [0.4, 0], lean: [0.06, -0.12, -0.3] },
  { spine: 0, wings: [0, 0], lean: [0.16, 0.24, 0.1] },
  { spine: 0.3, wings: [0, 0], lean: [-0.12, -0.3, 0.2] },
];

function backbone(b: StageBuilder, stage: Stage): void {
  const { head, tail, slack } = BACKBONE;
  const way = curved(BACKBONE.way);
  const spot = (far: number): { at: V2; yaw: number } => {
    let left = far;
    for (let i = 1; i < way.length; i++) {
      const [[x, z], [u, w]] = [way[i - 1]!, way[i]!];
      const long = Math.hypot(u - x, w - z);
      if (left <= long || i === way.length - 1) {
        const t = left / long;
        return { at: [x + (u - x) * t, z + (w - z) * t], yaw: Math.atan2(u - x, w - z) };
      }
      left -= long;
    }
    return { at: way[0]!, yaw: 0 };
  };
  let far = 0;
  FATES.forEach((fate, i) => {
    const k = 1 - (1 - tail) * (i / (FATES.length - 1)) ** 0.9;
    const [hx, hz, h] = [head.hx * k, head.hz * k, head.h * k];
    far += hz;
    if (fate) {
      const { at, yaw } = spot(far);
      const aside = roll(i * 3.1, 0.5, 1, 77) * 5 * k;
      const [x, z] = [at[0] + Math.cos(yaw) * aside, at[1] - Math.sin(yaw) * aside];
      const buried = h * (0.14 + 0.3 * Math.abs(roll(i * 1.7, 4.5, 1, 78)));
      vertebra(b, [x, rim(stage, x, z) - buried, z], yaw, hx, hz, h, { ...fate, afar: true });
    }
    far += hz + slack * (0.4 + Math.abs(roll(i * 2.3, 8.5, 1, 79)));
  });
}

function escarpments(b: StageBuilder, stage: Stage): void {
  const far = stage.half;
  const k = far / 225;
  hulk(b, [-520 * k, -18, -250 * k], 0.5, 0.26, 21, MAT.heat);
  hulk(b, [120 * k, -16, 470 * k], 1.9, -0.3, 4, MAT.heat);
  backbone(b, stage);
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    for (const e of [-1, 1]) {
      const [x, z] = [far + 130 + e * (30 + 16 * Math.sin(t * 3.1)), -260 + t * 330];
      const tall = 62 + 34 * Math.sin(t * 3.1);
      b.place(
        rib({ t: "cyl", x, z, r: 6, y0: 0, y1: tall, tag: "rib" }, -e).poly,
        [x, rim(stage, x, z) - 2, z],
        0,
        { bevel: 0.1 },
      );
    }
  }
  for (const s of SCARPS) b.place(scarp(s), [0, 0, 0], 0, { bevel: 0 });
}

const SKYLINES: Record<string, (b: StageBuilder, stage: Stage) => void> = {
  saltpan: graveyard,
  drydock: harbour,
  whalefall: escarpments,
};

export const skyline = (b: StageBuilder, stage: Stage): void => {
  SKYLINES[stage.id]?.(b, stage);
};

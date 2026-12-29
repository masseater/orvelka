import {
  all,
  along,
  burner,
  burners,
  cage as ringCage,
  core,
  facing,
  inset,
  slit,
  steps,
  twin,
  type Cut,
} from "#/forge/armour.ts";
import { Blueprint } from "#/forge/blueprint.ts";
import {
  carve,
  chamfered,
  cleave,
  dent,
  dye,
  flush,
  hull,
  paired,
  plated,
  ribbed3,
  shave,
  swollen,
  through,
  type Cage,
} from "#/forge/cage.ts";
import { on } from "#/forge/fittings.ts";
import { lie } from "#/forge/joinery.ts";
import { HARD, KIND, M, aim, hand, piston } from "#/forge/kit.ts";
import { handle, triggerGuard } from "#/forge/limbs.ts";
import {
  add,
  around,
  ball,
  box,
  cut,
  cyl,
  fine,
  lathe,
  move,
  paint,
  poly,
  scale,
  spin,
  sym,
  tube,
  turn,
  type Solid,
} from "#/forge/sdf.ts";
import { held } from "#/forge/turnery.ts";
import { sub, unit, type V2, type V3 } from "#/vec.ts";

const {
  main,
  second,
  accent,
  frame,
  rubber,
  eye,
  trim,
  glass,
  gun,
  dark,
  more: deep,
  extra: warm,
  iron: mid,
} = M;

export const FRESNEL = {
  ...HARD,
  [main]: { color: 0x4f6c8c, rough: 0.34, metal: 0 },
  [deep]: { color: 0x213349, rough: 0.4, metal: 0 },
  [second]: { color: 0xc4d0d9, rough: 0.4, metal: 0 },
  [mid]: { color: 0x8ea3b8, rough: 0.38, metal: 0 },
  [accent]: { color: 0xe8821e, rough: 0.36, metal: 0 },
  [eye]: { color: 0xffd98a, rough: 0.1, metal: 0, glow: 1, kind: KIND.prism },
  [glass]: { color: 0xa4e2d3, rough: 0.05, metal: 1, kind: KIND.prism },
  [warm]: { color: 0xffcb7c, rough: 0.06, metal: 1, glow: 0.6, kind: KIND.prism },
  [frame]: { color: 0x3a3e47, rough: 0.5, metal: 0.5 },
  [gun]: { color: 0x565b66, rough: 0.4, metal: 0.6 },
  [trim]: { color: 0x868c97, rough: 0.35, metal: 0.8 },
};

const wheelwise = (s: Solid, n: number, phase = 0): Solid =>
  around(spin(s, 0, 0, -90), "z", n, phase + Math.PI / 2);

const cage = (ink: number, points: readonly V3[], w = 0.05): Cage =>
  chamfered(flush(hull(points, ink)), w);
const both = (ink: number, points: readonly V3[], w = 0.05): Cage => cage(ink, paired(points), w);
type Gem = readonly [
  y: number,
  w: number,
  f: number,
  r: number,
  nose: number,
  tail: number,
  fore: number,
  aft: number,
  x?: number,
  z?: number,
];
const gem = (ink: number, rows: readonly Gem[], bevel = 0.05): Cage =>
  chamfered(
    flush(
      ribbed3(
        rows.map(([at, w, f, r, nf, nr, a, c, x = 0, z = 0]) => ({
          at,
          p: [
            [x + nf, z + f],
            [x + w, z + a],
            [x + w, z - c],
            [x + nr, z - r],
            [x - nr, z - r],
            [x - w, z - c],
            [x - w, z + a],
            [x - nf, z + f],
          ] as V2[],
        })),
        "y",
        ink,
      ),
    ),
    bevel,
  );
const jacket = (c: Cage, by: number, ink: number, ...cuts: readonly Cut[]): Cage =>
  chamfered(
    cuts.reduce((q, p) => shave(q, p), dye(swollen(c, by), all, ink)),
    0.05,
    (_, at) =>
      cuts.some(
        ([x, y, z, d]) =>
          Math.abs(x * at[0] + y * at[1] + z * at[2] - d) < 0.002 * Math.hypot(x, y, z),
      ),
  );
const sheet = (
  ink: number,
  line: readonly V2[],
  [a, b]: V2,
  slim = 0.84,
  drift: V2 = [0, 0],
  bevel = 0.04,
): Cage => {
  const mean = (k: 0 | 1): number => line.reduce((n, q) => n + q[k], 0) / line.length,
    [cz, cy] = [mean(0), mean(1)];
  return chamfered(
    hull(
      [
        ...line.map(([z, y]): V3 => [a, y, z]),
        ...line.map(([z, y]): V3 => [
          b,
          cy + (y - cy) * slim + drift[1],
          cz + (z - cz) * slim + drift[0],
        ]),
      ],
      ink,
    ),
    bevel,
  );
};
const shaft = (r: number, y0: number, y1: number, ink: number = frame): Solid =>
  paint(cyl(r, y0, y1, "y", 0.04), ink);
const link = (r: number, from: V3, to: V3, ink: number = gun): Solid => {
  const d = sub(to, from);
  return along(paint(cyl(r, 0, Math.hypot(...d), "y", 0.03), ink), unit(d), [0, 0, 1], from);
};
const disc = (r: number, x0: number, x1: number, at: V3, ink: number): Solid =>
  paint(move(cyl(r, x0, x1, "x", 0.03), ...at), ink);
const iris = (r: number, at: V3, core: number = gun, t = r * 0.3): Solid =>
  move(
    add(
      paint(
        lathe(
          poly([
            [0, -t],
            [r, -t],
            [r, t * 0.5],
            [r * 0.92, t],
            [r * 0.8, t * 0.7],
            [r * 0.8, t * 0.1],
            [0, t * 0.1],
          ]),
          "x",
        ),
        frame,
      ),
      paint(
        lathe(
          poly([
            [r * 0.34, 0],
            [r * 0.74, 0],
            [r * 0.74, t * 0.3],
            [r * 0.58, t * 0.8],
            [r * 0.54, t * 0.3],
            [r * 0.38, t * 0.86],
            [r * 0.34, t * 0.4],
          ]),
          "x",
        ),
        trim,
      ),
      paint(cyl(r * 0.28, -t, t * 0.9, "x", 0.02), gun),
      paint(cyl(r * 0.15, 0, t * 1.08, "x", 0.01), core),
    ),
    ...at,
  );
const slot = (w: number, l: number, ink: number = accent): Solid =>
  add(paint(box(w + 0.07, 0.03, l + 0.07, 0.02), dark), paint(box(w, 0.05, l, 0.02), ink));
const louvres = (w: number, l: number, n: number): Solid =>
  add(
    paint(box(w, 0.03, l, 0.02), dark),
    ...Array.from({ length: n }, (_, i) =>
      paint(
        move(
          turn(box(w - 0.05, 0.03, (l / n) * 0.62, 0.01), 0.5, 0, 0),
          0,
          0.05,
          -l + ((2 * i + 1) * l) / n,
        ),
        gun,
      ),
    ),
  );
const grip = (w: number, ink: number = trim): Solid =>
  paint(
    tube(
      [
        [-w, -0.05, 0],
        [-w, 0.15, 0],
        [w, 0.15, 0],
        [w, -0.05, 0],
      ],
      0.045,
    ),
    ink,
  );

const parted = (c: Cage, half: number, gap: number, x = 0): Cage[] =>
  [1, -1].map((s) => shave(c, [-s, 0, 0, -half - gap - s * x]));
const strip = (c: Cage, by: number, ink: number, half: number, x = 0): Cage =>
  dye(shave(shave(swollen(c, -by), [1, 0, 0, half + x]), [-1, 0, 0, half - x]), all, ink);
const cowl = (at: V3, dir: V3, r: number, ink: number): Solid => {
  const d = unit(dir),
    lap = (k: number, y: number): V3[] =>
      Array.from({ length: 8 }, (_, i): V3 => {
        const a = ((i + 0.5) * Math.PI) / 4;
        return [Math.cos(a) * r * k, y * r, Math.sin(a) * r * k];
      });
  return aim(
    cut(
      plated(cage(ink, [...lap(1.3, 0.14), ...lap(1.46, 0.8), ...lap(1.1, 1.8)], 0.05), 0.02),
      cyl(r * 1.14, -r, r * 0.9, "y"),
      { mat: dark },
    ),
    [-d[0], -d[1], -d[2]],
    at,
  );
};

export default function fresnel(): Blueprint {
  const b = new Blueprint("fresnel", 20.4, FRESNEL);
  b.joint("pelvis", "root", [0, 11.7, 0]);
  b.joint("waist", "pelvis", [0, 0.55, 0]);
  b.joint("chest", "waist", [0, 0.8, 0]);
  b.joint("neck", "chest", [0, 2.15, 0.2]);
  b.joint("head", "neck", [0, 0.46, 0.2]);
  b.pair("pauldron", "chest", [2.75, 2.05, -0.15]);
  b.pair("shoulder", "chest", [3.7, 1.8, -0.15]);
  b.chain("shoulder", {
    elbow: [0.12, -2.45, 0],
    wrist: [0, -2.75, 0.05],
    fingers: [-0.05, -0.82, 0],
    tips: [0, -0.63, 0],
  });
  b.chain("pelvis", {
    hip: [1.8, -0.2, 0],
    knee: [0.08, -3.85, 0.1],
    ankle: [0.08, -6.3, -0.15],
    toe: [0, -0.95, 0.75],
  });
  b.pair("cuff", "hip", [0.08, -3.85, 0.1]);
  b.pair("skirtF", "pelvis", [1.0, 0.2, 0.83]);
  b.pair("skirtS", "pelvis", [3.12, -0.2, -0.1]);
  b.joint("skirtB", "pelvis", [0, 0.3, -0.8]);
  b.joint("lens", "chest", [0, 2.6, -2.25]);
  b.joint("gun", "wristR", [0.45, -0.56, 0]);
  bones(b);
  hips(b);
  wings(b);
  belly(b);
  chest(b);
  back(b);
  helm(b);
  halo(b);
  shoulders(b);
  arm(b);
  thigh(b);
  shin(b);
  foot(b);
  rifle(b);
  b.muzzles.lens = { bone: "lens", at: [0, 0, 0.5] };
  b.muzzles.packL = { bone: "chest", at: [0.83, 2.16, -1.66] };
  b.muzzles.packR = { bone: "chest", at: [-0.83, 2.16, -1.66] };
  b.muzzles.palm = { bone: "wristL", at: [0, -0.8, 0.25] };
  return b;
}

function bones(b: Blueprint): void {
  b.frame(
    "pelvis",
    add(
      disc(0.5, -1.65, 1.65, [0, -0.2, 0], frame),
      sym(add(disc(0.64, 1.04, 1.18, [0, -0.2, 0], gun), disc(0.7, 1.28, 1.42, [0, -0.2, 0], gun))),
      paint(move(cyl(0.72, -0.1, 0.1, "y", 0.03), 0, 0.42, 0), gun),
    ),
    { name: "axle" },
  );
  b.frame(
    "waist",
    add(
      shaft(0.46, -0.3, 0.95, frame),
      sym(piston([0.8, -0.3, 0.16], [1.06, 0.98, 0.3], 0.14)),
      sym(piston([0.5, -0.25, -0.5], [0.72, 0.95, -0.66], 0.12)),
    ),
    { name: "column" },
  );
  b.frame(
    "chest",
    add(
      disc(0.46, -3.5, 3.5, [0, 1.8, -0.15], gun),
      sym(
        add(
          disc(0.68, 2.02, 2.14, [0, 1.8, -0.15], frame),
          disc(0.62, 2.24, 2.36, [0, 1.8, -0.15], trim),
        ),
      ),
    ),
    { name: "crossbar" },
  );
  b.frame(
    "neck",
    add(
      shaft(0.32, -0.6, 0.4, frame),
      ...[-0.3, -0.08, 0.14].map((y) =>
        paint(move(cyl(0.42, -0.06, 0.06, "y", 0.02), 0, y, 0), gun),
      ),
    ),
    { name: "neck" },
  );
  b.frame(
    "shoulder",
    add(
      paint(ball(0.58), frame),
      link(0.3, [0, 0, 0], [0.12, -2.45, 0]),
      piston([0.08, -0.4, -0.42], [0.12, -2.1, -0.5], 0.13),
      paint(move(box(0.3, 0.16, 0.36, 0.05), 0.08, -1.98, 0), gun),
    ),
    { name: "bone" },
  );
  b.frame(
    "elbow",
    add(
      disc(0.44, -0.46, 0.46, [0, 0, 0], frame),
      link(0.3, [0, 0, 0], [0, -2.75, 0.05]),
      paint(move(cyl(0.46, -0.1, 0.1, "y", 0.03), 0, -2.5, 0.04), frame),
      paint(move(cyl(0.4, -0.08, 0.08, "y", 0.02), 0, -2.72, 0.05), trim),
      sym(iris(0.6, [0.5, 0, 0])),
    ),
    { name: "bone" },
  );
  b.frame(
    "hip",
    add(
      paint(ball(0.62), frame),
      link(0.38, [0, 0, 0], [0.08, -3.85, 0.1]),
      sym(piston([0.34, -2.5, -0.3], [0.42, -3.6, -0.34], 0.14)),
      paint(move(box(0.36, 0.2, 0.4, 0.06), 0.08, -3.1, 0.06), gun),
    ),
    { name: "bone" },
  );
  b.frame(
    "knee",
    add(
      disc(0.52, -0.6, 0.6, [0, 0, 0], frame),
      link(0.36, [0, 0, 0], [0.08, -6.3, -0.15]),
      iris(0.76, [0.68, 0, 0], accent),
      disc(0.58, -0.78, -0.6, [0, 0, 0], main),
      disc(0.3, -0.86, -0.7, [0, 0, 0], gun),
      sym(piston([0.3, -4.2, -0.5], [0.3, -6.0, -0.5], 0.13)),
    ),
    { name: "bone" },
  );
  b.frame(
    "ankle",
    add(
      disc(0.36, -0.5, 0.5, [0, 0, 0], frame),
      sym(iris(0.54, [0.52, 0, 0])),
      sym(piston([0.34, 0.1, 0.42], [0.4, -0.7, 1.0], 0.1)),
    ),
    { name: "bone" },
  );
}

function hips(b: Blueprint): void {
  const block = both(deep, [
    [0.56, 0.36, 0.76],
    [0.94, 0.3, 0.3],
    [0.94, 0.3, -0.6],
    [0.64, 0.36, -0.9],
    [0.94, -0.3, 0.3],
    [0.94, -0.3, -0.6],
    [0.46, -0.2, 0.98],
    [0.34, -0.85, 0.52],
    [0.44, -0.85, -0.4],
    [0.6, -0.3, -1.06],
  ]);
  const cover = (z: number): Cage =>
    jacket(
      block,
      0.09,
      main,
      through([0, 0, -Math.sign(z)], [0, 0, z]),
      through([0, 1, 0], [0, 0.26, 0]),
      through([0, -1, 0], [0, -0.52, 0]),
      through([1, -0.35, 0], [0.5, 0, 0]),
      through([-1, -0.35, 0], [-0.5, 0, 0]),
    );
  const rear = cover(-0.5);
  b.armor(
    "pelvis",
    add(
      plated(block, 0.03),
      plated(cover(0.42), 0.026),
      plated(rear, 0.026),
      on(louvres(0.3, 0.16, 2), rear, [0, 0.2, -1], 0, 0),
    ),
    { mat: deep, name: "pelvis" },
  );
}

function wings(b: Blueprint): void {
  const blade = sheet(
      second,
      [
        [0.5, 0.75],
        [0.82, -0.2],
        [0.5, -2.2],
        [-0.86, -5.1],
        [-1.16, -4.9],
        [-0.86, -1.8],
        [-0.6, 0.45],
      ],
      [-0.02, 0.22],
      0.84,
      [0, 0],
      0.05,
    ),
    [tip, root] = cleave(blade, through([0, 1, 0.5], [0, -1.55, 0]), 0.08);
  const base = dye(root, all, main);
  b.armor(
    "skirtS",
    add(
      plated(facing(tip, [1, 0, 0], 0.13, 0.05, 0.9), 0.024),
      plated(base, 0.03),
      core(blade, 0.07),
      on(slot(0.07, 0.42), base, [1, 0, 0], 0.16, 0.26),
      on(louvres(0.2, 0.3, 3), base, [1, 0, 0], -0.24, -0.1),
    ),
    { mat: second, name: "blade" },
  );
}

function belly(b: Blueprint): void {
  const wrap = gem(deep, [
    [-0.12, 0.6, 0.62, 0.5, 0.3, 0.3, 0.1, 0.1],
    [0.36, 0.78, 0.86, 0.6, 0.34, 0.36, 0.2, 0.2],
    [0.86, 0.7, 0.8, 0.56, 0.32, 0.34, 0.2, 0.2],
  ]);
  b.armor(
    "waist",
    add(
      ...steps(wrap, 0.08, through([0, 1, 0], [0, 0.52, 0]), through([0, 1, 0], [0, 0.18, 0])).map(
        (q) => plated(q, 0.026),
      ),
      core(wrap, 0.1),
    ),
    { mat: deep, name: "abdomen" },
  );
}

function chest(b: Blueprint): void {
  const prow = gem(
    deep,
    [
      [0.0, 0.76, 0.7, 0.66, 0.3, 0.4, 0.1, 0.2],
      [0.6, 1.36, 1.36, 0.9, 0.42, 0.7, 0.2, 0.3],
      [1.2, 1.86, 1.6, 1.05, 0.5, 0.9, 0.16, 0.4],
      [1.85, 2.0, 1.2, 1.1, 0.5, 0.9, 0.0, 0.5],
      [2.4, 1.4, 0.5, 0.9, 0.5, 0.8, 0.0, 0.4],
    ],
    0.06,
  );
  const wedge = cage(
    second,
    [
      [0.64, 0.98, 2.0],
      [0.86, 1.8, 1.5],
      [1.16, 2.34, 0.7],
      [2.06, 2.22, 0.04],
      [2.26, 1.78, 0.42],
      [2.2, 1.34, 0.56],
      [0.8, 0.78, 1.66],
      [0.86, 1.4, 1.0],
      [1.9, 1.5, -0.1],
    ],
    0.06,
  );
  const [low, high] = cleave(wedge, through([-0.36, 1, -0.06], [1.3, 1.5, 1.1]), 0.22);
  const hatch = both(
    main,
    [
      [0.5, 0.94, 1.96],
      [0.68, 1.62, 1.72],
      [0.96, 2.24, 0.92],
      [0.8, 2.36, 0.6],
      [0.4, 0.78, 1.62],
      [0.8, 1.4, 0.9],
    ],
    0.06,
  );
  b.armor(
    "chest",
    add(
      plated(prow, 0.04),
      sym(
        add(
          plated(high, 0.034),
          plated(low, 0.034),
          core(wedge, 0.2, dark),
          on(slot(0.3, 0.05), prow, [0.62, -0.42, 0.62], 0.12, -0.06),
        ),
      ),
      plated(hatch, 0.034),
      on(turn(grip(0.2), 0, Math.PI / 2, 0), hatch, [0, 0.35, 1], -0.38, 0),
      ...[0.2, -0.2].map((v) =>
        on(paint(cyl(0.07, -0.1, 0.1, "z", 0.02), gun), hatch, [0, 0.35, 1], 0.55, v),
      ),
    ),
    { mat: deep, name: "breast" },
  );
  const collar = cage(main, [
    [0.9, 2.05, 0.7],
    [0.96, 2.36, 0.4],
    [1.0, 2.62, -0.5],
    [0.9, 2.5, -1.0],
    [0.8, 2.05, -1.0],
    [1.5, 2.05, 0.6],
    [1.4, 2.36, 0.36],
    [1.34, 2.62, -0.5],
    [1.44, 2.05, -1.0],
  ]);
  b.armor("chest", sym(plated(collar, 0.03)), { mat: main, name: "collar" });
}
function back(b: Blueprint): void {
  const pack = both(deep, [
    [0.7, 2.5, -0.8],
    [1.1, 2.1, -0.8],
    [1.1, 0.7, -0.8],
    [0.6, 0.3, -0.7],
    [0.6, 2.4, -1.5],
    [0.86, 1.9, -1.66],
    [0.8, 0.8, -1.5],
    [0.5, 0.45, -1.2],
  ]);
  const pod = cage(
      main,
      [
        [0.55, 2.0, -1.3],
        [1.35, 1.8, -1.1],
        [0.6, 1.7, -1.95],
        [1.3, 1.5, -1.8],
        [0.66, 0.4, -2.04],
        [1.56, 0.4, -1.9],
        [0.74, -0.24, -1.84],
        [1.5, -0.24, -1.74],
        [0.74, -0.16, -1.1],
        [1.44, -0.16, -1.0],
      ],
      0.07,
    ),
    [root, cap] = cleave(pod, through([0, 1, -0.5], [1, 0.5, -1.9]), 0.09);
  b.armor(
    "chest",
    add(
      plated(pack, 0.034),
      sym(
        add(
          plated(cap, 0.034),
          plated(root, 0.034),
          core(pod, 0.1),
          cowl([1.12, -0.84, -1.76], [0.1, -0.84, -0.54], 0.56, mid),
        ),
      ),
    ),
    { mat: deep, name: "pack" },
  );
  burners(b, "chest", [1.12, -0.84, -1.76], [0.1, -0.84, -0.54], 0.56, "back");
  b.frame("chest", link(0.24, [0, 2.3, -1.2], [0, 2.6, -2.25], frame), { name: "mount" });
}
function helm(b: Blueprint): void {
  const lantern = both(
    dark,
    [
      [0.28, 0.06, 0.96],
      [0.28, 0.46, 1.0],
      [0.64, 0.16, 0.4],
      [0.66, 0.6, 0.42],
      [0.64, 0.2, -0.5],
      [0.62, 0.66, -0.6],
      [0.3, 0.76, 0.2],
    ],
    0.02,
  );
  const roof = cage(
    second,
    [
      [0.07, 0.4, 1.34],
      [0.26, 0.45, 1.2],
      [0.07, 0.58, 1.16],
      [0.78, 0.62, 0.44],
      [0.7, 0.78, 0.3],
      [0.07, 0.92, 0.0],
      [0.32, 0.92, 0.0],
      [0.76, 0.68, -0.6],
      [0.6, 0.84, -0.66],
      [0.07, 0.92, -0.86],
      [0.26, 0.88, -0.86],
      [0.07, 0.6, -1.08],
      [0.4, 0.62, -1.04],
    ],
    0.03,
  );
  const jaw = both(
    deep,
    [
      [0.24, 0.12, 1.08],
      [0.14, -0.14, 0.9],
      [0.7, 0.26, 0.44],
      [0.54, -0.12, 0.3],
      [0.7, 0.32, -0.4],
      [0.5, -0.04, -0.4],
      [0.48, 0.36, -0.8],
    ],
    0.03,
  );
  const vane = cage(
    main,
    [
      [0.7, 0.5, -0.1],
      [0.82, 0.46, -0.1],
      [0.7, 0.7, -0.4],
      [0.8, 0.68, -0.4],
      [0.82, 1.0, -1.6],
      [0.87, 1.0, -1.6],
      [0.82, 0.88, -1.6],
      [0.87, 0.88, -1.6],
      [0.72, 0.3, -0.6],
      [0.82, 0.3, -0.6],
    ],
    0.02,
  );
  const scope = (r0: number, r1: number, z0: number, z1: number, ink: number): Solid =>
    paint(
      move(
        lathe(
          poly([
            [0, z0],
            [r0, z0],
            [r1, z1],
            [0, z1],
          ]),
          "z",
        ),
        -0.92,
        0.5,
        0,
      ),
      ink,
    );
  b.frame(
    "head",
    add(
      plated(lantern, 0.01),
      paint(move(box(0.22, 0.05, 0.03, 0.01), 0, 0.27, 0.97), eye),
      sym(
        paint(
          move(turn(spin(box(0.29, 0.065, 0.03, 0.01), 0, 0, 15), 0, 1.0, 0), 0.47, 0.345, 0.69),
          eye,
        ),
      ),
      move(iris(0.3, [0, 0, 0], accent), 0.72, 0.22, -0.28),
      scope(0.2, 0.26, -0.7, 0.4, gun),
      scope(0.33, 0.36, 0.36, 0.78, deep),
      scope(0.27, 0.27, 0.7, 0.82, glass),
      paint(move(box(0.14, 0.12, 0.3, 0.03), -0.74, 0.46, -0.1), gun),
    ),
    { h: 0.016, name: "lantern" },
  );
  b.armor("head", add(sym(plated(roof, 0.02)), plated(jaw, 0.02)), {
    mat: second,
    h: 0.016,
    name: "roof",
  });
  b.armor("head", plated(vane, 0.012), { mat: main, h: 0.016, name: "vanes" });
}
function shoulders(b: Blueprint): void {
  const high = cage(
      main,
      [
        [0.75, -0.42, 1.5],
        [0.4, -0.26, 1.36],
        [-0.2, 0.52, 0.6],
        [-0.12, 0.8, -0.6],
        [1.56, -0.12, 0.86],
        [2.36, 1.66, -2.4],
        [2.08, 1.88, -2.3],
        [1.0, 1.04, -1.5],
        [1.95, 0.3, -0.9],
        [0.3, 0.1, -1.0],
        [1.4, -0.5, 0.5],
        [1.5, -0.1, -0.8],
      ],
      0.06,
    ),
    low = cage(
      mid,
      [
        [0.4, -0.5, 0.7],
        [1.66, -0.36, 0.5],
        [1.4, -0.9, 0.5],
        [0.5, -0.8, 0.4],
        [1.56, -0.96, -0.3],
        [0.5, -0.8, -0.8],
        [2.62, 0.62, -2.1],
        [2.5, 0.36, -2.1],
        [2.44, 0.72, -2.06],
        [1.0, -0.1, -1.1],
      ],
      0.05,
    );
  const top = jacket(high, 0.1, second, through([-0.5, -0.6, -0.2], [0.74, 0.36, 0.3]));
  const [aft, fore] = cleave(top, through([-0.5, -0.2, 1], [1.2, 0.7, -0.9]), 0.09);
  b.armor(
    "pauldron",
    add(
      plated(high, 0.04),
      plated(low, 0.034),
      plated(fore, 0.034),
      plated(aft, 0.034),
      iris(0.6, [1.86, -0.25, 0], accent),
    ),
    { mat: main, name: "pod" },
  );
}
function arm(b: Blueprint): void {
  const sleeve = cage(main, [
    [0.3, -0.62, 0.42],
    [0.3, -0.62, -0.4],
    [0.62, -0.7, 0.3],
    [0.62, -0.7, -0.3],
    [0.7, -1.4, 0.32],
    [0.7, -1.4, -0.32],
    [0.36, -1.95, 0.36],
    [0.36, -1.95, -0.32],
    [0.5, -1.9, 0.2],
    [0.5, -1.9, -0.2],
  ]);
  b.armor("shoulder", plated(sleeve, 0.03), { mat: main, name: "upper arm" });
  const fore = gem(main, [
    [-0.36, 0.42, 0.48, 0.46, 0.18, 0.18, 0.12, 0.1],
    [-0.94, 0.7, 0.84, 0.74, 0.26, 0.28, 0.24, 0.2, 0.05, 0.02],
    [-1.75, 0.6, 0.72, 0.62, 0.24, 0.24, 0.2, 0.15, 0.03, 0.03],
    [-2.36, 0.42, 0.48, 0.4, 0.18, 0.18, 0.12, 0.1, 0, 0.04],
  ]);
  const cover = jacket(
    fore,
    0.09,
    second,
    through([0, 0, -1], [0, 0, 0.34]),
    through([1, -0.08, 0], [0.42, -1, 0]),
    through([-1, -0.08, 0], [-0.34, -1, 0]),
    through([0, 1, 0.3], [0, -0.5, 0.5]),
    through([0, -1, -0.3], [0, -2.04, 0.5]),
  );
  const fin = sheet(
    second,
    [
      [-1.36, 1.2],
      [-1.06, 1.24],
      [0.12, -0.5],
      [0.2, -1.8],
      [-0.06, -2.2],
      [-0.5, -1.9],
      [-0.98, -0.4],
    ],
    [0.7, 0.9],
    0.86,
    [0, 0],
    0.04,
  );
  b.armor("elbow", add(plated(fore, 0.034), plated(cover, 0.03), plated(fin, 0.024)), {
    mat: main,
    name: "forearm",
  });
  hand(b, { k: 0.92, back: main, knuckle: trim });
}
function thigh(b: Blueprint): void {
  const shell = gem(
    main,
    [
      [0.42, 0.44, 0.46, 0.44, 0.2, 0.24, 0.1, 0.1, 0.1, 0.0],
      [-0.8, 0.82, 0.98, 0.84, 0.34, 0.46, 0.4, 0.34, 0.14, 0.02],
      [-2.4, 0.7, 0.84, 0.7, 0.3, 0.4, 0.36, 0.28, 0.1, 0.04],
      [-3.0, 0.46, 0.54, 0.46, 0.22, 0.24, 0.16, 0.14, 0.08, 0.08],
    ],
    0.07,
  );
  const cover = jacket(
    shell,
    0.1,
    second,
    through([0, 0, -1], [0, 0, 0.5]),
    through([1, -0.05, 0], [0.62, -1, 0]),
    through([-1, -0.05, 0], [-0.3, -1, 0]),
    through([0, 1, 0.4], [0, -0.2, 0.8]),
    through([0, -1, -0.4], [0, -2.66, 0.8]),
  );
  const nape = shave(shell, [0, 0, 1, -0.1]),
    front = shave(shell, [0, 0, -1, 0.1]);
  b.armor(
    "hip",
    add(
      plated(chamfered(front, 0), 0.036),
      ...parted(nape, 0.17, 0.04, 0.12).map((q) => plated(chamfered(q, 0.05), 0.03)),
      plated(strip(shell, 0.14, deep, 0.3, 0.12), 0),
      plated(cover, 0.034),
      iris(0.8, [1.0, -0.02, 0]),
    ),
    { mat: main, name: "thigh" },
  );
}
function shin(b: Blueprint): void {
  const cap = both(
    second,
    [
      [0.2, 1.15, 0.62],
      [0.15, 1.15, 0.9],
      [0.52, 0.3, 0.56],
      [0.24, 0.34, 1.4],
      [0.48, -0.35, 0.56],
      [0.22, -0.28, 1.34],
      [0.26, -1.05, 0.66],
      [0.12, -1.05, 0.98],
    ],
    0.05,
  );
  const [low, top] = cleave(cap, through([0, 1, 0.3], [0, -0.1, 1.2]), 0.07);
  b.armor("knee", add(plated(top, 0.03), plated(dye(low, all, main), 0.03), core(cap, 0.08)), {
    mat: second,
    name: "knee cap",
  });
  const front = gem(deep, [
    [-0.75, 0.42, 0.8, 0.1, 0.2, 0.3, 0.4, 0.0],
    [-1.8, 0.5, 0.96, 0.1, 0.22, 0.4, 0.4, 0.0, 0.02],
    [-4.7, 0.36, 0.56, 0.25, 0.18, 0.3, 0.2, 0.1, 0.05, -0.08],
    [-5.7, 0.3, 0.42, 0.3, 0.16, 0.2, 0.1, 0.1, 0.07, -0.12],
  ]);
  const plate = jacket(
    front,
    0.08,
    second,
    through([0, 0, -1], [0, 0, 0.3]),
    through([0, 1, 0.3], [0, -1.05, 0.9]),
    through([0, -1, -0.3], [0, -5.2, 0.5]),
  );
  b.armor("knee", add(plated(front, 0.034), plated(plate, 0.034)), { mat: deep, name: "shin" });
  const calf = gem(
    main,
    [
      [-0.62, 0.52, -0.05, 1.1, 0.36, 0.36, -0.1, 0.6, 0.02],
      [-1.3, 0.86, 0.1, 1.78, 0.5, 0.46, 0.0, 0.9, 0.03],
      [-2.4, 0.96, 0.12, 1.9, 0.6, 0.48, 0.0, 0.96, 0.04],
      [-3.7, 0.76, 0.1, 1.44, 0.5, 0.4, 0.0, 0.7, 0.05],
      [-4.5, 0.56, 0.1, 1.0, 0.36, 0.32, 0.0, 0.4, 0.05, -0.06],
    ],
    0,
  );
  const [skirt, hood] = cleave(calf, through([0, 1, -0.45], [0, -2.5, -1.5]), 0.1);
  b.armor(
    "knee",
    add(
      ...parted(hood, 0.2, 0.05, 0.04).map((q) => plated(chamfered(q, 0.07), 0.034)),
      ...parted(dye(skirt, all, mid), 0.2, 0.05, 0.04).map((q) =>
        plated(chamfered(q, 0.07), 0.034),
      ),
      plated(chamfered(strip(calf, 0.12, deep, 0.4, 0.04), 0.04), 0),
      core(calf, 0.16),
    ),
    { mat: main, name: "calf" },
  );
  burner(b, "knee", [0.05, -4.86, -1.3], [0, -0.92, -0.38], 0.5, "leg");
}
function foot(b: Blueprint): void {
  const guard = both(
    second,
    [
      [0.2, 0.5, 0.52],
      [0.36, 0.1, 0.5],
      [0.2, 0.2, 0.78],
      [0.34, -0.5, 0.72],
      [0.24, -0.56, 1.06],
      [0.36, -0.6, 0.6],
    ],
    0.04,
  );
  const arch = both(
    deep,
    [
      [0.34, -0.3, 0.44],
      [0.34, -0.3, -0.4],
      [0.46, -0.7, 0.9],
      [0.46, -0.7, -0.6],
      [0.44, -1.04, 0.9],
      [0.44, -1.04, -0.6],
    ],
    0.05,
  );
  const heel = both(
    main,
    [
      [0.34, -0.44, -0.62],
      [0.48, -0.72, -0.56],
      [0.5, -1.12, -0.56],
      [0.3, -0.62, -1.34],
      [0.4, -1.12, -1.6],
      [0.26, -0.86, -1.66],
    ],
    0.05,
  );
  const pad = both(rubber, [
    [0.48, -1.08, -0.5],
    [0.46, -1.35, -0.54],
    [0.38, -1.08, -1.6],
    [0.36, -1.35, -1.46],
  ]);
  b.armor(
    "ankle",
    add(plated(arch, 0.03), plated(heel, 0.03), plated(pad, 0.02), plated(guard, 0.026)),
    { mat: main, name: "instep" },
  );
  const toe = cage(
    main,
    [
      [0.1, 0.36, -0.1],
      [0.58, 0.32, -0.1],
      [0.84, -0.02, -0.16],
      [0.84, -0.24, -0.16],
      [0.1, -0.24, -0.16],
      [0.86, -0.12, 0.7],
      [0.88, -0.24, 0.7],
      [0.14, -0.02, 1.52],
      [0.56, -0.04, 1.46],
      [0.14, -0.24, 1.64],
      [0.6, -0.24, 1.56],
    ],
    0.04,
  );
  const sole = cage(rubber, [
    [0.12, -0.2, -0.16],
    [0.8, -0.2, -0.16],
    [0.86, -0.2, 0.5],
    [0.62, -0.2, 1.5],
    [0.16, -0.2, 1.64],
    [0.14, -0.4, -0.12],
    [0.76, -0.4, -0.12],
    [0.82, -0.4, 0.5],
    [0.58, -0.4, 1.38],
    [0.18, -0.4, 1.5],
  ]);
  const [rear, tip] = cleave(toe, through([0, 0.3, -1], [0.3, 0, 1.0]), 0.06);
  b.armor(
    "toe",
    sym(add(plated(rear, 0.03), plated(dye(tip, all, gun), 0.03), plated(sole, 0.02))),
    { mat: main, name: "toes" },
  );
}
const ray = (a: number, r: number, z = 0): V3 => [Math.cos(a) * r, Math.sin(a) * r, z];
function crescent(
  n: number,
  span: number,
  [low, high]: readonly [number, number],
  t: number,
): { shell: Solid; rim: Solid; glow: Solid } {
  const shell: Solid[] = [],
    rim: Solid[] = [],
    glow: Solid[] = [],
    w = span / n,
    half = high - low;
  const block = carve(
    {
      front: [
        [-half, -half],
        [half, -half],
        [half, half],
        [-half, half],
      ],
      side: [
        [-t, -half],
        [t, -half],
        [t, half],
        [-t, half],
      ],
    },
    main,
  );
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5 - n / 2) * w,
      bend = Math.abs(a / (span / 2)) ** 3,
      r0 = low + half * 0.42 * bend,
      r1 = high - half * 0.12 * bend,
      end = i === 0 || i === n - 1;
    const d = ray(a, 1),
      to = ray(a, (r0 + r1) / 2),
      tall = (r1 - r0) / 2;
    const flat = [1, -1].reduce(
      (k, s) => {
        const side = ray(a + (s * (w + Math.PI)) / 2, 1);
        return shave(
          shave(k, through(side, [-to[0] - side[0] * 0.022, -to[1] - side[1] * 0.022, 0])),
          through([d[0] * 0.5, d[1] * 0.5, s], [d[0] * 0.02, d[1] * 0.02, s * t]),
        );
      },
      shave(shave(block, through(d, ray(a, tall))), through([-d[0], -d[1], 0], ray(a, -tall))),
    );
    const slant = ray(a + Math.sign(a), 1),
      seg = end ? shave(flat, through(slant, [slant[0] * 0.12, slant[1] * 0.12, 0])) : flat;
    const [inner, outer] = cleave(
      chamfered(seg, 0.04),
      through(d, ray(a, (r1 - r0) * -0.02)),
      0.05,
    );
    shell.push(move(plated(inner, 0.02), ...to));
    rim.push(
      move(
        plated(
          dye(outer, () => true, end ? accent : second),
          0.02,
        ),
        ...to,
      ),
    );
    glow.push(
      move(
        plated(
          dye(
            [1, -1].reduce((k, s) => shave(k, [0, 0, s, 0.07]), swollen(seg, -0.07)),
            () => true,
            gun,
          ),
          0,
        ),
        ...to,
      ),
    );
    if (!end)
      glow.push(
        move(turn(paint(box(0.04, r0 * w * 0.4, 0.055, 0.012), eye), 0, 0, a), ...ray(a, r0)),
      );
  }
  return { shell: add(...shell), rim: add(...rim), glow: add(...glow) };
}
const octagon = (r0: number, r1: number, t: number, inks: readonly number[]): Solid =>
  add(
    ...Array.from({ length: 8 }, (_, i) => {
      const at = [i, i + 1].map((k) => ((k + 0.5) * Math.PI) / 4);
      return plated(
        ringCage(
          inks[i % inks.length]!,
          at.flatMap((a): V3[] =>
            [t, -t].flatMap((z) => [ray(a, r0, z), ray(a, (r0 + r1) / 2, z), ray(a, r1, z * 0.5)]),
          ),
          0.03,
        ),
        0.02,
      );
    }),
  );

function halo(b: Blueprint): void {
  const { shell, rim, glow } = crescent(6, 2.5, [2.24, 3.1], 0.32),
    lifted = (q: Solid): Solid => sym(turn(q, 0, 0, 0.14));
  b.armor("lens", lifted(shell), { mat: main, name: "arcs" });
  b.armor("lens", lifted(rim), { mat: second, name: "rims" });
  b.frame("lens", lifted(glow), { name: "emitters" });
  b.frame("lens", scale(optic(1.3), 0.94), { h: 0.02, name: "optic" });
  b.armor("lens", octagon(1.18, 1.5, 0.22, [gun, main]), { mat: main, name: "bezel" });
  const strut = carve(
    {
      front: [
        [1.36, -0.24],
        [2.5, -0.14],
        [2.5, 0.14],
        [1.36, 0.24],
      ],
      side: [
        [-0.12, -0.3],
        [0.12, -0.3],
        [0.12, 0.3],
        [-0.12, 0.3],
      ],
    },
    gun,
  );
  b.frame(
    "lens",
    sym(add(...[0.36, -0.72].map((a) => turn(plated(chamfered(strut, 0.05), 0.02), 0, 0, a)))),
    { name: "arms" },
  );
}
export function relay(b: Blueprint): void {
  b.frame("lens", optic(2.1), { h: 0.024, name: "optic" });
  b.armor("lens", octagon(2.08, 2.56, 0.32, [gun, main]), { mat: main, name: "bezel" });
  const { shell, rim, glow } = crescent(4, 1.24, [2.72, 3.3], 0.28);
  const four = (q: Solid): Solid =>
    add(...[0, 1, 2, 3].map((i) => turn(q, 0, 0, ((i + 0.5) * Math.PI) / 2)));
  b.armor("lens", four(shell), { mat: main, name: "arcs" });
  b.armor("lens", four(rim), { mat: second, name: "rims" });
  b.frame(
    "lens",
    add(
      four(glow),
      four(
        plated(
          chamfered(
            carve(
              {
                front: [
                  [2.4, -0.3],
                  [2.9, -0.18],
                  [2.9, 0.18],
                  [2.4, 0.3],
                ],
                side: [
                  [-0.16, -0.3],
                  [0.16, -0.3],
                  [0.16, 0.3],
                  [-0.16, 0.3],
                ],
              },
              gun,
            ),
            0.04,
          ),
          0.02,
        ),
      ),
    ),
    { name: "emitters" },
  );
}

function rifle(b: Blueprint): void {
  const grip = (s: Solid): Solid => held(s, 0.46);
  const body0 = chamfered(
    carve(
      {
        side: [
          [-1.5, 0.06],
          [-1.2, 0.4],
          [1.5, 0.46],
          [2.3, 0.3],
          [2.3, -0.24],
          [1.3, -0.42],
          [-0.9, -0.36],
        ],
        front: twin([
          [0.16, 0.46],
          [0.3, 0.3],
          [0.3, -0.26],
          [0.18, -0.42],
        ]),
      },
      main,
    ),
    0.04,
  );
  const [nose, mid0] = cleave(body0, through([0, 0.3, -1], [0, 0, 1.52]), 0.04);
  const [heel, main0] = cleave(mid0, through([0, 0.5, 1], [0, 0, -0.86]), 0.04);
  b.armor(
    "gun",
    grip(
      add(
        plated(dent(nose, [0, 1, 0], inset(0.06, 0.04, gun)), 0.02),
        plated(
          dye(heel, () => true, second),
          0.02,
        ),
        plated(
          dent(
            dent(main0, [1, 0, 0], inset(0.07, 0.035, second)),
            [-1, 0, 0],
            inset(0.07, 0.035, second),
          ),
          0.025,
        ),
        core(body0, 0.05),
      ),
    ),
    {
      mat: main,
      h: 0.02,
      name: "receiver",
      marks: [1, -1].map((s) => ({
        key: "text/b/FRESNEL",
        at: [0.3 * s, -0.86, 0.46] as V3,
        n: [s, 0, 0] as V3,
        w: 0.98,
        turn: 90 * s,
      })),
    },
  );
  const rail = chamfered(
    carve(
      {
        side: [
          [-0.5, 0.44],
          [-0.36, 0.64],
          [2.6, 0.76],
          [6.2, 0.76],
          [6.2, 0.6],
          [2.5, 0.44],
        ],
        front: twin([
          [0.1, 0.76],
          [0.19, 0.64],
          [0.19, 0.44],
        ]),
      },
      second,
    ),
    0.03,
  );
  const [fore, aft] = cleave(rail, through([0, 0.6, -1], [0, 0.6, 2.62]), 0.05);
  b.armor(
    "gun",
    grip(
      add(
        plated(
          dye(fore, () => true, main),
          0.02,
        ),
        plated(dent(aft, [0, 1, 0], inset(0.05, 0.03, gun)), 0.02),
      ),
    ),
    { mat: second, h: 0.02, name: "rail" },
  );
  const low = chamfered(
    carve(
      {
        side: [
          [1.7, -0.3],
          [6.2, -0.56],
          [6.2, -0.74],
          [2.3, -0.62],
          [1.7, -0.46],
        ],
        front: twin([
          [0.13, -0.3],
          [0.17, -0.6],
          [0.09, -0.74],
        ]),
      },
      gun,
    ),
    0.03,
  );
  b.frame(
    "gun",
    grip(
      add(
        plated(low, 0.02),
        ...[2.36, 3.42, 4.5, 5.6].map((z) =>
          plated(
            chamfered(
              carve(
                {
                  side: [
                    [z, 0.5],
                    [z + 0.2, 0.6],
                    [z + 0.38, -0.5],
                    [z + 0.18, -0.6],
                  ],
                  front: twin([
                    [0.05, 0.6],
                    [0.05, -0.6],
                  ]),
                },
                frame,
              ),
              0.02,
            ),
            0.01,
          ),
        ),
        paint(cyl(0.085, 2.2, 6.4, "z"), eye),
      ),
    ),
    { h: 0.018, name: "truss" },
  );
  const lensAt = (z: number, r: number): Solid =>
    move(
      add(
        paint(
          lathe(
            poly([
              [0.06, -0.03],
              [r, -0.03],
              [r, 0.03],
              [r * 0.72, 0.09],
              [r * 0.7, 0.04],
              [r * 0.42, 0.1],
              [r * 0.4, 0.04],
              [0.06, 0.09],
            ]),
            "z",
          ),
          glass,
        ),
        paint(
          lathe(
            poly([
              [r - 0.02, -0.1],
              [r + 0.07, -0.08, 0.015],
              [r + 0.07, 0.08, 0.015],
              [r - 0.02, 0.1],
            ]),
            "z",
          ),
          trim,
        ),
      ),
      0,
      0,
      z,
    );
  b.frame("gun", grip(add(lensAt(3.0, 0.32), lensAt(4.08, 0.36), lensAt(5.16, 0.4))), {
    h: 0.016,
    name: "panes",
  });
  const jaw = (s: number): Cage =>
    chamfered(
      carve(
        {
          side: [
            [5.7, 0.5 * s],
            [6.1, 0.44 * s],
            [7.3, 0.62 * s],
            [7.5, 0.72 * s],
            [6.9, 0.98 * s],
            [6.0, 0.94 * s],
          ],
          front: twin([
            [0.3, 1.0 * s],
            [0.62, 0.64 * s],
            [0.5, 0.4 * s],
          ]),
        },
        main,
      ),
      0.05,
    );
  const side1 = chamfered(
    carve(
      {
        side: [
          [5.86, 0.42],
          [6.84, 0.5],
          [7.0, 0],
          [6.84, -0.5],
          [5.86, -0.42],
        ],
        top: [
          [0.5, 5.86],
          [0.6, 6.84],
          [0.76, 6.9],
          [0.78, 6.3],
          [0.66, 5.86],
        ],
      },
      second,
    ),
    0.04,
  );
  const [lipTop, jawTop] = cleave(jaw(1), through([0, 0.2, -1], [0, 0.7, 7.02]), 0.04),
    [lipLow, jawLow] = cleave(jaw(-1), through([0, -0.2, -1], [0, -0.7, 7.02]), 0.04);
  b.armor(
    "gun",
    grip(
      add(
        plated(dent(jawTop, [0, 1, -0.2], inset(0.08, 0.04)), 0.025),
        plated(jawLow, 0.025),
        plated(
          dye(lipTop, () => true, accent),
          0.02,
        ),
        plated(
          dye(lipLow, () => true, accent),
          0.02,
        ),
        sym(plated(dent(side1, [1, 0, 0], inset(0.07, 0.04, gun)), 0.025)),
      ),
    ),
    { mat: main, h: 0.02, name: "muzzle" },
  );
  b.frame(
    "gun",
    grip(
      add(
        paint(
          lathe(
            poly([
              [0, 5.8],
              [0.4, 5.8, 0.03],
              [0.5, 6.1],
              [0.5, 7.0, 0.02],
              [0.44, 7.0],
              [0.42, 6.5],
              [0, 6.4],
            ]),
            "z",
          ),
          gun,
        ),
        move(optic(0.5, { deep: 1.2, ribs: 6 }), 0, 0, 6.72),
      ),
    ),
    { h: 0.016, name: "bullseye" },
  );
  const scope = chamfered(
    carve(
      {
        side: [
          [-0.3, 0.66],
          [-0.24, 0.94],
          [0.6, 1.0],
          [0.74, 0.7],
          [0.6, 0.62],
        ],
        front: [
          [-0.02, 1.0],
          [0.2, 0.96],
          [0.26, 0.8],
          [0.2, 0.62],
          [-0.06, 0.62],
          [-0.1, 0.82],
        ],
      },
      gun,
    ),
    0.03,
  );
  b.frame(
    "gun",
    grip(
      add(
        plated(scope, 0.02),
        paint(move(cyl(0.1, 0.62, 0.72, "z", 0.01), 0.08, 0.82, 0), eye),
        handle(
          [
            [-0.26, -0.3],
            [0.18, -0.3],
            [0.06, -0.98],
            [-0.3, -0.98],
          ],
          0.13,
        ),
        triggerGuard([
          [0, -0.34, 0.5],
          [0, -0.62, 0.46],
          [0, -0.66, 0.2],
          [0, -0.6, 0.06],
        ]),
        plated(
          chamfered(
            carve(
              {
                side: [
                  [0.66, -0.38],
                  [1.4, -0.38],
                  [1.24, -1.0],
                  [0.62, -1.08],
                ],
                front: twin([
                  [0.16, -0.38],
                  [0.16, -1.08],
                ]),
              },
              gun,
            ),
            0.04,
          ),
          0.02,
        ),
      ),
    ),
    { h: 0.018, name: "grip and scope" },
  );
  const butt = chamfered(
    carve(
      {
        side: [
          [-2.9, 0.34],
          [-1.7, 0.3],
          [-1.3, 0.1],
          [-1.34, -0.1],
          [-2.74, -0.72],
          [-3.0, -0.62],
        ],
        front: twin([
          [0.12, 0.34],
          [0.2, 0.1],
          [0.2, -0.5],
          [0.1, -0.72],
        ]),
      },
      main,
    ),
    0.04,
  );
  const [pad, stock] = cleave(butt, through([0, 0.16, 1], [0, 0, -2.74]), 0.04);
  b.armor(
    "gun",
    grip(
      add(
        plated(
          dent(dent(stock, [1, 0, 0], inset(0.08, 0.05, gun)), [-1, 0, 0], inset(0.08, 0.05, gun)),
          0.025,
        ),
        plated(
          dye(pad, () => true, rubber),
          0.025,
        ),
      ),
    ),
    { mat: main, h: 0.02, name: "stock" },
  );
  b.frame(
    "gun",
    grip(
      sym(
        lie(slit(0.05, 0.3), {
          at: [0.13, -0.02, -2.1],
          n: [1, 0, 0],
          fore: [0, 0, 1],
          down: [0, -1, 0],
        }),
      ),
    ),
    { name: "charge" },
  );
  b.muzzles.gun = { bone: "gun", at: [0, -7.24, 0.46] };
  b.muzzles.fore = { bone: "gun", at: [-0.08, -2.16, 0] };
}

export function optic(r: number, o: { deep?: number; ribs?: number } = {}): Solid {
  const k = r / 2.74,
    z = (o.deep ?? 1) * k;
  const tooth = (a: number, c: number, high: number): Solid =>
    lathe(
      poly([
        [a, -high * z, 0, 0.022 * k],
        [c, -0.07 * z],
        [c, 0.07 * z, 0, 0.022 * k],
        [a, high * z],
      ]),
      "z",
    );
  const band = (from: number, to: number, n: number, high: number): Solid =>
    add(
      ...Array.from({ length: n }, (_, i) =>
        tooth(
          (from + ((to - from) * i) / n) * k,
          (from + ((to - from) * (i + 1)) / n) * k,
          high + i * 0.02,
        ),
      ),
    );
  return add(
    fine(paint(add(band(1.78, 2.44, 4, 0.25), band(1.04, 1.72, 4, 0.17)), glass), 1),
    paint(
      lathe(
        poly([
          [1.0 * k, -0.07 * z],
          [2.44 * k, -0.07 * z],
          [2.44 * k, 0.07 * z],
          [1.0 * k, 0.07 * z],
        ]),
        "z",
      ),
      glass,
    ),
    paint(
      lathe(
        poly([
          [0, -0.46 * z],
          [0.24 * k, -0.45 * z, 0, 0.01],
          [0.42 * k, -0.4 * z],
          [0.44 * k, -0.33 * z],
          [0.7 * k, -0.24 * z, 0, 0.012],
          [0.95 * k, -0.08 * z],
          [0.95 * k, 0.08 * z],
          [0.7 * k, 0.24 * z, 0, 0.012],
          [0.44 * k, 0.33 * z],
          [0.42 * k, 0.4 * z],
          [0.24 * k, 0.45 * z, 0, 0.01],
          [0, 0.46 * z],
        ]),
        "z",
      ),
      warm,
    ),
    paint(
      lathe(
        poly([
          [0.92 * k, -0.28 * z],
          [1.05 * k, -0.28 * z, 0.02],
          [1.05 * k, 0.28 * z, 0.02],
          [0.92 * k, 0.28 * z],
        ]),
        "z",
      ),
      trim,
    ),
    paint(
      lathe(
        poly([
          [1.7 * k, -0.27 * z],
          [1.8 * k, -0.27 * z, 0.02],
          [1.8 * k, 0.27 * z, 0.02],
          [1.7 * k, 0.27 * z],
        ]),
        "z",
      ),
      trim,
    ),
    paint(
      wheelwise(
        move(box(0.04 * k + 0.008, 0.72 * k, 0.31 * z, 0.012), 0, 1.74 * k, 0),
        o.ribs ?? 8,
      ),
      trim,
    ),
  );
}

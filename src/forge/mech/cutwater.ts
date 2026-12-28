import {
  all,
  along,
  burner,
  carried,
  core,
  opposite,
  rod,
  steps,
  tower,
  twin,
  type Cut,
} from "#/forge/armour.ts";
import { Blueprint } from "#/forge/blueprint.ts";
import {
  carve,
  chamfered,
  dent,
  dye,
  flush,
  hull,
  paired,
  plated,
  ribbed3,
  shave,
  swollen,
  tag,
  through,
  type Cage,
} from "#/forge/cage.ts";
import {
  applique,
  bay,
  bitts,
  chain,
  clip,
  conduit,
  fins,
  grille,
  handwheel,
  hatch,
  lamp,
  nibbed,
  on,
  padeye,
  porthole,
  rail,
  rungs,
  seam,
  slots,
  spaced,
  stepped,
  skin,
  studs,
  works,
} from "#/forge/fittings.ts";
import { tracer } from "#/forge/joinery.ts";
import { HARD, M, aim, hand, hub, piston } from "#/forge/kit.ts";
import {
  add,
  around,
  ball,
  box,
  cyl,
  extrude,
  flip,
  lathe,
  move,
  paint,
  poly,
  ring,
  sym,
  turn,
  type Solid,
} from "#/forge/sdf.ts";
import { turnZ } from "#/forge/turnery.ts";
import { sub, unit, type V2, type V3 } from "#/vec.ts";

const {
  main: wine,
  second: coal,
  accent: amber,
  deck: ash,
  eye,
  frame,
  steel,
  gun,
  dark,
  extra: keen,
  trim,
  more: deep,
  port,
  star,
  white,
} = M;

export const CUTWATER = {
  ...HARD,
  [wine]: { color: 0x6d2169, rough: 0.42, metal: 0 },
  [deep]: { color: 0x47194a, rough: 0.45, metal: 0 },
  [coal]: { color: 0x31353f, rough: 0.55, metal: 0.08 },
  [ash]: { color: 0xaeb0b0, rough: 0.5, metal: 0.05 },
  [amber]: { color: 0xf08a1c, rough: 0.4, metal: 0 },
  [eye]: { color: 0xff7a30, rough: 0.2, metal: 0, glow: 0.65 },
  [keen]: { color: 0xdfe4ea, rough: 0.3, metal: 0.3, glow: 0.07 },
  [white]: { color: 0xd9dbdd, rough: 0.5, metal: 0 },
  [frame]: { color: 0x4c505a, rough: 0.45, metal: 0.6 },
  [gun]: { color: 0x70757f, rough: 0.4, metal: 0.7 },
  [steel]: { color: 0xbfc3c8, rough: 0.3, metal: 1 },
  [trim]: { color: 0x9da1a8, rough: 0.35, metal: 0.9 },
};

export default function cutwater(): Blueprint {
  const b = new Blueprint("cutwater", 16.4, CUTWATER);
  b.joint("pelvis", "root", [0, 10.5, 0]);
  b.joint("waist", "pelvis", [0, 0.6, -0.05]);
  b.joint("chest", "waist", [0, 0.95, 0.05]);
  b.joint("neck", "chest", [0, 2.1, -0.15]);
  b.joint("head", "neck", [0, 0.52, 0.4]);
  b.pair("pauldron", "chest", [3.05, 1.9, -0.25]);
  b.pair("shoulder", "chest", [4.0, 1.5, -0.25]);
  b.chain("shoulder", {
    elbow: [0.25, -2.0, -0.1],
    wrist: [0.05, -2.85, 0.15],
    fingers: [-0.07, -1.05, 0],
    tips: [0, -0.82, 0],
  });
  b.chain("pelvis", {
    hip: [2.2, -0.25, 0],
    knee: [0.25, -3.25, 0.35],
    ankle: [0.2, -5.4, -0.55],
    toe: [0, -0.8, 1.1],
  });
  b.pair("skirtF", "pelvis", [1.1, 0.2, 0.9]);
  b.pair("skirtS", "pelvis", [3.0, 0.2, -0.45]);
  b.joint("skirtB", "pelvis", [0, 0.2, -0.95]);
  b.joint("bow", "pauldronL", [2.5, 0.1, 0]);
  b.joint("blade", "wristR", [0.55, -0.72, 0]);
  bones(b);
  hips(b);
  chest(b);
  pack(b);
  helm(b);
  shoulders(b);
  prow(b);
  arm(b);
  thigh(b);
  shin(b);
  foot(b);
  sword(b);
  return b;
}

const cage = (ink: number, points: readonly V3[], w = 0.06): Cage =>
  chamfered(flush(hull(points, ink)), w);
const mid = (ink: number, points: readonly V3[], w = 0.06): Cage => cage(ink, paired(points), w);
const honed = (path: readonly V3[], back: V3, half: V3, ink: number = keen): Solid =>
  add(
    ...path.slice(1).map((q, i) => {
      const p = path[i]!,
        d = unit(sub(q, p)),
        at = (o: V3, t: number, k: number, w: number): V3 =>
          [0, 1, 2].map((n) => o[n]! + d[n]! * t + back[n]! * k + half[n]! * w) as unknown as V3;
      const end = (o: V3, t: number, tip: boolean): V3[] =>
        tip
          ? [at(o, 0, 0.5, 0), at(o, 0, 1, 0.3), at(o, 0, 1, -0.3)]
          : [at(o, t, 0, 0), at(o, t, 1, 1), at(o, t, 1, -1)];
      return plated(
        hull([...end(p, 0.03, i === 0), ...end(q, -0.03, i === path.length - 2)], ink),
        0.014,
      );
    }),
  );

type Row = readonly [
  y: number,
  w: number,
  f: number,
  r: number,
  nose: number,
  x?: number,
  z?: number,
];
const bowed = (ink: number, rake: number, rows: readonly Row[], bevel = 0.05): Cage =>
  chamfered(
    flush(
      ribbed3(
        rows.map(([at, w, f, r, n, x = 0, z = 0]) => ({
          at,
          p: [
            [x - w, z - r],
            [x + w, z - r],
            [x + w, z + f - (w - n) / rake],
            [x + n, z + f],
            [x - n, z + f],
            [x - w, z + f - (w - n) / rake],
          ] as V2[],
        })),
        "y",
        ink,
      ),
    ),
    bevel,
  );
const sheet = (
  ink: number,
  line: readonly V2[],
  [a, b]: V2,
  slim = 0.84,
  drift: V2 = [0, 0],
  bevel = 0.03,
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
const layers = (shell: Cage, cuts: readonly Cut[], inks: readonly number[], inner = 0.14): Solid =>
  add(
    ...steps(shell, 0.07, ...cuts).map((q, i) =>
      inks[i] === white
        ? plated(dye(swollen(q, -0.045), all, white), 0.016)
        : plated(dye(q, all, inks[i]!), 0.034),
    ),
    core(shell, inner),
  );
const shaft = (r: number, y0: number, y1: number, ink: number = frame): Solid =>
  paint(cyl(r, y0, y1, "y", 0.04), ink);
const link = (r: number, from: V3, to: V3, ink: number = gun): Solid => {
  const d = sub(to, from);
  return along(paint(cyl(r, 0, Math.hypot(...d), "y", 0.03), ink), unit(d), [0, 0, 1], from);
};
const disc = (r: number, x0: number, x1: number, at: V3, ink: number): Solid =>
  paint(move(cyl(r, x0, x1, "x", 0.03), ...at), ink);
type Fit = readonly [s: Solid, pick: V3, u?: number, v?: number, out?: number];
const fit = (c: Cage, ...list: readonly Fit[]): Solid =>
  add(...list.map(([s, pick, u = 0, v = 0, out = 0]) => on(s, c, pick, u, v, out)));
const clad = (c: Cage, bevel: number, ...list: readonly Fit[]): Solid =>
  add(plated(c, bevel), fit(c, ...list));
const opened = (
  c: Cage,
  pick: V3,
  size: V2,
  deep: number,
  kind: number,
  u = 0,
  v = 0,
  bevel = 0.034,
): Solid => {
  const { wall, floor } = bay(c, pick, size, deep, u, v);
  return add(
    ...wall.map((q) => plated(q, bevel)),
    plated(dye(floor, all, dark), 0),
    on(move(works(size[0] * 0.92, size[1] * 0.94, deep, kind), 0, -deep, 0), c, pick, u, v),
  );
};
const stocked = (k: number): Solid =>
  add(
    on2(porthole(0.17 * k, dark), 0, -0.46 * k),
    paint(move(box(0.055 * k, 0.05 * k, 0.4 * k, 0.015), 0, 0.12 * k, 0), steel),
    paint(move(box(0.27 * k, 0.075 * k, 0.09 * k, 0.03), 0, 0.12 * k, 0.4 * k), steel),
    ...[1, -1].map((s) =>
      paint(
        extrude(
          poly([
            [0.1 * k * s, 0.38 * k],
            [0.34 * k * s, 0.3 * k],
            [0.3 * k * s, -0.16 * k],
            [0.16 * k * s, 0.16 * k],
          ]),
          "y",
          0.06 * k,
          0.17 * k,
          0.02,
        ),
        steel,
      ),
    ),
  );
const on2 = (s: Solid, x: number, z: number): Solid => move(s, x, 0, z);

const bars = (w: number, l: number, n: number): Solid =>
  paint(
    add(
      box(0.03, 0.05, l),
      ...spaced(n, [0, -l * 0.72], [0, l * 0.72]).map(([, z]) =>
        move(box(w, 0.09, 0.024), 0, 0, z),
      ),
    ),
    gun,
  );
const stator = (r: number, l: number): Solid =>
  add(
    paint(
      lathe(
        poly([
          [0, -l * 0.1],
          [r * 0.2, -l * 0.1],
          [r * 0.27, -l * 0.3],
          [r * 0.17, -l * 0.6],
          [0, -l * 0.8],
        ]),
        "y",
      ),
      gun,
    ),
    paint(
      lathe(
        poly([
          [r * 0.42, -l * 0.18],
          [r * 0.83, -l * 0.62],
          [r * 0.77, -l * 0.66],
          [r * 0.4, -l * 0.26],
        ]),
        "y",
      ),
      frame,
    ),
    paint(
      around(move(box(0.014 + r * 0.014, l * 0.06, r * 0.2), 0, -l * 0.36, r * 0.4), "y", 8),
      dark,
    ),
    paint(move(ring(r * 0.68, 0.014 + r * 0.02, "y"), 0, -l * 0.54, 0), steel),
  );
const headlamp = (w: number, l: number): Solid =>
  add(
    paint(box(w, 0.05, l, 0.02), coal),
    paint(move(box(w * 0.74, 0.075, l * 0.62, 0.015), 0, 0, -l * 0.16), white),
    paint(move(box(w, 0.1, l * 0.14, 0.02), 0, 0, l * 0.8), coal),
  );
function thruster(
  b: Blueprint,
  ...how: [bone: string, at: V3, dir: V3, r: number, group: Parameters<typeof burner>[5]]
): void {
  const [bone, at, dir, r] = how,
    d = unit(dir),
    l = r * 1.4;
  burner(b, ...how, steel);
  b.frame(
    bone,
    aim(
      stator(r * 1.05, l),
      [-d[0], -d[1], -d[2]],
      [at[0] - d[0] * l, at[1] - d[1] * l, at[2] - d[2] * l],
    ),
    { h: 0.02, name: "stator" },
  );
}

function bones(b: Blueprint): void {
  b.frame(
    "pelvis",
    add(
      disc(0.42, -2.95, 2.95, [0, -0.25, 0], gun),
      disc(0.64, -1.62, 1.62, [0, -0.25, 0], frame),
      sym(add(...[1.66, 1.86].map((x) => disc(0.7, x - 0.07, x + 0.07, [0, -0.25, 0], trim)))),
      paint(move(cyl(1.24, -0.1, 0.1, "y", 0.03), 0, 0.56, -0.05), frame),
      move(
        studs(
          Array.from({ length: 14 }, (_, i): V2 => [
            Math.sin((i * Math.PI) / 7) * 1.08,
            Math.cos((i * Math.PI) / 7) * 1.08,
          ]),
          0.06,
        )!,
        0,
        0.66,
        -0.05,
      ),
    ),
    { name: "axle" },
  );
  b.frame(
    "waist",
    add(
      shaft(0.62, -0.5, 1.0, frame),
      ...[-0.16, 0.14, 0.44, 0.74].map((y) =>
        paint(move(cyl(0.78, -0.07, 0.07, "y", 0.03), 0, y, 0), gun),
      ),
      sym(piston([1.02, -0.45, 0.42], [1.4, 1.1, 0.66], 0.17)),
      sym(piston([0.86, -0.35, -0.66], [1.2, 1.1, -0.9], 0.15)),
      sym(
        conduit(
          [
            [0.42, -0.45, 0.72],
            [0.62, 0.1, 1.02],
            [0.5, 0.9, 0.86],
          ],
          0.085,
        ),
      ),
      sym(
        conduit(
          [
            [0.26, -0.4, -0.82],
            [0.4, 0.2, -1.1],
            [0.3, 1.0, -0.96],
          ],
          0.1,
        ),
      ),
    ),
    { name: "column" },
  );
  b.frame(
    "chest",
    add(
      disc(0.5, -3.7, 3.7, [0, 1.5, -0.25], gun),
      sym(
        add(
          disc(0.86, 3.14, 3.3, [0, 1.5, -0.25], frame),
          paint(move(ring(0.66, 0.08, "x"), 3.46, 1.5, -0.25), steel),
          paint(move(ring(0.6, 0.07, "x"), 3.62, 1.5, -0.25), trim),
        ),
      ),
    ),
    { name: "crossbar" },
  );
  b.frame(
    "neck",
    add(
      shaft(0.36, -0.5, 0.5, frame),
      ...[-0.1, 0.12, 0.34].map((y) =>
        paint(move(cyl(0.45, -0.05, 0.05, "y", 0.02), 0, y, 0), gun),
      ),
      sym(piston([0.46, -0.45, 0.2], [0.4, 0.45, 0.34], 0.08)),
    ),
    { name: "neck" },
  );
  b.frame(
    "shoulder",
    add(
      paint(ball(0.66), frame),
      link(0.4, [0.02, -0.2, 0], [0.22, -1.95, -0.08]),
      ...[-0.72, -0.9].map((y) =>
        paint(move(cyl(0.5, -0.06, 0.06, "y", 0.02), 0.09, y, -0.03), trim),
      ),
      piston([0.06, -0.45, -0.54], [0.2, -1.72, -0.6], 0.15),
      piston([0.06, -0.45, 0.5], [0.2, -1.72, 0.42], 0.13),
      conduit(
        [
          [-0.36, -0.3, 0.2],
          [-0.42, -1.0, 0.26],
          [-0.24, -1.8, 0.1],
        ],
        0.085,
      ),
      conduit(
        [
          [-0.36, -0.3, -0.12],
          [-0.44, -1.0, -0.1],
          [-0.24, -1.8, -0.2],
        ],
        0.085,
      ),
    ),
    { name: "bone" },
  );
  b.frame(
    "elbow",
    add(
      hub(0.58, 1.26, { mat: frame, cap: trim, n: 8 }),
      link(0.4, [0, 0, 0], [0.05, -2.85, 0.15]),
      paint(move(cyl(0.56, -0.14, 0.14, "y", 0.03), 0.05, -2.62, 0.14), frame),
      paint(move(cyl(0.5, -0.06, 0.06, "y", 0.02), 0.05, -2.42, 0.13), steel),
      paint(move(cyl(0.5, -0.05, 0.05, "y", 0.02), 0.05, -2.84, 0.14), trim),
      sym(piston([0.36, -2.1, -0.4], [0.3, -2.8, -0.24], 0.09)),
    ),
    { name: "bone" },
  );
  b.frame(
    "hip",
    add(
      paint(ball(0.74), frame),
      link(0.52, [0, 0, 0], [0.25, -3.25, 0.35]),
      ...[-2.62, -2.82].map((y) =>
        paint(move(cyl(0.62, -0.06, 0.06, "y", 0.02), 0.21, y, 0.29), trim),
      ),
      sym(piston([0.44, -1.4, -0.62], [0.5, -2.95, -0.26], 0.15)),
      conduit(
        [
          [-0.1, -1.2, -0.86],
          [0.0, -2.2, -0.86],
          [0.1, -3.0, -0.5],
        ],
        0.1,
      ),
    ),
    { name: "bone" },
  );
  b.frame(
    "knee",
    add(
      hub(0.74, 1.8, { mat: frame, cap: trim, n: 10 }),
      sym(disc(0.52, 0.86, 1.02, [0, 0, 0], gun)),
      link(0.46, [0, 0, 0], [0.2, -5.4, -0.55]),
      piston([0.16, -3.7, 0.44], [0.2, -5.3, -0.0], 0.17),
      sym(piston([0.42, -3.5, -0.72], [0.4, -5.2, -0.98], 0.15)),
      conduit(
        [
          [-0.72, -0.5, -0.1],
          [-0.98, -1.4, 0.0],
          [-1.06, -3.0, -0.06],
          [-0.7, -4.3, -0.2],
        ],
        0.1,
      ),
      conduit(
        [
          [-0.7, -0.5, -0.36],
          [-0.94, -1.4, -0.3],
          [-1.0, -3.0, -0.36],
          [-0.66, -4.3, -0.46],
        ],
        0.1,
      ),
    ),
    { name: "bone" },
  );
  b.frame(
    "ankle",
    add(
      hub(0.52, 1.36, { mat: frame, cap: trim, n: 8 }),
      plated(
        tower(gun, [
          [-1.35, 0.62, 1.16, 0.66, 0.16],
          [-0.6, 0.56, 0.9, 0.54, 0.14],
          [0, 0.34, 0.34, 0.34, 0.1],
        ]),
        0.03,
      ),
      sym(piston([0.52, -0.2, 0.5], [0.62, -1.0, 1.24], 0.12)),
    ),
    { name: "bone" },
  );
}

function hips(b: Blueprint): void {
  const box0 = mid(coal, [
    [1.3, 0.5, -0.95],
    [1.3, 0.5, 0.72],
    [1.46, 0.1, 0.62],
    [1.46, 0.1, -0.85],
    [1.1, -0.72, 0.64],
    [1.1, -0.72, -0.76],
    [0.5, -1.25, 0.42],
    [0.5, -1.25, -0.5],
  ]);
  const glacis = mid(coal, [
    [0.6, 0.34, 0.6],
    [0.6, 0.34, 0.98],
    [0.8, -0.14, 1.24],
    [0.8, -0.14, 0.5],
    [0.4, -1.4, 0.9],
    [0.4, -1.4, 0.3],
  ]);
  const belly = steps(
    glacis,
    0.06,
    through([0, 1, 0.3], [0, -0.34, 1.16]),
    through([0, 1, 0.3], [0, -0.86, 1.04]),
  );
  const cheek = cage(
    wine,
    [
      [0.8, 0.54, 0.78],
      [1.5, 0.48, 0.56],
      [0.8, 0.36, 1.1],
      [1.7, 0.1, 0.78],
      [0.96, 0.0, 1.12],
      [1.46, -0.5, 0.86],
      [0.98, -0.42, 0.98],
      [0.8, 0.5, 0.4],
      [1.5, 0.42, 0.3],
      [0.96, 0.0, 0.4],
      [1.46, -0.48, 0.36],
    ],
    0.03,
  );
  b.armor(
    "pelvis",
    add(
      clad(box0, 0.03),
      ...belly.map((q) => plated(q, 0.026)),
      core(glacis, 0.1),
      fit(belly[0]!, [slots(5, 0.05, 0.1, 0.17), [0, -0.24, 1]]),
      fit(belly[1]!, [studs(spaced(2, [-0.4, 0], [0.4, 0]), 0.06), [0, -0.24, 1]] as Fit),
      sym(
        clad(cheek, 0.024, [
          applique(clip(0.15, 0.1, 0.05), wine, 0.05, false),
          [0.4, -0.1, 0.9],
          0,
          0,
        ]),
      ),
    ),
    {
      mat: coal,
      name: "gearbox",
    },
  );
  const pod = cage(
    wine,
    [
      [0.1, 0.9, 0.2],
      [0.1, 0.9, -1.5],
      [0.62, 0.66, 0.1],
      [0.62, 0.66, -1.6],
      [0.88, -0.5, -0.1],
      [0.88, -0.5, -2.05],
      [0.62, -1.66, -0.8],
      [0.62, -1.66, -2.16],
      [0.1, -1.44, -0.7],
      [0.1, -1.44, -2.05],
    ],
    0.05,
  );
  const cuts = [through([0.1, 1, 0.3], [0.5, 0.2, -0.9]), through([0.1, 1, 0.3], [0.5, 0.0, -0.9])];
  const [cap, , tank] = steps(pod, 0.07, ...cuts);
  b.armor(
    "skirtS",
    add(
      layers(pod, cuts, [wine, white, ash], 0.12),
      fit(
        tank!,
        [hatch(0.34, 0.36, ash), [1, -0.2, 0], -0.42, -0.1],
        [slots(5, 0.06, 0.24, 0.15, 0.06), [1, -0.2, 0], 0.42, -0.1],
      ),
      fit(cap!, [padeye(0.13, amber), [0.3, 1, 0], 0, 0.3], [
        studs(spaced(4, [-0.62, 0], [0.62, 0])),
        [1, 0.4, 0],
      ] as Fit),
    ),
    {
      mat: ash,
      name: "hip pod",
      marks: [
        tag(tank!, [1, -0.2, 0], "text/k/FUEL", 0.42, -0.4, 0.42),
        tag(tank!, [1, -0.2, 0], "tri/r", 0.2, 0.42, 0.36),
        tag(tank!, [0, -0.2, -1], "hazard/k/3", 0.44, 0, 0.3),
      ],
    },
  );
  thruster(b, "skirtS", [0.4, -2.0, -1.84], [0.05, -0.9, -0.42], 0.4, "side");
  const stern = mid(coal, [
    [0.7, 0.34, 0.1],
    [0.88, 0, -0.62],
    [0.74, -0.95, -0.74],
    [0.46, -1.5, -0.32],
    [0.46, -1.42, 0.1],
    [0.7, 0.38, -0.36],
  ]);
  const wing = cage(
    wine,
    [
      [0.92, 0.36, 0.1],
      [1.66, 0.28, 0.16],
      [0.98, 0.06, -0.62],
      [1.78, -0.04, -0.36],
      [0.86, -0.98, -0.72],
      [1.46, -0.92, -0.5],
      [0.86, -1.1, -0.3],
      [1.4, -1.0, -0.14],
    ],
    0.04,
  );
  b.armor(
    "skirtB",
    add(
      clad(
        stern,
        0.03,
        [rungs(2, 0.2, 0.2), [0, 0.1, -1], 0, -0.2],
        [padeye(0.14, amber), [0, -1, -0.6], 0, 0],
      ),
      sym(
        clad(wing, 0.03, [applique(stepped(0.24, 0.3, 0.09), wine, 0.07), [0.2, 0, -1], 0, 0.02]),
      ),
    ),
    {
      mat: coal,
      name: "stern",
      marks: [tag(stern, [0, 0.1, -1], "text/w/CUTWATER", 0.98, 0, 0.26)],
    },
  );
}

function chest(b: Blueprint): void {
  const bow = mid(wine, [
    [0.72, 2.24, -0.75],
    [1.32, 1.96, -0.75],
    [0.72, 2.2, 0.4],
    [1.4, 1.84, 0.5],
    [1.16, 1.66, 1.6],
    [0, 1.66, 3.6],
    [0.13, 1.8, 3.0],
    [0.98, -0.42, -0.75],
    [0.88, -0.42, 0.7],
    [0, -0.42, 1.55],
  ]);
  const [deck, strake, keel] = steps(
    bow,
    0.07,
    through([0, 1, -0.16], [0, 1.1, 2.4]),
    through([0, 1, -0.16], [0, 0.86, 2.3]),
  );
  const draft = tag(keel!, [0.7, -0.2, 0.7], "draft/w/4", 0.34, -0.7, 0.1);
  b.armor(
    "chest",
    add(
      plated(deck!, 0.034),
      plated(dye(swollen(strake!, -0.045), all, white), 0.016),
      plated(dye(keel!, all, coal), 0.034),
      core(bow, 0.18),
      sym(fit(keel!, [stocked(0.6), [0.7, -0.2, 0.7], 0.12, 0.2])),
      sym(skin(deck!, [0.4, 1, 0.3], wine, 0.17, 0.07)!),
      sym(
        fit(deck!, [
          seam([
            [-0.9, 0.18],
            [0.1, 0.18],
            [0.24, 0.04],
            [0.8, 0.04],
          ]),
          [0.7, 0.1, 0.7],
        ]),
      ),
      honed(
        [
          [0, 1.6, 3.62],
          [0, 0.9, 2.94],
          [0, -0.62, 1.66],
        ],
        [0, 0.12, -0.6],
        [0.28, 0, 0],
        steel,
      ),
    ),
    {
      mat: wine,
      name: "bow",
      marks: [draft, opposite(draft)],
    },
  );
  const wheelhouse = mid(
    coal,
    [
      [0.42, 1.9, 0.3],
      [0.54, 1.9, 1.0],
      [0.34, 1.8, 1.9],
      [0.36, 2.26, 0.34],
      [0.46, 2.16, 1.0],
      [0.26, 2.0, 1.78],
    ],
    0.03,
  );
  b.armor(
    "chest",
    clad(
      wheelhouse,
      0.02,
      [hatch(0.24, 0.24, wine), [0, 1, 0.1], 0, -0.02],
      [slots(3, 0.05, 0.13, 0.12), [0, 0.8, 0.5]],
    ),
    { mat: coal, name: "wheelhouse" },
  );
  const lip = cage(
    wine,
    [
      [1.5, 2.66, -1.3],
      [1.5, 2.68, 0.2],
      [2.56, 2.6, -1.3],
      [2.56, 2.58, 0.2],
      [3.2, 2.1, -1.2],
      [3.16, 2.06, 0.3],
      [1.5, 2.0, 2.04],
      [2.62, 1.88, 1.8],
      [3.0, 1.66, 1.4],
      [1.5, 1.6, 1.96],
      [2.62, 1.54, 1.72],
      [3.1, 1.6, -1.2],
      [1.5, 1.6, -1.3],
    ],
    0.05,
  );
  const side = cage(
      ash,
      [
        [2.72, 1.6, -1.1],
        [3.04, 1.6, -1.1],
        [2.72, 1.56, 1.42],
        [3.0, 1.56, 1.16],
        [2.56, 0.5, 1.48],
        [2.86, 0.6, 1.16],
        [2.56, 0.26, -1.1],
        [2.84, 0.4, -1.1],
      ],
      0.03,
    ),
    jaw = cage(
      coal,
      [
        [1.5, 0.58, 1.74],
        [2.7, 0.58, 1.48],
        [1.5, 0.2, 1.64],
        [2.52, 0.2, 1.38],
        [1.5, -0.26, 0.84],
        [1.94, -0.26, 0.74],
        [1.5, 0.54, -1.2],
        [2.76, 0.54, -1.1],
        [1.5, -0.26, -1.2],
        [1.94, -0.26, -1.1],
      ],
      0.04,
    ),
    cheek = cage(
      ash,
      [
        [1.5, 1.6, 1.74],
        [1.68, 1.6, 1.7],
        [1.5, 0.56, 1.66],
        [1.68, 0.56, 1.62],
        [1.5, 1.6, -0.8],
        [1.68, 1.6, -0.8],
        [1.5, 0.56, -0.8],
        [1.68, 0.56, -0.8],
      ],
      0.02,
    );
  const slats = [0.72, 0.94, 1.16, 1.38].map((y) =>
    plated(
      cage(
        gun,
        [
          [1.68, y, 1.46],
          [2.7, y, 1.26],
          [1.68, y + 0.06, 1.48],
          [2.7, y + 0.06, 1.28],
          [1.68, y + 0.22, 0.86],
          [2.7, y + 0.22, 0.7],
          [1.68, y + 0.16, 0.84],
          [2.7, y + 0.16, 0.68],
        ],
        0.01,
      ),
      0.01,
    ),
  );
  b.armor(
    "chest",
    sym(
      add(
        clad(
          lip,
          0.034,
          [applique(nibbed(0.42, 0.46, 0.09), wine, 0.09), [0, 1, 0], 0, 0.02],
          [bitts(0.09), [0.1, 0.8, 0.6], 0, -0.2],
        ),
        clad(side, 0.026, [grille(0.4, 0.3, 6, 4), [1, 0, 0], 0.2, 0.04]),
        clad(jaw, 0.03, [slots(4, 0.06, 0.12, 0.16), [0.1, -0.1, 1], 0.12, 0]),
        plated(cheek, 0.02),
        ...slats,
      ),
    ),
    {
      mat: coal,
      name: "intake",
      marks: [
        tag(lip, [0.1, 0.8, 0.6], "text/w/NO STEP", 0.5, 0.04, 0.34),
        tag(jaw, [0.1, -0.1, 1], "tri/o", 0.17, -0.34, 0),
        tag(side, [1, 0, 0], "text/k/AIR", 0.3, -0.3, 0.42),
      ].flatMap((q) => [q, opposite(q)]),
    },
  );
  b.frame(
    "chest",
    add(
      plated(
        tower(dark, [
          [-0.5, 1.0, 0.7, 0.8, 0.2],
          [0.3, 1.9, 0.9, 1.1, 0.3],
          [2.1, 2.0, 0.5, 1.2, 0.3],
        ]),
        0.03,
      ),
      sym(
        add(
          ...[0.5, 0, -0.5].map((z) => link(0.09, [1.02, -0.5, z], [2.3, 0.4, z], gun)),
          conduit(
            [
              [0.9, -0.44, 0.92],
              [1.5, -0.34, 1.1],
              [2.1, 0.12, 0.98],
            ],
            0.1,
          ),
          disc(0.2, 2.9, 3.06, [0, 1.08, -0.7], gun),
        ),
      ),
    ),
    { name: "hold" },
  );
  const wall = cage(
    coal,
    [
      [1.3, 2.1, -1.3],
      [1.3, 2.1, 0.46],
      [1.98, 2.4, -1.3],
      [1.98, 2.4, 0.4],
      [1.42, 2.86, -1.3],
      [1.42, 2.74, 0.1],
      [1.8, 2.84, -1.3],
      [1.8, 2.72, 0.06],
    ],
    0.05,
  );
  b.armor(
    "chest",
    sym(
      add(
        clad(wall, 0.03),
        paint(move(cyl(0.11, 0, 0.62, "z", 0.02), 1.62, 2.56, 0.06), steel),
        paint(move(cyl(0.16, 0, 0.14, "z", 0.02), 1.62, 2.56, 0.16), gun),
        rail(
          [
            [1.62, 2.82, -1.2],
            [1.62, 2.78, -0.6],
            [1.62, 2.72, 0.0],
          ],
          [0, 0.24, 0],
        ),
      ),
    ),
    { mat: coal, name: "bulwark" },
  );
  b.frame(
    "chest",
    add(
      on(lamp(port, 0.085), lip, [0, 0, 1], 0.4, -0.02),
      flip(on(lamp(star, 0.085), lip, [0, 0, 1], 0.4, -0.02)),
    ),
    { name: "side lights" },
  );
}

function pack(b: Blueprint): void {
  const engine = mid(coal, [
    [1.6, 2.5, -1.25],
    [2.05, 2.05, -1.25],
    [1.2, 2.4, -1.85],
    [1.45, 1.85, -1.95],
    [1.2, 0.5, -1.85],
    [1.8, 0.4, -1.25],
    [1.0, -0.4, -1.25],
    [0.85, -0.25, -1.65],
  ]);
  const trunk = mid(
    ash,
    [
      [0.6, 2.2, -1.7],
      [0.5, 2.1, -2.3],
      [0.62, 0.9, -2.44],
      [0.5, -0.1, -2.2],
      [0.6, -0.2, -1.6],
      [0.66, 1.0, -1.7],
    ],
    0.05,
  );
  b.armor(
    "chest",
    add(
      plated(engine, 0.03),
      opened(trunk, [0, 0.1, -1], [0.34, 0.36], 0.18, 3, 0, 0.1, 0.03),
      fit(
        trunk,
        [
          studs([
            [-0.44, -0.5],
            [0.44, -0.5],
            [-0.44, 0.5],
            [0.44, 0.5],
          ]),
          [0, 0.1, -1],
          0,
          0.1,
        ] as Fit,
        [slots(5, 0.06, 0.13, 0.15), [0, -0.3, -1], 0, 0],
      ),
      disc(0.34, -1.06, 1.06, [0, 2.5, -1.9], gun),
      ...[-0.92, -0.5, 0.5, 0.92].map((x) => disc(0.4, x - 0.05, x + 0.05, [0, 2.5, -1.9], steel)),
      ...spaced(7, [-0.38, 0], [0.38, 0]).map(([x]) =>
        paint(move(ring(0.35, 0.045, "x"), x, 2.5, -1.9), trim),
      ),
      sym(
        add(
          paint(move(cyl(0.27, -0.66, 0.5, "y", 0.12), 0.94, 0.7, -2.02), trim),
          paint(move(cyl(0.3, -0.05, 0.05, "y", 0.02), 0.94, 0.4, -2.02), steel),
          paint(move(cyl(0.3, -0.05, 0.05, "y", 0.02), 0.94, 0.94, -2.02), steel),
          paint(move(cyl(0.1, 0, 0.24, "y", 0.02), 0.94, 1.18, -2.02), gun),
          conduit(
            [
              [0.94, 1.4, -2.02],
              [0.92, 1.78, -2.16],
              [1.3, 2.0, -2.5],
              [1.7, 1.96, -2.6],
            ],
            0.1,
          ),
          conduit(
            [
              [0.52, 1.66, -2.32],
              [0.8, 1.62, -2.66],
              [1.4, 1.5, -2.8],
            ],
            0.13,
            gun,
          ),
        ),
      ),
    ),
    {
      mat: coal,
      name: "engine",
      marks: [
        tag(trunk, [0, -0.3, -1], "text/k/DRAIN", 0.36, 0, 0.32),
        tag(trunk, [0, -0.3, -1], "tri/r", 0.18, 0.3, -0.36),
      ],
    },
  );
  b.frame("chest", move(turn(handwheel(0.24), -Math.PI / 2, 0, 0), 0, 1.98, -2.3), {
    name: "valve",
  });
  const dir = unit([0.21, 1, -0.23]),
    face: V3 = [0.42, 0, -1],
    root: V3 = [2.0, 0.9, -2.5];
  const put = (s: Solid): Solid => along(s, dir, face, root);
  const cowl = bowed(
    wine,
    0.8,
    [
      [3.1, 0.62, 0.66, 0.5, 0.28],
      [1.6, 0.8, 1.02, 0.62, 0.28],
      [-0.7, 0.78, 1.02, 0.62, 0.28],
      [-1.5, 0.52, 0.64, 0.45, 0.24],
    ],
    0.05,
  );
  const cuts = [
    through([0, 1, -0.35], [0, 2.05, 0.8]),
    through([0, 1, -0.35], [0, 1.8, 0.8]),
    through([0, 1, 0.35], [0, -0.55, 0.8]),
  ];
  const parts = steps(cowl, 0.07, ...cuts),
    drum = parts[2]!;
  const crown = shave(
    tower(coal, [
      [2.4, 0.52, 0.64, 0.42, 0.16],
      [4.6, 0.52, 0.68, 0.42, 0.16],
    ]),
    through([0, 0.9, 0.436], [0, 3.86, 0]),
  );
  const [rim, neck] = steps(crown, 0.05, through([0, 0.9, 0.436], [0, 3.6, 0]));
  const mouth = dent(dye(rim!, all, steel), [0, 0.9, 0.436], { w: 0.1, deep: 0.5, ink: dark });
  const mark = carried(tag(drum, [-1, 0, 0.6], "num/w/02", 0.36, -0.1, -0.34), dir, face, root);
  b.armor(
    "chest",
    sym(
      put(
        add(
          layers(cowl, cuts, [deep, white, deep, coal], 0.16),
          ...[1, -1].map((k) => skin(drum, [k, 0, 0.6], wine, 0.12, 0.1)),
          skin(drum, [0, 0, 1], wine, 0.08, 0.1),
          skin(drum, [0, 0, -1], wine, 0.12, 0.08),
          skin(parts[0]!, [0, 0, -1], wine, 0.12, 0.08),
          ...[1, -1].map((k) => skin(parts[0]!, [k, 0, 0], wine, 0.1, 0.07)),
          ...[1, -1].map((k) => skin(parts[0]!, [k, 0, 0.6], wine, 0.09, 0.07)),
          plated(mouth, 0.03),
          fit(rim!, [bars(0.42, 0.5, 4), [0, 0.9, 0.436], 0, 0, -0.18]),
          plated(neck!, 0.03),
          fit(
            drum,
            [rungs(6, 0.13, 0.27), [0, 0, 1], 0, 0.06, 0.1],
            [hatch(0.27, 0.3, ash), [-1, 0, 0.6], 0, 0.56, 0.1],
            [applique(clip(0.27, 0.36, 0.1), ash, 0.08), [1, 0, 0.6], 0, 0.36, 0.1],
            [fins(0.26, 0.28, 0.12, 6, gun), [1, 0, 0.6], 0, -0.5, 0.1],
          ),
          skin(parts[0]!, [0, 0, 1], wine, 0.12, 0.07),
          fit(
            parts[0]!,
            [padeye(0.13, amber), [-1, 0, 0.6], 0, 0, 0.07],
            [slots(4, 0.05, 0.16, 0.13), [1, 0, 0.6], 0, 0, 0.07],
            [slots(5, 0.05, 0.2, 0.15), [0, 0, -1], 0, -0.2, 0.08],
          ),
          fit(neck!, [slots(4, 0.05, 0.13, 0.13), [0, 0, 1], 0, -0.1]),
          conduit(
            [
              [-0.86, -1.0, 0.16],
              [-0.9, 0.6, 0.18],
              [-0.9, 2.0, 0.16],
              [-0.7, 3.2, 0.12],
              [-0.66, 4.2, 0.02],
            ],
            0.08,
            trim,
          ),
          paint(move(cyl(0.13, 0, 0.3, "y", 0.03), -0.66, 4.1, 0.03), steel),
          paint(move(cyl(0.6, -0.3, 0.12, "y", 0.04), 0, -1.6, 0.02), gun),
          paint(move(cyl(0.68, -0.05, 0.05, "y", 0.02), 0, -1.72, 0.02), steel),
        ),
      ),
    ),
    {
      mat: wine,
      name: "stack",
      marks: [
        mark,
        carried(tag(neck!, [0, 0, 1], "hazard/o/4", 0.72, 0, -0.3), dir, face, root),
        carried(tag(parts[0]!, [1, 0, 0.6], "text/w/HOT", 0.28, -0.05, 0.36), dir, face, root),
      ].flatMap((q) => [q, opposite(q)]),
    },
  );
  const wing = sheet(
    coal,
    [
      [-0.5, 1.6],
      [0.5, 1.2],
      [1.5, -0.6],
      [1.3, -1.6],
      [-0.5, -0.4],
    ],
    [0, 0.17],
    0.92,
  );
  b.armor(
    "chest",
    sym(
      put(
        move(
          turn(
            add(
              clad(wing, 0.02, [applique(clip(0.26, 0.4, 0.12), ash, 0.05), [1, 0, 0], 0.16, -0.1]),
              honed(
                [
                  [0.085, 1.3, 0.62],
                  [0.085, -0.6, 1.66],
                  [0.085, -1.66, 1.42],
                ],
                [0, -0.04, -0.3],
                [0.13, 0, 0],
                steel,
              ),
              ...[0.9, 0.1].map((y) =>
                paint(move(cyl(0.13, -0.2, 0.2, "y", 0.02), 0.08, y, -0.46), gun),
              ),
            ),
            0,
            -0.6,
            0,
          ),
          -0.84,
          0.3,
          -0.1,
        ),
      ),
    ),
    { mat: coal, name: "rudder" },
  );
  b.frame(
    "chest",
    sym(
      add(
        disc(0.4, 0.8, 2.0, [0, 1.3, -2.1], gun),
        piston([1.0, -0.1, -1.7], [1.5, -1.0, -2.5], 0.13),
        piston([1.9, 0.0, -1.6], [2.2, -0.9, -2.4], 0.13),
      ),
    ),
    { name: "trunnion" },
  );
  for (const s of [1, -1])
    thruster(b, "chest", [1.74 * s, -1.6, -2.74], [0.1 * s, -0.86, -0.5], 0.9, "back");
}

function helm(b: Blueprint): void {
  const lens = (u: number): V3 => [u, 0.32 + Math.abs(u) * 0.13, 1.6 - Math.abs(u) * 1.35];
  b.frame(
    "head",
    add(
      plated(
        tower(frame, [
          [-0.5, 0.42, 0.44, 0.5, 0.12],
          [0.0, 0.62, 0.6, 0.8, 0.14],
          [0.66, 0.6, 0.6, 0.8, 0.14],
        ]),
        0.02,
      ),
      plated(
        mid(
          dark,
          [
            [0.79, 0.64, 0.48],
            [0.79, 0.1, 0.48],
            [0.06, 0.1, 1.48],
            [0.06, 0.6, 1.48],
            [0.79, 0.64, -0.46],
            [0.79, 0.1, -0.46],
          ],
          0.02,
        ),
        0.01,
      ),
      ...[0.16, 0.37, 0.58].flatMap((t) =>
        [1, -1].map((s) =>
          plated(
            hull(
              [-0.088, 0.088].flatMap((d) =>
                [-0.075, 0.075].flatMap((h): V3[] => {
                  const [x, y, z] = lens(t + d);
                  return [
                    [s * x, y + h, z - 0.12],
                    [s * x, y + h, z],
                  ];
                }),
              ),
              eye,
            ),
            0,
          ),
        ),
      ),
      sym(
        conduit(
          [
            [0.5, 0.0, -0.76],
            [0.66, -0.34, -0.96],
            [0.48, -0.72, -0.8],
          ],
          0.08,
        ),
      ),
    ),
    { h: 0.016, name: "bridge windows" },
  );
  const roof = mid(
    wine,
    [
      [0.28, 1.0, 0.0],
      [0.42, 1.0, -0.86],
      [0.1, 0.74, 1.66],
      [0.08, 0.5, 1.82],
      [0.84, 0.8, 0.4],
      [0.92, 0.6, 0.58],
      [0.86, 0.8, -0.56],
      [0.94, 0.6, -0.56],
      [0.56, 0.5, -1.16],
      [0.46, 0.86, -1.12],
    ],
    0.03,
  );
  const sill = mid(
    coal,
    [
      [0.08, 0.16, 1.66],
      [0.08, 0.0, 1.62],
      [0.86, 0.27, 0.54],
      [0.84, 0.06, 0.5],
      [0.86, 0.27, -0.5],
      [0.82, 0.06, -0.5],
      [0.6, 0.2, -0.96],
      [0.12, -0.26, 0.92],
      [0.54, -0.26, 0.46],
      [0.54, -0.26, -0.4],
    ],
    0.03,
  );
  b.armor(
    "head",
    add(
      plated(roof, 0.02),
      plated(sill, 0.02),
      fit(roof, [applique(stepped(0.34, 0.42, 0.1), wine, 0.06), [0, 1, 0], 0, 0.02]),
    ),
    { mat: wine, h: 0.016, name: "bridge" },
  );
  b.armor(
    "head",
    add(
      paint(move(box(0.2, 0.17, 0.46, 0.05), -0.56, 0.98, -0.02), coal),
      paint(move(cyl(0.14, 0.4, 0.5, "z", 0.01), -0.56, 0.98, 0), gun),
      paint(move(cyl(0.1, 0.42, 0.52, "z", 0.01), -0.56, 0.98, 0), eye),
      paint(move(cyl(0.24, 0, 0.12, "y", 0.04), 0.2, 0.98, -0.42), coal),
      link(0.028, [-0.44, 0.86, -0.9], [-0.5, 2.3, -1.3], steel),
      link(0.028, [-0.26, 0.86, -0.9], [-0.3, 1.7, -1.1], steel),
      paint(move(box(0.09, 0.2, 0.36, 0.04), 0.86, 0.76, -0.36), ash),
      plated(
        cage(
          keen,
          [
            [0.86, 0.6, -0.3],
            [0.94, 0.6, -0.3],
            [0.86, 0.9, -0.76],
            [0.92, 0.9, -0.24],
            [0.94, 2.4, -1.5],
            [0.97, 2.4, -1.5],
            [0.95, 2.28, -1.64],
          ],
          0,
        ),
        0.01,
      ),
    ),
    { mat: keen, h: 0.016, name: "masthead" },
  );
}

const flare = (x: number): Cage =>
  chamfered(
    carve(
      {
        front: [
          [0.34, 0.1],
          [0.62, -0.62],
          [x - 1.2, -0.95],
          [x - 0.3, -0.6],
          [x, 0.35],
          [x - 0.22, 1.62],
          [x - 0.62, 1.86],
          [0.4, 0.86],
        ],
        side: twin([
          [1.1, -0.95],
          [1.7, -0.1],
          [1.72, 0.75],
          [1.2, 1.86],
        ]),
      },
      wine,
    ),
    0.06,
  );
const lid = (x: number, drop: number): Cut =>
  through([-0.49, 0.872, 0], [x - 0.62, 1.86 - drop, 0]);
function shoulders(b: Blueprint): void {
  const shell = (x: number): Solid => {
    const c = flare(x),
      cuts = [lid(x, 0.44), lid(x, 0.6)],
      [top, band, body] = steps(c, 0.07, ...cuts),
      halves = steps(dye(body!, all, deep), 0.03, through([0, 0, 1], [0, 0, 0]));
    const side = (h: Cage, s: number): Solid =>
      add(
        opened(h, [0, 0, s], [0.42, 0.26], 0.34, 3, -0.3 * s, 0.02, 0.04),
        fit(h, [applique(clip(0.26, 0.28, 0.1), wine, 0.12), [0, 0, s], 0.5 * s, 0.02]),
        skin(h, [0, -0.7, 0.6 * s], wine, 0.12, 0.09),
        skin(h, [1, 0.17, 0], wine, 0.12, 0.1),
        skin(h, [0.95, -0.3, 0], wine, 0.12, 0.1),
        fit(h, [slots(4, 0.06, 0.2, 0.16), [1, 0.17, 0], 0, -0.1, 0.1]),
      );
    return add(
      plated(top!, 0.036),
      plated(dye(swollen(band!, -0.045), all, white), 0.016),
      core(c, 0.38),
      side(halves[0]!, 1),
      side(halves[1]!, -1),
      fit(
        top!,
        [applique(stepped(0.62, 0.6, 0.14), wine, 0.14), [-0.49, 0.872, 0], -0.06, 0],
        [padeye(0.15, amber), [-0.49, 0.872, 0], 0.84, 0.5],
        [padeye(0.15, amber), [-0.49, 0.872, 0], 0.84, -0.5],
      ),
      ...[-0.36, 0, 0.36].map((z) => link(0.08, [0.5, -0.98, z], [x - 1.2, -1.06, z], gun)),
    );
  };
  const hang = sheet(
    ash,
    [
      [-1.06, -0.2],
      [1.06, -0.2],
      [1.16, -0.9],
      [0.6, -2.4],
      [-0.6, -2.4],
      [-1.16, -0.9],
    ],
    [1.86, 2.36],
    0.84,
    [0, -0.02],
  );
  b.armor(
    "pauldronR",
    flip(
      add(
        shell(2.8),
        clad(
          hang,
          0.034,
          [
            studs(
              [
                [-0.72, -0.72],
                [0.72, -0.72],
                [-0.8, -0.2],
                [0.8, -0.2],
                [0.4, 0.76],
                [-0.4, 0.76],
              ],
              0.06,
            ),
            [1, 0, 0],
          ] as Fit,
          [
            seam([
              [-0.7, 0.36],
              [-0.3, 0.36],
              [-0.2, 0.46],
              [0.6, 0.46],
            ]),
            [1, 0, 0],
          ],
        ),
        ...[0.7, -0.7].map((z) =>
          paint(move(cyl(0.2, -0.16, 0.16, "z", 0.03), 2.06, -0.3, z), steel),
        ),
        ...[0.7, -0.7].map((z) => paint(move(box(0.1, 0.24, 0.1, 0.03), 2.06, -0.02, z), gun)),
      ),
    ),
    {
      mat: wine,
      name: "right shoulder",
      marks: [{ ...opposite(tag(hang, [1, 0, 0], "num/k/02", 1.1, 0, -0.16)), up: [0, 1, 0] }],
    },
  );
  b.armor(
    "pauldronL",
    add(
      shell(2.3),
      move(hub(0.66, 0.6, { mat: frame, cap: trim, n: 10, both: false }), 2.0, 0.2, 0),
      link(0.14, [1.7, 0.2, 0.66], [2.4, 0.2, 0.66], steel),
      link(0.14, [1.7, 0.2, -0.66], [2.4, 0.2, -0.66], steel),
    ),
    { mat: wine, name: "left shoulder" },
  );
}

function prow(b: Blueprint): void {
  const upper = sheet(
    wine,
    [
      [1.35, 3.9],
      [2.05, 1.9],
      [2.05, -0.6],
      [1.7, -1.5],
      [-1.3, -2.1],
      [-1.76, -0.9],
      [-1.8, 1.2],
      [-1.0, 3.2],
    ],
    [0.62, 1.46],
    0.78,
    [0, 0.05],
    0.05,
  );
  const cuts = [through([0, 1, -0.2], [0, -1.0, 0]), through([0, 1, -0.2], [0, -1.26, 0])];
  const lower = sheet(
    ash,
    [
      [1.62, -0.4],
      [1.56, -1.7],
      [0.56, -4.6],
      [-0.2, -4.86],
      [-1.15, -2.7],
      [-1.3, -0.6],
    ],
    [0.36, 1.06],
    0.82,
    [0, 0],
    0.04,
  );
  const field = steps(upper, 0.07, ...cuts)[0]!;
  const hawse: V3 = [1.4, 2.42, 0.42];
  b.armor(
    "bow",
    add(
      layers(upper, cuts, [deep, white, deep], 0.14),
      skin(field, [1, 0, 0], wine, 0.2, 0.13, [0.2, 0.98, -0.78]),
      skin(field, [1, 0, 0], wine, 0.2, 0.13, [-0.2, -0.98, 0.6]),
      ...[-1, 1].map((k) => skin(field, [0.6, 0, k], wine, 0.12, 0.1)),
      plated(lower, 0.034),
      disc(0.44, 0.1, 0.24, hawse, steel),
      disc(0.3, 0.12, 0.27, hawse, dark),
      chain([1.8, 2.3, 0.42], [1.76, 1.2, 0.44], 3, 0.27),
      fit(
        field,
        [slots(5, 0.07, 0.17, 0.2, 0.05), [1, 0, 0], 0.62, -1.36, 0.13],
        [applique(clip(0.2, 0.3, 0.08), ash, 0.07), [1, 0, 0], 0.96, 0.1, 0.13],
        [padeye(0.16, amber), [0, 1, 0], 0, 0],
      ),
      fit(
        lower,
        [
          seam([
            [-0.9, -0.5],
            [0.2, -0.5],
            [0.34, -0.36],
            [0.8, -0.36],
          ]),
          [1, 0, 0],
        ],
        [
          studs(
            [
              [-0.76, -0.86],
              [0.0, -0.86],
              [0.7, -0.86],
              [-0.3, 1.2],
            ],
            0.06,
          ),
          [1, 0, 0],
        ] as Fit,
      ),
    ),
    {
      mat: wine,
      name: "prow",
      marks: [
        tag(field, [1, 0, 0], "num/w/02", 1.4, -0.2, 0.42),
        tag(lower, [1, 0, 0], "draft/k/5", 0.5, 0.36, 0.5),
        tag(lower, [1, 0, 0], "plimsoll/k", 0.72, -0.4, -0.02),
        tag(field, [1, 0, 0], "tri/o", 0.24, 0.96, 0.72),
      ],
    },
  );
  b.armor(
    "bow",
    add(
      honed(
        [
          [0.86, 4.3, 1.56],
          [1.0, 1.95, 2.44],
          [1.0, -0.64, 2.44],
          [0.95, -1.76, 2.02],
        ],
        [0, 0, -0.64],
        [0.36, 0, 0],
        white,
      ),
      honed(
        [
          [0.66, -1.5, 1.96],
          [0.6, -5.1, 0.6],
        ],
        [0, 0.1, -0.56],
        [0.26, 0, 0],
        steel,
      ),
    ),
    { mat: keen, name: "cutting edge" },
  );
  b.frame(
    "bow",
    add(
      ...[0.6, -0.6].map((z) => disc(0.18, -0.4, 0.7, [0, 0.2, z], steel)),
      paint(move(box(0.14, 0.8, 1.2, 0.05), 0.5, 0.2, 0), frame),
      ...[0.8, -0.8].map((z) => paint(move(box(0.1, 2.1, 0.2, 0.05), 0.52, 0.5, z), gun)),
      ...[2.2, 1.4, -0.9, -1.5].map((y) => paint(move(box(0.08, 0.1, 1.1, 0.03), 0.54, y, 0), gun)),
      piston([0.3, 1.6, 0.24], [0.24, -2.6, -0.1], 0.18),
      piston([0.3, 1.6, -0.36], [0.24, -2.6, -0.5], 0.13),
      conduit(
        [
          [0.36, 2.2, 0.5],
          [0.24, 1.2, 0.66],
          [0.3, 0.4, 0.4],
        ],
        0.09,
      ),
    ),
    { name: "bracket" },
  );
}

function arm(b: Blueprint): void {
  const sleeve = cage(
    coal,
    [
      [0.38, -0.5, -0.5],
      [0.38, -0.5, 0.5],
      [0.78, -0.62, -0.38],
      [0.78, -0.62, 0.38],
      [0.9, -1.36, -0.44],
      [0.9, -1.36, 0.42],
      [0.5, -1.66, -0.52],
      [0.5, -1.66, 0.44],
    ],
    0.04,
  );
  b.armor(
    "shoulder",
    clad(
      sleeve,
      0.028,
      [slots(3, 0.055, 0.16, 0.17), [1, -0.1, 0], 0, 0],
      [padeye(0.09, amber), [0.3, 1, 0], 0, 0],
    ),
    { mat: coal, name: "upper arm" },
  );
  const shell = cage(
    wine,
    [
      [0.38, 0.94, -0.58],
      [0.38, 0.82, 0.2],
      [0.78, 0.68, -0.46],
      [0.78, 0.5, 0.26],
      [1.22, -0.8, -0.84],
      [1.22, -0.8, 0.72],
      [1.16, -1.7, -0.82],
      [1.16, -1.7, 0.76],
      [0.8, -2.42, -0.58],
      [0.8, -2.42, 0.7],
      [0.34, -0.7, -1.18],
      [0.34, -0.7, 1.1],
      [0.34, -1.7, -1.16],
      [0.34, -1.7, 1.2],
      [0.34, -2.52, -0.76],
      [0.34, -2.52, 0.96],
    ],
    0.05,
  );
  const under = cage(
    coal,
    [
      [0.22, -0.3, -0.98],
      [0.22, -0.3, 0.82],
      [-0.58, -0.4, -0.68],
      [-0.58, -0.4, 0.56],
      [-0.76, -1.4, -0.76],
      [-0.76, -1.4, 0.68],
      [-0.58, -2.3, -0.52],
      [-0.58, -2.3, 0.64],
      [0.22, -1.6, -1.1],
      [0.22, -1.6, 1.12],
      [0.22, -2.36, -0.7],
      [0.22, -2.36, 0.92],
    ],
    0.05,
  );
  const cuts = [through([0, 1, -0.4], [0, -1.5, 0]), through([0, 1, -0.4], [0, -1.68, 0])],
    [plate0, , cuff0] = steps(shell, 0.07, ...cuts),
    plate = plate0!,
    cuff = cuff0!;
  b.armor(
    "elbow",
    add(
      layers(shell, cuts, [wine, white, coal], 0.12),
      fit(
        plate,
        [applique(clip(0.34, 0.4, 0.12), wine, 0.08), [1, 0.3, 0], 0.06, 0.24],
        [hatch(0.26, 0.24, ash), [1, 0.02, 0], 0.18, -0.02],
        [slots(3, 0.05, 0.12, 0.13), [0.4, 0, 1], 0, 0.1],
        [slots(3, 0.05, 0.12, 0.13), [0.4, 0, -1], 0, 0.1],
      ),
      fit(
        cuff,
        [slots(5, 0.055, 0.15, 0.16), [1, 0, 0], -0.14, 0.04],
        [applique(clip(0.26, 0.11, 0.05), ash, 0.06), [0.4, 0, 1]],
      ),
      clad(
        under,
        0.03,
        [grille(0.3, 0.3, 5, 5), [-1, 0, 0], 0, 0.1],
        [slots(4, 0.05, 0.12, 0.13), [-0.4, 0, 1], 0, 0],
      ),
      paint(move(cyl(0.62, -0.1, 0.1, "y", 0.03), 0.06, -2.5, 0.12), ash),
    ),
    {
      mat: wine,
      name: "forearm",
      marks: [
        tag(plate, [1, 0.02, 0], "text/w/DRAIN", 0.36, -0.3, -0.02),
        tag(plate, [1, 0.02, 0], "arrow/w", 0.22, -0.3, -0.2, -Math.PI / 2),
        tag(under, [-0.4, 0, -1], "tri/o", 0.2, 0, 0.1),
      ],
    },
  );
  b.frame(
    "elbow",
    add(
      disc(0.5, 0.62, 0.86, [0, 0, 0], gun),
      disc(0.3, 0.84, 0.94, [0, 0, 0], steel),
      conduit(
        [
          [-0.52, 0.2, 0.3],
          [-0.86, -0.4, 0.36],
          [-0.92, -1.4, 0.3],
          [-0.7, -2.4, 0.24],
        ],
        0.09,
      ),
      conduit(
        [
          [-0.52, 0.2, -0.1],
          [-0.84, -0.4, -0.12],
          [-0.92, -1.4, -0.16],
          [-0.7, -2.4, -0.1],
        ],
        0.09,
      ),
    ),
    { name: "elbow cap" },
  );
  b.frame(
    "elbowL",
    add(
      disc(0.52, 0.06, 1.0, [0, -1.2, -1.42], frame),
      ...[0.2, 0.34, 0.48, 0.62, 0.76].map((x) =>
        paint(move(ring(0.53, 0.075, "x"), x, -1.2, -1.42), trim),
      ),
      ...[-0.04, 0.96].map((x) => disc(0.7, x, x + 0.12, [0, -1.2, -1.42], gun)),
      disc(0.24, 1.06, 1.2, [0, -1.2, -1.42], steel),
      link(0.09, [0.02, -0.4, -1.0], [0.02, -1.2, -1.42], steel),
      link(0.09, [1.0, -0.4, -0.9], [1.0, -1.2, -1.42], steel),
      chain([0.5, -1.7, -1.6], [0.5, -2.5, -1.06], 4, 0.13),
      paint(move(box(0.24, 0.12, 0.16, 0.04), 0.5, -2.52, -1.0), gun),
    ),
    { name: "winch" },
  );
  hand(b, { k: 1.3, mat: frame, back: coal, knuckle: steel });
  b.muzzles.palm = { bone: "wristL", at: [-0.7, -0.7, 0] };
  b.muzzles.palmR = { bone: "wristR", at: [0.7, -0.7, 0] };
}

function thigh(b: Blueprint): void {
  const shell = bowed(
    wine,
    0.66,
    [
      [0.5, 0.62, 0.7, 0.14, 0.42, 0.22, 0.06],
      [-0.5, 0.98, 1.14, 0.5, 0.52, 0.22, 0.08],
      [-1.7, 0.94, 1.16, 0.54, 0.5, 0.22, 0.16],
      [-2.5, 0.64, 0.92, 0.36, 0.4, 0.22, 0.24],
    ],
    0.06,
  );
  const cuts = [through([0, 1, 0.4], [0, -1.66, 1.1]), through([0, 1, 0.4], [0, -1.84, 1.1])],
    plate = steps(shell, 0.07, ...cuts)[0]!;
  const back = tower(coal, [
    [-2.3, 0.5, 0.2, 0.5, 0.16, 0.12, 0.05],
    [-1.2, 0.64, 0.2, 0.94, 0.24, 0.1, -0.05],
    [0.2, 0.52, 0.2, 0.74, 0.2, 0.06, -0.05],
  ]);
  b.armor(
    "hip",
    add(
      layers(shell, cuts, [wine, white, coal], 0.12),
      fit(
        plate,
        [applique(stepped(0.36, 0.42, 0.11), wine, 0.1), [0, 0, 1], 0, -0.02],
        [slots(3, 0.055, 0.17, 0.15), [0.8, 0, 0.6], 0.12, 0.12],
        [slots(3, 0.055, 0.17, 0.15), [-0.8, 0, 0.6], -0.12, 0.12],
        [hatch(0.2, 0.26, ash), [1, 0, 0], 0, 0.02],
      ),
      clad(chamfered(back, 0.04), 0.03, [fins(0.26, 0.34, 0.12, 6, gun), [0, 0, -1], 0, 0]),
      disc(0.6, 1.04, 1.22, [0, -0.06, 0], ash),
      disc(0.42, 1.2, 1.34, [0, -0.06, 0], gun),
      disc(0.2, 1.32, 1.42, [0, -0.06, 0], steel),
    ),
    {
      mat: wine,
      name: "thigh",
      marks: [
        tag(plate, [0.8, 0, 0.6], "text/w/OIL", 0.26, 0.1, -0.22),
        tag(plate, [-0.8, 0, 0.6], "text/w/OIL", 0.26, -0.1, -0.22),
        tag(steps(shell, 0.07, ...cuts)[2]!, [0, 0, 1], "hazard/o/4", 0.62, 0, 0),
      ],
    },
  );
}

function shin(b: Blueprint): void {
  const cap = bowed(
    ash,
    0.62,
    [
      [1.06, 0.4, 0.94, -0.3, 0.22, 0.03],
      [0.06, 0.88, 1.78, -0.02, 0.3, 0.03],
      [-1.2, 0.5, 1.3, 0.1, 0.18, 0.04],
    ],
    0.05,
  );
  const ear = sheet(
    coal,
    [
      [0.66, 0.62],
      [1.0, -0.1],
      [0.66, -0.78],
      [-0.4, -0.86],
      [-0.74, -0.1],
      [-0.36, 0.7],
    ],
    [0.92, 1.24],
    0.82,
  );
  const [upper0, lower0] = steps(cap, 0.07, through([0, 1, 0.1], [0, 0.0, 1.7]));
  b.armor(
    "knee",
    add(
      plated(upper0!, 0.036),
      plated(dye(lower0!, all, coal), 0.036),
      core(cap, 0.1),
      sym(
        fit(upper0!, [
          seam([
            [-0.3, 0.1],
            [0.3, 0.1],
          ]),
          [0.6, 0.4, 0.6],
          0,
          0.2,
        ]),
      ),
      sym(clad(ear, 0.026, [porthole(0.27, dark), [1, 0, 0], 0, 0.02])),
      sym(disc(0.13, 1.24, 1.34, [0, -0.08, 0.12], steel)),
    ),
    {
      mat: ash,
      name: "knee guard",
      marks: [tag(upper0!, [0.6, 0.4, 0.6], "tri/r", 0.18, 0, -0.2)],
    },
  );
  const main = shave(
    bowed(
      deep,
      1.05,
      [
        [-0.7, 0.6, 1.12, 0.1, 0.18, 0.03],
        [-2.1, 1.04, 1.44, 0.56, 0.15, 0.08, -0.06],
        [-3.8, 1.22, 1.54, 0.66, 0.14, 0.14, -0.22],
        [-5.0, 1.3, 1.66, 0.6, 0.14, 0.18, -0.34],
        [-5.9, 1.12, 1.4, 0.5, 0.14, 0.2, -0.42],
      ],
      0.06,
    ),
    through([0, -0.92, 0.38], [0, -4.62, 1.3]),
  );
  const cut = [through([0, 1, 0.5], [0, -1.6, 1.4]), through([0, 1, 0.5], [0, -4.35, 1.2])],
    [top, plate, hem] = steps(main, 0.08, ...cut);
  b.armor(
    "knee",
    add(
      plated(dye(top!, all, coal), 0.034),
      plated(plate!, 0.04),
      plated(dye(hem!, all, ash), 0.034),
      core(main, 0.16),
      sym(add(skin(plate!, [0.7, 0, 0.72], wine, 0.13, 0.12))),
      skin(plate!, [1, 0, 0], wine, 0.13, 0.1),
      skin(plate!, [-1, 0, 0], wine, 0.13, 0.1),
    ),
    {
      mat: wine,
      name: "shin",
      marks: [tag(plate!, [0.7, 0, 0.72], "draft/w/4", 0.34, -0.3, 0.6)],
    },
  );
  const calf = tower(coal, [
    [-0.5, 0.5, 0.1, 0.92, 0.22, 0.04],
    [-1.6, 0.76, 0.1, 1.78, 0.3, 0.06],
    [-3.2, 0.82, 0.1, 1.9, 0.32, 0.1],
    [-4.4, 0.62, 0.1, 1.4, 0.22, 0.14],
  ]);
  const cuts = [through([0, 1, 0.45], [0, -1.6, -1.6]), through([0, 1, 0.45], [0, -1.84, -1.6])];
  const [hood, band, tank] = steps(chamfered(calf, 0.05), 0.07, ...cuts);
  b.armor(
    "knee",
    add(
      plated(dye(hood!, all, wine), 0.034),
      plated(dye(swollen(band!, -0.045), all, white), 0.016),
      opened(dye(tank!, all, coal), [0, 0, -1], [0.34, 0.6], 0.3, 3, 0, 0.06),
      core(calf, 0.34),
      fit(hood!, [padeye(0.14, amber), [0, 0.5, -1], 0, -0.16], [
        studs(spaced(4, [-0.3, 0.3], [0.3, 0.3])),
        [0, 0.5, -1],
      ] as Fit),
      fit(
        tank!,
        [rungs(4, 0.13, 0.22), [-1, 0, 0], 0, 0],
        [slots(4, 0.055, 0.2, 0.15), [1, 0, 0], 0, 0],
      ),
    ),
    {
      mat: coal,
      name: "calf",
      marks: [
        tag(tank!, [0, 0, -1], "hazard/o/4", 0.6, 0, 0.92),
        tag(tank!, [0, 0, -1], "text/w/HOT", 0.3, 0, -0.78),
      ],
    },
  );
  const pod = sheet(
    deep,
    [
      [0.5, -1.0],
      [0.94, -1.9],
      [0.62, -5.3],
      [0.1, -6.1],
      [-1.5, -6.1],
      [-2.0, -5.2],
      [-1.86, -2.4],
      [-1.3, -1.2],
    ],
    [1.26, 1.86],
    0.86,
    [-0.02, 0.06],
    0.05,
  );
  const bands = [through([0, 1, 0.25], [0, -4.5, -0.5])],
    [face, foot0] = steps(pod, 0.08, ...bands);
  b.armor(
    "knee",
    add(
      opened(face!, [1, 0, 0], [0.36, 0.78], 0.28, 0, -0.12, 0.46, 0.04),
      plated(dye(foot0!, all, ash), 0.036),
      core(pod, 0.2),
      fit(face!, [applique(stepped(0.62, 0.5, 0.12), wine, 0.12), [1, 0, 0], 0, -0.86], [
        studs(spaced(4, [-0.5, 0], [0.5, 0]), 0.055),
        [1, 0, 0],
        0,
        1.4,
      ] as Fit),
      skin(face!, [0, 0, 1], wine, 0.07, 0.08),
      fit(
        face!,
        [headlamp(0.13, 0.12), [0, 0, 1], 0, -0.96, 0.08],
        [headlamp(0.13, 0.12), [0, 0, 1], 0, -0.62, 0.08],
        [slots(4, 0.05, 0.11, 0.14), [0, 0, 1], 0, 0.86, 0.08],
        [studs(spaced(3, [-0.5, 0], [0.5, 0]), 0.055), [0, 1, 0.4]] as Fit,
      ),
      fit(foot0!, [slots(6, 0.07, 0.2, 0.18, 0.05), [1, 0, 0], 0.1, 0]),
      disc(0.2, 0.8, 1.3, [0, -1.9, -0.5], steel),
      disc(0.2, 0.9, 1.3, [0, -4.4, -0.6], steel),
      piston([1.1, -2.3, -1.3], [1.12, -5.0, -1.2], 0.13),
    ),
    {
      mat: wine,
      name: "drive pod",
      marks: [
        tag(face!, [1, 0, 0], "text/w/NO STEP", 0.5, 0.44, -0.2),
        tag(foot0!, [1, 0, 0], "tri/o", 0.24, -0.66, 0),
      ],
    },
  );
  thruster(b, "knee", [0.14, -5.0, -1.9], [0, -0.86, -0.5], 0.54, "leg");
}

function foot(b: Blueprint): void {
  const block = mid(coal, [
    [0.5, -0.3, 0.86],
    [0.52, -0.26, -0.5],
    [0.66, -0.86, 1.02],
    [0.66, -0.86, -0.96],
    [0.62, -1.46, 1.02],
    [0.62, -1.46, -1.2],
    [0.4, -0.62, -1.36],
    [0.46, -1.3, -1.6],
  ]);
  const guard = bowed(
    wine,
    0.7,
    [
      [0.0, 0.4, 0.8, -0.36, 0.2],
      [-0.34, 0.66, 1.28, -0.2, 0.26],
      [-0.6, 0.76, 1.6, -0.3, 0.3],
    ],
    0.04,
  );
  b.armor(
    "ankle",
    add(
      clad(block, 0.03, [slots(3, 0.055, 0.14, 0.17), [0, 0.3, -1]]),
      plated(guard, 0.03),
      sym(fit(guard, [slots(3, 0.05, 0.1, 0.15), [0.5, 0.7, 0.5], 0.06, 0])),
      plated(
        mid(
          steel,
          [
            [0.34, -0.72, -1.4],
            [0.36, -1.2, -1.66],
            [0.34, -1.54, -1.5],
            [0.16, -1.54, -2.3],
            [0.16, -1.2, -2.24],
          ],
          0.03,
        ),
        0.02,
      ),
    ),
    { mat: coal, name: "instep" },
  );
  const fender = sheet(
    coal,
    [
      [1.0, -0.98],
      [0.86, -0.56],
      [0.4, -0.3],
      [-1.2, -0.3],
      [-1.74, -0.6],
      [-1.86, -0.98],
    ],
    [0.68, 1.28],
    0.9,
    [0, -0.02],
    0.05,
  );
  b.armor(
    "ankle",
    sym(clad(fender, 0.034, [applique(clip(0.5, 0.17, 0.09), ash, 0.07), [1, 0, 0], 0, 0.02])),
    { mat: coal, name: "fender" },
  );
  b.frame(
    "ankle",
    sym(
      add(
        ...[-1.12, 0.12].map((z) =>
          add(
            disc(0.52, 0.72, 1.14, [0, -1.08, z], dark),
            disc(0.38, 0.72, 1.18, [0, -1.08, z], frame),
            disc(0.26, 0.72, 1.24, [0, -1.08, z], steel),
            disc(0.1, 1.1, 1.3, [0, -1.08, z], gun),
          ),
        ),
      ),
    ),
    { name: "rollers" },
  );
  const hull0 = cage(
    coal,
    [
      [0.6, 0.18, -0.3],
      [1.2, 0.18, -0.3],
      [0.54, -0.08, -0.3],
      [1.28, -0.08, -0.3],
      [0.58, -0.78, -0.3],
      [1.24, -0.78, -0.3],
      [0.6, 0.1, 0.46],
      [1.2, 0.1, 0.46],
      [0.54, -0.12, 0.56],
      [1.28, -0.12, 0.56],
      [0.58, -0.78, 0.5],
      [1.24, -0.78, 0.5],
      [0.86, -0.16, 1.6],
      [0.94, -0.16, 1.6],
      [0.86, -0.7, 1.92],
      [0.94, -0.7, 1.92],
    ],
    0.04,
  );
  const [side, blade] = steps(hull0, 0.06, through([0, 1, 0], [0, -0.42, 0]));
  b.armor(
    "toe",
    add(
      sym(
        add(
          plated(side!, 0.034),
          plated(dye(blade!, all, steel), 0.026),
          fit(side!, [applique(clip(0.2, 0.26, 0.07), wine, 0.08), [0, 1, 0.1], 0, 0]),
          disc(0.2, 1.2, 1.36, [0, -0.06, -0.06], gun),
        ),
      ),
      paint(move(cyl(0.16, -1.2, 1.2, "x", 0.02), 0, -0.06, -0.06), steel),
    ),
    {
      mat: coal,
      name: "skids",
      marks: [tag(side!, [1, 0, 0], "hazard/o/3", 0.4, 0, 0.1)].flatMap((q) => [q, opposite(q)]),
    },
  );
}

export function sword(b: Blueprint, away = 0): void {
  const at = (s: Solid): Solid => move(s, 0, 0, away);
  const rail = chamfered(
    carve(
      {
        side: [
          [1.3, -0.02],
          [9.2, 0.06],
          [10.8, 0.5],
          [10.3, 0.76],
          [1.3, 0.88],
        ],
        front: twin([
          [0.1, 0.88],
          [0.32, 0.64],
          [0.32, 0.14],
          [0.14, -0.02],
        ]),
      },
      coal,
    ),
    0.03,
  );
  const cutter = chamfered(
    carve(
      {
        side: [
          [3.7, 0.1],
          [9.9, 0.24],
          [8.5, -0.92],
          [4.2, -0.8],
        ],
        front: twin([
          [0.2, 0.24],
          [0.2, -0.4],
          [0.09, -0.92],
        ]),
      },
      trim,
    ),
    0.03,
  );
  const blocks = steps(
    cutter,
    0.05,
    through([0, 0.8, 1], [0, 0, 7.3]),
    through([0, 0.8, 1], [0, 0, 5.4]),
  );
  const housing = chamfered(
    carve(
      {
        side: [
          [1.24, 0.66],
          [1.3, 1.36],
          [3.0, 1.4],
          [4.6, 0.86],
          [4.6, 0.6],
        ],
        front: twin([
          [0.16, 1.4],
          [0.42, 1.1],
          [0.42, 0.6],
        ]),
      },
      wine,
    ),
    0.035,
  );
  b.armor(
    "blade",
    at(
      add(
        plated(rail, 0.024),
        ...blocks.map((q) => plated(q, 0.024)),
        plated(housing, 0.026),
        ...[1, -1].map((s) =>
          add(
            fit(
              rail,
              [slots(7, 0.07, 0.14, 0.44, 0.05), [s, 0, 0], 0.7, 0],
              [applique(clip(0.5, 0.15, 0.07), ash, 0.05), [s, 0, 0], -2.6 * s, 0],
              [studs(spaced(6, [-1.6, 0], [1.6, 0]), 0.055)!, [s, 0, 0], 2.9 * s, -0.12],
            ),
            fit(
              housing,
              [grille(0.44, 0.16, 7, 3), [s, 0, 0], -0.2 * s, 0],
              [hatch(0.2, 0.15, ash), [s, 0, 0], 0.7 * s, 0.02],
            ),
            ...blocks.map((q) =>
              fit(q, [studs(spaced(3, [-0.5, 0], [0.5, 0]), 0.055)!, [s, 0, 0], 0, 0.42]),
            ),
          ),
        ),
        ...[1, -1].map((s) => fit(housing, [slots(8, 0.06, 0.09, 0.16), [0.75 * s, 0.65, 0]])),
        conduit(
          [
            [0.34, 0.2, 1.1],
            [0.5, 0.36, 1.9],
            [0.44, 0.74, 3.2],
            [0.3, 0.72, 4.8],
          ],
          0.075,
        ),
        ...[5.4, 6.3, 7.2, 8.1].map((z) =>
          paint(move(box(0.2, 0.09, 0.28, 0.03), 0, 0.84, z), gun),
        ),
        honed(
          [
            [0, -0.7, 2.7],
            [0, -1.22, 4.3],
            [0, -1.34, 8.7],
          ],
          [0, 0.6, 0],
          [0.2, 0, 0],
        ),
        honed(
          [
            [0, -1.5, 8.3],
            [0, 0.55, 11],
          ],
          [0, 0.36, -0.56],
          [0.2, 0, 0],
        ),
      ),
    ),
    {
      mat: trim,
      name: "keel blade",
      marks: away
        ? []
        : [
            tag(blocks[1]!, [1, 0, 0], "num/k/02", 0.6),
            tag(blocks[1]!, [-1, 0, 0], "num/k/02", 0.6),
            tag(blocks[2]!, [1, 0, 0], "text/k/KEEP CLEAR", 0.7),
            tag(blocks[2]!, [-1, 0, 0], "text/k/KEEP CLEAR", 0.7),
            tag(blocks[0]!, [1, 0, 0], "tri/r", 0.3),
            tag(blocks[0]!, [-1, 0, 0], "tri/r", 0.3),
          ],
    },
  );
  const guard = chamfered(
    carve(
      {
        side: [
          [0.56, -0.6],
          [0.9, -1.3],
          [1.34, -1.1],
          [1.34, 1.0],
          [0.96, 1.24],
          [0.56, 0.6],
        ],
        front: twin([
          [0.14, 1.24],
          [0.44, 0.5],
          [0.44, -0.6],
          [0.14, -1.3],
        ]),
      },
      coal,
    ),
    0.035,
  );
  b.armor(
    "blade",
    at(
      clad(
        guard,
        0.028,
        [slots(4, 0.05, 0.12, 0.15), [1, 0, 0]],
        [slots(4, 0.05, 0.12, 0.15), [-1, 0, 0]],
        [padeye(0.12, amber), [0, 1, 0.3], 0, 0],
      ),
    ),
    {
      mat: coal,
      name: "guard",
      marks: away
        ? []
        : [
            tag(guard, [1, 0, 0], "hazard/o/3", 0.5, 0, -0.5),
            tag(guard, [-1, 0, 0], "hazard/o/3", 0.5, 0, -0.5),
          ],
    },
  );
  b.frame(
    "blade",
    at(
      add(
        piston([0, -0.6, 1.3], [0, -0.34, 4.0], 0.19),
        turnZ(
          plated(
            rod(
              [
                [-1.8, 0.17],
                [0.6, 0.18],
              ],
              dark,
            ),
            0.02,
          ),
        ),
        ...[-1.5, -0.9, -0.3, 0.3].map((z) =>
          turnZ(
            plated(
              rod(
                [
                  [z - 0.05, 0.21],
                  [z + 0.05, 0.21],
                ],
                gun,
              ),
              0.01,
            ),
          ),
        ),
        turnZ(
          plated(
            chamfered(
              rod(
                [
                  [-2.1, 0.12],
                  [-1.96, 0.27],
                  [-1.76, 0.27],
                ],
                steel,
              ),
              0.02,
            ),
            0.012,
          ),
        ),
      ),
    ),
    { h: 0.02, name: "grip" },
  );
  b.muzzles.blade = { bone: "blade", at: [0, -0.333, 10.82] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, -0.333, 1.665] };
}

export function ramShot(b: Blueprint): void {
  b.frame(
    "shell",
    turnZ(
      add(
        plated(
          chamfered(
            rod(
              [
                [-1.05, 0.34],
                [-0.9, 0.46],
                [0.5, 0.46],
                [0.62, 0.36],
              ],
              coal,
            ),
            0.03,
          ),
          0.02,
        ),
        plated(
          rod(
            [
              [-0.5, 0.49],
              [-0.3, 0.49],
            ],
            amber,
          ),
          0.01,
        ),
        tracer(0.13, -1.1),
        ...[0, Math.PI / 2].map((a) =>
          turn(
            honed(
              [
                [0.42, 0.5, 0],
                [0, 1.8, 0],
                [-0.42, 0.5, 0],
              ],
              [0, -0.1, 0],
              [0, 0, 0.24],
            ),
            0,
            a,
            0,
          ),
        ),
        plated(
          rod(
            [
              [0.5, 0.4],
              [1.3, 0.12],
            ],
            keen,
          ),
          0.01,
        ),
      ),
    ),
    { h: 0.03, name: "ram shot" },
  );
}

export function dragAnchor(b: Blueprint): void {
  const shank = chamfered(
    carve(
      {
        front: twin([
          [0.14, 1.5],
          [0.24, 1.1],
          [0.16, -1.8],
        ]),
        side: twin([
          [0.12, 1.5],
          [0.18, 1.1],
          [0.12, -1.8],
        ]),
      },
      wine,
    ),
    0.03,
  );
  const crown = chamfered(
    carve(
      {
        front: twin([
          [0.1, 1.9],
          [0.62, 1.42],
          [0.56, 1],
          [0.2, 0.86],
        ]),
        side: twin([
          [0.1, 1.9],
          [0.26, 1.42],
          [0.24, 0.86],
        ]),
      },
      coal,
    ),
    0.03,
  );
  b.frame(
    "hook",
    turnZ(
      add(
        plated(shank, 0.02),
        plated(crown, 0.02),
        sym(
          honed(
            [
              [0, 2.06, 0],
              [1.02, 1.36, 0],
              [1.42, 0.2, 0],
              [1.2, -0.5, 0],
            ],
            [-0.24, -0.34, 0],
            [0, 0, 0.18],
          ),
        ),
        plated(
          chamfered(
            carve(
              {
                front: twin([
                  [0.2, -1.2],
                  [0.2, -1.5],
                ]),
                side: twin([
                  [0.9, -1.24],
                  [0.9, -1.46],
                ]),
              },
              coal,
            ),
            0.03,
          ),
          0.02,
        ),
        paint(move(cyl(0.2, -0.08, 0.08, "z", 0.02), 0, -2, 0), steel),
      ),
    ),
    { h: 0.03, name: "drag anchor" },
  );
}

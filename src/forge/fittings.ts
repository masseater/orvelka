import { sub, unit, type V2, type V3 } from "#/vec.ts";
import { rimOf, seat, shave, through, type Cage } from "./cage.ts";
import { lie } from "./joinery.ts";
import { M, aim } from "./kit.ts";
import {
  add,
  ball,
  box,
  cyl,
  extrude,
  fine,
  move,
  ngon,
  paint,
  poly,
  rect,
  ring,
  scale,
  tube,
  type Solid,
} from "./sdf.ts";

const { dark, frame, glass, gun, rubber, steel, trim } = M;
type Line = readonly V2[];
type Spot = Parameters<typeof seat>;

const NEAR = 0;
const MIDDLE = 1;
const ALWAYS = 2;

type Side = readonly [x: number, z: number, far: number];
const sides = (rim: Line): Side[] => {
  const turn = Math.sign(
    rim.reduce((a, p, i) => {
      const q = rim[(i + 1) % rim.length]!;
      return a + p[0] * q[1] - q[0] * p[1];
    }, 0),
  );
  return rim.flatMap((p, i): Side[] => {
    const q = rim[(i + 1) % rim.length]!,
      l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 1e-3) return [];
    const x = (turn * (q[1] - p[1])) / l,
      z = (-turn * (q[0] - p[0])) / l;
    return [[x, z, p[0] * x + p[1] * z]];
  });
};
const settled = (s: Solid, k: number, rim: readonly Side[], from: V2): V2 | null => {
  let at = from;
  for (let i = 0; i < 400; i++) {
    const [over, x, z] = rim
      .map(([x, z, far]): V3 => [
        at[0] * x +
          at[1] * z +
          k * (Math.max(x * s.lo[0], x * s.hi[0]) + Math.max(z * s.lo[2], z * s.hi[2])) -
          far +
          0.03,
        x,
        z,
      ])
      .reduce((a, b) => (b[0] > a[0] ? b : a));
    if (over < 0.003) return at;
    at = [at[0] - x * over, at[1] - z * over];
  }
  return null;
};
export const on = (s: Solid, ...[c, pick, u = 0, v = 0, out = 0]: Spot): Solid => {
  const rim = sides(rimOf(c, pick));
  for (let k = 1; k > 0.6; k *= 0.94) {
    const at = settled(s, k, rim, [u, v]);
    if (at) return lie(k < 1 ? scale(s, k) : s, seat(c, pick, ...at, out));
  }
  console.warn(
    `  no room for ${[s.lo[0], s.hi[0], s.lo[2], s.hi[2]].map((k) => k.toFixed(2)).join()} on ${pick.join()}: ${rimOf(
      c,
      pick,
    )
      .map((q) => q.map((k) => k.toFixed(2)).join())
      .join(" ")}`,
  );
  return lie(s, seat(c, pick, u, v, out));
};
const clipped = (line: Line, [x, z, far]: Side): V2[] =>
  line.flatMap((p, i) => {
    const q = line[(i + 1) % line.length]!,
      a = p[0] * x + p[1] * z - far,
      b = q[0] * x + q[1] * z - far;
    const hit: V2[] =
      a * b < 0
        ? [[p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]]
        : [];
    return a <= 0 ? [p, ...hit] : hit;
  });
const spread = (line: Line, by: number): V2[] =>
  line.filter((p, i) => {
    const q = line[(i + line.length - 1) % line.length]!;
    return Math.hypot(p[0] - q[0], p[1] - q[1]) > by;
  });
export const skin = (
  c: Cage,
  pick: V3,
  ink: number,
  w: number,
  t = 0.08,
  ...cuts: readonly Side[]
): Solid | null => {
  const far = 40,
    all: V2[] = [
      [-far, -far],
      [far, -far],
      [far, far],
      [-far, far],
    ],
    line = spread(
      [...sides(rimOf(c, pick)).map(([x, z, d]): Side => [x, z, d - w]), ...cuts].reduce(
        clipped,
        all,
      ),
      0.04,
    );
  return line.length > 2 ? lie(applique(line, ink, t), seat(c, pick)) : null;
};

const grown = (line: Line, by: number): V2[] => {
  const span = (k: 0 | 1): { mid: number; scale: number } => {
    const lo = Math.min(...line.map((q) => q[k])),
      hi = Math.max(...line.map((q) => q[k]));
    return { mid: (lo + hi) / 2, scale: 1 + (2 * by) / (hi - lo) };
  };
  const [x, z] = [span(0), span(1)];
  return line.map(([u, v]) => [x.mid + (u - x.mid) * x.scale, z.mid + (v - z.mid) * z.scale]);
};

export const tile = (w: number, l: number, k: number): V2[] => [
  [-w + k, -l],
  [w - k, -l],
  [w, -l + k],
  [w, l - k],
  [w - k, l],
  [-w + k, l],
  [-w, l - k],
  [-w, -l + k],
];
export const clip = (w: number, l: number, k: number): V2[] => [
  [-w + k, -l],
  [w, -l],
  [w, l - k],
  [w - k, l],
  [-w, l],
  [-w, -l + k],
];
export const stepped = (w: number, l: number, k: number): V2[] => [
  [-w, -l],
  [-w * 0.1, -l],
  [-w * 0.1 + k, -l + k],
  [w, -l + k],
  [w, l - k],
  [w - k, l],
  [-w, l],
];
export const nibbed = (w: number, l: number, k: number): V2[] => [
  [-w, -l + k],
  [-w + k, -l],
  [w, -l],
  [w, -l * 0.4],
  [w - k, -l * 0.4 + k],
  [w - k, l * 0.4 - k],
  [w, l * 0.4],
  [w, l],
  [-w + k, l],
  [-w, l - k],
];

export const studs = (at: Line, r = 0.05, y = 0): Solid | null =>
  at.length
    ? fine(
        paint(
          add(...at.map(([x, z]) => move(extrude(ngon(6, r), "y", -0.01, r * 0.65), x, y, z))),
          steel,
        ),
        NEAR,
      )
    : null;
export const spaced = (n: number, from: V2, to: V2): V2[] =>
  Array.from({ length: n }, (_, i): V2 => {
    const t = n > 1 ? i / (n - 1) : 0.5;
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
  });
export const applique = (line: Line, ink: number, t = 0.1, nailed = true): Solid =>
  add(
    fine(paint(extrude(poly(grown(line, 0.045)), "y", -0.03, 0.014), dark), MIDDLE),
    fine(paint(extrude(poly(line), "y", -0.03, t, 0.03), ink), ALWAYS),
    nailed && studs(spread(grown(line, -0.12), 0.2), 0.045, t),
  );
export const seam = (line: Line, w = 0.05): Solid =>
  fine(
    paint(
      add(
        ...line.slice(1).map((q, i) => {
          const p = line[i]!,
            l = Math.hypot(q[0] - p[0], q[1] - p[1]),
            u = ((q[0] - p[0]) / l) * (w / 2),
            v = ((q[1] - p[1]) / l) * (w / 2);
          return extrude(
            poly([
              [p[0] - u - v, p[1] - v + u],
              [p[0] - u + v, p[1] - v - u],
              [q[0] + u + v, q[1] + v - u],
              [q[0] + u - v, q[1] + v + u],
            ]),
            "y",
            -0.02,
            0.012,
          );
        }),
      ),
      dark,
    ),
    MIDDLE,
  );
export const slots = (n: number, w: number, l: number, pitch: number, lean = 0): Solid =>
  add(
    ...spaced(n, [(-(n - 1) * pitch) / 2, 0], [((n - 1) * pitch) / 2, 0]).map(([x]) =>
      seam(
        [
          [x - lean, -l],
          [x + lean, l],
        ],
        w,
      ),
    ),
  );
export const hatch = (w: number, l: number, ink: number): Solid =>
  add(
    applique(tile(w, l, Math.min(w, l) * 0.34), ink, 0.07, false),
    fine(
      paint(
        add(
          ...[-0.52, 0.52].map((k) =>
            move(cyl(0.055, -0.12, 0.12, "z", 0.014), -w - 0.01, 0.06, l * k),
          ),
        ),
        gun,
      ),
      MIDDLE,
    ),
    fine(paint(move(extrude(rect(0.09, 0.17, 0.03), "y", 0.05, 0.082), w * 0.5, 0, 0), dark), NEAR),
    fine(paint(move(box(0.035, 0.03, 0.13, 0.012), w * 0.5, 0.1, 0), steel), NEAR),
    studs(
      [
        [w * 0.62, -l * 0.74],
        [w * 0.62, l * 0.74],
      ],
      0.045,
      0.07,
    ),
  );
export const porthole = (r: number, pane: number = glass): Solid =>
  add(
    fine(paint(cyl(r * 1.45, -0.03, 0.05, "y", 0.02), gun), ALWAYS),
    fine(paint(cyl(r, -0.03, 0.064, "y"), pane), ALWAYS),
    studs(
      Array.from({ length: 6 }, (_, i): V2 => [
        Math.sin((i * Math.PI) / 3) * r * 1.23,
        Math.cos((i * Math.PI) / 3) * r * 1.23,
      ]),
      0.035,
      0.05,
    ),
  );
export const rungs = (n: number, w: number, pitch: number, r = 0.04): Solid =>
  fine(
    paint(
      add(
        ...spaced(n, [0, (-(n - 1) * pitch) / 2], [0, ((n - 1) * pitch) / 2]).map(([, z]) =>
          tube(
            [
              [-w, -0.02, z],
              [-w, 0.15, z],
              [w, 0.15, z],
              [w, -0.02, z],
            ],
            r,
          ),
        ),
      ),
      steel,
    ),
    MIDDLE,
  );
export const fins = (w: number, l: number, h: number, n: number, ink: number = trim): Solid =>
  add(
    fine(paint(box(w + 0.05, 0.02, l + 0.05), dark), MIDDLE),
    fine(
      paint(
        add(
          ...spaced(n, [0, -l + l / n], [0, l - l / n]).map(([, z]) =>
            move(box(w, h / 2, (l / n) * 0.42, 0.015), 0, h / 2, z),
          ),
        ),
        ink,
      ),
      ALWAYS,
    ),
  );
export const grille = (w: number, l: number, nx: number, nz: number, ink: number = gun): Solid =>
  add(
    fine(paint(extrude(poly(tile(w, l, 0.1)), "y", -0.03, 0.05, 0.02), ink), ALWAYS),
    fine(paint(extrude(rect(w - 0.09, l - 0.09), "y", 0, 0.056), dark), ALWAYS),
    fine(
      paint(
        add(
          ...spaced(nx, [-w + 0.09, 0], [w - 0.09, 0])
            .slice(1, -1)
            .map(([x]) => move(box(0.02, 0.02, l - 0.08), x, 0.06, 0)),
          ...spaced(nz, [0, -l + 0.09], [0, l - 0.09])
            .slice(1, -1)
            .map(([, z]) => move(box(w - 0.08, 0.02, 0.02), 0, 0.066, z)),
        ),
        ink,
      ),
      MIDDLE,
    ),
  );
export const conduit = (
  points: readonly V3[],
  r: number,
  ink: number = rubber,
  clamp: number = steel,
): Solid =>
  add(
    fine(paint(tube(points, r), ink), ALWAYS),
    fine(
      paint(
        add(
          ...points.slice(1).map((q, i) => {
            const p = points[i]!;
            return aim(cyl(r * 1.4, -0.05, 0.05, "y", 0.012), unit(sub(q, p)), [
              (p[0] + q[0]) / 2,
              (p[1] + q[1]) / 2,
              (p[2] + q[2]) / 2,
            ]);
          }),
        ),
        clamp,
      ),
      MIDDLE,
    ),
  );
export const rail = (feet: readonly V3[], up: V3, r = 0.04): Solid => {
  const top = feet.map((q): V3 => [q[0] + up[0], q[1] + up[1], q[2] + up[2]]);
  return fine(
    paint(add(tube(top, r), ...feet.map((q, i) => tube([q, top[i]!], r * 0.9))), steel),
    MIDDLE,
  );
};
export const bitts = (r: number): Solid =>
  add(
    fine(paint(extrude(rect(r * 3, r * 1.5, 0.03), "y", -0.03, 0.05, 0.015), gun), ALWAYS),
    fine(
      paint(
        add(
          ...[-1.6, 1.6].flatMap((x) => [
            move(cyl(r * 0.8, 0, r * 2.4), x * r, 0, 0),
            move(cyl(r * 1.1, r * 2.2, r * 2.8, "y", 0.02), x * r, 0, 0),
          ]),
        ),
        steel,
      ),
      ALWAYS,
    ),
  );
export const padeye = (r: number, ink: number = steel): Solid =>
  add(
    fine(paint(extrude(rect(r * 1.3, r * 0.9, 0.03), "y", -0.03, 0.06, 0.02), gun), ALWAYS),
    fine(paint(move(ring(r, r * 0.26, "z"), 0, r * 1.05, 0), ink), ALWAYS),
  );
export const lamp = (ink: number, r = 0.1): Solid =>
  add(
    fine(paint(cyl(r * 1.5, -0.03, 0.05, "y", 0.02), gun), ALWAYS),
    fine(paint(move(ball(r), 0, 0.05, 0), ink), ALWAYS),
  );
export const handwheel = (r: number): Solid =>
  fine(
    paint(
      add(
        move(ring(r, r * 0.13, "y"), 0, r * 0.8, 0),
        cyl(r * 0.2, -0.02, r * 0.95, "y", 0.02),
        ...[0, 1, 2].map((i) => {
          const [x, z] = [Math.sin((i * Math.PI) / 1.5) * r, Math.cos((i * Math.PI) / 1.5) * r];
          return tube(
            [
              [0, r * 0.8, 0],
              [x, r * 0.8, z],
            ],
            r * 0.09,
          );
        }),
      ),
      steel,
    ),
    MIDDLE,
  );
export const chain = (from: V3, to: V3, n: number, r: number, ink: number = steel): Solid => {
  const d = sub(to, from);
  return fine(
    paint(
      add(
        ...Array.from({ length: n }, (_, i) => {
          const t = (i + 0.5) / n,
            at: V3 = [from[0] + d[0] * t, from[1] + d[1] * t, from[2] + d[2] * t],
            l = Math.hypot(...d) / n;
          const link = tube(
            [
              [r * 0.6, -l * 0.62, 0],
              [r * 0.6, l * 0.62, 0],
              [-r * 0.6, l * 0.62, 0],
              [-r * 0.6, -l * 0.62, 0],
              [r * 0.6, -l * 0.62, 0],
            ],
            r * 0.26,
          );
          return aim(link, unit(d), at, undefined, i % 2 ? Math.PI / 2 : 0);
        }),
      ),
      ink,
    ),
    MIDDLE,
  );
};

export const bay = (
  c: Cage,
  pick: V3,
  [w, l]: V2,
  deep: number,
  u = 0,
  v = 0,
): { wall: Cage[]; floor: Cage } => {
  const { at, n, fore, down } = seat(c, pick, u, v);
  const side = (dir: V3, far: number): ReturnType<typeof through> =>
      through(dir, [at[0] + dir[0] * far, at[1] + dir[1] * far, at[2] + dir[2] * far]),
    back = (d: V3): V3 => [-d[0], -d[1], -d[2]];
  const strip = shave(shave(c, side(down, w)), side(back(down), w));
  return {
    wall: [
      shave(c, side(back(down), -w)),
      shave(c, side(down, -w)),
      shave(strip, side(fore, -l)),
      shave(strip, side(back(fore), -l)),
    ],
    floor: shave(shave(shave(strip, side(fore, l)), side(back(fore), l)), side(n, -deep)),
  };
};

const WORKS: readonly ((w: number, l: number, h: number) => (Solid | null)[])[] = [
  (w, l, h) => [
    ...[-0.6, 0, 0.6].map((k, i) =>
      conduit(
        [
          [w * k, h * 0.45, -l],
          [w * k, h * 0.45, 0],
          [w * k, h * 0.45, l],
        ],
        Math.min(w * 0.2, 0.09),
        [frame, gun, trim][i]!,
      ),
    ),
    fine(paint(move(box(w * 0.86, h * 0.3, l * 0.16, 0.03), 0, h * 0.4, l * 0.3), gun), ALWAYS),
  ],
  (w, l, h) => [
    fine(paint(move(cyl(Math.min(w * 0.62, h * 0.7), -l, l, "z"), 0, h * 0.3, 0), frame), ALWAYS),
    ...spaced(4, [0, -l * 0.7], [0, l * 0.7]).map(([, z]) =>
      fine(
        paint(
          move(cyl(Math.min(w * 0.76, h * 0.84), -l * 0.07, l * 0.07, "z", 0.02), 0, h * 0.3, z),
          steel,
        ),
        ALWAYS,
      ),
    ),
  ],
  (w, l, h) => [
    ...spaced(3, [0, -l * 0.62], [0, l * 0.62]).flatMap(([, z], i) =>
      [-0.46, 0.46].map((k, j) =>
        fine(
          paint(
            move(
              box(w * 0.38, h * ((i + j) % 2 ? 0.42 : 0.28), l * 0.24, 0.035),
              w * k,
              h * 0.2,
              z,
            ),
            (i + j) % 2 ? gun : frame,
          ),
          ALWAYS,
        ),
      ),
    ),
    studs(
      [
        [-w * 0.46, -l * 0.62],
        [w * 0.46, 0],
        [-w * 0.46, l * 0.62],
      ],
      0.05,
      h * 0.5,
    ),
  ],
  (w, l, h) => [fins(w * 0.86, l * 0.9, h * 0.8, Math.max(3, Math.round(l / 0.14)), trim)],
];
export const works = (w: number, l: number, h: number, kind: number): Solid =>
  add(...WORKS[kind % WORKS.length]!(w, l, h));

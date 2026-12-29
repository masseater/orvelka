import { cross, unit, type V2, type V3 } from "#/vec.ts";
import type { Blueprint } from "./blueprint.ts";
import {
  chamfered,
  cleave,
  corners,
  dent,
  dye,
  hull,
  planesOf,
  plated,
  ribbed3,
  seat,
  shave,
  swollen,
  through,
  toward,
  type Cage,
  type Dent,
  type tag,
} from "./cage.ts";
import { hexNut, lie, louvre } from "./joinery.ts";
import { M, aim, bell } from "./kit.ts";
import { add, box, fine, paint, pose, type Solid } from "./sdf.ts";

const { eye, gun, steel } = M;

export const cage = (ink: number, points: readonly V3[], w = 0.06): Cage =>
  chamfered(hull(points, ink), w);
const cut8 = (w: number, f: number, r: number, k: number, x = 0, z = 0): V2[] =>
  (
    [
      [-w + k, f],
      [w - k, f],
      [w, f - k],
      [w, -r + k],
      [w - k, -r],
      [-w + k, -r],
      [-w, -r + k],
      [-w, f - k],
    ] as V2[]
  ).map(([u, v]): V2 => [u + x, v + z]);
export const tower = (
  ink: number,
  list: readonly (readonly [
    y: number,
    w: number,
    f: number,
    r: number,
    k: number,
    x?: number,
    z?: number,
  ])[],
): Cage =>
  ribbed3(
    list.map(([at, ...o]) => ({ at, p: cut8(...o) })),
    "y",
    ink,
  );
export const inset = (w: number, deep: number, ink?: number): Dent => ({
  w,
  deep,
  ...(ink === undefined ? {} : { ink }),
});
export const slit = (w: number, l: number, ink: number = eye): Solid =>
  add(paint(box(w + 0.05, 0.05, l + 0.05, 0.02), gun), paint(box(w, 0.07, l, 0.012), ink));
export const all = (): boolean => true;
export const facing = (c: Cage, dir: V3, w: number, deep = 0.04, by = 0.8, least = 0.12): Cage =>
  dent(c, toward(dir, by, least), inset(w, deep));
export const facings = (
  c: Cage,
  [x, y, z]: V3,
  ...how: [w: number, deep?: number, by?: number, least?: number]
): Cage => facing(facing(c, [x, y, z], ...how), [-x, y, z], ...how);
export type Cut = ReturnType<typeof through>;
export const flat = (y: number, k = 0, x = 0): Cut => through([k, 1, 0], [x, y, 0]);
export const steps = (c: Cage, gap: number, ...cuts: readonly Cut[]): Cage[] => {
  const out: Cage[] = [];
  let rest = c;
  for (const q of cuts) {
    const [low, high] = cleave(rest, q, gap);
    out.push(high);
    rest = low;
  }
  return [...out, rest];
};
export const strata = (
  c: Cage,
  n: V3,
  gap: number,
  inks: readonly number[],
  ...at: readonly number[]
): Cage[] =>
  steps(c, gap, ...at.map((d): Cut => [n[0], n[1], n[2], d])).map((q, i) => dye(q, all, inks[i]!));
type Edge = [number, number, number?];
export const twin = (list: readonly (readonly [number, number, number?])[]): Edge[] => [
  ...list.map((q): Edge => [q[0], q[1], q[2] ?? 0]),
  ...list.map((q, i): Edge => [-q[0], q[1], list[i - 1]?.[2] ?? 0]).reverse(),
];
export const plates = (c: number, ...list: readonly Cage[]): Solid =>
  add(...list.map((q) => plated(q, c)));
export const nuts = (c: Cage, pick: V3, w: number, r = 0.045): Solid =>
  fine(paint(add(...corners(c, pick, w).map((q) => lie(hexNut(r), q))), steel), 0);
export const split = (c: Cage, x: number, gap = 0.05): Cage[] => cleave(c, [1, 0, 0, x], gap);
export const staves = (c: Cage, deep: number, gap = 0.06): { plate: Cage; n: V3 }[] => {
  const planes = planesOf(c),
    upright = planes.flatMap(([, y], i) => (Math.abs(y) < 0.97 ? [i] : []));
  return upright.map((i) => {
    const [x, y, z, d] = planes[i]!,
      own = c.f[i]!.loop;
    const plate = upright.reduce<Cage>(
      (q, j) => {
        const seam = c.f[j]!.loop.find((v) => own.includes(v)),
          [a, k, n] = planes[j]!;
        if (j === i || seam === undefined) return q;
        const [u, v, w, far] = through(unit([a - x, k - y, n - z]), c.p[seam]!);
        return shave(q, [u, v, w, far - gap / 2]);
      },
      shave(c, [-x, -y, -z, deep - d]),
    );
    return { plate, n: [x, y, z] };
  });
};
export const rod = (list: readonly (readonly [y: number, r: number])[], ink: number, n = 8): Cage =>
  ribbed3(
    list.map(([at, r]) => ({
      at,
      p: Array.from({ length: n }, (_, i): V2 => [
        Math.sin(((i + 0.5) * 2 * Math.PI) / n) * r,
        Math.cos(((i + 0.5) * 2 * Math.PI) / n) * r,
      ]),
    })),
    "y",
    ink,
  );
export const opposite = <T extends ReturnType<typeof tag>>(m: T): T => ({
  ...m,
  at: [-m.at[0], m.at[1], m.at[2]],
  n: [-m.n[0], m.n[1], m.n[2]],
});
export const lit = (slot: Parameters<typeof slit>, ...spot: Parameters<typeof seat>): Solid =>
  lie(slit(...slot), seat(...spot));
export const vent = (slot: Parameters<typeof louvre>, ...spot: Parameters<typeof seat>): Solid =>
  lie(louvre(...slot), seat(...spot));
export const jacket = (c: Cage, by: number, ink: number, ...cuts: readonly Cut[]): Cage =>
  chamfered(
    cuts.reduce((q, p) => shave(q, p), dye(swollen(c, by), all, ink)),
    0.05,
    (_, at) =>
      cuts.some(
        ([x, y, z, d]) =>
          Math.abs(x * at[0] + y * at[1] + z * at[2] - d) < 0.002 * Math.hypot(x, y, z),
      ),
  );
export const sheet = (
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
export const core = (c: Cage, by = 0.09, ink: number = gun): Solid =>
  plated(dye(swollen(c, -by), all, ink), 0);
export const inlay = (c: Cage, [a, k, n, d]: Cut, ink: number, by = 0.045, w = 0.07): Solid => {
  const l = Math.hypot(a, k, n);
  return plated(
    dye(
      shave(shave(swollen(c, -by), [a / l, k / l, n / l, d / l + w]), [
        -a / l,
        -k / l,
        -n / l,
        w - d / l,
      ]),
      all,
      ink,
    ),
    0,
  );
};
export const along = (s: Solid, dir: V3, face: V3, at: V3): Solid => {
  const up = unit(dir),
    right = unit(cross(up, face));
  return pose(s, right, up, cross(right, up), at);
};
export const carried = (
  m: ReturnType<typeof tag>,
  dir: V3,
  face: V3,
  at: V3,
  way = 1,
): ReturnType<typeof tag> & { up: V3 } => {
  const up = unit(dir),
    right = cross(up, face),
    swing = (v: V3): V3 => [
      right[0] * v[0] + up[0] * v[1] + face[0] * v[2],
      right[1] * v[0] + up[1] * v[1] + face[1] * v[2],
      right[2] * v[0] + up[2] * v[1] + face[2] * v[2],
    ],
    p = swing(m.at);
  return {
    ...m,
    at: [p[0] + at[0], p[1] + at[1], p[2] + at[2]],
    n: swing(m.n),
    up: [up[0] * way, up[1] * way, up[2] * way],
  };
};
export function burner(
  b: Blueprint,
  bone: string,
  at: V3,
  dir: V3,
  r: number,
  group: Parameters<Blueprint["nozzle"]>[4],
  lip?: number,
): void {
  const d = unit(dir),
    l = r * 1.4;
  b.frame(
    bone,
    aim(
      bell(r * 1.05, l, { petals: 8, hoops: 1, ...(lip === undefined ? {} : { lip }) }),
      [-d[0], -d[1], -d[2]],
      [at[0] - d[0] * l, at[1] - d[1] * l, at[2] - d[2] * l],
    ),
    { h: 0.02, name: "burner" },
  );
  b.nozzle(bone, at, dir, r, group);
}
export function burners(
  b: Blueprint,
  bone: string,
  [x, y, z]: V3,
  [i, j, k]: V3,
  ...how: [r: number, group: Parameters<Blueprint["nozzle"]>[4], lip?: number]
): void {
  burner(b, bone, [x, y, z], [i, j, k], ...how);
  burner(b, bone, [-x, y, z], [-i, j, k], ...how);
}

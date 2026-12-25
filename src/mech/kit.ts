import type { V3 } from "#/vec.ts";
import { MAT } from "./build.ts";
import { Poly, hull, lathe, tube } from "./poly.ts";

export function merge(...list: Poly[]): Poly {
  const out = new Poly();
  for (const p of list) {
    const base = out.pos.length;
    out.pos.push(...p.pos);
    out.faces.push(...p.faces.map((f) => ({ ...f, v: f.v.map((i) => i + base) })));
  }
  return out;
}

export function rod(a: V3, b: V3, r: number, mat: number = MAT.steel, n = 12): Poly {
  return tube([a, b], r, mat, n);
}

export function bolts(at: V3[], r: number, dir: "x" | "y" | "z", mat: number = MAT.steel): Poly {
  return merge(
    ...at.map((p) =>
      lathe(
        [
          [r, -r * 0.4],
          [r, r * 0.35],
          [r * 0.7, r * 0.6],
        ],
        6,
        mat,
        dir,
      ).move(...p),
    ),
  );
}

export function grille(
  w: number,
  h: number,
  d: number,
  n: number,
  mat: number = MAT.frame,
  slat: number = MAT.steel,
): Poly {
  const p = hull(
    [
      { y: -h / 2, w, d, c: Math.min(w, d) * 0.12 },
      { y: h / 2, w, d, c: Math.min(w, d) * 0.12 },
    ],
    mat,
  );
  p.vent(p.pick([0, 0, 1]), [0, 1, 0], n, 0.14, slat, MAT.deep);
  return p;
}

import type { BufferGeometry } from "three/webgpu";
import { MAT, type Palette } from "../mech/build.ts";
import { bolts, merge, rod } from "../mech/kit.ts";
import { type Poly, type V2, type V3, slab } from "../mech/poly.ts";
import { typeset } from "../ui/typeface.ts";
import { StageBuilder } from "./stagebuild.ts";

const GRID = 8;
const FACE = 0.42;

export interface Plate {
  tall: number;
  deep: number;
  face: number;
  side: number;
  back?: number;
}

export interface Letter {
  geometry: BufferGeometry;
  x: number;
  width: number;
}

const turned = (q: V2[]): V2[] => (q.reduce((s, p, i) => s + p[0] * q[(i + 1) % q.length]![1] - q[(i + 1) % q.length]![0] * p[1], 0) < 0 ? q.slice().reverse() : q);

function beams(edge: readonly V2[], k: number, x: number, grow: number): V2[][] {
  const n = edge.length / 2;
  const left = edge.slice(0, n).map((p): V2 => [x + p[0] * k, p[1] * k]);
  const right = edge.slice(n).reverse().map((p): V2 => [x + p[0] * k, p[1] * k]);
  const out: V2[][] = [];
  for (let i = 0; i + 1 < n; i++) {
    const q = [left[i]!, left[i + 1]!, right[i + 1]!, right[i]!].map((p): [number, number] => [p[0], p[1]]);
    const [ux, uy] = [(left[i + 1]![0] + right[i + 1]![0] - left[i]![0] - right[i]![0]) / 2, (left[i + 1]![1] + right[i + 1]![1] - left[i]![1] - right[i]![1]) / 2];
    const l = Math.hypot(ux, uy) || 1;
    const [dx, dy] = [(ux / l) * grow, (uy / l) * grow];
    for (const [j, s, e] of [[0, 1, i === 0 ? -1 : 0], [1, 1, i + 2 === n ? 1 : 0], [2, -1, i + 2 === n ? 1 : 0], [3, -1, i === 0 ? -1 : 0]] as const) {
      q[j]![0] += -dy * s + dx * e;
      q[j]![1] += dx * s + dy * e;
    }
    out.push(turned(q));
  }
  return out;
}

function plate(quad: V2[], z: number, o: Plate, k: number): Poly {
  const p = slab(quad, o.deep, o.side, { axis: "z", inset: 0.1 * k, shoulder: 0.1 * k, back: 0 }).move(0, 0, z);
  const front = p.pick([0, 0, 1]);
  front.mat = o.face;
  const size = Math.min(...quad.map((a, i) => Math.hypot(a[0] - quad[(i + 1) % 4]![0], a[1] - quad[(i + 1) % 4]![1])));
  if (size > FACE * k * 1.6) p.panel(front, FACE * k * 0.42, 0.07 * k, 0.03);
  return p;
}

function shape(word: string, o: Plate): { at: number; width: number; parts: Poly[] }[] {
  const k = o.tall / GRID;
  return typeset(word).marks.map((m) => {
    const parts: Poly[] = [];
    m.strokes.forEach((s, i) => {
      const lift = (i % 3) * 0.05 * k;
      for (const q of beams(s.edge, k, 0, 0)) parts.push(plate(q, o.deep / 2 + lift, o, k));
      if (o.back) for (const q of beams(s.edge, k, 0, 0.26 * k)) parts.push(slab(q, 0.34 * k, o.back, { axis: "z", inset: 0, back: 0 }).move(0, 0, -0.17 * k - (i % 3) * 0.02 * k));
      const ends = [s.line[0]!, s.line.at(-1)!];
      const away = [s.line[1]!, s.line.at(-2)!];
      const studs = ends.map(([x, y], e): V3 => {
        const l = Math.hypot(away[e]![0] - x, away[e]![1] - y) || 1;
        return [(x + ((away[e]![0] - x) / l) * 0.42) * k, (y + ((away[e]![1] - y) / l) * 0.42) * k, o.deep + lift + 0.02 * k];
      });
      parts.push(bolts(studs, 0.17 * k, "z", MAT.steel));
    });
    return { at: m.x * k, width: m.width * k, parts };
  });
}

function baked(id: string, palette: Palette, parts: Poly[], bevel: number): BufferGeometry {
  const b = new StageBuilder(id, palette, 11);
  b.joint("root", null, [0, 0, 0]);
  for (const p of parts) b.frame("root", p, { bevel });
  const g = b.geometry();
  g.deleteAttribute("skinIndex");
  g.deleteAttribute("skinWeight");
  g.computeBoundingSphere();
  return g;
}

export function letters(word: string, palette: Palette, o: Plate): { list: Letter[]; width: number } {
  const k = o.tall / GRID;
  const list = shape(word, o).map((l, i) => ({ geometry: baked(`${word}${i}`, palette, l.parts, 0.03 * k), x: l.at, width: l.width }));
  return { list, width: typeset(word).width * k };
}

export type Mount = "wall" | "legs" | "hang";

export function sign(word: string, palette: Palette, o: Plate, mount: Mount, reach: (x: number) => number): BufferGeometry {
  const k = o.tall / GRID;
  const all = shape(word, o);
  const half = (typeset(word).width * k) / 2;
  const parts = all.flatMap((l) => l.parts.map((p) => p.move(l.at - half, 0, 0)));
  const from = all[0]!.at - half;
  const to = all.at(-1)!.at + all.at(-1)!.width - half;
  if (mount === "legs") {
    const rails: Poly[] = [0.16, 0.8].map((y) => rod([from - k, o.tall * y, -0.62 * k], [to + k, o.tall * y, -0.62 * k], 0.2 * k, MAT.frame, 6));
    const n = Math.max(3, Math.round((to - from) / (o.tall * 0.62)));
    for (let i = 0; i <= n; i++) {
      const x = from + ((to - from) * i) / n;
      const foot = reach(x) - 1;
      rails.push(rod([x, foot, -0.95 * k], [x, o.tall * 0.94, -0.95 * k], 0.24 * k, MAT.frame, 6), rod([x, o.tall * 0.76, -1.1 * k], [x, foot, -4.4 * k], 0.17 * k, MAT.frame, 6), rod([x, o.tall * 0.3, -1 * k], [x, foot, -2.6 * k], 0.13 * k, MAT.frame, 6));
      if (i < n) rails.push(rod([x, o.tall * (i % 2 ? 0.16 : 0.8), -1 * k], [x + (to - from) / n, o.tall * (i % 2 ? 0.8 : 0.16), -1 * k], 0.1 * k, MAT.frame, 5));
    }
    parts.push(merge(...rails));
  }
  if (mount === "hang") {
    const rails: Poly[] = [rod([from - k, o.tall * 0.93, -0.6 * k], [to + k, o.tall * 0.93, -0.6 * k], 0.22 * k, MAT.frame, 6), rod([from - k, o.tall * 0.12, -0.6 * k], [to + k, o.tall * 0.12, -0.6 * k], 0.16 * k, MAT.frame, 6)];
    for (const l of all) for (const u of [0.18, 0.82]) {
      const x = l.at - half + l.width * u;
      rails.push(rod([x, o.tall * 0.1, -0.62 * k], [x, reach(x), -0.62 * k], 0.1 * k, MAT.steel, 5));
    }
    parts.push(merge(...rails));
  }
  return baked(word, palette, parts, 0.03 * k);
}

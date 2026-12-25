import { typeset } from "#/lettering/index.ts";
import { merge, slab, type Poly } from "#/mech/index.ts";
import type { V2 } from "#/vec.ts";

export const GRID = 8;
const COAT = 0.06;

const turned = (q: V2[]): V2[] =>
  q.reduce(
    (s, p, i) => s + p[0] * q[(i + 1) % q.length]![1] - q[(i + 1) % q.length]![0] * p[1],
    0,
  ) < 0
    ? q.slice().reverse()
    : q;

export function beams(edge: readonly V2[], k: number, grow: number): V2[][] {
  const n = edge.length / 2;
  const left = edge.slice(0, n).map((p): V2 => [p[0] * k, p[1] * k]);
  const right = edge
    .slice(n)
    .reverse()
    .map((p): V2 => [p[0] * k, p[1] * k]);
  const out: V2[][] = [];
  for (let i = 0; i + 1 < n; i++) {
    const q = [left[i]!, left[i + 1]!, right[i + 1]!, right[i]!].map((p): [number, number] => [
      p[0],
      p[1],
    ]);
    const [ux, uy] = [
      (left[i + 1]![0] + right[i + 1]![0] - left[i]![0] - right[i]![0]) / 2,
      (left[i + 1]![1] + right[i + 1]![1] - left[i]![1] - right[i]![1]) / 2,
    ];
    const l = Math.hypot(ux, uy) || 1;
    const [dx, dy] = [(ux / l) * grow, (uy / l) * grow];
    for (const [j, s, e] of [
      [0, 1, i === 0 ? -1 : 0],
      [1, 1, i + 2 === n ? 1 : 0],
      [2, -1, i + 2 === n ? 1 : 0],
      [3, -1, i === 0 ? -1 : 0],
    ] as const) {
      q[j]![0] += -dy * s + dx * e;
      q[j]![1] += dx * s + dy * e;
    }
    out.push(turned(q));
  }
  return out;
}

export function stencil(word: string, tall: number, mat: number): Poly {
  const k = tall / GRID;
  const { marks, width } = typeset(word);
  return merge(
    ...marks.flatMap((m) =>
      m.strokes.flatMap((s, i) =>
        beams(s.edge, k, 0).map((q) =>
          slab(q, COAT, mat, { axis: "z", inset: 0 }).move(
            (m.x - width / 2) * k,
            -tall / 2,
            i * 0.012,
          ),
        ),
      ),
    ),
  );
}

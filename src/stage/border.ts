import { BufferAttribute, BufferGeometry } from "three/webgpu";
import type { V } from "#/render/index.ts";

export const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
export type Side = (typeof SIDES)[number];

export const onSide = ([nx, nz]: Side, out: number, run: number): [x: number, z: number] => [
  nx * out + Math.abs(nz) * run,
  nz * out + Math.abs(nx) * run,
];

export const spread = (half: number, gap: number): number[] => {
  const n = Math.round((half * 2) / gap);
  return Array.from({ length: n }, (_, i) => -half + ((i + 0.5) * 2 * half) / n);
};

export function shaped(
  place: readonly number[],
  edge: readonly number[],
  index: number[],
): BufferGeometry {
  const g = new BufferGeometry();
  const wide = (edge.length * 3) / place.length;
  g.setAttribute("position", new BufferAttribute(new Float32Array(place), 3));
  g.setAttribute("edge", new BufferAttribute(new Float32Array(edge), wide));
  return g.setIndex(index);
}

export function woven(
  { half, step, lanes, cut }: { half: number; step: number; lanes: number; cut?: number },
  knot: (side: Side, along: number, lane: number) => { place: V; edge: readonly number[] },
): BufferGeometry {
  const n = Math.round((half * 2) / step);
  const [place, edge, index]: [number[], number[], number[]] = [[], [], []];
  for (const side of SIDES)
    for (let i = 0; i <= n; i++)
      for (let k = 0; k < lanes; k++) {
        const at = place.length / 3;
        const spot = knot(side, (i / n) * 2 - 1, k);
        place.push(...spot.place);
        edge.push(...spot.edge);
        if (i && k && k !== cut)
          index.push(at - 1, at, at - lanes, at - 1, at - lanes, at - lanes - 1);
      }
  return shaped(place, edge, index);
}

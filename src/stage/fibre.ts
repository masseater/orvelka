import type { BufferGeometry } from "three/webgpu";
import type { V2, V3 } from "#/vec.ts";

export const FIBRE = {
  across: 64,
  along: 128,
  tide: 1.5,
  lying: 0.4,
  plate: 0.5,
  upright: 0.6,
};

export interface Fibre {
  lie: "lying" | "plate" | "upright";
  off: V2;
  along: number;
  bared: number;
}
export type Weave = (mid: V3) => (at: V3, normal: V3) => Fibre;

const WELD = 200;

export function piecesOf(g: BufferGeometry, picked: (v: number) => boolean): Map<number, V3> {
  const at = g.getAttribute("position").array;
  const owner = g.getAttribute("aHost").array;
  const index = g.getIndex()!.array;
  const joints = new Map<string, number>();
  const up: number[] = [];
  const root = (j: number): number => {
    let i = j;
    while (up[i] !== i) i = up[i] = up[up[i]!]!;
    return i;
  };
  const joint = new Map<number, number>();
  const jointOf = (v: number): number => {
    let j = joint.get(v);
    if (j !== undefined) return j;
    const key = [owner[v]!, ...[0, 1, 2].map((k) => Math.round(at[v * 3 + k]! * WELD))].join();
    j = joints.get(key);
    if (j === undefined) {
      joints.set(key, (j = up.length));
      up.push(j);
    }
    joint.set(v, j);
    return j;
  };
  for (let i = 0; i < index.length; i += 3) {
    if (!picked(index[i]!)) continue;
    const [a, b, c] = [0, 1, 2].map((k) => root(jointOf(index[i + k]!))) as [
      number,
      number,
      number,
    ];
    up[b] = up[c] = a;
  }
  const boxes = new Map<number, { lo: number[]; hi: number[] }>();
  for (const [v, j] of joint) {
    const r = root(j);
    let box = boxes.get(r);
    if (!box) boxes.set(r, (box = { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }));
    for (let k = 0; k < 3; k++) {
      box.lo[k] = Math.min(box.lo[k]!, at[v * 3 + k]!);
      box.hi[k] = Math.max(box.hi[k]!, at[v * 3 + k]!);
    }
  }
  const mids = new Map(
    [...boxes].map(([r, { lo, hi }]) => [r, lo.map((x, k) => (x + hi[k]!) / 2) as unknown as V3]),
  );
  return new Map([...joint].map(([v, j]) => [v, mids.get(root(j))!]));
}

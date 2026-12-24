import type { Air, V } from "./air.ts";
import { ARC, type Arcs } from "./trails.ts";

export interface Curl {
  ahead: readonly [number, number, number];
  up: readonly [number, number, number];
  sink: number;
  shade?: (v: number) => number;
}

export interface Crest {
  x: number;
  z: number;
  way: readonly [number, number];
  out: number;
  low: number;
  tall: number;
  flop: number;
  lit: number;
  run: number;
  worn: number;
  alpha: number;
}

const LANES = 7;
const LANE = Array.from({ length: LANES }, (_, i) => {
  const v = i / (LANES - 1), u = 1 - v;
  return { v, at: [3 * u * u * v, 3 * u * v * v, v * v * v], slope: [3 * u * u, 6 * u * v, 3 * v * v] } as const;
});

export function billow({ weave }: Arcs, air: Air, crests: readonly Crest[], { ahead: [x1, x2, x3], up: [y1, y2, y3], sink, shade = () => 1 }: Curl, tint: V, seed: number): void {
  if (!weave.strip(crests.length, LANES)) return;
  const [sx, sy, sz] = air.dir;
  const { dim, sun } = air.tones(tint);
  const lanes = LANE.map(({ v, at: [b, c, d], slope: [p, q, r] }) => ({ v, d, r, k: shade(v), x: b * x1 + c * x2 + d * x3, y: b * y1 + c * y2 + d * y3, across: p * x1 + q * (x2 - x1) + r * (x3 - x2), rise: p * y1 + q * (y2 - y1) + r * (y3 - y2) }));
  for (const { x, z, way: [wx, wz], out, low, tall, flop, lit, run, worn, alpha } of crests) {
    const toSun = wx * sx + wz * sz;
    for (const n of lanes) {
      const o = out + tall * (n.x + n.d * flop);
      const across = n.across + n.r * flop, rise = n.rise - n.r * sink * flop;
      const k = air.facing((across * sy - rise * toSun) / (Math.sqrt(across * across + rise * rise) || 1), lit);
      weave.put(x + wx * o, low + tall * (n.y - n.d * sink * flop), z + wz * o, run, worn, n.v, seed, ARC.sand, (dim[0] + sun[0] * k) * n.k, (dim[1] + sun[1] * k) * n.k, (dim[2] + sun[2] * k) * n.k, alpha);
    }
  }
}

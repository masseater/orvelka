import type { Air, V } from "#/render/index.ts";
import { SPUME } from "./splash.ts";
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
  wet?: number;
}

const LANES = 7;
const LANE = Array.from({ length: LANES }, (_, i) => {
  const v = i / (LANES - 1),
    u = 1 - v;
  return {
    v,
    at: [3 * u * u * v, 3 * u * v * v, v * v * v],
    slope: [3 * u * u, 6 * u * v, 3 * v * v],
  } as const;
});

export function billow(
  { weave }: Arcs,
  air: Air,
  crests: readonly Crest[],
  { ahead: [x1, x2, x3], up: [y1, y2, y3], sink, shade = () => 1 }: Curl,
  tint: V,
  seed: number,
): void {
  let j = weave.strip(crests.length, LANES);
  if (j < 0) return;
  const [at, by, hue] = weave.rows;
  const [sx, sy, sz] = air.dir;
  const [dry, foam] = [air.tones(tint), air.tones(SPUME)];
  const lanes = LANE.map(({ v, at: [b, c, d], slope: [p, q, r] }) => ({
    v,
    d,
    r,
    k: shade(v),
    x: b * x1 + c * x2 + d * x3,
    y: b * y1 + c * y2 + d * y3,
    across: p * x1 + q * (x2 - x1) + r * (x3 - x2),
    rise: p * y1 + q * (y2 - y1) + r * (y3 - y2),
  }));
  for (let i = 0; i < crests.length; i++) {
    const m = crests[i]!;
    const wx = m.way[0],
      wz = m.way[1],
      tall = m.tall,
      flop = m.flop;
    const toSun = wx * sx + wz * sz;
    const wet = m.wet ?? 0;
    const kind = wet > 0.5 ? ARC.foam : ARC.sand;
    const [dim, sun] = (["dim", "sun"] as const).map((n) =>
      dry[n].map((c, q) => c + (foam[n][q]! - c) * wet),
    ) as [V, V];
    for (let k = 0; k < LANES; k++, j += 4) {
      const n = lanes[k]!;
      const o = m.out + tall * (n.x + n.d * flop);
      const across = n.across + n.r * flop,
        rise = n.rise - n.r * sink * flop;
      const lit = air.facing(
        (across * sy - rise * toSun) / (Math.sqrt(across * across + rise * rise) || 1),
        m.lit,
      );
      at[j] = m.x + wx * o;
      at[j + 1] = m.low + tall * (n.y - n.d * sink * flop);
      at[j + 2] = m.z + wz * o;
      at[j + 3] = m.run;
      by[j] = m.worn;
      by[j + 1] = n.v;
      by[j + 2] = seed;
      by[j + 3] = kind;
      hue[j] = (dim[0] + sun[0] * lit) * n.k;
      hue[j + 1] = (dim[1] + sun[1] * lit) * n.k;
      hue[j + 2] = (dim[2] + sun[2] * lit) * n.k;
      hue[j + 3] = m.alpha;
    }
  }
}

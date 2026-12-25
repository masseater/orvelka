import { billow, type Curl } from "#/effects/billow.ts";
import type { Kit } from "#/effects/kit.ts";
import { groundAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";

const CRESTS = 15;
const BOW = 0.42;
const CURL: Curl = {
  ahead: [0.2, 0.75, 1.3],
  up: [0.6, 1.2, 1.05],
  sink: 0.5,
  shade: (v) => 0.5 + 0.9 * Math.min(1, v * 1.4),
};

export interface Swell {
  at: { x: number; y: number; z: number };
  way: readonly [x: number, z: number];
  span: number;
  tall: number;
  left: number;
  seed: number;
}

export function swell(kit: Kit, stage: Stage, { at, way, span, tall, left, seed }: Swell): void {
  const lit = kit.lit(stage, at.x, groundAt(stage, at.x, at.z, at.y) + 3, at.z);
  const crests = Array.from({ length: CRESTS }, (_, i) => {
    const q = (i / (CRESTS - 1)) * 2 - 1;
    const back = q * q * span * BOW;
    const [x, z] = [
      at.x + way[1] * q * span - way[0] * back,
      at.z - way[0] * q * span - way[1] * back,
    ];
    const y = groundAt(stage, x, z, at.y);
    return {
      x,
      z,
      way,
      out: 0,
      low: y - 0.25,
      tall:
        tall *
        (1 - Math.abs(q) ** 2.4) *
        (1 + 0.16 * Math.sin(q * 7 + seed * 1.7) + 0.1 * Math.sin(q * 15 - seed)),
      flop: 0.5 + 0.5 * (1 - left),
      lit,
      run: q * span,
      worn: Math.min(1, left * 1.4),
      alpha: Math.min(1, left * 2.4),
      wet: kit.lapped([x, y, z]),
    };
  });
  billow(kit.arcs, kit.air, crests, CURL, kit.dust, (seed * 0.37) % 7);
}

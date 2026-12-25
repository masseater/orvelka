import {
  abs,
  clamp,
  dot,
  float,
  floor,
  length,
  max,
  min,
  smoothstep,
  texture,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import type { Mesh } from "three/webgpu";
import {
  billboard,
  either,
  elapse,
  f1,
  f2,
  f3,
  f4,
  grainTexture,
  type Air,
  type Batch,
  type F1,
  type F2,
  type F4,
} from "#/render/index.ts";
import { groundAt } from "#/sim/index.ts";
import type { Foot, Stage } from "#/tuning/index.ts";

const MOST = 72;
const LIFT = 0.16;
const DARK = [0.035, 0.03, 0.027] as const;
const ORDER: readonly Foot[] = ["sole", "claw", "pillar", "hem"];
export const SPREAD: Record<Foot, number> = { sole: 2.1, claw: 2.5, pillar: 2.35, hem: 3 };

interface Print {
  kind: number;
  x: number;
  y: number;
  z: number;
  sin: number;
  cos: number;
  ahead: number;
  aside: number;
  size: number;
  alpha: number;
  seed: number;
  age: number;
  life: number;
  delay: number;
}

const block = (p: F2, at: readonly [number, number], half: readonly [number, number], r: number) =>
  f1(length(max(abs(p.sub(vec2(...at))).sub(vec2(half[0] - r, half[1] - r)), 0)).sub(r));

const spike = (
  p: F2,
  from: readonly [number, number],
  to: readonly [number, number],
  [root, tip]: readonly [number, number],
): F1 => {
  const way = vec2(to[0] - from[0], to[1] - from[1]);
  const own = p.sub(vec2(...from));
  const long = (to[0] - from[0]) ** 2 + (to[1] - from[1]) ** 2;
  const k = clamp(dot(own, way).div(long), 0, 1);
  return f1(length(own.sub(way.mul(k))).sub(float(root).add(k.mul(tip - root))));
};

const any = (...parts: readonly F1[]): F1 => parts.reduce((a, b) => f1(min(a, b)));

const shapes = (p: F2): Record<Foot, F1> => {
  const r = length(p);
  return {
    sole: any(block(p, [0, 0.36], [0.44, 0.5], 0.2), block(p, [0, -0.62], [0.36, 0.27], 0.16)),
    claw: any(
      spike(p, [0, -0.1], [0, 0.94], [0.15, 0.03]),
      spike(p, [0.05, -0.1], [0.62, 0.66], [0.14, 0.03]),
      spike(p, [-0.05, -0.1], [-0.62, 0.66], [0.14, 0.03]),
      spike(p, [0, -0.44], [0, -0.92], [0.11, 0.03]),
    ),
    pillar: any(f1(r.sub(0.52)), f1(max(r.sub(0.94), float(0.68).sub(r)))),
    hem: any(
      block(p, [0, 0.44], [0.6, 0.34], 0.2),
      block(p, [0, -0.28], [0.6, 0.24], 0.14),
      spike(p, [0.82, 0.3], [0.9, -0.94], [0.06, 0.02]),
      spike(p, [-0.82, 0.3], [-0.9, -0.94], [0.06, 0.02]),
    ),
  };
};

export class Prints {
  readonly mesh: Mesh;
  private readonly batch: Batch;
  private readonly list: Print[] = [];

  constructor(air: Air) {
    const {
      batch,
      rows: [A, B, C],
      corner: q,
    } = billboard(MOST, 2);
    const ahead = f3(vec3(B.x, B.z, B.y));
    const aside = f3(vec3(B.y, B.w, B.x.negate()));
    const at = f3(A.xyz.add(aside.mul(q.x).add(ahead.mul(q.y)).mul(A.w)));
    const p = f2(q);
    const kind = f1(floor(C.x.add(0.5)));
    const each = shapes(p);
    const grain = f4(texture(grainTexture(), vec2(p.mul(0.21).add(vec2(C.z, C.z.mul(3.7))))));
    const edge = ORDER.map((k) => each[k]).reduceRight((rest, d, i) =>
      either(kind.equal(i), d, rest),
    );
    const worn = f1(edge.add(grain.w.sub(0.5).mul(0.2)));
    const mist = f1(varying(air.fade(at), "vPrintHaze"));
    const strength = f1(
      float(1)
        .sub(smoothstep(-0.05, 0.05, worn))
        .mul(C.y)
        .mul(float(1).sub(mist.mul(0.55))),
    );
    batch.material.positionNode = at;
    batch.material.outputNode = vec4(vec3(...DARK).mul(strength), strength) as unknown as F4;
    this.batch = batch;
    this.mesh = batch.mesh;
  }

  press(
    stage: Stage,
    foot: Foot,
    { x, y, z }: { x: number; y: number; z: number },
    yaw: number,
    hard: number,
  ): void {
    if (this.list.length >= MOST) this.list.shift();
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const slope = (dx: number, dz: number): number => {
      const rise = (k: number): number => groundAt(stage, x + dx * k, z + dz * k, y + 1);
      const tilt = (rise(1) - rise(-1)) / 2;
      return Math.abs(tilt) < 0.7 ? tilt : 0;
    };
    this.list.push({
      kind: ORDER.indexOf(foot),
      x,
      y: y + LIFT,
      z,
      sin,
      cos,
      ahead: slope(sin, cos),
      aside: slope(cos, -sin),
      size: SPREAD[foot],
      alpha: 0.42 + 0.3 * hard,
      seed: ((this.list.length * 7 + Math.abs(x) + Math.abs(z)) % 13) / 13,
      age: 0,
      life: 150 + 130 * hard,
      delay: 0,
    });
  }

  tick(): void {
    elapse(this.list, () => undefined);
  }

  draw(alpha: number): void {
    this.batch.begin();
    for (const s of this.list) {
      const left = 1 - Math.max(0, s.age - 1 + alpha) / s.life;
      this.batch.put(
        [s.x, s.y, s.z, s.size],
        [s.sin, s.cos, s.ahead, s.aside],
        [s.kind, s.alpha * Math.min(1, left * 2), s.seed, 0],
        [0, 0, 0, 0],
      );
    }
    this.batch.end();
  }

  clear(): void {
    this.list.length = 0;
  }
}

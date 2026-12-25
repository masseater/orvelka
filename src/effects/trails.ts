import {
  abs,
  cameraPosition,
  clamp,
  cross,
  float,
  length,
  mix,
  normalize,
  smoothstep,
  texture,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import type { Mesh } from "three/webgpu";
import {
  either,
  either3,
  f1,
  f3,
  f4,
  grainTexture,
  power,
  type Air,
  type F4,
  type Sides,
  type V,
} from "#/render/index.ts";
import type { Peek } from "./peek.ts";
import { Weave, bearing, type Spot } from "./weave.ts";

export interface Edge {
  a: V;
  b: V;
}

export class Trails {
  readonly mesh: Mesh;
  private readonly weave: Weave<3>;

  constructor(limit: number, air: Air, sides: Sides, order: number) {
    const w = new Weave(limit, 3, order);
    const [A, B, C] = [w.row(0), w.row(1), w.row(2)];
    const side = f3(normalize(cross(B.xyz.add(vec3(0.00001, 0, 0)), cameraPosition.sub(A.xyz))));
    const at = f3(A.xyz.add(side.mul(A.w.mul(B.w))));
    const m = w.material;
    m.positionNode = at;
    const tone = f4(varying(vec4(sides.read(f3(C.xyz)), C.w), "vTrail"));
    const across = f1(varying(B.w, "vTrailAcross"));
    const line = f1(smoothstep(1, 0.15, abs(across)));
    const wick = f1(smoothstep(0.42, 0.05, abs(across)).mul(tone.w).mul(0.55));
    const mist = f1(varying(air.fade(at), "vTrailHaze"));
    const k = f1(tone.w.mul(line).mul(float(1).sub(mist.mul(0.6))));
    m.outputNode = vec4(tone.xyz.mul(k).mul(wick.mul(1.6).add(1)), k.mul(0.94)) as unknown as F4;
    this.weave = w;
    this.mesh = w.mesh;
  }

  begin(): void {
    this.weave.begin();
  }

  add(
    pts: readonly Spot[],
    width: (t: number) => number,
    color: V,
    alpha: (t: number) => number,
  ): void {
    const j = this.weave.strip(pts.length, 2);
    if (j < 0) return;
    pts.forEach((p, i) => {
      const t = i / (pts.length - 1);
      this.weave.rung(j + i * 8, p, width(t), bearing(pts, i), color, alpha(t));
    });
  }

  end(): void {
    this.weave.end();
  }
}

const gap = (p: V, q: V): number => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);

export const spaced = (pts: readonly V[], step: number): V[] => {
  const out: V[] = [];
  for (const p of pts) if (!out.length || gap(out.at(-1)!, p) > step) out.push(p);
  return out;
};

const soften = (list: readonly V[], passes: number): V[] => {
  let now = [...list];
  for (let n = 0; n < passes; n++) {
    const old = now;
    now = old.map((p, i): V => {
      const q = old[i - 1];
      const r = old[i + 1];
      return q && r
        ? [
            p[0] * 0.5 + (q[0] + r[0]) * 0.25,
            p[1] * 0.5 + (q[1] + r[1]) * 0.25,
            p[2] * 0.5 + (q[2] + r[2]) * 0.25,
          ]
        : p;
    });
  }
  return now;
};

function eased(rows: readonly Edge[], fine: number): Edge[] {
  const blend = (p: V, q: V, r: V, s: V, t: number): V =>
    [0, 1, 2].map((k) => {
      const [w, x, y, z] = [p[k]!, q[k]!, r[k]!, s[k]!];
      return x + 0.5 * t * (y - w + t * (2 * w - 5 * x + 4 * y - z + t * (3 * (x - y) + z - w)));
    }) as V;
  const hilt = soften(
    rows.map((r) => r.a),
    10,
  );
  const raw = rows.map(({ a, b }): V => [b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const long = raw.map((d) => Math.hypot(...d));
  const blade = soften(
    raw.map((d, i): V => [d[0] / long[i]!, d[1] / long[i]!, d[2] / long[i]!]),
    10,
  );
  const near = <T>(list: readonly T[], i: number): T =>
    list[Math.min(list.length - 1, Math.max(0, i))]!;
  const out: Edge[] = [];
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < fine; j++) {
      const t = j / fine;
      const a = blend(near(hilt, i - 1), near(hilt, i), near(hilt, i + 1), near(hilt, i + 2), t);
      const d = blend(
        near(blade, i - 1),
        near(blade, i),
        near(blade, i + 1),
        near(blade, i + 2),
        t,
      );
      const k = (long[i]! + (long[i + 1]! - long[i]!) * t) / (Math.hypot(...d) || 1);
      out.push({ a, b: [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k] });
    }
  }
  if (rows.length) out.push(rows.at(-1)!);
  return out;
}

export const ARC = { slash: 0, wall: 1, surf: 2, sand: 3, foam: 4 } as const;

const PARTED = 0.82;
const NEAR = { gone: 12, whole: 32 };
const DEEP = vec3(0.02, 0.13, 0.17);
const SHALLOW = vec3(0.13, 0.46, 0.48);
const FOAM = vec3(0.92, 0.94, 0.9);

export class Arcs {
  readonly mesh: Mesh;
  readonly weave: Weave<3>;

  constructor(
    limit: number,
    air: Air,
    sides: Sides,
    peek: Peek,
    order: number,
    clock: { value: number },
  ) {
    const w = new Weave(limit, 3, order);
    const [A, B, C] = [w.row(0), w.row(1), w.row(2)];
    const m = w.material;
    m.positionNode = A.xyz as unknown as typeof m.positionNode;
    const place = f3(varying(A.xyz, "vArcAt"));
    const tone = f4(varying(vec4(sides.read(f3(C.xyz)), C.w), "vArc"));
    const [u, v, seed, kind] = [B.x, B.y, B.z, B.w];
    const mist = f1(varying(air.fade(f3(A.xyz)), "vArcHaze"));
    const sweep = f1(
      texture(grainTexture(), vec2(u.mul(0.16).add(seed), v.mul(0.62).add(seed.mul(3.3)))).x,
    );
    const fine = f1(
      texture(grainTexture(), vec2(u.mul(0.09).add(seed.mul(1.7)), v.mul(2.3).add(seed.mul(5.1))))
        .x,
    );
    const fade = f1(power(u, 1.2));
    const body = f1(
      smoothstep(0.08, 0.95, v).mul(
        smoothstep(
          0.32,
          0.66,
          sweep.mul(0.6).add(fine.mul(0.4)).add(v.mul(0.24)).add(u.mul(0.16)).sub(0.2),
        ),
      ),
    );
    const lip = f1(smoothstep(0.86, 0.975, v).mul(smoothstep(1.0, 0.982, v)));
    const slashC = f3(
      tone.xyz
        .mul(body.mul(1.5))
        .add(vec3(5.2, 4.4, 3.3).mul(lip))
        .mul(fade),
    );
    const slashA = f1(clamp(body.mul(0.88).add(lip), 0, 1).mul(fade));
    const rise = f1(
      texture(grainTexture(), vec2(u.mul(1.3).add(seed), v.mul(0.42).sub(clock as never))).x,
    );
    const rim = f1(
      smoothstep(0.16, 0.04, v)
        .add(smoothstep(0.84, 0.96, v))
        .add(smoothstep(0.09, 0, u))
        .add(smoothstep(0.91, 1, u))
        .min(1),
    );
    const wallK = f1(
      smoothstep(0.52, 0.7, rise)
        .mul(0.2)
        .add(rim.mul(0.62))
        .add(0.045)
        .mul(smoothstep(0, 0.05, v))
        .mul(smoothstep(1, 0.95, v)),
    );
    const churn = f1(
      texture(
        grainTexture(),
        vec2(u.mul(0.55).add(seed), v.mul(0.34).sub(f1(clock as never).mul(0.9))),
      ).x,
    );
    const lace = f1(
      texture(
        grainTexture(),
        vec2(u.mul(1.9).add(seed.mul(2.3)), v.mul(0.9).sub(f1(clock as never).mul(1.7))),
      ).x,
    );
    const vein = f1(
      smoothstep(0.1, 0, abs(lace.sub(0.5)))
        .mul(smoothstep(0.05, 0.5, v))
        .mul(0.62),
    );
    const froth = f1(
      smoothstep(0.42, 0.72, churn.mul(0.52).add(lace.mul(0.2)).add(v.mul(0.56)).sub(0.1)).max(
        vein,
      ),
    );
    const ends = f1(smoothstep(0, 0.26, u).mul(smoothstep(1, 0.74, u)));
    const reach = f1(
      v.add(churn.sub(0.5).mul(0.55)).add(lace.sub(0.5).mul(0.35)).add(float(1).sub(ends).mul(0.3)),
    );
    const torn = f1(
      smoothstep(1, 0.82, reach)
        .mul(smoothstep(0, 0.16, v))
        .mul(smoothstep(0, 0.6, ends.sub(lace.mul(0.18)))),
    );
    const day = f3(air.sky.mul(0.85).add(air.light.mul(v.mul(0.4).add(0.14))));
    const brink = f1(smoothstep(0.66, 0.8, reach).mul(smoothstep(0, 0.4, ends)));
    const water = f3(mix(f3(mix(DEEP, SHALLOW, power(v, 0.8))), FOAM, froth).mul(day));
    const surfC = f3(mix(water, tone.xyz, brink.mul(0.9)).mul(torn));
    const surfA = f1(torn.mul(mix(float(0.86), float(0.96), froth)));
    const foam = kind.greaterThan(3.5);
    const time = f1(clock as never);
    const bed = f1(
      texture(
        grainTexture(),
        vec2(
          A.w.mul(either(foam, float(0.1), float(0.016))).add(seed),
          either(foam, f1(v.mul(0.42).sub(time.mul(0.4))), f1(v.mul(0.3).add(seed.mul(1.3)))),
        ),
      ).x,
    );
    const clod = f1(
      texture(
        grainTexture(),
        vec2(
          A.w.mul(either(foam, float(0.31), float(0.055))).add(seed.mul(2.1)),
          either(foam, f1(v.mul(1.9).sub(time.mul(1.1))), f1(v.mul(0.62).sub(time.mul(0.32)))),
        ),
      ).x,
    );
    const thick = f1(bed.mul(0.55).add(clod.mul(0.45)).sub(0.5));
    const loose = f1(v.mul(0.86).add(float(1).sub(u).mul(0.34)).sub(thick.mul(1.7)));
    const sandA = f1(
      smoothstep(0.98, 0.42, loose)
        .mul(smoothstep(0, 0.2, v.add(thick.mul(0.16))))
        .mul(0.94),
    );
    const sandC = f3(
      tone.xyz
        .mul(thick.mul(1.5).add(1))
        .mul(mix(float(0.7), float(1.1), smoothstep(0.05, 0.75, v)))
        .mul(sandA),
    );
    const crest = f1(smoothstep(0.16, 0.62, v.add(thick.mul(1.3))));
    const spent = f1(v.mul(0.8).add(float(1).sub(u).mul(0.7)).sub(thick.mul(2.4)));
    const foamA = f1(
      smoothstep(0.82, 0.68, spent)
        .mul(smoothstep(0, 0.1, v))
        .mul(mix(float(0.3), float(0.96), crest)),
    );
    const foamC = f3(tone.xyz.mul(mix(float(0.66), float(1.14), crest)).mul(foamA));
    const wall = kind.greaterThan(0.5);
    const surf = kind.greaterThan(1.5);
    const sand = kind.greaterThan(2.5);
    const colour = either3(
      sand,
      either3(foam, foamC, sandC),
      either3(surf, surfC, either3(wall, f3(tone.xyz.mul(wallK)), slashC)),
    );
    const cover = either(
      sand,
      either(foam, foamA, sandA),
      either(surf, surfA, either(wall, f1(wallK.mul(0.42)), slashA)),
    );
    const near = f1(smoothstep(NEAR.gone, NEAR.whole, length(cameraPosition.sub(place))));
    const parted = f1(near.mul(float(1).sub(peek.before(place).mul(PARTED))));
    const k = f1(tone.w.mul(float(1).sub(mist.mul(0.6))).mul(either(surf, parted, float(1))));
    m.outputNode = vec4(colour.mul(k), cover.mul(k)) as unknown as F4;
    this.weave = w;
    this.mesh = w.mesh;
  }

  begin(): void {
    this.weave.begin();
  }

  add(
    coarse: readonly Edge[],
    color: V,
    kind: number,
    seed: number,
    alpha: (t: number) => number,
    fine = 1,
  ): void {
    const rows = fine > 1 ? eased(coarse, fine) : coarse;
    const run = [0];
    for (let i = 1; i < rows.length; i++) run.push(run[i - 1]! + gap(rows[i - 1]!.b, rows[i]!.b));
    const whole = run.at(-1)! || 1;
    this.sheet(
      rows.length,
      5,
      (i, v) => {
        const { a, b } = rows[i]!;
        return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v];
      },
      color,
      kind,
      seed,
      alpha,
      (i) => run[i]! / whole,
    );
  }

  sheet(
    rows: number,
    lanes: number,
    at: (row: number, v: number) => V,
    [r, g, b]: V,
    kind: number,
    seed: number,
    alpha: (t: number) => number,
    worn = (row: number): number => row / (rows - 1),
  ): void {
    let j = this.weave.strip(rows, lanes);
    if (j < 0) return;
    const [place, by, hue] = this.weave.rows;
    for (let i = 0; i < rows; i++) {
      const u = worn(i);
      const k = alpha(i / (rows - 1));
      for (let n = 0; n < lanes; n++, j += 4) {
        const v = n / (lanes - 1);
        const p = at(i, v);
        place[j] = p[0];
        place[j + 1] = p[1];
        place[j + 2] = p[2];
        place[j + 3] = 0;
        by[j] = u;
        by[j + 1] = v;
        by[j + 2] = seed;
        by[j + 3] = kind;
        hue[j] = r;
        hue[j + 1] = g;
        hue[j + 2] = b;
        hue[j + 3] = k;
      }
    }
  }

  end(): void {
    this.weave.end();
  }
}

import {
  asin,
  cameraPosition,
  clamp,
  cross,
  dot,
  float,
  floor,
  length,
  max,
  min,
  mix,
  normalize,
  positionGeometry,
  positionWorld,
  sign,
  sin,
  smoothstep,
  sqrt,
  texture,
  uniform,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import type { Mesh, Vector3 } from "three/webgpu";
import {
  Batch,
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
import { CREW, type Peek } from "./peek.ts";

export const SHAFT = { bolt: 0, blade: 1, pillar: 2, flame: 3, fire: 4 } as const;
const HALO = 1.7;
const MARGIN = 2.3;

export class Beams {
  readonly mesh: Mesh;
  readonly clock = uniform(0);
  private readonly batch: Batch;

  constructor(limit: number, air: Air, sides: Sides, peek: Peek, order: number) {
    const position: number[] = [];
    const index: number[] = [];
    for (let row = 0; row < 4; row++) {
      position.push(-1, row, 0, 1, row, 0);
      if (row) index.push(row * 2 - 2, row * 2 - 1, row * 2 + 1, row * 2 - 2, row * 2 + 1, row * 2);
    }
    const b = new Batch(limit, 3, position, index, order);
    const [A, B, C] = [b.row(0), b.row(1), b.row(2)];
    const kind = f1(floor(C.w));
    const seed = f1(C.w.sub(kind));
    const span = f3(B.xyz.sub(A.xyz));
    const long = f1(max(length(span), 0.001));
    const dir = f3(span.div(long));
    const row = positionGeometry.y;
    const P = f3(either3(row.lessThan(1.5), A.xyz, B.xyz));
    const to = f3(cameraPosition.sub(P));
    const away = f1(max(length(to), 0.01));
    const view = f3(to.div(away));
    const side = f3(normalize(cross(dir, view).add(vec3(0.00001, 0.00002, 0))));
    const cap = f3(normalize(dir.sub(view.mul(dot(dir, view))).add(vec3(0, 0.00001, 0))));
    const margin = f1(min(A.w.mul(HALO), MARGIN));
    const wide = f1(A.w.add(margin));
    const lean = clamp(wide.div(away), 0, 0.82);
    const grown = f1(wide.div(sqrt(float(1).sub(lean.mul(lean)))));
    const out = either(row.lessThan(0.5), -1, either(row.greaterThan(2.5), 1, 0));
    const at = f3(P.add(side.mul(positionGeometry.x.mul(grown))).add(cap.mul(out.mul(grown))));
    const m = b.material;
    m.positionNode = at;
    const ray = f3(normalize(positionWorld.sub(cameraPosition)));
    const w = f3(cameraPosition.sub(A.xyz));
    const bd = f1(dot(ray, dir));
    const den = f1(max(float(1).sub(bd.mul(bd)), 0.0004));
    const run = f1(
      clamp(
        f1(dot(dir, w))
          .sub(bd.mul(dot(ray, w)))
          .div(den),
        0,
        long,
      ),
    );
    const near = f3(A.xyz.add(dir.mul(run)));
    const gap = f3(near.sub(cameraPosition));
    const off = f3(gap.sub(ray.mul(dot(gap, ray))));
    const u = f1(run.div(long));
    const flank = f1(sign(dot(off, side)));
    const raw = f1(length(off).div(A.w));
    const across = f1(raw.mul(flank));
    const flow = f4(
      texture(
        grainTexture(),
        vec2(
          run.div(A.w.mul(22).add(26)).sub(this.clock.mul(2.6)).add(seed.mul(7.3)),
          across.mul(0.11).add(seed.mul(3.1)),
        ),
      ),
    );
    const isBolt = kind.equal(SHAFT.bolt);
    const isBlade = kind.equal(SHAFT.blade);
    const isPillar = kind.equal(SHAFT.pillar);
    const isFlame = kind.greaterThanEqual(SHAFT.flame);
    const isFire = kind.equal(SHAFT.fire);
    const round = f1(asin(clamp(across, -0.98, 0.98)));
    const bulk = f1(either(isPillar, smoothstep(2.4, 7, A.w), 0));
    const lick = f4(
      texture(
        grainTexture(),
        vec2(
          run
            .div(A.w.mul(mix(float(7), float(5), bulk)).add(bulk.mul(14)))
            .sub(this.clock.mul(mix(float(3.1), float(4.4), bulk)))
            .add(seed.mul(5.7)),
          mix(across.mul(0.16), round.mul(0.3).add(run.div(A.w.mul(34).add(40))), bulk).add(
            seed.mul(2.3),
          ),
        ),
      ),
    );
    const vein = f1(smoothstep(0.4, 0.74, lick.w).mul(bulk));
    const coil = f1(
      smoothstep(
        0.55,
        1,
        sin(run.div(A.w.mul(1.1)).sub(this.clock.mul(40)).add(round.mul(2.2)).add(flow.x.mul(5))),
      ).mul(bulk),
    );
    const beat = f1(
      sin(run.div(A.w.mul(2.2)).sub(this.clock.mul(64)))
        .mul(0.06)
        .add(1),
    );
    const flameR = f1(
      mix(float(0.86), float(1.16), smoothstep(0, 0.16, u))
        .mul(power(clamp(float(1.02).sub(u), 0, 1), 0.55))
        .mul(mix(either(isFire, 0.35, 0.78), either(isFire, 1.5, 1.2), lick.x)),
    );
    const girth = either(
      isBolt,
      mix(float(0.12), float(1), smoothstep(0, 0.8, u)),
      either(
        isBlade,
        mix(float(1), float(0.45), smoothstep(0.75, 1, u)),
        either(
          isPillar,
          beat
            .mul(mix(float(0.8), float(1.22), flow.x))
            .mul(mix(float(1), smoothstep(0, 1.5, run.div(A.w)).mul(0.62).add(0.38), bulk)),
          flameR,
        ),
      ),
    );
    const s = f1(raw.div(max(girth, 0.02)));
    const wear = either(
      isBlade,
      float(0),
      either(isPillar, flow.w.sub(0.5).mul(0.5), lick.w.sub(0.5).mul(0.42)),
    );
    const body = f1(
      smoothstep(
        mix(float(1.06), float(1.02), bulk),
        mix(float(0.6), float(0.88), bulk),
        s.add(wear.mul(mix(float(1), float(0.5), bulk))),
      ),
    );
    const core = f1(
      smoothstep(
        either(isFlame, 0.72, mix(float(0.52), float(0.3), bulk)),
        either(isFlame, 0.16, mix(float(0.1), float(0.02), bulk)),
        s.add(wear.mul(0.55)).sub(vein.mul(0.16)),
      ),
    );
    const shade = f1(
      mix(
        float(1),
        mix(float(0.5), float(1.45), vein)
          .add(coil.mul(0.6))
          .mul(float(1.15).sub(smoothstep(0.45, 1, s).mul(0.5))),
        bulk,
      ),
    );
    const veil = f1(
      clamp(
        float(1).sub(mix(raw, s, bulk).sub(0.55).mul(A.w).div(A.w.mul(0.45).add(margin))),
        0,
        1,
      ),
    );
    const along = f1(bd.mul(bd));
    const halo = f1(power(veil, 2.1).mul(float(1).sub(along.mul(along).mul(0.62))));
    const life = either(
      isBolt,
      smoothstep(0, 0.55, u),
      either(
        isBlade,
        float(1),
        either(isPillar, float(1), power(clamp(float(1).sub(u), 0, 1), 1.15)),
      ),
    );
    const tone = f3(varying(sides.read(f3(C.xyz)), "vShaft"));
    const mist = f1(varying(air.fade(at), "vShaftHaze"));
    const peak = f1(max(tone.x, max(tone.y, tone.z)).max(0.001));
    const pure = f3(tone.div(peak));
    const tail = f3(either3(isFire, vec3(0.9, 0.08, 0.01), pure.mul(tone).mul(0.9)));
    const cool = f3(mix(tone, tail, either(isFlame, smoothstep(0.25, 0.95, u), 0)));
    const shock = either(
      isFire,
      1,
      either(
        isFlame,
        sin(run.div(A.w.mul(0.72)))
          .mul(0.5)
          .add(0.5)
          .mul(smoothstep(0.62, 0.05, u))
          .mul(0.55)
          .add(0.62),
        1,
      ),
    );
    const spark = f1(
      vein
        .mul(coil.mul(0.6).add(0.25))
        .mul(smoothstep(0.9, 0.35, s))
        .mul(0.5),
    );
    const hot = f1(
      core
        .mul(shock)
        .mul(either(isFlame, smoothstep(0.8, 0.05, u), 1))
        .add(spark),
    );
    const white = either3(
      isFire,
      vec3(1.75, 1.25, 0.16),
      either3(
        isFlame,
        f3(vec3(power(pure.x, 0.33), power(pure.y, 0.33), power(pure.z, 0.33)).mul(4.4).add(1.8)),
        vec3(4.6, 4.3, 3.9),
      ),
    );
    const lit = f3(
      cool
        .mul(
          body.mul(either(isFlame, 1.9, shade.mul(1.05))).add(halo.mul(either(isFlame, 0.95, 0.5))),
        )
        .add(white.mul(hot)),
    );
    const hold = f1(
      clamp(body.mul(0.96).add(halo.mul(either(isFlame, 1.3, 1.5))), 0, 1).mul(
        either(isFlame, 0.86, 1),
      ),
    );
    const kept = f1(
      varying(either(kind.equal(SHAFT.flame), peek.kept(f1(seed.mul(CREW))), 1), "vShaftKept"),
    );
    const force = f1(
      life
        .mul(B.w)
        .mul(float(1).sub(mist.mul(0.45)))
        .mul(kept),
    );
    m.outputNode = vec4(lit.mul(force), hold.mul(min(force, 1))) as unknown as F4;
    this.batch = b;
    this.mesh = b.mesh;
  }

  begin(time: number): void {
    this.clock.value = time;
    this.batch.begin();
  }

  put(a: V, b: V, radius: number, color: V, kind: number, force = 1, seed = 0.37): void {
    this.batch.put(
      [a[0], a[1], a[2], radius],
      [b[0], b[1], b[2], force],
      [color[0], color[1], color[2], kind + (Math.abs(seed) % 1) * 0.98 + 0.01],
    );
  }

  jet(at: Vector3, dir: Vector3, r: number, long: number, color: V, seed: number, slot = -1): void {
    if (long < 0.05) return;
    this.put(
      [at.x, at.y, at.z],
      [at.x + dir.x * long, at.y + dir.y * long, at.z + dir.z * long],
      r,
      color,
      SHAFT.flame,
      1,
      (Math.min(slot + 1, CREW - 1) + 0.3 + 0.4 * (Math.abs(seed * 0.37) % 1)) / CREW,
    );
  }

  end(): void {
    this.batch.end();
  }
}

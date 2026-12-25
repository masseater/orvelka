import {
  abs,
  atan,
  cameraFar,
  cameraNear,
  cameraPosition,
  cameraWorldMatrix,
  clamp,
  cross,
  dot,
  exp,
  float,
  floor,
  fract,
  fwidth,
  max,
  min,
  mix,
  normalize,
  positionGeometry,
  positionWorld,
  sin,
  smoothstep,
  sqrt,
  step,
  tanh,
  texture,
  varying,
  vec2,
  vec3,
  vec4,
  viewportLinearDepth,
} from "three/tsl";
import { BackSide, type Mesh } from "three/webgpu";
import { TAU } from "#/math.ts";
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
  type F1,
  type F4,
  type Sides,
  type V,
} from "#/render/index.ts";

export const WEAVE = { straight: 0, laid: 1, ringed: 2 } as const;

const WALLS = 10;
const SWELL = 1.6;
const NEAR = 24;
const DAWN = 2.4;
const SWEPT = 520;
const STRANDS = 3;
const LAY = 2.4;
const REEL = 6;
const STEP = 1.7;
const PULSE = 8;
const FULL = 9;
const WHITE = vec3(5, 4.7, 4.2);

interface Skin {
  flow: F4;
  round: F1;
  x: F1;
}

function prism(): { position: number[]; index: number[] } {
  const position: number[] = [];
  const index: number[] = [];
  for (const end of [0, 1])
    for (let i = 0; i < WALLS; i++)
      position.push(Math.cos((i / WALLS) * TAU), Math.sin((i / WALLS) * TAU), end);
  for (let i = 0; i < WALLS; i++) {
    const j = (i + 1) % WALLS;
    index.push(i, j, i + WALLS, j, j + WALLS, i + WALLS);
    if (i) index.push(0, j, i, WALLS, i + WALLS, j + WALLS);
  }
  return { position, index };
}

export class Columns {
  readonly mesh: Mesh;
  private readonly batch: Batch;

  constructor(limit: number, air: Air, sides: Sides, clock: F1, order: number) {
    const { position, index } = prism();
    const b = new Batch(limit, 3, position, index, order);
    this.batch = b;
    this.mesh = b.mesh;
    const [A, B, C] = [b.row(0), b.row(1), b.row(2)];
    const span = f3(B.xyz.sub(A.xyz));
    const long = f1(max(sqrt(dot(span, span)), 0.001));
    const dir = f3(span.div(long));
    const pole = either3(abs(dir.y).greaterThan(0.9), vec3(1, 0, 0), vec3(0, 1, 0));
    const right = f3(normalize(cross(pole, dir)));
    const rise = f3(cross(dir, right));
    const wide = f1(A.w.mul(SWELL / Math.cos(Math.PI / WALLS)));
    const corner = positionGeometry;
    const at = f3(
      A.xyz
        .add(dir.mul(corner.z.mul(long.add(wide)).sub(wide.mul(0.5))))
        .add(right.mul(corner.x.mul(wide)))
        .add(rise.mul(corner.y.mul(wide))),
    );
    const m = b.material;
    m.positionNode = at;
    m.side = BackSide;
    m.depthTest = false;

    const ray = f3(normalize(positionWorld.sub(cameraPosition)));
    const world = cameraWorldMatrix as unknown as { element(i: number): F4 };
    const ahead = f1(max(dot(ray, f3(world.element(2).xyz)).negate(), 0.05));
    const wall = f1(
      f1(viewportLinearDepth)
        .mul(f1(cameraFar).sub(f1(cameraNear)))
        .add(f1(cameraNear))
        .div(ahead),
    );
    const from = f3(cameraPosition.sub(A.xyz));
    const lean = f1(dot(ray, dir));
    const base = f1(dot(from, dir));
    const ways = f3(ray.sub(dir.mul(lean)));
    const flat = f3(from.sub(dir.mul(base)));
    const a = f1(max(dot(ways, ways), 0.0001));
    const slope = f1(sqrt(a));
    const middle = f1(dot(flat, ways).negate().div(a));
    const near2 = f1(max(dot(flat, flat).sub(middle.mul(middle).mul(a)), 0));
    const turn = either(abs(lean).lessThan(0.001), 0.001, lean);
    const [p, q] = [f1(base.negate().div(turn)), f1(long.sub(base).div(turn))];
    const start = f1(max(min(p, q), NEAR));
    const stop = f1(min(max(p, q), wall));
    const open = f1(step(start, stop));
    const along = (t: F1): F1 => f1(base.add(lean.mul(t)));
    const least = f1(clamp(middle, start, max(start, stop)));
    const r = f1(A.w);
    const reach = (k: F1): F1 => f1(sqrt(max(k.mul(k).sub(near2), 0).div(a)));
    const kind = f1(floor(C.w));
    const seed = f1(C.w.sub(kind));
    const isLaid = kind.equal(WEAVE.laid);
    const isRinged = kind.equal(WEAVE.ringed);
    const e1 = f3(normalize(flat.add(vec3(0.0001, 0.0002, 0))));
    const e2 = f3(cross(dir, e1));
    const skin = (k: number, pace: number, shift: number): Skin => {
      const half = reach(f1(r.mul(k)));
      const [into, out] = [f1(middle.sub(half)), f1(min(middle.add(half), stop))];
      const t = f1(mix(into, out, smoothstep(r.negate(), r, start.sub(into))));
      const spot = f3(flat.add(ways.mul(t)));
      const round = f1(atan(dot(spot, e2), dot(spot, e1)));
      const x = along(t);
      const flow = f4(
        texture(
          grainTexture(),
          vec2(
            round.div(TAU).add(seed.mul(7.3)).add(shift),
            x.div(SWEPT).sub(clock.mul(pace)).add(seed.mul(3.1)),
          ),
        ),
      );
      return { flow, round, x };
    };
    const outer = skin(1, 0.9, 0);
    const inner = skin(0.56, 1.6, 0.37);
    const strands = (s: F4): F1 =>
      f1(smoothstep(0.52, 0.74, s.y).max(smoothstep(0.25, 0.8, s.z).mul(0.7)));
    const fibre = strands(outer.flow);
    const vein = strands(inner.flow);
    const calm = (phase: F1): F1 => f1(smoothstep(0.62, 0.2, fwidth(phase)));

    const lay = f1(
      outer.round
        .mul(STRANDS / TAU)
        .add(outer.x.div(r.mul(LAY)))
        .sub(clock.mul(REEL)),
    );
    const twist = f1(
      mix(float(0.62), abs(sin(lay.mul(Math.PI))), calm(f1(outer.x.div(r.mul(LAY))))),
    );
    const wave = f1(outer.x.add(near2.div(r)).div(r.mul(STEP)).sub(clock.mul(PULSE)));
    const front = f1(fract(wave));
    const still = calm(wave);
    const ripple = f1(mix(float(0.32), power(front, 2.2), still));
    const lip = f1(
      smoothstep(0.8, 0.93, front)
        .mul(smoothstep(1, 0.97, front))
        .mul(still),
    );

    const girth = f1(r.mul(either(isLaid, twist.mul(0.2).add(0.84), 1)));
    const enter = f1(max(middle.sub(reach(girth)), start));
    const leave = f1(min(middle.add(reach(girth)), stop));
    const chord = f1(max(leave.sub(enter), 0).mul(slope).div(girth.mul(2)));
    const amid = f1(enter.add(leave).mul(0.5));
    const dawn = f1(smoothstep(0, r.mul(DAWN), along(amid)));
    const thick = f1(
      float(1)
        .sub(exp(min(chord, 1.4).mul(-2.6)))
        .mul(dawn),
    );
    const flare = f1(mix(float(0.5), float(1), smoothstep(0, r.mul(1.4), along(least))));
    const lobe = (wideness: number | F1): F1 => {
      const s = f1(r.mul(flare).mul(wideness as F1));
      const k = f1(slope.mul(1.2).div(s));
      const upTo = (t: F1): F1 => f1(tanh(clamp(t.sub(middle).mul(k), -FULL, FULL)));
      const share = f1(max(upTo(stop).sub(upTo(start)), 0).mul(0.5));
      return f1(exp(near2.div(s.mul(s)).negate()).mul(share));
    };
    const throb = either(
      isLaid,
      twist.mul(0.62).add(0.58),
      either(isRinged, ripple.mul(0.62).add(0.68), vein.mul(0.6).add(0.76)),
    );
    const wick = f1(mix(float(0.5), float(0.24), smoothstep(2, 7, r)));
    const core = f1(smoothstep(0.3, 0.75, lobe(wick).mul(throb)));
    const body = lobe(0.5);
    const halo = lobe(1);
    const rim = f1(
      smoothstep(0.86, 0.96, sqrt(near2).div(r))
        .mul(smoothstep(0, 0.12, chord))
        .mul(smoothstep(0.3, 0.75, slope))
        .mul(dawn),
    );

    const strand = f1(smoothstep(0.16, 0.62, twist));
    const solid = f1(smoothstep(0, 0.34, chord).mul(dawn));
    const paint = either(
      isLaid,
      solid.mul(strand.mul(0.95).add(0.27)).add(halo.mul(0.12)),
      either(
        isRinged,
        thick
          .mul(ripple.mul(1.5).add(0.3))
          .add(body.mul(ripple.mul(0.7).add(0.35)))
          .add(halo.mul(0.14))
          .add(rim.mul(0.4)),
        thick
          .mul(fibre.mul(0.95).add(0.5))
          .add(body.mul(0.85))
          .add(halo.mul(0.14))
          .add(rim.mul(0.55)),
      ),
    );
    const shine = either(
      isLaid,
      core.add(smoothstep(0.86, 1, twist).mul(solid).mul(0.2)),
      either(isRinged, core.add(lip.mul(thick).mul(0.5)), core.add(vein.mul(body).mul(0.22))),
    );
    const cover = either(
      isLaid,
      solid.mul(strand.mul(0.18).add(0.74)).add(halo.mul(0.1)),
      thick
        .mul(either(isRinged, ripple.mul(0.3).add(0.6), fibre.mul(0.12).add(0.7)))
        .add(body.mul(0.4))
        .add(core)
        .add(halo.mul(0.1))
        .add(rim.mul(0.3)),
    );
    const tone = f3(varying(sides.read(f3(C.xyz)), "vColumn"));
    const mist = f1(varying(air.fade(at), "vColumnHaze"));
    const lit = f3(tone.mul(paint).add(WHITE.mul(shine)));
    const hold = f1(clamp(cover, 0, 0.98));
    const force = f1(
      B.w
        .mul(open)
        .mul(smoothstep(NEAR, NEAR * 2.2, amid))
        .mul(float(1).sub(mist.mul(0.45))),
    );
    m.outputNode = vec4(lit.mul(force), hold.mul(min(force, 1))) as unknown as F4;
  }

  begin(): void {
    this.batch.begin();
  }

  put(a: V, b: V, radius: number, color: V, force: number, weave: number, seed: number): void {
    const stamp = weave + (Math.abs(seed) % 1) * 0.98 + 0.01;
    this.batch.put([...a, radius], [...b, force], [...color, stamp]);
  }

  end(): void {
    this.batch.end();
  }
}

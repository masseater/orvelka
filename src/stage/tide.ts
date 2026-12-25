import {
  abs,
  attribute,
  cameraPosition,
  clamp,
  cross,
  dFdx,
  dFdy,
  dot,
  float,
  fract,
  fwidth,
  length,
  max,
  min,
  mix,
  normalize,
  positionGeometry,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uniformArray,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { Mesh, Vector4, type BufferGeometry } from "three/webgpu";
import {
  either,
  f1,
  f2,
  f3,
  grainTexture,
  lin,
  luma,
  power,
  shining,
  type Air,
  type F1,
  type F2,
  type F3,
  type F4,
} from "#/render/index.ts";
import { surfaceAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { onSide, woven } from "./border.ts";

export const REACH = 88;
export const RINGS = 8;
const CREW = 4;
const CLOSE = 8;
const CREST = 18;
const SPREAD = 112;
const STEP = 4;
const FACE = 14;
const APRON = 5.5;
const CROWN = 3.6;
const HUSHED = 0.14;
const TOP = 0.93;
const STEEP = { from: 0.08, to: 0.4 };
const CALM = 80;
const AHEAD = [0, -0.42, 0.02, 0.14] as const;
const UP = [0, 0.28, 1.28, 0.9] as const;
const ARC = 1.25;
export const LIP = { ahead: 0.06, up: 0.985 };
export const GOLD = lin(0xe6a52a);
export const FOAM = lin(0xf8f7f2);
const FROTH = lin(0xd3e1e8);
const DEEP = lin(0x123b57);
const GLASS = lin(0x6fb0c6);
const GIVE = { wide: 15, deep: 3.4 };

type Curve = typeof AHEAD | typeof UP;
const curve = ([, b, c, d]: Curve, v: F1): F1 => {
  const u = f1(float(1).sub(v));
  return f1(
    u
      .mul(u)
      .mul(v)
      .mul(3 * b)
      .add(
        u
          .mul(v)
          .mul(v)
          .mul(3 * c),
      )
      .add(v.mul(v).mul(v).mul(d)),
  );
};

export const along = (side: F2): F2 => f2(vec2(abs(side.y), abs(side.x)));

export class Tide {
  readonly clock = uniform(0);
  readonly crew = Array.from({ length: CREW }, () => new Vector4());
  readonly rings = Array.from({ length: RINGS }, () => new Vector4());
  readonly force = Array.from({ length: RINGS }, () => new Vector4());
  private readonly half: number;
  private readonly spots = uniformArray(this.crew, "vec4");
  private readonly hits = uniformArray(this.rings, "vec4");
  private readonly blows = uniformArray(this.force, "vec4");

  constructor(half: number) {
    this.half = half;
  }

  line(run: F1, side: F2, out: F1 = f1(float(0))): F2 {
    return f2(side.mul(out.add(this.half)).add(along(side).mul(run)));
  }

  give(run: F1, side: F2): F1 {
    let most = f1(float(0));
    for (let i = 0; i < RINGS; i++) {
      const r = this.hits.element(i) as unknown as F4;
      const k = this.blows.element(i) as unknown as F4;
      const here = smoothstep(GIVE.wide, 0, abs(run.sub(dot(r.xz, along(side)))));
      const own = smoothstep(this.half - 1, this.half, dot(r.xz, side));
      most = f1(max(most, here.mul(own).mul(k.x)));
    }
    return f1(most.mul(GIVE.deep));
  }

  room(run: F1, side: F2): F1 {
    return f1(smoothstep(12, 46, length(cameraPosition.xz.sub(this.line(run, side)))));
  }

  private lowered(s: F4, low: F1, side: F2): F1 {
    const crest = s.y.sub(low).add(CREST).mul(TOP).add(low);
    const over = abs(cameraPosition.y).sub(crest);
    const away = length(cameraPosition.xz.sub(this.line(f1(dot(s.xz, along(side))), side)));
    return f1(
      mix(float(1), float(HUSHED), smoothstep(STEEP.from, STEEP.to, over.div(max(away, 1)))),
    );
  }

  high(run: F1, low: F1, side: F2): F1 {
    let high = f1(float(0));
    for (let i = 0; i < CREW; i++) {
      const s = this.spots.element(i) as unknown as F4;
      const gap = float(this.half).sub(dot(s.xz, side));
      const tall = s.y.sub(low).add(CREST);
      const off = run.sub(dot(s.xz, along(side))).div(tall.mul(0.35).add(SPREAD));
      const bell = clamp(float(1).sub(off.mul(off)), 0, 1);
      const near = smoothstep(REACH, CLOSE, gap)
        .mul(s.w)
        .mul(this.lowered(s, low, side));
      high = f1(max(high, near.mul(bell.mul(bell)).mul(tall)));
    }
    const t = this.clock;
    const chop = sin(run.mul(0.071).add(t.mul(0.5)))
      .mul(0.15)
      .add(sin(run.mul(0.163).sub(t.mul(0.9))).mul(0.09))
      .add(sin(run.mul(0.37).add(t.mul(1.7))).mul(0.035))
      .sub(0.04);
    const inside = smoothstep(-4, 10, float(this.half).sub(dot(cameraPosition.xz, side)));
    return f1(
      high
        .add(min(high, CALM).mul(chop))
        .mul(mix(float(HUSHED), float(1), inside))
        .mul(this.room(run, side)),
    );
  }

  ripple(at: F3): F1 {
    let sum = f1(float(0));
    for (let i = 0; i < RINGS; i++) {
      const r = this.hits.element(i) as unknown as F4;
      const k = this.blows.element(i) as unknown as F4;
      sum = f1(sum.add(smoothstep(k.y, 0, abs(length(at.sub(r.xyz)).sub(r.w))).mul(k.x)));
    }
    return sum;
  }
}

const LANES = [
  [0, APRON, 0],
  [0, APRON / 2, 0],
  ...Array.from({ length: FACE }, (_, k) => [k / (FACE - 1), 0, 0] as const),
  [0.9, 0, 0],
  [0.9, 0, 0.5],
  [0.9, 0, 1],
] as const;

const sheet = (stage: Stage): BufferGeometry =>
  woven(
    { half: stage.half, step: STEP, lanes: LANES.length, cut: FACE + 2 },
    (side, along, lane) => {
      const run = along * stage.half;
      const [v, out, crown] = LANES[lane]!;
      const low = surfaceAt(stage, ...onSide(side, stage.half, run));
      return { place: [run, v, out - crown], edge: [...side, low, 0] };
    },
  );

export const sunlit = (air: Air, c: F3): F3 =>
  f3(c.mul(f3(air.light).mul(0.72).add(f3(air.sky).mul(0.85))));

const evenly = (air: Air, c: F3): F3 =>
  f3(
    c.mul(
      luma(f3(air.light))
        .mul(0.72)
        .add(luma(f3(air.sky)).mul(0.85)),
    ),
  );

export function water(stage: Stage, tide: Tide, air: Air): Mesh {
  const m = shining();
  const edge = attribute("edge", "vec4") as unknown as F4;
  const [run, v, side] = [f1(positionGeometry.x), f1(positionGeometry.y), f2(edge.xy)];
  const tall = tide.high(run, f1(edge.z), side);
  const foot = tide.line(run, side, tide.give(run, side));
  const beach = f1(max(positionGeometry.z, 0));
  const crown = f1(max(positionGeometry.z.negate(), 0));
  const grown = smoothstep(1, 9, tall);
  const ahead = curve(AHEAD, v).mul(tall).add(beach.mul(grown)).add(crown.mul(0.9));
  m.positionNode = vec3(
    foot.x.sub(side.x.mul(ahead)),
    edge.z
      .add(curve(UP, v).mul(tall))
      .add(crown.mul(CROWN).mul(grown))
      .add(beach.mul(0.02).add(0.1)),
    foot.y.sub(side.y.mul(ahead)),
  );
  const [sand, spit] = [f1(varying(beach)), f1(varying(crown))];
  const [r, k, high] = [f1(varying(run)), f1(varying(v)), f1(varying(tall))];
  const t = f1(tide.clock);
  const at = f3(positionWorld);
  const eye = f3(cameraPosition.sub(at));
  const far = f1(length(eye));
  const face = f3(normalize(cross(dFdx(at), dFdy(at))));
  const rim = power(float(1).sub(abs(dot(face, eye.div(far)))), 3);
  const down = f1(k.oneMinus().mul(high).mul(ARC));
  const rise = f1(k.mul(high).mul(ARC));
  const grain = (x: unknown, y: unknown): F1 =>
    f1(texture(grainTexture(), vec2(x as F1, y as F1)).x);
  const crisp = (d: F1): F1 => {
    const w = max(fwidth(d), 0.02);
    return f1(smoothstep(w.negate(), w, d));
  };
  const fringe = grain(r.div(34).add(t.mul(0.035)), t.mul(0.06));
  const fingers = grain(r.div(8.5).add(t.mul(0.07)), t.mul(0.13).add(0.37));
  const thick = clamp(high.div(16), 0.2, 1);
  const lip = crisp(
    f1(fringe.mul(2.6).add(fingers.mul(fingers).mul(6)).add(0.7).mul(thick).sub(down)),
  );
  const wash = crisp(
    f1(
      grain(r.div(23).add(t.mul(0.03)), t.mul(0.05))
        .mul(5)
        .sub(0.6)
        .mul(thick)
        .sub(rise),
    ),
  );
  const wobble = grain(r.div(52), at.y.div(52).sub(t.mul(0.05)));
  const uneven = grain(r.div(170), float(0.6)).mul(26);
  const bend = f1(at.y.mul(0.35).add(k.mul(k).mul(k).mul(12)).add(wobble.mul(6)).add(uneven));
  const lines = (every: number, wide: F1, pace: number): F1 =>
    crisp(
      f1(
        wide
          .mul(0.5)
          .sub(abs(fract(r.add(bend).div(every).sub(t.mul(pace))).sub(0.5)))
          .mul(every),
      ),
    );
  const broad = lines(7.5, f1(mix(float(0.34), float(0.07), k).add(wobble.sub(0.5).mul(0.3))), 0.3);
  const fine = lines(2.5, f1(mix(float(0.22), float(0.1), k)), 0.9);
  const ring = tide.ripple(at);
  const beached = crisp(
    f1(
      grain(r.div(19).add(t.mul(0.04)), sand.div(19).add(t.mul(0.05)))
        .mul(1.5)
        .sub(sand.div(APRON))
        .sub(0.2),
    ),
  );
  const tossed = crisp(
    f1(
      grain(r.div(10).add(t.mul(0.09)), spit.div(6).sub(t.mul(0.3)))
        .mul(1.7)
        .sub(spit)
        .sub(0.5),
    ),
  );
  const flat = f1(either(sand.greaterThan(0.001), beached, tossed));
  const loose = sand.greaterThan(0.001).or(spit.greaterThan(0.001));
  const foam = f1(either(loose, flat, clamp(lip.add(wash).add(ring), 0, 1)));
  const shade = f1(smoothstep(9, 2, down).mul(lip.oneMinus()));
  const body = f3(
    mix(
      f3(vec3(...DEEP)),
      f3(vec3(...GLASS)),
      clamp(k.mul(0.8).add(rim.mul(0.5)).sub(shade.mul(0.7)), 0, 1),
    ),
  );
  const thin = f1(
    rim
      .mul(0.25)
      .add(shade.mul(0.2))
      .add(mix(float(0.7), float(0.48), k)),
  );
  const streaked = smoothstep(52, 16, down).mul(0.72).add(0.28);
  const line = f1(broad.mul(0.54).add(fine.mul(0.16)).mul(streaked).mul(foam.oneMinus()));
  const billow = crisp(
    f1(grain(r.div(13).sub(t.mul(0.05)), at.y.div(9).sub(t.mul(0.12))).sub(0.52)),
  );
  const white = f3(mix(f3(vec3(...FROTH)), f3(vec3(...FOAM)), billow));
  const cover = f1(
    either(loose, foam.mul(0.92), mix(mix(thin, float(0.8), line), float(0.95), foam)),
  );
  const lit = sunlit(air, white);
  const paint = f3(mix(mix(evenly(air, body), lit, line), lit, foam));
  const here = f1(smoothstep(0.3, 3, high).mul(smoothstep(8, 24, far)));
  const alpha = f1(cover.mul(here));
  const seen = f3(mix(paint, air.veil(at), air.fade(at).mul(0.45)));
  m.outputNode = vec4(seen.mul(alpha), alpha) as unknown as F4;
  const mesh = new Mesh(sheet(stage), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return mesh;
}

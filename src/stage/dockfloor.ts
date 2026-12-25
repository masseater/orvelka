import {
  abs,
  cameraPosition,
  clamp,
  cos,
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
  positionWorld,
  sin,
  smoothstep,
  step,
  vec2,
  vec3,
} from "three/tsl";
import { TAU } from "#/math.ts";
import { f1, f2, f3, type F1, type F2, type F3 } from "#/render/index.ts";
import { BERTH } from "./berth.ts";
import {
  SPARKLE,
  base,
  beat,
  bell,
  cast,
  stripe,
  tile,
  tint,
  type Field,
  type Lay,
  type Slab,
} from "./lay.ts";
import { SITE } from "./site.ts";

interface Blown {
  cover: F1;
  veil: F1;
  color: F3;
  lean: F2;
}

const DUNES = [0.86, -0.5] as const;
const SHADED = [0.7, 0.75, 0.8] as const;

function blown(
  o: Slab,
  { at, near, wide, fine, tone, lie }: Field,
  much: F1,
  rough: number,
): Blown {
  const heap = much
    .add(lie.w.mul(0.44))
    .add(wide.z.sub(0.5).mul(rough))
    .add(fine.z.sub(0.5).mul(near).mul(0.2));
  const phase = dot(at, vec2(...DUNES))
    .mul(TAU / 2.7)
    .add(wide.z.mul(17))
    .add(fine.w.mul(2.4));
  const cover = f1(smoothstep(0.52, 0.6, heap));
  const swell = f1(cover.mul(smoothstep(2, 0.5, fwidth(phase))));
  return {
    cover,
    veil: f1(smoothstep(0.3, 0.52, heap).mul(0.34)),
    color: f3(
      tint(o.sand).mul(tone.mul(0.34).add(0.8)).mul(sin(phase).mul(swell).mul(0.035).add(1)),
    ),
    lean: f2(
      vec2(...DUNES)
        .mul(cos(phase))
        .mul(swell)
        .mul(0.11),
    ),
  };
}

function poured(o: Slab, g: Field, lane: number, pour: number, deep: number): F3 {
  const { at, near, fine } = g;
  const [px, pz] = [f1(fwidth(at.x)), f1(fwidth(at.y))];
  const row = tile(at.x, lane);
  const run = f1(at.y.div(pour).add(cast(row, f1(float(3)))));
  const own = cast(row, f1(floor(run).add(7)));
  const ragged = f1(fine.z.mul(near).mul(0.12).add(0.08));
  const seam = f1(
    max(
      stripe(f1(float(lane / 2).sub(abs(at.x.sub(row.mul(lane))))), ragged, px),
      stripe(
        f1(
          float(0.5)
            .sub(abs(fract(run).sub(0.5)))
            .mul(pour),
        ),
        ragged,
        pz,
      ),
    ),
  );
  const tone = own.mul(own).mul(0.2).add(0.88);
  const warm = f3(mix(vec3(1, 1, 1), vec3(1.05, 1, 0.93), fract(own.mul(7.3))));
  return f3(base(o, g).mul(tone).mul(warm).mul(seam.mul(deep).oneMinus()));
}

export function docks(o: Slab, g: Field): Lay {
  const { at, near, wide, fine, shape, lie } = g;
  const [px, pz] = [f1(fwidth(at.x)), f1(fwidth(at.y))];
  const grit = f1(fine.z.sub(0.5).mul(near));
  const rim = f1(shape.x.sub(0.5).mul(2 * SITE.reach));
  const beam = abs(at.x);
  let col = poured(o, g, BERTH.lane, BERTH.pour, 0.5);

  const under = f1(smoothstep(px.max(0.12).negate(), px.max(0.12), rim.add(grit.mul(0.7))));
  const thick = exp(min(rim, 0).div(5.2)).mul(wide.w.mul(0.9).add(0.5)).add(grit.mul(0.8));
  const spray = f1(smoothstep(0.1, 0.72, thick).mul(under.oneMinus()));
  const mist = f1(smoothstep(0.35, 0.75, wide.z.add(grit.mul(0.7))).mul(under));
  const [primer, undercoat] = [tint(o.hull), tint(o.older)];

  const rows = f1(min(beam, abs(beam.sub(BERTH.keel.side))));
  const { pitch, wide: half, long } = BERTH.keel;
  const foot = f1(
    stripe(rows, half, px)
      .mul(stripe(beat(at.y, pitch), long, pz))
      .mul(smoothstep(2.4, 3, rim)),
  );
  const drip = f1(bell(rows, 3.6).mul(under).mul(wide.w.mul(0.5).add(0.2)));
  const elder = f1(
    smoothstep(11.4, 11.1, rim)
      .mul(exp(rim.sub(11).div(2.6)))
      .mul(smoothstep(0.38, 0.62, wide.w.add(grit.mul(0.6))))
      .mul(under),
  );
  col = f3(col.mul(mix(vec3(1, 1, 1), vec3(...SHADED), under)));
  col = f3(mix(col, primer, spray.mul(0.92)));
  col = f3(mix(col, primer, mist.mul(0.1)));
  col = f3(mix(col, undercoat, elder.mul(0.55)));
  col = f3(mix(col, col.mul(vec3(0.62, 0.58, 0.56)), drip));
  col = f3(mix(col, tint(o.high).mul(1.06), foot.mul(0.55)));

  const inLine = step(abs(at.y), BERTH.rail.end);
  const track = f1(abs(beam.sub(BERTH.rail.at)));
  const worn = smoothstep(0.24, 0.5, wide.z.add(fine.z.mul(0.5)).sub(0.2));
  const lines = f1(
    stripe(f1(abs(track.sub(2.4))), 0.26, px)
      .mul(inLine)
      .mul(worn),
  );
  const slot = f1(stripe(track, 0.62, px).mul(inLine));
  const steel = f1(stripe(track, 0.2, px).mul(inLine));
  col = f3(mix(col, tint(o.line), lines.mul(0.85)));
  col = f3(mix(col, col.mul(0.3), slot));
  col = f3(mix(col, vec3(0.34, 0.31, 0.28), steel));

  const eye = f3(normalize(positionWorld.sub(cameraPosition)));
  const fall = f1(eye.x.div(eye.y.negate().max(0.02)).mul(BERTH.gutter.deep));
  const ditch = f1(abs(beam.sub(BERTH.gutter.at)));
  const reached = f1(abs(abs(at.x.add(fall)).sub(BERTH.gutter.at)));
  const dug = f1(step(abs(at.y), BERTH.gutter.end));
  const lid = f1(stripe(beat(at.y, BERTH.gutter.lid), 2.6, pz));
  const bed = f1(stripe(ditch, BERTH.gutter.half, px).mul(dug));
  const kerb = f1(stripe(f1(abs(ditch.sub(BERTH.gutter.half + 0.3))), 0.3, px).mul(dug));
  const open = f1(bed.mul(lid.oneMinus()));
  const side = f1(
    open.mul(smoothstep(BERTH.gutter.half - 0.05, BERTH.gutter.half + 0.05, reached)),
  );
  col = f3(mix(col, tint(o.low).mul(0.8), bed.mul(lid)));
  col = f3(mix(col, tint(o.high).mul(1.05), kerb.mul(0.8)));

  const damp = f1(
    smoothstep(30, 4, abs(beam.sub(BERTH.gutter.at)))
      .mul(0.11)
      .mul(dug)
      .add(wide.w)
      .add(grit.mul(0.012)),
  );
  const sand = blown(o, g, f1(shape.y.add(lie.z.mul(0.12))), 0.62);
  const bareness = f1(sand.cover.oneMinus());
  const level = smoothstep(1.4, 0.2, positionWorld.y);
  const pool = f1(
    max(smoothstep(0.63, 0.636, damp).mul(bareness).mul(level), open.mul(side.oneMinus())),
  );
  const wet = f1(smoothstep(0.57, 0.63, damp).mul(level));
  col = f3(mix(col, col.mul(tint(o.algae)).mul(1.9), wet.mul(0.4)));
  col = f3(mix(col, tint(o.low).mul(tint(o.algae)).mul(1.1), side));
  col = f3(
    mix(
      col,
      col.mul(tint(o.rust)).mul(2),
      smoothstep(0.12, 0.9, shape.w.mul(grit.mul(1.4).add(0.9))).mul(0.6),
    ),
  );
  col = f3(mix(col, f3(mix(tint(o.water), col.mul(0.7), 0.35)), pool));
  col = f3(mix(col, tint(o.sand), sand.veil.mul(pool.oneMinus())));
  col = f3(mix(col, sand.color, sand.cover.mul(pool.oneMinus())));

  const facing = normalize(cameraPosition.xz.sub(at));
  const ripple = g.ripples(pool, f1(float(0)));
  const ripples = facing.mul(0.05).add(ripple.mul(SPARKLE));
  return {
    color: col,
    rough: f1(mix(mix(float(0.94), float(0.6), wet), float(0.06), pool)),
    plates: f1(pool.oneMinus().mul(bareness)),
    mirror: f1(pool.mul(0.46)),
    sway: f1(fine.x.sub(0.5).mul(0.4).add(1)),
    ripple,
    lean: f2(sand.lean.add(ripples.mul(pool))),
  };
}

export function wharf(o: Slab, g: Field, edge: F1): Lay {
  const { at, near, wide, fine } = g;
  const blur = f1(fwidth(edge).max(0.02));
  const grit = f1(fine.z.sub(0.5).mul(near));
  const worn = f1(smoothstep(0.3, 0.62, wide.z.mul(0.7).add(fine.z.mul(0.45)).sub(0.08)));
  const walk = f1(stripe(f1(abs(edge.sub(6.2))), 2.9, blur));
  let col = f3(poured(o, g, 13, 17, 0.55).mul(vec3(1.02, 0.99, 0.94)));
  col = f3(mix(col, tint(o.walk), walk.mul(worn).mul(0.78)));
  const lines = f1(
    stripe(f1(abs(edge.sub(3.0))), 0.26, blur).add(stripe(f1(abs(edge.sub(9.4))), 0.26, blur)),
  );
  col = f3(
    mix(
      col,
      tint(o.line),
      clamp(lines, 0, 1)
        .mul(smoothstep(0.2, 0.5, worn))
        .mul(0.85),
    ),
  );
  const drifted = smoothstep(150, 330, abs(at.x)).mul(0.46).add(0.17);
  const sand = blown(o, g, f1(drifted.add(grit.mul(0.08))), 0.5);
  col = f3(mix(col, tint(o.sand), sand.veil));
  col = f3(mix(col, sand.color, sand.cover));
  return {
    color: col,
    rough: f1(float(0.94)),
    plates: f1(sand.cover.oneMinus()),
    lean: sand.lean,
  };
}

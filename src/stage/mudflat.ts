import {
  abs,
  cameraPosition,
  clamp,
  dot,
  float,
  fwidth,
  max,
  mix,
  normalWorldGeometry,
  normalize,
  positionWorld,
  smoothstep,
  vec2,
  vec3,
} from "three/tsl";
import { f1, f2, f3 } from "#/render/index.ts";
import { SPARKLE, beat, bell, stripe, tint, type Field, type Lay, type Silt } from "./lay.ts";
import { FALL } from "./tideway.ts";

export function mudflat(o: Silt, g: Field): Lay {
  const { at, near, wide, fine, tone, shape, lie, shore } = g;
  const grit = f1(fine.z.sub(0.5).mul(near));
  const uneven = f1(wide.z.sub(0.5));
  const crack = f1(smoothstep(0.42, 0.86, fine.w).mul(near));
  const curl = f1(smoothstep(0.02, 0.36, fine.w).mul(crack.oneMinus()).mul(near));

  let col = f3(mix(tint(o.low), tint(o.high), smoothstep(0.24, 0.76, tone)));
  const damp = smoothstep(0.46, 0.3, tone);
  col = f3(col.mul(crack.mul(damp).mul(0.3).oneMinus()).mul(curl.mul(damp).mul(0.1).add(1)));
  const drift = f1(smoothstep(0.2, 0.55, lie.w.add(uneven.mul(0.5)).add(grit.mul(0.2))));
  col = f3(mix(col, tint(o.drift).mul(tone.mul(0.3).add(0.85)), drift.mul(0.8)));

  const [wx, wz] = FALL.wind;
  const downhill = f2(normalWorldGeometry.xz);
  const facing = f1(dot(downhill, vec2(-wx, -wz)));
  const scour = f1(facing.add(uneven.mul(0.26)).add(grit.mul(0.05)));
  const bare = f1(smoothstep(0.062, 0.076, scour));
  const high = f1(positionWorld.y.add(uneven.mul(3.6)).add(grit.mul(0.5)));
  const blur = f1(fwidth(high).max(0.05));
  let rock = tint(o.clay);
  for (const [level, half, hue] of o.beds)
    rock = f3(mix(rock, tint(hue), stripe(f1(abs(high.sub(level))), half, blur)));
  const laminae = f1(stripe(beat(high, 0.92), 0.1, blur).mul(smoothstep(0.7, 0.2, blur)));
  rock = f3(rock.mul(tone.mul(0.5).add(0.74)).mul(laminae.mul(0.3).oneMinus()));
  col = f3(mix(col, rock, bare));
  col = f3(mix(col, tint(o.mould), bell(scour.sub(0.06), 0.007).mul(0.4)));

  const rot = f1(
    shape.y
      .sub(0.5)
      .mul(2 * FALL.spread)
      .add(uneven.mul(12))
      .add(grit.mul(6)),
  );
  const foul = f1(smoothstep(-0.5, 2.6, rot));
  const mould = f1(
    smoothstep(-8, -1.6, rot)
      .mul(smoothstep(4.6, 0.6, rot))
      .mul(smoothstep(0.38, 0.56, wide.z.mul(0.6).add(fine.z.mul(0.4)))),
  );
  const mud = f3(
    tint(o.foul)
      .mul(tone.mul(0.7).add(0.66))
      .mul(curl.mul(0.5).add(1))
      .mul(crack.mul(0.7).oneMinus()),
  );
  col = f3(mix(col, mud, foul.mul(0.92)));
  col = f3(mix(col, tint(o.mould).mul(tone.mul(0.3).add(0.8)), mould.mul(0.8)));

  const inside = f1(smoothstep(-0.2, 0.5, shore));
  const lip = bell(shore.add(1.5), 1.5).mul(inside.oneMinus());
  col = f3(mix(col, tint(o.mould).mul(0.86), lip.mul(0.34)));
  const bed = f3(tint(o.creek).mul(tone.mul(0.6).add(0.7)).mul(crack.mul(0.3).oneMinus()));
  col = f3(mix(col, bed, inside.mul(0.9)));
  const deep = f1(shore.sub(2.7).add(uneven.mul(9)).add(grit.mul(0.8)));
  const level = smoothstep(1.5, 0.5, positionWorld.y);
  const pool = f1(smoothstep(0, max(fwidth(deep), 0.06), deep).mul(level));
  col = f3(mix(col, col.mul(vec3(0.74, 0.78, 0.76)), smoothstep(-1.6, 0, deep).mul(level)));
  col = f3(mix(col, f3(mix(tint(o.pool), col, smoothstep(2.2, 0, deep).mul(0.5))), pool));
  col = f3(mix(col, tint(o.mould), bell(deep.add(0.12), 0.16).mul(level).mul(0.3)));

  const slope = lie.xy.mul(2).sub(1);
  const ripple = g.ripples(pool, f1(float(0.2)));
  const ripples = normalize(cameraPosition.xz.sub(at)).mul(0.05).add(ripple.mul(SPARKLE));
  const steps = laminae.mul(bare).mul(-1.6);
  return {
    color: col,
    rough: f1(
      mix(mix(float(0.94), float(0.62), clamp(inside.add(foul.mul(0.5)), 0, 1)), float(0.06), pool),
    ),
    plates: f1(
      pool
        .oneMinus()
        .mul(foul.mul(0.72).oneMinus())
        .mul(inside.mul(0.6).oneMinus())
        .mul(bare.mul(0.7).oneMinus())
        .mul(drift.mul(0.5).oneMinus()),
    ),
    mirror: f1(pool.mul(0.5)),
    sway: f1(fine.x.sub(0.5).mul(0.4).add(1)),
    ripple,
    lean: f2(
      slope
        .mul(bell(shore.sub(0.2), 1.2))
        .mul(0.5)
        .add(downhill.mul(steps))
        .add(ripples.mul(pool)),
    ),
  };
}

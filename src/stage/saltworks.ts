import {
  abs,
  cameraPosition,
  cos,
  float,
  fwidth,
  max,
  mix,
  normalize,
  positionWorld,
  sin,
  smoothstep,
  step,
  vec2,
} from "three/tsl";
import { TAU } from "#/math.ts";
import { f1, f2, f3, type F3 } from "#/render/index.ts";
import { SPARKLE, base, bell, tint, type Crust, type Field, type Lay } from "./lay.ts";
import { KIND, PANS, SITE } from "./site.ts";

export function saltworks(o: Crust, g: Field): Lay {
  const { at, away, near, wide, fine, tone, shape, lie, shore } = g;
  const salt = tint(o.salt);
  const grit = fine.z.sub(0.5).mul(near);
  const inside = smoothstep(max(fwidth(shore), 0.12).negate(), max(fwidth(shore), 0.12), shore);
  const dry = step((KIND.briny + KIND.crust) / 2, shape.y);
  const raked = step((KIND.crust + KIND.raked) / 2, shape.y);
  const brine = f1(inside.mul(dry.oneMinus()));
  const pan = f1(inside.mul(dry));

  const banked = smoothstep(-8, -4, shore).mul(inside.oneMinus());
  let col = f3(mix(base(o, g), salt.mul(tone.mul(0.3).add(0.66)), banked.mul(0.5)));
  const dune = smoothstep(0.5, 5, positionWorld.y);
  col = f3(mix(col, salt.mul(tone.mul(0.3).add(0.76)), dune.mul(0.6)));

  const way = shape.z.mul(SITE.reach).add(grit.mul(1.6));
  const lane = smoothstep(4.9, 3.9, way);
  const ruts = bell(way.sub(1.6), 0.42).mul(near);
  col = f3(
    mix(
      col,
      tint(o.road).mul(tone.mul(0.5).add(0.72)).mul(ruts.mul(0.2).oneMinus()),
      lane.mul(0.8),
    ),
  );

  const salinity = shape.y.div(KIND.briny);
  const [fresh, amber, pink] = o.brine.map(tint) as [F3, F3, F3];
  const deep = smoothstep(0.3, 7, shore);
  const hue = f3(
    mix(mix(fresh, amber, smoothstep(0.32, 0.5, salinity)), pink, smoothstep(0.56, 0.72, salinity)),
  );
  const water = mix(salt, hue, mix(float(0.42), float(0.72), deep)).mul(
    wide.w.sub(0.5).mul(0.24).add(1),
  );
  col = f3(mix(col, water, brine));

  const u = at.x.mul(Math.cos(PANS.turn)).sub(at.y.mul(Math.sin(PANS.turn)));
  const comb = u.mul(TAU / 3.4).add(wide.z.mul(5));
  const swept = f1(
    raked
      .mul(pan)
      .mul(smoothstep(0.6, 2, shore))
      .mul(smoothstep(1.7, 0.6, fwidth(comb))),
  );
  const bright = salt.mul(tone.mul(0.34).add(0.74)).mul(sin(comb).mul(swept).mul(0.05).add(1));
  col = f3(mix(col, bright, pan));

  const lines = smoothstep(0.35, 1, sin(shore.mul(4.6)))
    .mul(smoothstep(5, 1.2, abs(shore)))
    .mul(near);
  col = f3(
    mix(col, salt, max(bell(shore.add(0.1), 0.62).mul(0.85), lines.mul(0.22)).mul(lane.oneMinus())),
  );
  col = f3(
    mix(
      col,
      col.mul(tint(o.rust)).mul(1.7),
      smoothstep(0.1, 0.9, shape.w.mul(grit.mul(1.4).add(tone).add(0.5))).mul(
        brine.mul(-0.33).add(0.55),
      ),
    ),
  );

  const slope = lie.xy.mul(2).sub(1);
  const bank = bell(shore.add(1.5), 1.15).mul(0.42).mul(lane.oneMinus());
  const across = vec2(Math.cos(PANS.turn), -Math.sin(PANS.turn));
  const gust = f1(smoothstep(0.44, 0.56, wide.w));
  const ripple = g.ripples(brine, gust);
  const ripples = normalize(cameraPosition.xz.sub(at))
    .mul(mix(float(0.1), float(0.2), gust))
    .add(ripple.mul(SPARKLE))
    .mul(brine);
  return {
    color: col,
    rough: f1(mix(mix(float(0.94), float(0.82), pan), mix(float(0.05), float(0.26), gust), brine)),
    plates: f1(
      brine
        .oneMinus()
        .mul(lane.mul(0.6).oneMinus())
        .mul(swept.mul(0.7).oneMinus())
        .mul(dune.mul(0.6).oneMinus())
        .mul(banked.mul(0.4).oneMinus()),
    ),
    mirror: f1(brine.mul(mix(float(0.34), float(0.46), deep))),
    sway: f1(fine.x.sub(0.5).mul(0.5).add(1)),
    ripple,
    lean: f2(
      slope
        .mul(bank)
        .add(across.mul(cos(comb)).mul(swept).mul(0.13))
        .mul(smoothstep(420, 120, away))
        .add(ripples),
    ),
  };
}

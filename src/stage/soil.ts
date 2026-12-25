import {
  Break,
  Fn,
  If,
  Loop,
  abs,
  cameraPosition,
  cos,
  dot,
  exp,
  float,
  floor,
  fract,
  fwidth,
  length,
  max,
  min,
  mix,
  normalWorldGeometry,
  normalize,
  positionWorld,
  sin,
  smoothstep,
  step,
  texture,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapNearestFilter,
  NodeMaterial,
  type Texture,
} from "three/webgpu";
import { TAU } from "#/math.ts";
import { f1, f2, f3, f4, lin, type F1, type F2, type F3, type F4 } from "#/render/index.ts";
import type { Daylight } from "./daylight.ts";
import { worn } from "./ground.ts";
import { TILE, joints, type Soil } from "./loam.ts";
import { KIND, PANS, SITE } from "./site.ts";

interface Bed {
  low: number;
  high: number;
  patch: number;
  relief: number;
}
interface Crust extends Bed {
  kind: "crust";
  brine: [fresh: number, amber: number, pink: number];
  salt: number;
  road: number;
  rust: number;
}
interface Slab extends Bed {
  kind: "slab";
  pool: number;
  plots: number;
}
interface Silt extends Bed {
  kind: "silt";
  pool: number;
}
export type SoilLook = Crust | Slab | Silt;

interface Field {
  at: F2;
  away: F1;
  near: F1;
  wide: F4;
  fine: F4;
  tone: F1;
  shape: F4;
  lie: F4;
  shore: F1;
}
interface Lay {
  color: F3;
  rough: F1;
  plates: F1;
  lean?: F2;
  mirror?: F1;
  sway?: F1;
}

const TURN = [0.8, 0.6] as const;
const FINER = 7.3;
const tint = (hex: number): F3 => f3(vec3(...lin(hex)));
const bell = (d: unknown, wide: number): F1 =>
  f1(exp(f1(d).div(wide).mul(f1(d).div(wide)).negate()));

const HEIGHTS = 2;

export class Chart extends DataArrayTexture {
  private sent = false;

  constructor(site: Uint8Array) {
    super(site as Uint8Array<ArrayBuffer>, SITE.cells, SITE.cells, SITE.layers);
    this.minFilter = LinearMipmapNearestFilter;
    this.magFilter = LinearFilter;
    this.generateMipmaps = true;
    this.anisotropy = 4;
    this.needsUpdate = true;
    this.onUpdate = () => void (this.sent = true);
  }

  resend(): void {
    if (this.sent) this.addLayerUpdate(HEIGHTS);
    this.needsUpdate = true;
  }
}

const PACES = 11;
const MIRRORED = 0.5;
const placeOf = (at: F2): F2 => f2(min(max(at.div(SITE.side).add(0.5), 0), 1));
type Layered = { depth(n: number): F4 & { level(n: number): F4 } };

const standing = (map: Texture, at: F2, wet: F1, sway: F1): F4 =>
  f4(
    Fn(() => {
      const seen = vec4(0, 0, 0, 0).toVar();
      If(wet.greaterThan(0.02), () => {
        const eye = normalize(positionWorld.sub(cameraPosition)).toVar();
        const flat = length(eye.xz).toVar();
        const way = eye.xz.div(flat).toVar();
        const climb = eye.y.negate().div(flat).mul(sway).toVar();
        const gone = float(1.5).toVar();
        Loop(PACES, () => {
          const s = (texture(map, placeOf(f2(at.add(way.mul(gone))))) as unknown as Layered)
            .depth(2)
            .level(0)
            .toVar();
          If(s.x.mul(SITE.tall).greaterThan(climb.mul(gone).add(0.4)), () => {
            const hue = (texture(map, placeOf(f2(at.add(way.mul(gone))))) as unknown as Layered)
              .depth(3)
              .level(0).rgb;
            seen.assign(vec4(hue.mul(hue).mul(MIRRORED), 0.86));
            Break();
          });
          gone.addAssign(max(s.y.mul(SITE.gap), 2));
        });
      });
      return seen;
    })(),
  );

const base = (o: Bed, { wide, tone }: Field): F3 => {
  const col = mix(tint(o.low), tint(o.high), smoothstep(0.22, 0.78, tone));
  return f3(
    mix(col, tint(o.patch), smoothstep(0.4, 0.28, wide.w.add(tone.sub(0.5).mul(0.08))).mul(0.55)),
  );
};

function saltworks(o: Crust, g: Field): Lay {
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
  const gust = smoothstep(0.44, 0.56, wide.w);
  const waves = fine.xy.mul(2).sub(1).mul(0.16);
  const ripples = normalize(cameraPosition.xz.sub(at))
    .mul(mix(float(0.1), float(0.2), gust))
    .add(waves)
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
    lean: f2(
      slope
        .mul(bank)
        .add(across.mul(cos(comb)).mul(swept).mul(0.13))
        .mul(smoothstep(420, 120, away))
        .add(ripples),
    ),
  };
}

function docks(o: Slab, g: Field): Lay {
  const { at, away, wide, fine } = g;
  const plot = fract(sin(dot(floor(at.div(12)), vec2(41.3, 17.7))).mul(9631.7));
  const seam = joints(at, 12, 0.14, f1(max(fwidth(at.x), fwidth(at.y)).mul(0.9)));
  const col = f3(
    base(o, g)
      .mul(mix(float(1 - o.plots), float(1 + o.plots * 0.6), plot))
      .mul(float(1).sub(seam.mul(smoothstep(330, 60, away)).mul(0.26))),
  );
  return pooled(o.pool, col, wide, fine);
}

const pooled = (hex: number, col: F3, wide: F4, fine: F4): Lay => {
  const flat = smoothstep(1.4, 0.2, positionWorld.y);
  const level = wide.w.add(fine.z.sub(0.5).mul(0.012));
  const pool = f1(smoothstep(0.655, 0.662, level).mul(flat));
  const damp = f3(col.mul(float(1).sub(smoothstep(0.6, 0.655, level).mul(flat).mul(0.14))));
  return {
    color: f3(mix(damp, tint(hex), pool.mul(0.86))),
    rough: f1(mix(float(0.94), float(0.56), pool)),
    plates: f1(pool.oneMinus()),
  };
};

const laid = (o: SoilLook, g: Field): Lay =>
  o.kind === "crust"
    ? saltworks(o, g)
    : o.kind === "slab"
      ? docks(o, g)
      : pooled(o.pool, base(o, g), g.wide, g.fine);

export function soilMaterial(
  maps: Record<"loam" | "chart", Texture>,
  o: SoilLook,
  day: Daylight,
): NodeMaterial {
  const at = f2(positionWorld.xz);
  const away = f1(cameraPosition.distance(positionWorld));
  const tile = TILE[o.kind as Soil];
  const [c, s] = TURN;
  const wide = f4(texture(maps.loam, at.div(tile)));
  const fine = f4(
    texture(
      maps.loam,
      vec2(at.x.mul(c).sub(at.y.mul(s)), at.x.mul(s).add(at.y.mul(c))).mul(FINER / tile),
    ),
  );
  const near = f1(smoothstep(190, 40, away));
  const tone = f1(wide.z.add(fine.z.sub(0.5).mul(near).mul(0.4)));
  const read = (layer: number): F4 =>
    (texture(maps.chart, placeOf(at)) as unknown as Layered).depth(layer);
  const [shape, lie] = [read(0), read(1)];
  const shore = f1(
    shape.x
      .sub(0.5)
      .mul(2 * SITE.reach)
      .add(wide.z.sub(0.5).mul(1.8))
      .add(fine.z.sub(0.5).mul(near).mul(1.1)),
  );
  const { color, rough, plates, lean, mirror, sway } = laid(o, {
    at,
    away,
    near,
    wide,
    fine,
    tone,
    shape,
    lie,
    shore,
  });
  const slope = (n: F4): F2 => f2(n.xy.mul(2).sub(1));
  const a = slope(wide),
    b = slope(fine);
  const tilt = f2(
    a
      .add(vec2(b.x.mul(c).add(b.y.mul(s)), b.y.mul(c).sub(b.x.mul(s))).mul(near.mul(0.5)))
      .mul(o.relief)
      .mul(plates),
  );
  const all = lean ? f2(tilt.add(lean)) : tilt;
  const normal = f3(normalize(normalWorldGeometry.add(vec3(all.x, 0, all.y))));
  return worn(
    new NodeMaterial(),
    day.on({
      color: f3(color.mul(lie.z.mul(lie.z).mul(0.42).oneMinus())),
      rough,
      normal,
      ...(mirror && sway && { metal: mirror, before: standing(maps.chart, at, mirror, sway) }),
    }),
    normal,
  );
}

import {
  abs,
  attribute,
  bool,
  cameraPosition,
  cameraViewMatrix,
  clamp,
  dFdx,
  dFdy,
  dot,
  float,
  fract,
  int,
  length,
  max,
  mix,
  normalGeometry,
  normalLocal,
  normalWorldGeometry,
  normalize,
  positionGeometry,
  positionLocal,
  positionWorld,
  screenCoordinate,
  smoothstep,
  step,
  texture,
  uniform,
  uniformArray,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { NodeMaterial, Vector3, Vector4, type Node } from "three/webgpu";
import {
  either,
  f1,
  f2,
  f3,
  f4,
  grainTexture,
  lin,
  pierce,
  silent,
  type F1,
  type F2,
  type F3,
  type F4,
  type V,
} from "#/render/index.ts";
import { bone, boneness } from "./bone.ts";
import type { Daylight } from "./daylight.ts";
import { KEEPS, PARTING } from "./glass.ts";
import type { Poses } from "./poses.ts";

const LUMA = [0.3, 0.55, 0.15] as const;
const RUST = { deep: lin(0x5b3424), fresh: lin(0x9c5a38) };

const faced = (p: F3, n: F3): { at: F2; gx: F2; gy: F2 } => {
  const a = abs(n);
  const x = step(max(a.y, a.z), a.x);
  const y = step(a.z, a.y).mul(float(1).sub(x));
  const lay = (v: F3): F2 => f2(mix(mix(v.xy, v.xz, y), v.zy, x));
  return { at: lay(p), gx: lay(f3(dFdx(p))), gy: lay(f3(dFdy(p))) };
};

export const worn = (m: NodeMaterial, light: F3, normal: F3): NodeMaterial =>
  Object.assign(m, { colorNode: light, normalNode: cameraViewMatrix.transformDirection(normal) });

export interface Prop {
  solid: NodeMaterial;
  glass: NodeMaterial;
}
export type Opening = ReturnType<typeof opening>;

const PANE = 0.2;
const TRACE = 0.01;
const FRAMED = { wide: 9, tall: 11.5, soft: 1.3 };

export function opening(owners: number) {
  const hosts = Array.from({ length: owners + 1 }, () => new Vector4());
  return {
    focus: uniform(new Vector3()),
    melt: uniform(0),
    hosts,
    states: uniformArray(hosts, "vec4"),
  };
}

const LANDMARK_HAZE = 0.45;
const kept = (keeps: F1): { vast: F1; landmark: F1 } => {
  const landmark = f1(step(KEEPS.landmark - 0.5, keeps));
  return { landmark, vast: f1(keeps.sub(landmark.mul(KEEPS.landmark))) };
};

interface Clearance {
  owned: F1;
  gone: F1;
  bare: F1;
  flash: F1;
  haze: F1;
}

function clearance(host: F1, { focus, melt, states }: Opening): Clearance {
  const p = f3(positionWorld);
  const state = f4(varying(states.element(int(host)) as unknown as F4));
  const rel = f3(p.sub(cameraPosition));
  const to = f3(focus.sub(cameraPosition));
  const span = f1(max(length(to), 0.01));
  const ray = f3(to.div(span));
  const along = f1(dot(rel, ray));
  const off = f1(length(rel.sub(ray.mul(along))));
  const wide = f1(clamp(along.div(span), 0, 1).mul(PARTING.spread).add(PARTING.lens));
  const above = smoothstep(focus.y.sub(9.5), focus.y.sub(7.5), p.y);
  const cone = smoothstep(wide.mul(PARTING.soft), wide, off)
    .mul(smoothstep(span.sub(3), span.sub(8), along))
    .mul(above);
  const close = smoothstep(PARTING.close, 10, length(rel));
  const aside = f3(rel.mul(span.div(max(along, 0.01))).sub(to));
  const upright = f3(normalize(vec3(0, 1, 0).sub(ray.mul(ray.y))));
  const height = f1(dot(aside, upright));
  const breadth = f1(length(aside.sub(upright.mul(height))));
  const bare = smoothstep(
    FRAMED.soft,
    1,
    length(vec2(breadth.div(FRAMED.wide), height.div(FRAMED.tall))),
  )
    .mul(smoothstep(span.sub(3), span.sub(8), along))
    .mul(above)
    .mul(melt);
  const hole = smoothstep(34, 20, off)
    .mul(smoothstep(span.add(8), span.sub(2), along))
    .mul(above);
  const { vast, landmark } = kept(f1(state.y));
  const whole = state.x.mul(mix(float(1), hole, vast));
  return {
    owned: f1(varying(host.mul(state.w.oneMinus()))),
    gone: f1(max(whole, max(cone, close)).mul(melt)),
    bare: f1(bare),
    flash: state.z,
    haze: f1(mix(float(1), float(LANDMARK_HAZE), landmark)),
  };
}

const dither = (): F1 => {
  const grid = screenCoordinate.xy.floor();
  return f1(fract(fract(grid.x.mul(0.06711056).add(grid.y.mul(0.00583715))).mul(52.9829189)));
};
const lasts = (gone: F1): Node<"bool"> => dither().greaterThan(gone.mul(1.02).sub(0.01));

export const unmelted = (open: Opening): Node<"bool"> => {
  const host = f1(attribute("aHost", "float"));
  const { gone } = clearance(host, open);
  const { vast } = kept(f1(varying((open.states.element(int(host)) as unknown as F4).y)));
  return either(
    vast.greaterThan(0.5),
    gone.lessThan(TRACE),
    lasts(gone),
  ) as unknown as Node<"bool">;
};

export function propMaterial(
  dust: V,
  shade: V,
  day: Daylight,
  open = opening(0),
  poses?: Poses,
): Prop {
  const { owned, gone, bare, flash, haze } = clearance(
    poses ? poses.host : f1(attribute("aHost", "float")),
    open,
  );
  const solid = propSurface(dust, shade, day, poses && { poses, flash });
  solid.maskNode = either(
    owned.lessThan(0.5),
    lasts(gone),
    gone.lessThan(TRACE),
  ) as unknown as Node<"bool">;
  solid.maskShadowNode = bool(true) as unknown as Node<"bool">;
  const glass = propSurface(dust, shade, day, poses && { poses, flash });
  glass.maskNode = gone.greaterThanEqual(TRACE) as unknown as Node<"bool">;
  glass.opacityNode = mix(float(1), float(PANE), gone).mul(bare.oneMinus());
  glass.transparent = glass.premultipliedAlpha = true;
  glass.depthWrite = false;
  glass.mrtNode = silent();
  for (const m of [solid, glass]) pierce(m, haze);
  return { solid, glass };
}

class Sewn extends NodeMaterial {
  private readonly poses?: Poses;
  constructor(poses?: Poses) {
    super();
    this.poses = poses;
  }

  override setupPosition(): Node {
    if (this.poses) {
      const { at, normal } = this.poses.place();
      positionLocal.assign(at);
      normalLocal.assign(normal);
    }
    return positionLocal;
  }
}

export function castMaterial(poses: Poses, loose: boolean): NodeMaterial {
  const m = new Sewn(poses);
  m.castShadowPositionNode = poses.place().at.mul(loose ? poses.loose : poses.loose.oneMinus());
  return m;
}

const DEPTHS = { clear: vec3(0.5, 0.74, 0.76), tinged: vec3(0.88, 0.74, 0.6) };

function crystal(
  base: F3,
  normal: F3,
  grooves: F1,
  veils: F1,
  edge: F1,
  day: Daylight,
): { color: F3; normal: F3; glow: F3 } {
  const ridged = grooves.sub(0.5);
  const side = normalize(vec3(normal.z, 0, normal.x.negate().add(1e-4)));
  const lean = f3(normalize(normal.add(side.mul(ridged).mul(0.55))));
  const veil = smoothstep(0.42, 0.62, veils);
  const depth = mix(DEPTHS.clear, DEPTHS.tinged, smoothstep(0.05, 0.2, base.x.sub(base.z)));
  const inner = f3(
    mix(base.mul(depth), base, veil.mul(0.5).add(ridged.mul(0.8)).add(edge.mul(0.7)).add(0.3)),
  );
  const through = smoothstep(0.5, -0.7, dot(lean, day.way));
  return {
    color: inner,
    normal: lean,
    glow: f3(
      inner.mul(through.mul(veil.mul(0.2).add(edge.mul(0.5)).add(0.26)).add(edge.mul(0.12))),
    ),
  };
}

function propSurface(
  dust: V,
  shade: V,
  day: Daylight,
  moving?: { poses: Poses; flash: F1 },
): NodeMaterial {
  const m = new Sewn(moving?.poses);
  const base = attribute("aColor", "vec3") as unknown as F3;
  const seat = attribute("aSurf", "vec4") as unknown as F4;
  const wear = attribute("aWear", "vec4") as unknown as F4;
  const bony = boneness(f1(wear.w));
  const surf = f4(mix(seat, vec4(0.86, 0, 0, 0.5), bony));
  const rust = f1(wear.z.mul(bony.oneMinus()));
  const [p, faces] = moving
    ? [f3(varying(positionGeometry)), f3(varying(normalGeometry))]
    : [f3(positionWorld), f3(normalWorldGeometry)];
  const normal = f3(normalize(normalWorldGeometry));
  const lie = faced(p, faces);
  const grain = grainTexture();
  const read = (kx: number, ky: number): F4 => {
    const k = vec2(kx, ky);
    return (texture(grain, lie.at.mul(k)) as unknown as { grad(a: unknown, b: unknown): F4 }).grad(
      lie.gx.mul(k),
      lie.gy.mul(k),
    );
  };
  const wide = read(0.013, 0.013);
  const near = read(0.09, 0.09);
  const run = read(0.071, 0.0052).x;
  const up = clamp(moving ? normalize(faces).y : normal.y, 0, 1);
  const broad = smoothstep(0.25, 0.75, wide.x);
  const chip = smoothstep(0.6, 0.66, near.w).mul(wear.x);
  let c = f3(
    base.mul(mix(float(0.93), float(1.05), surf.w)).mul(mix(float(0.9), float(1.08), broad)),
  );
  c = f3(
    c.mul(
      mix(
        vec3(1, 1, 1),
        vec3(0.62, 0.55, 0.5),
        clamp(
          wear.y.mul(0.8).add(smoothstep(0.56, 0.8, run).mul(float(1).sub(up)).mul(0.45)),
          0,
          0.85,
        ),
      ),
    ),
  );
  c = f3(mix(c, c.mul(1.3).add(0.03), chip));
  const eaten = wide.x
    .mul(0.6)
    .add(near.x.mul(0.4))
    .add(wear.x.mul(0.06))
    .add(run.sub(0.5).mul(up.oneMinus()).mul(0.22))
    .sub(rust.oneMinus().mul(0.12));
  const rusts = step(0.01, rust);
  const bare = smoothstep(0.55, 0.585, eaten).mul(rusts);
  const pale = smoothstep(0.5, 0.55, eaten).mul(bare.oneMinus()).mul(rusts);
  c = f3(
    mix(
      c.mul(pale.mul(0.22).add(1)).add(pale.mul(0.02)),
      mix(vec3(...RUST.deep), vec3(...RUST.fresh), smoothstep(0.35, 0.7, near.x)),
      bare.mul(0.92),
    ),
  );
  const drifted = smoothstep(0.44, 0.56, wide.x.mul(0.75).add(near.x.mul(0.25)));
  const settle = clamp(
    smoothstep(0.35, 0.95, up)
      .mul(mix(float(0.16), float(0.92), drifted))
      .add(
        smoothstep(5, 0, p.y)
          .mul(0.5)
          .mul(mix(float(0.6), float(1), near.x)),
      ),
    0,
    0.9,
  );
  c = f3(mix(vec3(dot(c, vec3(...LUMA))), c, 0.88));
  const old = bone({
    base,
    seat,
    wear,
    body: f3(mix(c, vec3(...dust), settle.mul(0.94).add(0.06))),
    normal,
    faces,
    lie,
    sun: day.way,
    dust,
  });
  const body = old.color;
  const rims = f1(wear.x.mul(smoothstep(0.32, 0.12, length(lie.gx).add(length(lie.gy)))));
  const ice = crystal(
    base,
    normal,
    f1(abs(fract(run.mul(6)).sub(0.5)).mul(2)),
    f1(near.z),
    rims,
    day,
  );
  const clear = f1(wear.w.mul(bony.oneMinus()).mul(settle.mul(0.8).oneMinus()));
  const glow = f3(
    base
      .mul(clamp(surf.z, 0, 1).mul(2))
      .add(body.mul(vec3(...shade)).mul(0.12))
      .add(ice.glow.mul(clear)),
  );
  return worn(
    m,
    day.on({
      color: f3(mix(body, ice.color, clear)),
      normal: f3(mix(old.normal, ice.normal, clear)),
      rough: f1(
        mix(mix(clamp(surf.x.add(settle.mul(0.4)), 0.35, 1), old.rough, bony), surf.x, clear),
      ),
      metal: f1(surf.y.mul(float(1).sub(settle)).mul(0.7)),
      glow: moving ? f3(glow.add(body.add(0.1).mul(moving.flash))) : glow,
    }),
    normal,
  );
}

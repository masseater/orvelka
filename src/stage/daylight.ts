import {
  DFGLUT,
  Fn,
  abs,
  cameraPosition,
  clamp,
  cubeTexture,
  dFdx,
  dFdy,
  dot,
  exp2,
  float,
  max,
  min,
  mix,
  normalWorldGeometry,
  normalize,
  positionWorld,
  reflect,
  vec3,
} from "three/tsl";
import type { CubeTexture, Texture } from "three/webgpu";
import {
  cutAt,
  cutStill,
  f1,
  f2,
  f3,
  f4,
  lin,
  type F1,
  type F3,
  type F4,
  type SkyLook,
  type V,
} from "#/render/index.ts";
import { REACH, lit, type Flash } from "./lamps.ts";
import type { Sun } from "./sun.ts";

export interface Skin {
  color: F3;
  rough: F1;
  normal: F3;
  metal?: F1;
  glow?: F3;
  before?: F4;
}

const PLAIN = 0.04;
const GRAZE = 1 / 21;
const SMOOTHEST = 0.045;
const GLARE = { sun: 0.6, flash: 0.16 } as const;
const STEPS = [
  [0.05, 0.42],
  [0.56, 0.44],
] as const;
const SPOT = 0.45;
const DUSK = 0.26;

const stepped = (nl: F1, cut: typeof cutAt): F1 =>
  f1(STEPS.map(([at, rise]) => f1(cut(nl, at).mul(rise))).reduce((sum, part) => f1(sum.add(part))));
const scaled = (v: V, k: number): F3 => f3(vec3(v[0] * k, v[1] * k, v[2] * k));

const blur = (): F1 => {
  const d = f3(max(abs(dFdx(normalWorldGeometry)), abs(dFdy(normalWorldGeometry))));
  return f1(max(d.x, d.y, d.z));
};

export class Daylight {
  private readonly sky: Texture;
  private readonly power: number;
  private readonly sun: Sun;
  private readonly flashes: readonly Flash[];
  private readonly shade: V;
  readonly way: F3;
  readonly rays: F3;
  private readonly above: F3;
  private readonly below: F3;
  private readonly deepest: number;

  constructor(
    look: SkyLook,
    sky: Texture,
    power: number,
    sun: Sun,
    flashes: readonly Flash[],
    shade: V,
  ) {
    this.sky = sky;
    this.power = power;
    this.sun = sun;
    this.flashes = flashes;
    this.shade = shade;
    this.way = f3(normalize(vec3(...look.sunDir)));
    this.rays = scaled(lin(look.sun), look.sunPower);
    this.above = scaled(lin(look.mid), look.ambient / Math.PI);
    this.below = scaled(lin(look.ground), look.ambient / Math.PI);
    this.deepest = sky.mipmaps.length - 1;
  }

  beyond(way: F3, rough: F1): F3 {
    return f3(this.seen(way, rough).mul(this.power));
  }

  private seen(way: F3, rough: F1): F3 {
    return f3(
      cubeTexture(this.sky as CubeTexture, way).level(
        rough.mul(rough.negate().add(2)).mul(this.deepest),
      ).rgb,
    );
  }

  on({ color, rough, normal, metal, glow, before }: Skin): F3 {
    return Fn(() => {
      const n = f3(normal.toVar());
      const base = f3(color.toVar());
      const eye = f3(cameraPosition.sub(positionWorld));
      const v = f3(normalize(eye).toVar());
      const r = f1(min(max(rough, SMOOTHEST).add(blur()), 1).toVar());
      const a = f1(r.mul(r).toVar());
      const a2 = f1(a.mul(a).toVar());
      const nv = f1(clamp(dot(n, v), 0, 1).toVar());
      const matte = metal ? f3(base.mul(metal.oneMinus())) : base;
      const table = f2(f2(DFGLUT({ roughness: r, dotNV: nv })).toVar());
      const kept = f1(table.x.add(table.y).toVar());
      const thrown = <T extends F1 | F3>(f0: T): T => {
        const once = f3(f0 as F3)
          .mul(table.x)
          .add(table.y);
        const again = f3(f0 as F3)
          .oneMinus()
          .mul(GRAZE)
          .add(f0 as F3);
        return once.add(
          once.mul(again).div(again.mul(kept.oneMinus()).oneMinus()).mul(kept.oneMinus()),
        ) as unknown as T;
      };
      const facing = metal ? f3(mix(vec3(PLAIN), base, metal)) : f1(float(PLAIN));
      const spare = f3((facing as F3).mul(kept.reciprocal().sub(1)).add(1));
      const struck = (l: F3, light: F3, most: number, cut: typeof cutAt): F3 => {
        const h = normalize(l.add(v));
        const nl = stepped(f1(dot(n, l)), cut);
        const nh = clamp(dot(n, h), 0, 1);
        const vh = clamp(dot(v, h), 0, 1);
        const edge = exp2(vh.mul(-5.55473).sub(6.98316).mul(vh));
        const bright = (f0: F3): F3 => f3(f0.mul(edge.oneMinus()).add(edge));
        const spread = nh.mul(nh).mul(a2.oneMinus()).oneMinus();
        const peak = a2
          .reciprocal()
          .mul(cut(f1(a2.div(spread)), SPOT))
          .mul(0.25 / Math.PI);
        const deep = bright(float(PLAIN) as unknown as F3)
          .oneMinus()
          .mul(1 / Math.PI);
        const shine = min(
          light
            .mul(nl)
            .mul(bright(facing as F3))
            .mul(peak)
            .mul(spare),
          most,
        );
        return f3(light.mul(nl).mul(matte).mul(deep).add(shine));
      };
      const bounced = f1(thrown(f1(float(PLAIN))).toVar());
      const around = f3(
        this.seen(n, f1(float(1)))
          .mul(this.power)
          .add(mix(this.below, this.above, n.y.mul(0.5).add(0.5))),
      );
      const sky = f3(this.seen(f3(mix(reflect(v.negate(), n), n, a2)), r).mul(this.power));
      const hides = before && f4(before.toVar());
      const mirrored = hides ? f3(mix(sky, hides.rgb, hides.a)) : sky;
      const total = metal
        ? f3(mix(vec3(bounced), thrown(base), metal))
        : (bounced as unknown as F3);
      const lamp = this.rays.mul(cutAt(f1(this.sun.open), 0.5));
      const dusk = this.rays
        .mul(vec3(...this.shade))
        .mul(DUSK)
        .mul(matte)
        .div(Math.PI);
      const sum = f3(
        struck(this.way, f3(lamp), GLARE.sun, cutAt)
          .add(dusk)
          .add(around.mul(matte).mul(bounced.oneMinus()))
          .add(mirrored.mul(total)),
      );
      const out = f3((glow ? sum.add(glow) : sum).toVar());
      for (const flash of this.flashes) {
        const to = f3(flash.at.sub(positionWorld));
        lit(flash, to, () => {
          const off = f1(dot(to, to).toVar());
          const near = clamp(
            off
              .mul(off)
              .mul(REACH ** -4)
              .oneMinus(),
            0,
            1,
          );
          (out as F3 & { addAssign(v: F3): void }).addAssign(
            struck(
              f3(to.mul(off.inverseSqrt())),
              f3(flash.glow.mul(near.mul(near)).div(max(off, 0.01))),
              GLARE.flash,
              cutStill,
            ),
          );
        });
      }
      return out;
    })() as unknown as F3;
  }
}

import {
  abs,
  clamp,
  dot,
  exp,
  float,
  floor,
  fract,
  hash,
  ivec2,
  luminance,
  max,
  mix,
  screenCoordinate,
  screenSize,
  screenUV,
  uniform,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { Color, Vector2, type Node, type TextureNode } from "three/webgpu";
import { SLANT } from "#/lettering/index.ts";
import { isMachine } from "./contour.ts";
import { either, f1, f2, f3, f4, type F1, type F2, type F3, type F4 } from "./node.ts";

const COS = Math.cos(Math.atan(SLANT.tilt));
const SIN = Math.sin(Math.atan(SLANT.tilt));
const shown = (hex: number | string): Color => new Color(hex).convertLinearToSRGB();
const paint = (hex: number): F3 => {
  const c = shown(hex);
  return f3(vec3(c.r, c.g, c.b));
};
const INK = 0x2b1a2e;
const SALT = 0xf1e9da;
const RIM = 0.0046;
const AROUND = Array.from(
  { length: 16 },
  (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8), i % 2 ? 1 : 0.55] as const,
);

export class Insert {
  readonly side = uniform(1);
  readonly kind = uniform(0);
  readonly hue = uniform(new Color());
  readonly trim = uniform(new Color());
  readonly foe = uniform(0);
  readonly time = uniform(0);
  readonly line = uniform(0);
  readonly open = uniform(0);
  readonly mute = uniform(0);
  readonly bare = uniform(0);
  readonly leap = uniform(0);
  readonly grow = uniform(0);
  readonly flash = uniform(0);
  readonly glint = uniform(0);
  readonly eye = uniform(new Vector2());
  readonly spot = uniform(-0.3);

  dye(hue: string, trim: string): void {
    this.hue.value.copy(shown(hue));
    this.trim.value.copy(shown(trim));
  }

  compose(figure: F3, ids: TextureNode, still: TextureNode): F4 {
    const u = this as unknown as Record<
      | "side"
      | "kind"
      | "foe"
      | "time"
      | "line"
      | "open"
      | "mute"
      | "bare"
      | "leap"
      | "grow"
      | "flash"
      | "glint"
      | "spot",
      F1
    > &
      Record<"hue" | "trim", F3> &
      Record<"eye", F2>;
    const size = f2(screenSize);
    const px = f1(float(1).div(size.y));
    const ink = paint(INK);
    const salt = paint(SALT);
    const upto = (d: unknown): F1 => f1(clamp(float(0.5).sub((d as F1).div(px)), 0, 1));
    const strip = (d: F1, from: number, to: number): F1 =>
      f1(upto(f1(d.sub(to))).mul(upto(f1(float(from).sub(d)))));
    const p = f2(
      vec2(screenUV.x.sub(0.5).mul(size.x.div(size.y)).mul(u.side), float(0.5).sub(screenUV.y)),
    );
    const off = f1(p.y.sub(p.x.mul(SLANT.tilt)).sub(SLANT.lift));
    const half = f1(max(float(SLANT.half).sub(p.x.mul(SLANT.taper)), 0.03).mul(u.open));
    const d = f1(abs(off).sub(half));
    const inside = upto(d);
    const along = f1(p.x.mul(COS).add(p.y.sub(SLANT.lift).mul(SIN)));
    const across = f1(p.y.sub(SLANT.lift).mul(COS).sub(p.x.mul(SIN)));

    const seen = f3(
      (
        still.sample(
          f2(
            screenUV
              .sub(0.5)
              .mul(float(1).sub(u.mute.mul(0.035)))
              .add(0.5),
          ),
        ) as unknown as F4
      ).rgb,
    );
    const grey = f1(luminance(seen));
    const night = f3(
      mix(ink.mul(0.55), mix(u.hue, salt, 0.25), f1(grey.mul(grey).mul(0.9).add(grey.mul(0.1)))),
    );
    const dim = f3(mix(seen, night.mul(0.74), u.mute.mul(0.9)));
    const back = f3(
      dim.mul(
        float(1).sub(
          clamp(float(1).sub(d.div(0.09)), 0, 1)
            .mul(u.open)
            .mul(0.45),
        ),
      ),
    );

    const q = f2(
      vec2(along.sub(u.spot).sub(u.time.mul(0.0011)), across).div(f1(u.grow.mul(0.34).add(0.001))),
    );
    const [qx, qy] = [f1(abs(q.x)), f1(abs(q.y))];
    const scale = f1(px.div(u.grow.mul(0.34).add(0.001)));
    const fill = (s: unknown): F1 => f1(clamp((s as F1).div(scale).add(0.5), 0, 1));
    const diamond = fill(float(1).sub(qx.add(qy)));
    const square = fill(float(0.66).sub(max(qx, qy)));
    const saltire = fill(float(0.2).sub(abs(qx.sub(qy))));
    const halves = f1(fill(q.y.negate()).mul(fill(f1(float(0.02).sub(u.spot).div(0.34)).sub(qx))));
    const flag = either(
      u.kind.lessThan(0.5),
      diamond,
      either(u.kind.lessThan(1.5), square, either(u.kind.lessThan(2.5), saltire, halves)),
    );
    const rush = (rows: number, speed: number, least: number, seed: number): F1 => {
      const row = f1(floor(across.mul(rows)).add(seed + 400));
      const r = f1(hash(row));
      const run = f1(
        fract(
          along
            .mul(r.mul(0.5).add(0.35))
            .sub(u.time.mul(r.mul(0.6).add(0.7)).mul(speed))
            .add(r.mul(17)),
        ),
      );
      return f1(
        clamp(run.sub(least).div(1 - least), 0, 1).mul(
          hash(row.add(91)).greaterThan(0.45).select(1, 0),
        ),
      );
    };
    const paper = f3(mix(u.hue, ink.mul(0.8), u.foe));
    const shape = f3(mix(mix(u.hue, salt, 0.62), u.hue, u.foe));
    const streak = f3(mix(salt, u.hue, u.foe));
    const cloth = f3(
      mix(
        mix(mix(paper, shape, flag), paper.mul(0.72), rush(34, 0.05, 0.72, 0).mul(0.5)),
        streak,
        rush(74, 0.085, 0.86, 200).mul(0.85),
      ),
    );

    const edge = f1(clamp(u.open.mul(4), 0, 1));
    const ruled = f3(
      mix(
        mix(mix(back, ink, strip(d, 0, 0.007).mul(edge)), u.trim, strip(d, 0.007, 0.019).mul(edge)),
        ink,
        strip(d, 0.019, 0.0225).mul(edge),
      ),
    );
    const streaked = f3(
      mix(
        ruled,
        salt,
        upto(f1(abs(off).sub(0.0032)))
          .mul(upto(f1(p.x.sub(u.line))))
          .mul(float(1).sub(edge))
          .mul(u.mute),
      ),
    );
    const field = f3(mix(streaked, mix(cloth, mix(salt, u.hue, u.foe.mul(0.9)), u.flash), inside));

    const at = (x: number, y: number): F1 => {
      const spot = clamp(screenCoordinate.xy.add(vec2(x, y).mul(size.y)), vec2(0, 0), size.sub(1));
      return isMachine(f1((ids.load(ivec2(spot)) as unknown as F4).w));
    };
    const body = at(0, 0);
    let ring = body;
    for (const [x, y, k] of AROUND) ring = f1(max(ring, at(x * k * RIM, y * k * RIM)));
    const zone = f1(
      upto(f1(off.add(half).negate())).mul(upto(f1(off.sub(half).sub(u.leap.mul(0.6))))),
    );
    const cast = f3(mix(field, ink.mul(0.6), at(-0.011, -0.013).mul(zone).mul(0.55)));
    const traced = f3(mix(cast, salt, ring.mul(zone)));
    const lit = f3(mix(ink.mul(0.7), figure, u.bare));
    const standing = f3(mix(traced, lit, body.mul(zone)));

    const e = f2(p.sub(u.eye));
    const [ea, ec] = [f1(e.x.mul(COS).add(e.y.mul(SIN))), f1(e.y.mul(COS).sub(e.x.mul(SIN)))];
    const beam = f1(
      exp(abs(ec).mul(-240))
        .mul(exp(abs(ea).mul(-7.5)))
        .mul(0.95)
        .add(
          exp(abs(ea).mul(-260))
            .mul(exp(abs(ec).mul(-26)))
            .mul(0.6),
        ),
    );
    const core = f1(exp(dot(e, e).mul(-2600)));
    const glare = f3(
      vec3(core)
        .add(mix(u.hue, salt, 0.5).mul(beam))
        .mul(u.glint),
    );
    return f4(
      vec4(
        float(1).sub(
          float(1)
            .sub(standing)
            .mul(float(1).sub(clamp(glare, 0, 1))),
        ) as unknown as Node<"vec3">,
        1,
      ),
    );
  }
}

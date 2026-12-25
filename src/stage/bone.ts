import {
  Fn,
  If,
  abs,
  clamp,
  cross,
  dFdx,
  dFdy,
  dot,
  float,
  floor,
  fract,
  length,
  mat3,
  max,
  mix,
  normalize,
  positionWorld,
  sign,
  smoothstep,
  step,
  texture,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import {
  either,
  f1,
  f2,
  f3,
  f4,
  grainTexture,
  lin,
  type F1,
  type F2,
  type F3,
  type F4,
  type V,
} from "#/render/index.ts";
import { FIBRE } from "./fibre.ts";

type Tint = readonly [number, number, number];

const AGED = {
  chalk: [0.94, 0.94, 0.94],
  ivory: [0.71, 0.69, 0.65],
  worn: [0.5, 0.45, 0.38],
  pit: [0.2, 0.16, 0.12],
  crack: [0.13, 0.1, 0.075],
} as const satisfies Record<string, Tint>;
const GROWN = {
  film: lin(0x857552),
  weed: lin(0x5c4c2c),
  crisp: lin(0x8d7446),
  foul: lin(0x352d24),
  scum: lin(0x7a664a),
  lime: lin(0xb9b09a),
  shell: lin(0xddd6c4),
  mouth: lin(0x3c342a),
};
const LIP = 0.14;
const SHELL = 0.46;

export interface Hide {
  base: F3;
  seat: F4;
  wear: F4;
  body: F3;
  normal: F3;
  faces: F3;
  lie: { at: F2; gx: F2; gy: F2 };
  sun: F3;
  dust: V;
}

interface Chart {
  at: F2;
  gx: F2;
  gy: F2;
}

export const boneness = (kind: F1): F1 =>
  f1(step(FIBRE.lying - 0.1, kind).mul(step(kind, FIBRE.upright + 0.1)));

const tone = ([r, g, b]: Tint): F3 => f3(vec3(r, g, b));
const held = {
  one: (n: unknown): F1 => f1((n as F1).toVar()),
  two: (n: unknown): F2 => f2((n as F2).toVar()),
  three: (n: unknown): F3 => f3((n as F3).toVar()),
  four: (n: unknown): F4 => f4((n as F4).toVar()),
};
const read = ({ at, gx, gy }: Chart, kx: number, ky = kx, aside: F2 | null = null): F4 => {
  const k = vec2(kx, ky);
  const spot = aside ? at.add(aside) : at;
  return f4(
    (texture(grainTexture(), spot.mul(k)) as unknown as { grad(a: unknown, b: unknown): F4 }).grad(
      gx.mul(k),
      gy.mul(k),
    ),
  );
};

function shells(at: F2): { far: F1; rel: F2; size: F1 } {
  const home = held.two(floor(at));
  const inside = held.two(at.sub(home));
  const best = held.four(vec4(9, 0, 0, 0));
  for (const [i, j] of [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => [x, y] as const))) {
    const cell = home.add(vec2(i, j));
    const p = held.three(fract(vec3(cell.x, cell.y, cell.x).mul(vec3(0.1031, 0.103, 0.0973))));
    p.addAssign(dot(p, p.yzx.add(33.33)));
    const dice = held.two(fract(p.xx.add(p.yz).mul(p.zy)));
    const size = held.one(mix(float(0.24), float(0.78), dice.x.mul(dice.y)));
    const rel = held.two(vec2(i, j).add(dice).sub(inside).negate().div(size));
    const far = held.one(length(rel));
    If(far.lessThan(best.x), () => {
      best.assign(vec4(far, rel, size));
    });
  }
  return { far: f1(best.x), rel: f2(best.yz), size: f1(best.w) };
}

export function bone(o: Hide): { color: F3; normal: F3; rough: F1 } {
  const drawn = Fn(() => {
    const color = held.three(o.body);
    const lean = held.three(o.normal);
    const rough = held.one(float(0.86));
    const wear = held.four(o.wear);
    const base = held.three(o.base);
    const offs = held.two(o.seat.xy.sub(0.5).mul(FIBRE.across));
    const along = held.one(o.seat.z.mul(FIBRE.along));
    const tide = held.one(o.seat.w.mul(FIBRE.tide));
    const faces = held.three(normalize(o.faces));
    const [px, py] = [held.three(dFdx(positionWorld)), held.three(dFdy(positionWorld))];
    const [ox, oy] = [held.two(dFdx(offs)), held.two(dFdy(offs))];
    const [lx, ly] = [held.one(dFdx(along)), held.one(dFdy(along))];
    const lie = { at: held.two(o.lie.at), gx: held.two(o.lie.gx), gy: held.two(o.lie.gy) };
    If(boneness(f1(wear.w)).greaterThan(0.5), () => {
      const flat = abs(faces);
      const lying = step(wear.w, (FIBRE.lying + FIBRE.plate) / 2);
      const upright = step((FIBRE.plate + FIBRE.upright) / 2, wear.w);
      const levelled = held.one(
        either(
          lying.greaterThan(0.5),
          step(0.7, flat.y),
          either(upright.greaterThan(0.5), step(flat.x, flat.z), step(abs(offs.x), abs(offs.y))),
        ),
      );
      const across = (v: F2): F1 => f1(mix(v.y, v.x, levelled));
      const chart = (of: (off: F2, run: F1) => unknown): Chart => ({
        at: held.two(of(offs, along)),
        gx: held.two(of(ox, lx)),
        gy: held.two(of(oy, ly)),
      });
      const fibre = chart((off, run) => vec2(across(off), run));
      const drift = chart((off, run) =>
        vec2(off.x.add(off.y.mul(0.73)), run.add(off.x.mul(0.31)).sub(off.y.mul(0.4))),
      );
      const hang = chart((off, run) => mix(vec2(across(off), run), vec2(run, off.y), lying));

      const [r1, r2] = [held.three(cross(py, lean)), held.three(cross(lean, px))];
      const turn = held.one(dot(px, r1));
      const rise = (x: F1, y: F1): F3 =>
        held.three(
          r1
            .mul(x)
            .add(r2.mul(y))
            .div(max(abs(turn), 1e-6))
            .mul(sign(turn)),
        );

      const wide = held.four(read(drift, 0.017));
      const near = held.four(read(drift, 0.085));
      const threads = held.one(read(fibre, 0.06, 0.0042).y);
      const pores = held.one(smoothstep(0.5, 0.34, read(lie, 0.21).y));
      const up = held.one(clamp(faces.y, 0, 1));

      const jog = held.two(vec2(near.w.sub(0.5).mul(0.9), 0));
      const deep = read(fibre, 0.0115, 0.0036, jog).z;
      const beside = read(fibre, 0.0115, 0.0036, f2(jog.add(vec2(LIP, 0)))).z;
      const parted = (z: unknown): F1 => f1(smoothstep(0.18, 0.6, f1(z)));
      const split = held.one(parted(deep));
      const hairline = held.one(smoothstep(0.25, 0.85, read(fibre, 0.037, 0.0115, jog).z));

      const peel = held.one(float(0.7).sub(wear.z.mul(0.3)));
      const flaked = (x: unknown): F1 => f1(smoothstep(peel, peel.add(0.035), f1(x)));
      const lamina = held.one(read(fibre, 0.045, 0.0105).x);
      const shed = held.one(flaked(lamina));
      const bare = held.one(
        smoothstep(0.62, 0.8, wear.z.add(near.x.sub(0.5).mul(0.55)).add(lamina.sub(0.5).mul(0.5))),
      );

      const bleached = smoothstep(0.3, 0.7, wide.x.add(up.sub(0.4).mul(0.25)));
      const c = held.three(
        base
          .mul(mix(tone(AGED.ivory), tone(AGED.chalk), bleached))
          .mul(up.mul(-0.14).add(1))
          .mul(threads.sub(0.5).mul(0.2).add(near.x.sub(0.5).mul(0.2)).add(1)),
      );
      const coat = (to: unknown, amount: unknown): void => {
        c.assign(mix(c, f3(to), f1(amount)));
      };
      const spongy = (deepness: number): F3 =>
        f3(base.mul(mix(tone(AGED.worn), tone(AGED.pit), pores.mul(deepness))));
      coat(spongy(0.5).mul(threads.add(0.5)), shed.mul(0.7));
      coat(spongy(1), bare.mul(0.8));
      c.mulAssign(mix(float(1), float(0.5), wear.y));

      const drip = read(hang, 0.071, 0.0052).x.sub(0.5).mul(up.oneMinus());
      const shaded = held.one(smoothstep(0.35, -0.5, dot(lean, o.sun)));
      const film = held.one(
        smoothstep(1.05, 0.2, tide.add(near.x.sub(0.5).mul(0.5)).add(drip.mul(0.9)))
          .mul(mix(float(0.45), float(0.72), shaded))
          .mul(up.oneMinus().mul(0.75).add(0.25)),
      );
      coat(c.mul(0.3).add(tone(GROWN.film).mul(near.x.mul(0.5).add(0.3))), film);
      const shore = abs(tide.add(near.x.sub(0.5).mul(0.1)).add(wide.x.sub(0.5).mul(0.12)).sub(1));
      coat(c.mul(tone(GROWN.scum).add(0.12)), smoothstep(0.075, 0, shore).mul(near.w.mul(0.9)));

      coat(base.mul(tone(AGED.crack)), hairline.mul(0.6));
      coat(base.mul(tone(AGED.crack)), split.mul(0.9));

      const tangle = held.one(smoothstep(0.4, 0.52, read(hang, 0.047, 0.0031).x));
      const holdfast = read(hang, 0.13, 0.0007).x.sub(0.5).mul(0.55).add(1.02);
      const drop = held.one(holdfast.sub(tide));
      const reach = read(hang, 0.19, 0.0009)
        .z.mul(0.35)
        .add(read(hang, 0.11, 0.0009).x.mul(0.9));
      const thin = held.one(clamp(drop.div(max(reach, 0.12)), 0, 1));
      const strand = held.one(read(hang, 0.33, 0.0036).x.sub(thin.mul(thin).mul(0.22).add(0.45)));
      const ribbon = held.one(
        smoothstep(0, 0.035, strand)
          .mul(smoothstep(0, 0.035, drop))
          .mul(smoothstep(1, 0.93, thin))
          .mul(tangle)
          .mul(up.oneMinus()),
      );
      const frond = mix(tone(GROWN.crisp), tone(GROWN.weed), smoothstep(0.02, 0.09, strand));
      coat(frond.mul(threads.mul(0.8).add(0.5)), ribbon.mul(0.9));

      const bed = held.one(
        read(drift, 0.029)
          .x.add(shaded.mul(0.05))
          .add(near.x.sub(0.5).mul(0.3))
          .mul(smoothstep(0.02, 0.2, tide))
          .mul(smoothstep(1, 0.8, tide)),
      );
      const bulge = held.two(vec2(0, 0));
      If(bed.greaterThan(0.54), () => {
        const { far, rel, size } = shells(f2(lie.at.div(SHELL)));
        const close = smoothstep(0.34, 0.1, length(lie.gx).add(length(lie.gy)));
        const dense = smoothstep(0.55, 0.68, bed);
        const cone = held.one(smoothstep(1, 0.82, far).mul(step(size, dense.mul(0.6).add(0.3))));
        const mouth = smoothstep(0.4, 0.26, far);
        coat(tone(GROWN.lime).mul(near.w.mul(0.5).add(0.45)), dense.mul(0.55));
        coat(c.mul(0.45), smoothstep(1.3, 1, far).mul(cone.oneMinus()).mul(dense).mul(close));
        coat(
          mix(tone(GROWN.shell).mul(size.mul(0.3).add(0.78)), tone(GROWN.mouth), mouth.mul(0.85)),
          cone.mul(close),
        );
        bulge.assign(rel.mul(cone).mul(mouth.oneMinus()).mul(close));
      });

      const foul = held.one(smoothstep(0.3, 0, tide.add(near.x.sub(0.5).mul(0.4))));
      coat(tone(GROWN.foul), foul.mul(0.78));
      const silt = smoothstep(0.78, 0.97, up).mul(
        smoothstep(0.5, 0.62, wide.x.mul(0.5).add(near.x.mul(0.5))),
      );
      coat(tone(o.dust).mul(0.8), silt.mul(0.55));

      const sunk = split
        .sub(parted(beside))
        .mul(0.7)
        .add(shed.sub(flaked(read(fibre, 0.045, 0.0105, f2(vec2(LIP, 0))).x)).mul(0.7));
      const domed = rise(f1(lie.gx.x), f1(lie.gy.x))
        .mul(bulge.x)
        .add(rise(f1(lie.gx.y), f1(lie.gy.y)).mul(bulge.y));
      lean.assign(
        normalize(lean.sub(rise(f1(fibre.gx.x), f1(fibre.gy.x)).mul(sunk)).add(domed.mul(0.8))),
      );
      rough.assign(mix(float(0.8), float(0.95), max(bare, max(film, foul))));
      color.assign(c);
    });
    return mat3(color, lean, vec3(rough, 0, 0));
  })().toVar() as unknown as { element(i: number): F3 };
  return { color: drawn.element(0), normal: drawn.element(1), rough: f1(drawn.element(2).x) };
}

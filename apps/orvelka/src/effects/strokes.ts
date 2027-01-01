import {
  abs,
  atan,
  cameraPosition,
  clamp,
  cross,
  dFdx,
  dFdy,
  float,
  floor,
  fract,
  fwidth,
  length,
  max,
  min,
  mix,
  mod,
  normalize,
  sin,
  smoothstep,
  step,
  texture,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import type { Mesh, Vector3 } from "three/webgpu";
import {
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
import type { Peek } from "./peek.ts";
import { Weave, bearing, type Spot } from "./weave.ts";

export const LINE = {
  ray: 0,
  code: 1,
  skip: 2,
  twin: 3,
  talon: 4,
  bead: 5,
  rule: 6,
  rope: 7,
  smoke: 8,
  pair: 9,
  furrow: 22,
} as const;
export const HEAD = {
  sail: 10,
  flag: 11,
  anchor: 12,
  shell: 13,
  bubble: 14,
  lens: 15,
  stone: 16,
  star: 17,
  dart: 18,
  whirl: 19,
  bow: 20,
  floats: 21,
} as const;

export const CODE = 19;
export const HOP = 20;
export const FADES = 110;
const SPILL = 1.4;
const TAIL = 3.2;
const BEAD = 3.4;
const RULE = 6;
const LAY = 1.7;

const WHITE = vec3(4.6, 4.3, 3.9);
const GLOWING = vec3(7.5, 2.9, 0.62);
const RED_HOT = vec3(2.1, 0.5, 0.05);
const WHITE_HOT = vec3(5.4, 3.3, 1.2);

export interface Knot extends Spot {
  run: number;
}
export type Along<T> = (t: number, k: Knot) => T;

const formOf = (kind: number, seed: number): number =>
  kind + 0.05 + 0.9 * (seed - Math.floor(seed));
const band = (v: F1, a: number, b: number, soft: F1): F1 =>
  f1(smoothstep(float(a).sub(soft), float(a).add(soft), v)).mul(
    smoothstep(float(b).add(soft), float(b).sub(soft), v),
  );
const stroke = (gap: F1, half: number, soft: F1): F1 =>
  f1(smoothstep(float(half).add(soft), float(half).sub(soft), gap));

export class Strokes {
  readonly mesh: Mesh;
  private readonly weave: Weave<4>;

  constructor(limit: number, air: Air, sides: Sides, peek: Peek, order: number) {
    const w = new Weave(limit, 4, order);
    const [A, B, C, D] = [w.row(0), w.row(1), w.row(2), w.row(3)];
    const to = f3(cameraPosition.sub(A.xyz));
    const far = f1(max(length(to), 0.01));
    const view = f3(to.div(far));
    const form = f1(floor(D.z));
    const lying = form.equal(LINE.furrow);
    const side = f3(
      normalize(cross(B.xyz, either3(lying, vec3(0, 1, 0), view)).add(vec3(0.00001, 0.00002, 0))),
    );
    const rise = f3(cross(view, side));
    const at = f3(A.xyz.add(side.mul(A.w.mul(B.w))).add(rise.mul(D.y)));
    const m = w.material;
    m.positionNode = at;
    const tone = f4(varying(vec4(sides.read(f3(C.xyz)), C.w), "vStroke"));
    const air4 = f4(
      varying(
        vec4(float(1).sub(air.fade(at).mul(0.6)), smoothstep(7, 24, far), peek.through(at), far),
        "vStrokeAir",
      ),
    );
    const seed = f1(D.z.sub(form));
    const is = (n: number): unknown => form.equal(n);
    const [a, x, wide, heat] = [f1(B.w), f1(D.x), f1(A.w), f1(abs(D.w))];
    const pale = f3(either3(D.w.lessThan(0), WHITE_HOT, WHITE));
    const flank = f1(abs(a));

    const across = f1(a.mul(wide));
    const px = f1(max(length(vec2(dFdx(across), dFdy(across))), 0.0001));
    const hop = f1(abs(sin(x.mul(Math.PI / HOP))));
    const miss = either(
      is(LINE.skip),
      a.sub(hop.mul(0.86)),
      either(
        is(LINE.twin),
        flank.sub(0.8),
        either(is(LINE.talon), min(flank, abs(flank.sub(0.74))), a),
      ),
    );
    const off = f1(miss.mul(wide));
    const slope = f1(max(length(vec2(dFdx(off), dFdy(off))), 0.0001));
    const gap = f1(abs(off).div(slope).mul(px));
    const string = f1(abs(sin(x.mul(Math.PI / BEAD))));
    const thick = either(
      form.lessThan(1.5),
      wide,
      either(
        is(LINE.bead),
        wide.mul(string.mul(string).mul(0.7).add(0.3)),
        max(float(0.36), px.mul(2.3)).mul(either(is(LINE.skip), hop.mul(1.5).add(0.12), 1)),
      ),
    );
    const s = f1(gap.div(thick));
    const fleck = f1(
      texture(grainTexture(), vec2(x.mul(0.011).add(seed.mul(7.3)), seed.mul(3.1))).y,
    );
    const worn = f1(clamp(tone.w.mul(1.3).sub(fleck.mul(tone.w.oneMinus()).mul(0.55)), 0, 1));
    const beat = f1(fract(x.div(CODE)));
    const soft = f1(fwidth(x).div(CODE).clamp(0.004, 0.06));
    const middle = either(beat.lessThan(0.58), 0.27, 0.74);
    const lasts = f1(
      smoothstep(1, 0.86, tone.w.oneMinus().add(beat.sub(middle).mul(CODE / FADES))),
    );
    const morse = f1(
      band(beat, 0.04, 0.5, soft)
        .add(band(beat, 0.65, 0.83, soft))
        .mul(lasts),
    );
    const kept = either(is(LINE.code), morse, worn);
    const glow = f1(power(clamp(float(1).sub(s), 0, 1), 1.35).mul(kept));
    const wick = f1(smoothstep(0.62, 0.3, s).mul(kept).mul(heat));
    const lineC = f3(tone.xyz.mul(glow.mul(1.25)).add(pale.mul(wick)));
    const lineA = f1(clamp(glow.mul(0.96).add(wick), 0, 1));

    const grid = f1(fwidth(x));
    const notch = f1(x.div(RULE).add(0.5));
    const tick = f1(
      smoothstep(
        max(float(0.5), grid.mul(1.3)),
        max(float(0.16), grid.mul(0.4)),
        abs(fract(notch).sub(0.5)).mul(RULE),
      ),
    );
    const major = mod(floor(notch), 5).lessThan(0.5);
    const long = either(major, 0.98, 0.5);
    const scale = f1(
      tick
        .mul(step(0, a))
        .mul(smoothstep(long, long.sub(0.1), a))
        .mul(smoothstep(RULE * 0.5, RULE * 0.24, grid)),
    );
    const hair = f1(smoothstep(px.mul(2.1), px.mul(0.7), abs(across)));
    const ruleC = f3(
      tone.xyz
        .mul(max(hair, scale).mul(1.5))
        .add(WHITE.mul(hair.mul(heat).add(scale.mul(heat).mul(0.35)))),
    );
    const ruleA = f1(max(hair, scale.mul(0.9)));

    const lay = f1(fract(x.div(LAY).add(a.mul(0.55))));
    const strand = f1(smoothstep(0.04, 0.3, lay).mul(smoothstep(0.96, 0.7, lay)));
    const hem = f1(smoothstep(0.62, 0.86, flank));
    const ropeA = f1(smoothstep(1, 0.88, flank).mul(smoothstep(0, 0.2, tone.w)));
    const ropeC = f3(
      mix(
        mix(vec3(0.16, 0.1, 0.07), vec3(1.05, 0.92, 0.7), strand).mul(
          float(1.05).sub(a.mul(a).mul(0.6)),
        ),
        tone.xyz,
        hem.mul(0.85),
      ).mul(ropeA),
    );

    const billow = f4(
      texture(
        grainTexture(),
        vec2(x.mul(0.017).add(seed.mul(5.3)), a.mul(0.12).add(seed.mul(3.7))),
      ),
    );
    const curl = f1(
      texture(grainTexture(), vec2(x.mul(0.052).add(seed.mul(9.1)), a.mul(0.31).add(seed))).w,
    );
    const lump = f1(billow.x.mul(0.62).add(curl.mul(0.38)));
    const reach = f1(either(is(LINE.pair), abs(flank.sub(0.66)).div(0.34).min(1), flank));
    const dense = f1(
      smoothstep(
        0.2,
        0.56,
        float(1)
          .sub(power(reach, 1.7))
          .mul(0.86)
          .add(lump.sub(0.5).mul(1.5))
          .sub(tone.w.oneMinus().mul(0.62)),
      ).mul(smoothstep(1, 0.8, flank)),
    );
    const facing = f1(smoothstep(0.28, 0.78, lump.add(a.mul(0.12))));
    const daylight = f3(
      air.sky
        .mul(0.8)
        .add(air.bounce.mul(0.3))
        .add(air.light.mul(facing.mul(0.62).add(0.12))),
    );
    const smokeA = f1(
      dense
        .mul(clamp(tone.w.mul(2), 0, 1))
        .mul(float(0.94).sub(air4.z.mul(either(is(LINE.pair), 0.1, 0.4)))),
    );
    const smokeC = f3(
      tone.xyz
        .mul(daylight)
        .mul(smoothstep(1, 0.25, reach).mul(0.62).add(0.38))
        .add(GLOWING.mul(heat.mul(heat)).mul(float(1).sub(reach)).mul(lump.add(0.3)))
        .mul(smokeA),
    );

    const grit = f1(
      texture(grainTexture(), vec2(x.mul(0.019).add(seed.mul(5.3)), a.mul(0.24).add(seed))).w,
    );
    const crumb = f1(
      texture(grainTexture(), vec2(x.mul(0.071).add(seed.mul(2.7)), a.mul(0.62).add(seed.mul(9))))
        .x,
    );
    const torn = f1(flank.add(grit.sub(0.5).mul(0.7)).add(crumb.sub(0.5).mul(0.42)));
    const crust = f1(smoothstep(0.42, 0.62, torn).mul(smoothstep(1, 0.76, torn)));
    const bed = f1(smoothstep(0.62, 0.4, torn));
    const molten = f1(smoothstep(0.3, 0.02, torn).mul(heat));
    const furrowA = f1(clamp(crust.mul(0.86).add(bed.mul(0.58)).add(molten), 0, 1).mul(tone.w));
    const furrowC = f3(
      tone.xyz
        .mul(air.sky.mul(0.8).add(air.light.mul(0.72)))
        .mul(crust.mul(0.9))
        .add(GLOWING.mul(molten))
        .add(WHITE_HOT.mul(molten.mul(molten)))
        .mul(tone.w),
    );

    const [u, v] = [a, x];
    const r = f1(length(vec2(u, v)));
    const [du, dv] = [f1(fwidth(u)), f1(fwidth(v))];
    const dr = f1(max(du, dv));
    const wing = f1(
      min(float(1).sub(v).mul(0.5).sub(flank), flank.sub(float(-0.12).sub(v).mul(0.66))),
    );
    const sailA = f1(smoothstep(0, du.mul(1.5), wing));
    const sailH = f1(smoothstep(0.1, 0.26, wing));
    const pane = f1(float(0.96).sub(flank).sub(abs(v)));
    const flagA = f1(smoothstep(0, du.mul(1.4), pane));
    const flagH = f1(smoothstep(0.1, 0.18, pane).mul(smoothstep(du.negate(), du, u)));
    const arm = f1(abs(length(vec2(u, v.sub(0.08))).sub(0.8)));
    const fluke = f1(smoothstep(-0.12, 0.02, v));
    const iron = f1(
      min(
        min(
          max(flank, smoothstep(0.66, 0.95, abs(v.sub(0.06))).mul(0.5)),
          max(abs(v.add(0.4)), smoothstep(0.5, 0.66, flank).mul(0.5)),
        ),
        min(
          arm.sub(smoothstep(0.35, 0.05, v).mul(0.05)).add(fluke.oneMinus().mul(0.5)),
          abs(length(vec2(u, v.add(0.82))).sub(0.14)).add(0.04),
        ),
      ),
    );
    const anchorA = stroke(iron, 0.15, dr);
    const anchorH = f1(smoothstep(0.085, 0.02, iron));
    const ringOf = (at: number, half: number): F1 =>
      f1(smoothstep(max(float(half), dr.mul(1.3)), dr.mul(0.3), abs(r.sub(at))));
    const y = f1(D.y.div(wide).mul(SPILL));
    const w1 = f1(flank.mul(SPILL));
    const taper = f1(clamp(y.negate().div(TAIL), 0, 1));
    const drop = f1(
      either(
        y.greaterThan(0),
        length(vec2(w1, y)),
        w1.div(max(float(1).sub(power(taper, 1.5)), 0.03)).add(taper.mul(taper)),
      ),
    );
    const shellR = f1(
      smoothstep(SPILL, 1.02, drop)
        .mul(smoothstep(0.74, 1, drop))
        .mul(power(float(1).sub(taper), 1.4)),
    );
    const shellH = f1(smoothstep(1, 0.72, drop));
    const forge = f3(mix(RED_HOT, WHITE_HOT, smoothstep(0.62, 0.06, drop)));
    const bubbleR = ringOf(0.8, 0.17);
    const bubbleH = f1(
      smoothstep(0.3, 0.06, length(vec2(u.add(0.3), v.sub(0.42)))).add(
        smoothstep(0.84, 0.6, r).mul(0.1),
      ),
    );
    const lensR = f1(max(ringOf(0.86, 0.12), ringOf(0.52, 0.07).mul(0.8)));
    const lensH = f1(smoothstep(0.3, 0.12, r));
    const stoneR = f1(smoothstep(1, float(1).sub(dr.mul(1.6)), r));
    const stoneH = f1(smoothstep(0.72, 0.46, r));
    const point = f1(power(flank, 0.55).add(power(f1(abs(v)), 0.55)));
    const starR = f1(smoothstep(1, 0.86, point));
    const starH = f1(smoothstep(0.86, 0.6, point));
    const blade = f1(flank.add(power(f1(abs(v)), 1.6)));
    const dartR = f1(smoothstep(1, float(1).sub(du.mul(1.6)), blade));
    const dartH = f1(smoothstep(0.66, 0.36, blade));
    const swirl = f1(
      abs(
        fract(
          atan(v, u)
            .div(Math.PI * 2)
            .mul(2)
            .add(r.mul(1.35))
            .sub(seed.mul(4)),
        ).sub(0.5),
      ),
    );
    const arms = f1(smoothstep(0.1, 0.34, swirl).mul(smoothstep(1, 0.86, r)));
    const whirlR = f1(smoothstep(1, float(1).sub(dr.mul(1.6)), r));
    const whirlH = f1(max(smoothstep(0.3, 0.12, r), arms.mul(smoothstep(0.92, 0.7, r)).mul(0.6)));
    const crest = f1(flank.sub(power(clamp(float(1).sub(v).mul(0.5), 0, 1), 0.52).mul(0.86)));
    const spume = f1(
      texture(grainTexture(), vec2(v.mul(0.16).add(seed.mul(3)), a.mul(0.22).add(seed))).x,
    );
    const back = f1(float(1).sub(v).mul(0.5));
    const bowA = f1(
      smoothstep(back.mul(0.16).add(0.07), 0.02, abs(crest))
        .add(
          smoothstep(-0.6, 0, crest)
            .mul(smoothstep(0.02, -0.02, crest))
            .mul(spume)
            .mul(0.45),
        )
        .mul(smoothstep(1, 0.45, back.add(spume.sub(0.5).mul(0.7)))),
    );
    const pole = f1(abs(flank.sub(0.84)).div(max(float(0.1), du.mul(1.2))));
    const pod = f1(band(v, -0.62, 0.34, f1(float(0.2))));
    const floatsA = f1(smoothstep(1.5, 0.6, pole).mul(pod));
    const floatsH = f1(smoothstep(0.75, 0.2, pole).mul(pod));
    const pick = (parts: readonly (readonly [number, F1])[]): F1 =>
      parts.reduceRight((rest, [n, k]) => either(is(n), k, rest), f1(float(0)));
    const shape = pick([
      [HEAD.sail, sailA],
      [HEAD.flag, flagA],
      [HEAD.anchor, anchorA],
      [HEAD.shell, shellR],
      [HEAD.bubble, bubbleR],
      [HEAD.lens, lensR],
      [HEAD.stone, stoneR],
      [HEAD.star, starR],
      [HEAD.dart, dartR],
      [HEAD.whirl, whirlR],
      [HEAD.bow, bowA],
      [HEAD.floats, floatsA],
    ]);
    const lit = pick([
      [HEAD.sail, sailH],
      [HEAD.flag, flagH],
      [HEAD.anchor, anchorH],
      [HEAD.shell, shellH],
      [HEAD.bubble, bubbleH],
      [HEAD.lens, lensH],
      [HEAD.stone, stoneH],
      [HEAD.star, starH],
      [HEAD.dart, dartH],
      [HEAD.whirl, whirlH],
      [HEAD.bow, f1(float(0))],
      [HEAD.floats, floatsH],
    ]);
    const blaze = f3(either3(is(HEAD.shell), forge, pale));
    const headC = f3(
      tone.xyz
        .mul(shape.mul(1.2))
        .mul(float(1).sub(clamp(lit.mul(heat), 0, 1).mul(0.6)))
        .add(blaze.mul(lit).mul(heat)),
    );
    const headA = f1(clamp(shape.mul(0.94).add(lit.mul(min(heat, 1))), 0, 1));

    const colour = f3(
      either3(
        form.lessThan(5.5),
        lineC,
        either3(
          is(LINE.rule),
          ruleC.mul(tone.w),
          either3(
            is(LINE.rope),
            ropeC,
            either3(form.lessThan(9.5), smokeC, either3(lying, furrowC, headC.mul(tone.w))),
          ),
        ),
      ),
    );
    const cover = either(
      form.lessThan(5.5),
      lineA,
      either(
        is(LINE.rule),
        ruleA.mul(tone.w),
        either(
          is(LINE.rope),
          ropeA,
          either(form.lessThan(9.5), smokeA, either(lying, furrowA, headA.mul(tone.w))),
        ),
      ),
    );
    const force = f1(air4.x.mul(air4.y));
    m.outputNode = vec4(colour.mul(force), cover.mul(force)) as unknown as F4;
    this.weave = w;
    this.mesh = w.mesh;
  }

  begin(): void {
    this.weave.begin();
  }

  line(
    kind: number,
    seed: number,
    pts: readonly Knot[],
    color: V,
    wide: Along<number>,
    alpha: Along<number>,
    heat: Along<number> = () => 0,
  ): void {
    const j = this.weave.strip(pts.length, 2);
    if (j < 0) return;
    pts.forEach((k, i) => {
      const t = i / (pts.length - 1);
      this.weave.rung(j + i * 8, k, wide(t, k), bearing(pts, i), color, alpha(t, k));
      this.mark(j + i * 8, k.run, 0, formOf(kind, seed), heat(t, k));
    });
  }

  head(
    kind: number,
    p: Spot,
    dir: Vector3,
    wide: number,
    long: number,
    color: V,
    alpha: number,
    heat: number,
    { lag = 0, phase = 0.5 }: { lag?: number; phase?: number } = {},
  ): void {
    if (alpha <= 0) return;
    const j = this.weave.strip(2, 2);
    if (j < 0) return;
    [-1, 1].forEach((end, i) => {
      this.weave.rung(j + i * 8, p, wide, [dir.x, dir.y, dir.z], color, alpha);
      this.mark(j + i * 8, end, (end - lag) * long, formOf(kind, phase), heat);
    });
  }

  private mark(start: number, run: number, fore: number, form: number, heat: number): void {
    const by = this.weave.rows[3];
    for (const j of [start, start + 4]) {
      by[j] = run;
      by[j + 1] = fore;
      by[j + 2] = form;
      by[j + 3] = heat;
    }
  }

  end(): void {
    this.weave.end();
  }
}

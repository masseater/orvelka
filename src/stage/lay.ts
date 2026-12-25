import { abs, clamp, exp, float, floor, fract, min, mix, sin, smoothstep, vec3 } from "three/tsl";
import { f1, f3, lin, type F1, type F2, type F3, type F4 } from "#/render/index.ts";

interface Bed {
  low: number;
  high: number;
  patch: number;
  relief: number;
}
export interface Crust extends Bed {
  kind: "crust";
  brine: [fresh: number, amber: number, pink: number];
  salt: number;
  road: number;
  rust: number;
}
export interface Slab extends Bed {
  kind: "slab";
  hull: number;
  older: number;
  sand: number;
  algae: number;
  water: number;
  line: number;
  walk: number;
  rust: number;
}
export interface Silt extends Omit<Bed, "patch"> {
  kind: "silt";
  clay: number;
  beds: readonly (readonly [level: number, half: number, hue: number])[];
  drift: number;
  foul: number;
  mould: number;
  creek: number;
  pool: number;
}
export type SoilLook = Crust | Slab | Silt;

export interface Field {
  at: F2;
  away: F1;
  near: F1;
  wide: F4;
  fine: F4;
  tone: F1;
  shape: F4;
  lie: F4;
  shore: F1;
  ripples(wet: F1, gust: F1): F2;
}
export interface Lay {
  color: F3;
  rough: F1;
  plates: F1;
  lean?: F2;
  mirror?: F1;
  sway?: F1;
  ripple?: F2;
}

export const SPARKLE = 3;

export const tint = (hex: number): F3 => f3(vec3(...lin(hex)));
export const bell = (d: unknown, wide: number): F1 =>
  f1(exp(f1(d).div(wide).mul(f1(d).div(wide)).negate()));

export const base = (o: Bed, { wide, tone }: Field): F3 => {
  const col = mix(tint(o.low), tint(o.high), smoothstep(0.22, 0.78, tone));
  return f3(
    mix(col, tint(o.patch), smoothstep(0.4, 0.28, wide.w.add(tone.sub(0.5).mul(0.08))).mul(0.55)),
  );
};

export const cast = (a: F1, b: F1): F1 => f1(fract(sin(a.mul(41.3).add(b.mul(17.7))).mul(9631.7)));

export const stripe = (off: F1, half: F1 | number, blur: F1): F1 => {
  const wide = f1(typeof half === "number" ? float(half) : half);
  return f1(
    clamp(wide.add(blur.mul(0.5)).sub(off).div(blur), 0, 1).mul(min(wide.mul(2).div(blur), 1)),
  );
};

export const beat = (x: F1, pitch: number): F1 => f1(abs(fract(x.div(pitch)).sub(0.5)).mul(pitch));

export const tile = (x: F1, pitch: number): F1 => f1(floor(x.div(pitch).add(0.5)));

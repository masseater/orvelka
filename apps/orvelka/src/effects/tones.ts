import { Matrix3, Vector3 } from "three/webgpu";
import { TEAM, lin, type V } from "#/render/index.ts";

const CONES = new Matrix3().set(
  0.4122214708,
  0.5363325363,
  0.0514459929,
  0.2119034982,
  0.6806995451,
  0.1073969566,
  0.0883024619,
  0.2817188376,
  0.6299787005,
);
const EYE = new Matrix3().set(
  0.2104542553,
  0.793617785,
  -0.0040720468,
  1.9779984951,
  -2.428592205,
  0.4505937099,
  0.0259040371,
  0.7827717662,
  -0.808675766,
);
const [CONES_BACK, EYE_BACK] = [CONES, EYE].map((m) => m.clone().invert()) as [Matrix3, Matrix3];
export const APART = 0.1;
const TURN = Math.PI / 36;

const seen = (tone: V): Vector3 => {
  const { x, y, z } = new Vector3(...tone).applyMatrix3(CONES);
  return new Vector3(Math.cbrt(x), Math.cbrt(y), Math.cbrt(z)).applyMatrix3(EYE);
};
const shown = (eye: Vector3): V => {
  const { x, y, z } = eye.clone().applyMatrix3(EYE_BACK);
  const { x: r, y: g, z: b } = new Vector3(x ** 3, y ** 3, z ** 3).applyMatrix3(CONES_BACK);
  return [Math.max(0, r), Math.max(0, g), Math.max(0, b)];
};

export const gapOf = (a: V, b: V): number => seen(a).distanceTo(seen(b));
export const sidesNow = (): [own: V, foe: V] => [lin(TEAM[0].shot), lin(TEAM[1].shot)];

export function asideOf(tone: V, sides: readonly V[]): V {
  const near = sides.toSorted((a, b) => gapOf(tone, a) - gapOf(tone, b))[0]!;
  const [own, side] = [seen(tone), seen(near)];
  const way = Math.sign(side.y * own.z - side.z * own.y) || 1;
  const deep = Math.hypot(own.y, own.z);
  const from = Math.atan2(own.z, own.y);
  for (let k = 0; k < 36; k++) {
    const a = from + way * TURN * k;
    const next = k ? shown(new Vector3(own.x, Math.cos(a) * deep, Math.sin(a) * deep)) : tone;
    if (sides.every((s) => gapOf(next, s) >= APART)) return next;
  }
  return tone;
}

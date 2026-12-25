export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];
type Fresh = [x: number, y: number, z: number];

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (v: V3): V3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const gain = (v: V3, k: number): Fresh => [v[0] * k, v[1] * k, v[2] * k];
export const xyz = (p: { x: number; y: number; z: number }): Fresh => [p.x, p.y, p.z];
export const center = (list: readonly V3[]): Fresh => {
  const sum = list.reduce<Fresh>((q, p) => [q[0] + p[0], q[1] + p[1], q[2] + p[2]], [0, 0, 0]);
  return gain(sum, 1 / list.length);
};

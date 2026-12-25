import type { V2 } from "#/vec.ts";

export interface Spot {
  shore: number;
  kind: number;
  way: number;
  stain: number;
}

export interface Around {
  way: number;
  iron: number;
  hill: number;
  gap: number;
  pile: number;
}

export interface Plan {
  ways: readonly (readonly V2[])[];
  piles?: readonly (readonly V2[])[];
  wind?: V2;
  spot(x: number, z: number, o: Around): Spot;
}

export const chance = (i: number, k: number, salt: number): number => {
  let h = Math.imul(i, 374761393) ^ Math.imul(k, 668265263) ^ Math.imul(salt, 2147483629);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const smooth = (t: number): number => t * t * (3 - 2 * t);
export const ease = (a: number, b: number, x: number): number =>
  smooth(Math.min(1, Math.max(0, (x - a) / (b - a))));

export const roll = (x: number, z: number, size: number, salt: number): number => {
  const [u, v] = [x / size, z / size];
  const [i, k] = [Math.floor(u), Math.floor(v)];
  const [a, b] = [smooth(u - i), smooth(v - k)];
  const top = chance(i, k, salt) * (1 - a) + chance(i + 1, k, salt) * a;
  const foot = chance(i, k + 1, salt) * (1 - a) + chance(i + 1, k + 1, salt) * a;
  return (top * (1 - b) + foot * b) * 2 - 1;
};

export const curved = (path: readonly V2[]): V2[] =>
  path.flatMap((p, i) => {
    const [o, q, r] = [path[i - 1] ?? p, path[i + 1], path[i + 2] ?? path[i + 1]];
    if (!q || !r) return [p];
    return Array.from({ length: 6 }, (_, k): V2 => {
      const t = k / 6;
      const along = (n: 0 | 1): number =>
        0.5 *
        (2 * p[n] +
          (q[n] - o[n]) * t +
          (2 * o[n] - 5 * p[n] + 4 * q[n] - r[n]) * t * t +
          (3 * p[n] - o[n] - 3 * q[n] + r[n]) * t ** 3);
      return [along(0), along(1)];
    });
  });

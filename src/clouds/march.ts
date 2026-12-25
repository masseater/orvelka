import { FORMATIONS, type Formation } from "./formations.ts";
import { hashed } from "./grain.ts";

export interface Patch {
  name: string;
  sun: readonly [number, number, number];
  n: number;
  fold: number;
  top: number;
  rows: number;
}

const BEAM = [
  [12, 24],
  [44, 40],
  [104, 80],
  [224, 160],
  [464, 320],
  [944, 640],
  [1900, 1300],
] as const;
const SPLIT = [
  [0.46, 1],
  [0.3, 0.26],
  [0.24, 0.06],
] as const;
const SHUT = 0.012;
const OVER = 160;
const UNDER = 90;

const raised = new Map<string, Formation>();
const formation = ({ name, sun }: Patch): Formation => {
  const old = raised.get(name);
  if (old) return old;
  const flat = Math.hypot(sun[0], sun[2]);
  const made = FORMATIONS[name]!([sun[0] / flat, sun[2] / flat], sun[1] / flat);
  raised.set(name, made);
  return made;
};

function beamed(
  f: Formation,
  sun: Patch["sun"],
  x: number,
  y: number,
  z: number,
  edge: number,
): number {
  let shut = 0;
  for (let k = 0; k < BEAM.length; k++) {
    const [at, wide] = BEAM[k]!;
    const up = y + sun[1] * at;
    if (up > f.deep) break;
    const d = f.at(x + sun[0] * at, up, z + sun[2] * at, wide / 3);
    if (d > 0) shut += Math.min(1, d / edge) * wide * f.thick;
  }
  let light = 0;
  for (const [share, ease] of SPLIT) light += share * Math.exp(-shut * ease);
  return light;
}

export function march(patch: Patch): { light: Float32Array; cover: Float32Array } {
  const { n, fold, top, rows } = patch;
  const f = formation(patch);
  const size = Math.hypot(...patch.sun);
  const sun = patch.sun.map((v) => v / size) as unknown as Patch["sun"];
  const light = new Float32Array(n * rows);
  const cover = new Float32Array(n * rows);
  const grain = Math.PI / n / fold;
  const share = 1 / (fold * fold);
  for (let j = 0; j < rows * fold; j++)
    for (let i = 0; i < n * fold; i++) {
      const u = (i + 0.5) / (n * fold) - 0.5;
      const v = (top * fold + j + 0.5) / (n * fold) - 0.5;
      const r = Math.hypot(u, v);
      if (r >= 0.5) continue;
      const tilt = r * Math.PI;
      const flat = Math.sin(tilt);
      const [dx, dy, dz] = [(u / r) * flat, Math.cos(tilt), (v / r) * flat];
      let t = Math.max(0, f.floor - 60) / dy;
      const end = Math.min((f.floor + f.deep) / dy, f.far * 1.9);
      const start = hashed(i + j * 8191, top);
      let clear = 1;
      let [lit, shut] = [0, 0];
      let first = true;
      while (t < end && clear > SHUT) {
        const [x, y, z] = [dx * t, dy * t - f.floor, dz * t];
        const fine = Math.max(f.edge * 0.34, t * grain);
        const d = f.at(x, y, z, t * grain);
        if (d <= 0) {
          t += Math.max(fine, -d * 0.7);
          first = true;
          continue;
        }
        if (first) {
          first = false;
          t += fine * (start - 0.5);
        }
        const edge = Math.max(f.edge, t * grain * 1.5);
        const thick = Math.min(1, d / edge);
        const kept = Math.exp(-f.thick * thick * fine);
        const seen = clear * (1 - kept) * Math.exp(-((t / f.far) ** 1.6));
        const over = Math.min(1, Math.max(0, 0.5 - f.at(x, y + OVER, z, OVER) / (2 * OVER)));
        const under = Math.min(1, Math.max(0, 0.5 - f.at(x, y - UNDER, z, 20) / (2 * UNDER)));
        lit += seen * (0.74 * beamed(f, sun, x, y, z, edge) + 0.18 * over + 0.08 * under);
        shut += seen;
        clear *= kept;
        t += fine;
      }
      const o = Math.floor(i / fold) + n * Math.floor(j / fold);
      light[o]! += lit * share;
      cover[o]! += shut * share;
    }
  return { light, cover };
}

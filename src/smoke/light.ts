import type { Field } from "./fluid.ts";

export const LAYERS = ["right", "top", "rear", "cover", "left", "under", "front", "glow"] as const;

export interface Gaze {
  thick: number;
  shade: number;
  fire: number;
  zoom: number;
  sink: number;
  tall?: number;
}

function sums(n: number, body: Field, shade: number): Field[] {
  const nn = n * n;
  const make = (): Field => new Float32Array(body.length);
  const out = Array.from({ length: 6 }, make) as [Field, Field, Field, Field, Field, Field];
  const steps = [1, n, nn] as const;
  steps.forEach((d, axis) => {
    const [a, b] = [steps[(axis + 1) % 3]!, steps[(axis + 2) % 3]!];
    for (let p = 0; p < n; p++)
      for (let q = 0; q < n; q++) {
        const o = p * a + q * b;
        let s = 0;
        for (let i = n - 1; i >= 0; i--) {
          s += body[o + i * d]! * 0.5;
          out[axis]![o + i * d] = Math.exp(-s * shade);
          s += body[o + i * d]! * 0.5;
        }
        s = 0;
        for (let i = 0; i < n; i++) {
          s += body[o + i * d]! * 0.5;
          out[axis + 3]![o + i * d] = Math.exp(-s * shade);
          s += body[o + i * d]! * 0.5;
        }
      }
  });
  return out;
}

export function picture(n: number, dust: Field, heat: Field, res: number, g: Gaze): Uint8Array[] {
  const body = new Float32Array(dust.length);
  for (let o = 0; o < body.length; o++) body[o] = dust[o]! * g.thick + heat[o]! * g.fire;
  const lit = sums(n, body, g.shade);
  const nn = n * n;
  const out = LAYERS.map(() => new Uint8Array(res * res));
  const got = new Float64Array(7);
  const order = [0, 1, 5, 3, 4, 2] as const;
  for (let py = 0; py < res; py++)
    for (let px = 0; px < res; px++) {
      const x = ((px + 0.5) / res - 0.5) * (n / g.zoom) + n / 2 - 0.5;
      const y = g.tall
        ? (1 - (py + 0.5) / res) * (n / (g.zoom * g.tall)) + 0.5
        : (0.5 - (py + 0.5) / res) * (n / g.zoom) + n / 2 - 0.5 - g.sink * n;
      if (x < 0 || y < 0 || x > n - 1.01 || y > n - 1.01) continue;
      const [i, j] = [x | 0, y | 0];
      const [a, b] = [x - i, y - j];
      const w = [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b] as const;
      const at = [i + n * j, i + 1 + n * j, i + n * (j + 1), i + 1 + n * (j + 1)] as const;
      let clear = 1;
      got.fill(0);
      for (let k = n - 1; k >= 0 && clear > 0.004; k--) {
        const z = k * nn;
        const [p, q, r, s] = [at[0] + z, at[1] + z, at[2] + z, at[3] + z];
        const m = body[p]! * w[0] + body[q]! * w[1] + body[r]! * w[2] + body[s]! * w[3];
        if (m < 1e-5) continue;
        const take = clear * (1 - Math.exp(-m));
        clear -= take;
        for (let c = 0; c < 6; c++) {
          const f = lit[order[c]!]!;
          got[c]! += take * (f[p]! * w[0] + f[q]! * w[1] + f[r]! * w[2] + f[s]! * w[3]);
        }
        got[6]! += take * (heat[p]! * w[0] + heat[q]! * w[1] + heat[r]! * w[2] + heat[s]! * w[3]);
      }
      const cover = 1 - clear;
      const o = px + res * py;
      const put = (layer: number, v: number): void => {
        out[layer]![o] = Math.max(0, Math.min(255, Math.round(v * 255)));
      };
      const e = Math.max(0.0001, cover);
      put(0, got[0]! / e);
      put(1, got[1]! / e);
      put(2, got[2]! / e);
      put(3, cover);
      put(4, got[3]! / e);
      put(5, got[4]! / e);
      put(6, got[5]! / e);
      put(7, Math.sqrt(Math.min(1, got[6]! / e)));
    }
  return out;
}

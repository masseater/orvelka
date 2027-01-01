import { mkdirSync } from "node:fs";
import { greyWebp } from "#/grey.ts";
import { share } from "#/pool.ts";
import { throughVite } from "#/runner.ts";
import { march } from "./march.ts";

interface Painting {
  n: number;
  fold: number;
  quality: number;
  out: string;
}

const STRIP = 32;
const MARCH = new URL("./march.ts", import.meta.url).href;
const STAGES = new URL("../stage/index.ts", import.meta.url).pathname;

export async function clouds(names: readonly string[], o: Painting): Promise<void> {
  mkdirSync(o.out, { recursive: true });
  const { LOOKS } = await throughVite<typeof import("#/stage/index.ts")>(STAGES);
  for (const name of names) {
    const from = performance.now();
    const { sunDir: sun } = LOOKS[name]!.sky;
    const tops = Array.from({ length: Math.ceil(o.n / STRIP) }, (_, k) => k * STRIP);
    const strips = await share(
      MARCH,
      march,
      tops.map((top) => ({
        name,
        sun,
        n: o.n,
        fold: o.fold,
        top,
        rows: Math.min(STRIP, o.n - top),
      })),
    );
    const pixels = new Uint8Array(2 * o.n * o.n);
    strips.forEach(({ light, cover }, k) => {
      for (let i = 0; i < light.length; i++) {
        const at = 2 * o.n * (tops[k]! + Math.floor(i / o.n)) + (i % o.n);
        pixels[at] = Math.round(255 * light[i]!);
        pixels[at + o.n] = Math.round(255 * cover[i]!);
      }
    });
    const size = greyWebp(`${o.out}${name}`, [2 * o.n, o.n], pixels, o.quality);
    console.log(
      name,
      `${o.n}`,
      `${((performance.now() - from) / 1000).toFixed(0)}s`,
      `${(size / 1024).toFixed(0)}KB`,
    );
  }
}

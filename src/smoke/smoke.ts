import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { kept } from "#/cache.ts";
import { greyWebp } from "#/grey.ts";
import { Pool } from "#/pool.ts";
import { bake, type Job } from "./bake.ts";
import { LAYERS } from "./light.ts";

interface Smoking {
  n: number;
  res: number;
  quality: number;
  out: string;
}

const COLS = 8;
const LANES = 3;
const BAKE = new URL("./bake.ts", import.meta.url).href;
const SOURCE = ["fluid", "light", "plumes", "bake"]
  .map((f) => readFileSync(new URL(`./${f}.ts`, import.meta.url), "utf8"))
  .join("\u0000");

const keyOf = (job: Job): string =>
  `smoke-${createHash("sha1")
    .update(`${SOURCE}${JSON.stringify(job)}`)
    .digest("hex")}`;

function sheetOf(frames: readonly Uint8Array[][], res: number) {
  const w = COLS * res;
  const h = Math.ceil(frames.length / COLS) * res;
  const pixels = Buffer.alloc(w * h * LAYERS.length);
  frames.forEach((layers, k) =>
    layers.forEach((plane, l) => {
      for (let y = 0; y < res; y++)
        pixels.set(
          plane.subarray(y * res, (y + 1) * res),
          w * (l * h + Math.floor(k / COLS) * res + y) + (k % COLS) * res,
        );
    }),
  );
  return { w, h: h * LAYERS.length, pixels };
}

export async function smoke(names: readonly string[], o: Smoking): Promise<void> {
  mkdirSync(o.out, { recursive: true });
  await using pool = new Pool(Math.min(LANES, names.length));
  const save = async (name: string): Promise<void> => {
    const from = performance.now();
    const job: Job = { name, n: o.n, res: o.res };
    const frames = await kept(keyOf(job), () => pool.run(BAKE, bake, job));
    const { w, h, pixels } = sheetOf(frames, o.res);
    const size = greyWebp(`${o.out}${name}`, [w, h], pixels, o.quality);
    console.log(
      name,
      `${frames.length} frames`,
      `${w}x${h}`,
      `${((performance.now() - from) / 1000).toFixed(0)}s`,
      `${(size / 1024).toFixed(0)}KB`,
    );
  };
  await Promise.all(names.map(save));
}

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { kept } from "#/cache.ts";
import { Pool } from "#/pool.ts";
import { LAYERS, type Job } from "#/smoke/index.ts";

const args = process.argv.slice(2);
const flag = (name: string, rest: number): number =>
  Number(args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? rest);
const names = args.filter((a) => !a.startsWith("--"));
const N = flag("n", 128);
const RES = flag("res", 144);
const QUALITY = flag("quality", 82);
const COLS = 8;
const OUT = new URL("../public/fx/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const source = [
  "../src/smoke/fluid.ts",
  "../src/smoke/light.ts",
  "../src/smoke/plumes.ts",
  "../src/smoke/worker.ts",
]
  .map((f) => readFileSync(new URL(f, import.meta.url), "utf8"))
  .join("\u0000");
const pool = new Pool(
  new URL("../src/smoke/worker.ts", import.meta.url),
  Math.min(3, names.length),
);

await Promise.all(
  names.map(async (name) => {
    const job: Job = { name, n: N, res: RES };
    const key = `smoke-${createHash("sha1")
      .update(`${source}${JSON.stringify(job)}`)
      .digest("hex")}`;
    const t0 = performance.now();
    const frames = await kept(key, () => pool.run<Uint8Array[][]>(job));
    const rows = Math.ceil(frames.length / COLS);
    const [w, h] = [COLS * RES, rows * RES];
    const image = Buffer.alloc(w * h * LAYERS.length);
    frames.forEach((layers, k) =>
      layers.forEach((plane, l) => {
        for (let y = 0; y < RES; y++)
          image.set(
            plane.subarray(y * RES, (y + 1) * RES),
            w * (l * h + Math.floor(k / COLS) * RES + y) + (k % COLS) * RES,
          );
      }),
    );
    const temp = `${OUT}${name}.pgm`;
    writeFileSync(temp, Buffer.concat([Buffer.from(`P5 ${w} ${h * LAYERS.length} 255\n`), image]));
    const r = spawnSync(
      "convert",
      [temp, "-quality", String(QUALITY), "-define", "webp:method=6", `${OUT}${name}.webp`],
      { encoding: "utf8" },
    );
    spawnSync("rm", [temp]);
    if (r.status) throw new Error(r.stderr);
    console.log(
      name,
      `${frames.length} frames`,
      `${w}x${h * LAYERS.length}`,
      `${((performance.now() - t0) / 1000).toFixed(0)}s`,
      `${(readFileSync(`${OUT}${name}.webp`).length / 1024).toFixed(0)}KB`,
    );
  }),
);
await pool.close();

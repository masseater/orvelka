import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";

export function greyWebp(
  path: string,
  [w, h]: readonly [number, number],
  pixels: Uint8Array,
  quality: number,
): number {
  const [temp, made] = [`${path}.pgm`, `${path}.webp`];
  writeFileSync(temp, Buffer.concat([Buffer.from(`P5 ${w} ${h} 255\n`), pixels]));
  const done = spawnSync(
    "convert",
    [temp, "-quality", String(quality), "-define", "webp:method=6", made],
    { encoding: "utf8" },
  );
  rmSync(temp);
  if (done.status) throw new Error(done.stderr);
  return readFileSync(made).length;
}

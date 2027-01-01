import { createHash } from "node:crypto";
import type { BurstId } from "#/tuning/index.ts";
import { launch } from "./browser.ts";
import { serve } from "./serve.ts";

const playMatches = async (count: number): Promise<number[][]> => {
  const load = <T>(file: string): Promise<T> => import(`/src/${file}.ts`);
  const [{ createWorld }, { hashWorld, stepWorld }, { Cpu }, { MACHINES }] = await Promise.all([
    load<typeof import("#/sim/index.ts")>("sim/index"),
    load<typeof import("#/sim/index.ts")>("sim/index"),
    load<typeof import("#/ai/index.ts")>("ai/index"),
    load<typeof import("#/tuning/index.ts")>("tuning/index"),
  ]);
  const seats = [0, 1, 2, 3];
  return Array.from({ length: count }, (_, seed) => {
    const world = createWorld({
      stage: seed % 3,
      seed,
      slots: seats.map((n) => ({
        machine: (seed * 5 + n * 7) % MACHINES.length,
        burst: ((seed + n) % 4) as BurstId,
      })),
    });
    const cpus = seats.map((n) => new Cpu(n, (seed + n) % 5, seed));
    const hashes: number[] = [];
    while (!world.over) {
      stepWorld(
        world,
        cpus.map((cpu) => cpu.think(world)),
      );
      if (world.frame % 60 === 0) hashes.push(hashWorld(world));
    }
    return [...hashes, hashWorld(world)];
  });
};

export async function compareEngines(names: readonly string[], matches: number): Promise<boolean> {
  const hashesByBrowser: number[][][] = [];
  const server = await serve();
  for (const name of names) {
    const browser = await launch([], { name });
    const page = await browser.newPage();
    await page.route("**/blank", (r) => r.fulfill({ contentType: "text/html", body: "" }));
    await page.goto(`${server.url}blank`);
    const has = await page.evaluate(() =>
      [
        ["WebRTC", "RTCPeerConnection" in window],
        ["WebGPU", "gpu" in navigator],
        ["WebGL2", !!document.createElement("canvas").getContext("webgl2")],
      ]
        .map(([what, on]) => `${what}${on ? "あり" : "なし"}`)
        .join(" "),
    );
    const from = Date.now();
    const hashes = await page.evaluate(playMatches, matches);
    hashesByBrowser.push(hashes);
    console.log(
      process.platform,
      process.arch,
      name,
      browser.version(),
      has,
      `${matches}試合 ${hashes.flat().length}か所 ${((Date.now() - from) / 1000).toFixed(1)}秒 指紋 ${createHash("sha256").update(JSON.stringify(hashes)).digest("hex").slice(0, 16)}`,
    );
    await browser.close();
  }
  await server.close();
  const first = hashesByBrowser[0]!;
  const differing = hashesByBrowser.flatMap((ofBrowser, i) =>
    ofBrowser.flatMap((hashes, seed) => {
      const at = hashes.findIndex((h, k) => h !== first[seed]![k]);
      return at < 0 && hashes.length === first[seed]!.length
        ? []
        : [`${names[i]} 試合${seed} ${at}秒`];
    }),
  );
  console.log(
    differing.length
      ? `NG ${names[0]} と食い違う: ${differing.join("、")}`
      : "OK 全部の試合が、1秒ごとの状態まで一致",
  );
  return !differing.length;
}

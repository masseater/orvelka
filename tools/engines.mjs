import { createHash } from "node:crypto";
import { launch } from "./browser.mjs";
import { serve } from "./serve.mjs";

const names = (process.argv[2] ?? "chromium,firefox,webkit").split(",");
const matches = Number(process.argv[3] ?? 120);
const server = await serve();

const playMatches = async (count) => {
  const [{ createWorld }, { hashWorld, stepWorld }, { Cpu }, { MACHINES }] = await Promise.all(["sim/state", "sim/world", "ai/cpu", "tuning"].map((m) => import(`/src/${m}.ts`)));
  const seats = [0, 1, 2, 3];
  return Array.from({ length: count }, (_, seed) => {
    const world = createWorld({ stage: seed % 3, seed, slots: seats.map((n) => ({ machine: (seed * 5 + n * 7) % MACHINES.length, burst: (seed + n) % 4 })) });
    const cpus = seats.map((n) => new Cpu(n, (seed + n) % 5, seed));
    const hashes = [];
    while (!world.over) {
      stepWorld(world, cpus.map((cpu) => cpu.think(world)));
      if (world.frame % 60 === 0) hashes.push(hashWorld(world));
    }
    return [...hashes, hashWorld(world)];
  });
};

const hashesByBrowser = [];
for (const name of names) {
  const browser = await launch([], { name });
  const page = await browser.newPage();
  await page.route("**/blank", (r) => r.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(`${server.url}blank`);
  const has = await page.evaluate(() => [["WebRTC", "RTCPeerConnection" in window], ["WebGPU", "gpu" in navigator], ["WebGL2", !!document.createElement("canvas").getContext("webgl2")]].map(([what, on]) => `${what}${on ? "あり" : "なし"}`).join(" "));
  const from = Date.now();
  const hashes = await page.evaluate(playMatches, matches);
  hashesByBrowser.push(hashes);
  console.log(process.platform, process.arch, name, browser.version(), has, `${matches}試合 ${hashes.flat().length}か所 ${((Date.now() - from) / 1000).toFixed(1)}秒 指紋 ${createHash("sha256").update(JSON.stringify(hashes)).digest("hex").slice(0, 16)}`);
  await browser.close();
}
await server.close();
const [first] = hashesByBrowser;
const differing = hashesByBrowser.flatMap((ofBrowser, i) => ofBrowser.flatMap((hashes, seed) => {
  const at = hashes.findIndex((h, k) => h !== first[seed][k]);
  return at < 0 && hashes.length === first[seed].length ? [] : [`${names[i]} 試合${seed} ${at}秒`];
}));
console.log(differing.length ? `NG ${names[0]} と食い違う: ${differing.join("、")}` : "OK 全部の試合が、1秒ごとの状態まで一致");
process.exit(differing.length ? 1 : 0);

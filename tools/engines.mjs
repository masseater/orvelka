import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { serve } from "./serve.mjs";

const playwright = createRequire("/")("playwright");
const names = (process.argv[2] ?? "chromium,firefox,webkit").split(",");
const bouts = Number(process.argv[3] ?? 120);
const server = await serve();

const fight = async (count) => {
  const [{ createWorld }, { hashWorld, stepWorld }, { Cpu }] = await Promise.all(["sim/state", "sim/world", "ai/cpu"].map((m) => import(`/src/${m}.ts`)));
  const seats = [0, 1, 2, 3];
  return Array.from({ length: count }, (_, seed) => {
    const w = createWorld({ stage: seed % 3, seed, slots: seats.map((n) => ({ machine: (seed * 5 + n * 7) % 12, burst: (seed + n) % 4 })) });
    const minds = seats.map((n) => new Cpu(n, (seed + n) % 5, seed));
    const marks = [];
    while (!w.over) {
      stepWorld(w, minds.map((m) => m.think(w)));
      if (w.frame % 60 === 0) marks.push(hashWorld(w));
    }
    return [...marks, hashWorld(w)];
  });
};

const logs = [];
for (const name of names) {
  const browser = await playwright[name].launch();
  const page = await browser.newPage();
  await page.route("**/blank", (r) => r.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(`${server.url}blank`);
  const has = await page.evaluate(() => [["WebRTC", "RTCPeerConnection" in window], ["WebGPU", "gpu" in navigator], ["WebGL2", !!document.createElement("canvas").getContext("webgl2")]].map(([what, on]) => `${what}${on ? "あり" : "なし"}`).join(" "));
  const from = Date.now();
  const log = await page.evaluate(fight, bouts);
  logs.push(log);
  console.log(process.platform, process.arch, name, browser.version(), has, `${bouts}試合 ${log.flat().length}か所 ${((Date.now() - from) / 1000).toFixed(1)}秒 指紋 ${createHash("sha256").update(JSON.stringify(log)).digest("hex").slice(0, 16)}`);
  await browser.close();
}
await server.close();
const [first] = logs;
const strays = logs.flatMap((log, i) => log.flatMap((marks, seed) => {
  const at = marks.findIndex((h, k) => h !== first[seed][k]);
  return at < 0 && marks.length === first[seed].length ? [] : [`${names[i]} 試合${seed} ${at}秒`];
}));
console.log(strays.length ? `NG ${names[0]} と食い違う: ${strays.join("、")}` : "OK 全部の試合が、1秒ごとの状態まで一致");
process.exit(strays.length ? 1 : 0);

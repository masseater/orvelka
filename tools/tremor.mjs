import { cpus } from "node:os";
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import { createServer } from "vite";
import { MACHINES, machineIndex } from "../src/tuning.ts";

const args = process.argv.slice(2);
const flags = new Map(args.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("=")));
const ids = args.filter((a) => !a.startsWith("--"));

if (!isMainThread) {
  const server = await createServer({ root: `${import.meta.dirname}/..`, appType: "custom", logLevel: "error", server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  const { tremors } = await server.ssrLoadModule("/tests/tremor.ts");
  const focus = flags.has("beat") && { beat: flags.get("beat"), bone: flags.get("bone") };
  parentPort.on("message", (machine) => {
    try {
      parentPort.postMessage({ machine, ...tremors(machine, focus || undefined) });
    } catch (e) {
      parentPort.postMessage({ machine, rows: [], shake: 0, fault: e.message });
    }
  });
  parentPort.postMessage(null);
} else {
  const queue = (ids.length ? ids : MACHINES.filter((m) => !m.draft).map((m) => m.id)).map((id) => machineIndex(id));
  const done = [];
  await Promise.all(Array.from({ length: Math.min(queue.length, cpus().length) }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { argv: args });
    w.on("error", no);
    w.on("message", (r) => {
      if (r) done.push(r);
      if (queue.length) w.postMessage(queue.shift());
      else ok(w.terminate());
    });
  })));
  const top = Number(flags.get("top") ?? 8);
  const rows = done.flatMap((r) => r.rows);
  const sumOf = (list) => list.reduce((n, r) => n + r.sum, 0);
  const all = sumOf(rows);
  const cell = (v, n) => String(v).padStart(n);
  const line = (r) => `${r.machine.padEnd(10)} ${r.bone.padEnd(10)} ${cell(r.size.toFixed(2), 5)} ${r.layer.padEnd(14)} ${r.beat} ${r.from}-${r.to} ${r.scene}`;
  const groups = (key) => [...Map.groupBy(rows, key)].map(([name, list]) => [name, list.sort((a, b) => b.sum - a.sum)]).sort((a, b) => sumOf(b[1]) - sumOf(a[1]));
  for (const r of done.filter((q) => q.fault)) console.log(`${MACHINES[r.machine].id} ${r.fault}`);
  console.log("機体        千コマの揺れ");
  for (const r of done.sort((a, b) => b.shake - a.shake)) console.log(`${MACHINES[r.machine].id.padEnd(10)} ${cell(r.shake.toFixed(0), 6)}`);
  console.log("\n揺れ始める所");
  for (const [layer, list] of groups((r) => r.layer || "root").slice(0, top)) {
    console.log(`${layer.padEnd(14)} ${cell(((100 * sumOf(list)) / all).toFixed(0), 3)}%`);
    for (const r of list.filter((r, i) => list.findIndex((q) => q.machine === r.machine && q.beat === r.beat) === i).slice(0, 3)) console.log(`  ${line(r)}`);
  }
  console.log("\n大きい順");
  for (const r of rows.sort((a, b) => b.size - a.size).slice(0, top)) console.log(line(r));
  for (const { bone, trace } of rows.filter((r) => r.trace)) {
    console.log(`\n${bone}.${trace.axis}  ${trace.layers.join("  ")}`);
    for (const [at, scene, ...values] of trace.rows) console.log(`${cell(at, 4)} ${scene.padEnd(24)} ${values.map((v, i) => cell(v.toFixed(2), trace.layers[i].length)).join("  ")}`);
  }
}

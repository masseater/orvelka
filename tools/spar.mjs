import { Worker, isMainThread, parentPort } from "node:worker_threads";
import { cpus } from "node:os";
import { CPU, MACHINES, machineIndex } from "../src/tuning.ts";

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("=")));
const tries = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const reps = Number(flags.get("reps") ?? 8);
const level = Number(flags.get("level") ?? CPU.levels.length - 1);
const against = Number(flags.get("against") ?? level);
const among = flags.get("with")?.split(",").map((team) => team.split("+").map(machineIndex));
const listed = ([a, b]) => !among || among.some(([p, q]) => (q === undefined ? a === p || b === p : (a === p && b === q) || (a === q && b === p)));

function witsOf(text) {
  const wits = structuredClone(CPU.wits);
  for (const part of text.split(",").filter(Boolean)) {
    const [path, value] = part.split("=");
    const [group, key] = path.split(".");
    if (!(key in (wits[group] ?? {}))) throw new Error(`${path} がない`);
    wits[group][key] = Number(value);
  }
  return wits;
}

if (!isMainThread) {
  const { playMatch } = await import("../src/ai/league.ts");
  parentPort.on("message", ({ text, jobs }) => {
    const mine = witsOf(text);
    parentPort.postMessage(jobs.map(({ pair, side, setup }) => {
      const t = playMatch(setup, [0, 1, 2, 3].map((s) => (s >> 1 === side ? level : against)), undefined, side ? [undefined, mine] : [mine]);
      return { pair, won: t.winner === 2 ? 0.5 : t.winner === side ? 1 : 0, frames: t.frames };
    }));
  });
} else {
  const pairs = MACHINES.flatMap((_, a) => MACHINES.map((_, b) => [a, b]).filter((pair) => pair[0] <= pair[1] && listed(pair)));
  const jobs = [];
  let seed = 100;
  for (let r = 0; r < reps; r++) for (const pair of pairs) for (const side of [0, 1]) {
    seed += 7919;
    jobs.push({ pair, side, setup: { stage: jobs.length % 3, seed, slots: [...pair, ...pair].map((machine, i) => ({ machine, burst: (seed + (i & 1)) % 4 })) } });
  }
  const crew = Array.from({ length: Math.max(1, cpus().length) }, () => new Worker(new URL(import.meta.url), { argv: process.argv.slice(2) }));
  for (const text of tries.length ? tries : [""]) {
    witsOf(text);
    const rows = (await Promise.all(crew.map((w, k) => new Promise((ok, no) => {
      w.removeAllListeners();
      w.once("message", ok);
      w.once("error", no);
      w.postMessage({ text, jobs: jobs.filter((_, i) => i % crew.length === k) });
    })))).flat();
    const rate = (list) => (100 * list.reduce((n, r) => n + r.won, 0)) / list.length;
    const each = MACHINES.map((m, i) => `${m.name} ${rate(rows.filter((r) => r.pair.includes(i))).toFixed(0)}`).join(" ");
    console.log(`${text || "同じ"} ${rate(rows).toFixed(1)}% ±${(50 / Math.sqrt(rows.length)).toFixed(1)} ${(rows.reduce((n, r) => n + r.frames, 0) / rows.length / 60).toFixed(1)}秒${flags.has("each") ? ` ${each}` : ""}`);
  }
  await Promise.all(crew.map((w) => w.terminate()));
}

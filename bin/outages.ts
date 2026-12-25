import { SWEEPS, mishaps, sweep, trace } from "#/loopback/index.ts";

const [mode = "random", ...rest] = process.argv.slice(2);
if (mode === "random") {
  const [seconds = 850, seed = 1] = rest.map(Number);
  await mishaps(seconds, seed);
} else if (mode === "trace")
  trace(Number(rest[0]), { long: rest.includes("long"), many: rest.includes("many") });
else if (mode in SWEEPS) await sweep(mode, Number(rest[0] ?? 275));
else throw new Error(`${mode} は random、returns、heirs、trace のどれでもない`);

import { parentPort } from "node:worker_threads";
import { Fluid } from "./fluid.ts";
import { picture } from "./light.ts";
import { DOMAIN, PLUMES, dice } from "./plumes.ts";

export interface Job {
  name: string;
  n: number;
  res: number;
}

function bake({ name, n, res }: Job): Uint8Array[][] {
  const p = PLUMES[name]!;
  const s = n / DOMAIN;
  const f = new Fluid(n, {
    ...p.set,
    lift: p.set.lift * s,
    weigh: p.set.weigh * s,
    curl: p.set.curl * s,
    bleed: p.set.bleed * s * s,
  });
  const rnd = dice(p.seed);
  let t = 0;
  return Array.from({ length: p.frames }, (_, k) => {
    for (let i = 0; i < p.steps(k); i++) {
      p.feed(f, t++, rnd);
      f.step();
    }
    return picture(n, f.dust, f.heat, res, { ...p.gaze, thick: p.gaze.thick / s });
  });
}

parentPort?.on("message", (m: { id: number; job: Job }) => {
  try {
    parentPort!.postMessage({ id: m.id, value: bake(m.job) });
  } catch (e) {
    parentPort!.postMessage({
      id: m.id,
      error: e instanceof Error ? (e.stack ?? e.message) : String(e),
    });
  }
});

import { parentPort } from "node:worker_threads";
import type { Blueprint } from "./blueprint.ts";
import { hash, kept } from "./cache.ts";
import { type Raw, contour } from "./contour.ts";
import { type Shaded, type Skin, compact, lean, plain, proxy, reduce, shade, split } from "./finish.ts";
import { type Lit, type RefineOptions, plant, refine } from "./occlude.ts";
import { hammer, rivets } from "./rivet.ts";
import { compile, compilePins } from "./sdf.ts";
import { attach, print, sort } from "./trim.ts";

export interface CarveJob {
  kind: "carve";
  mech: string;
  part: number;
  errors: number[];
  coarse: number;
}
export interface Carved {
  key: string;
  levels: Skin[];
  solid: { pos: Float32Array; idx: Uint32Array };
}
export interface LightJob {
  kind: "light";
  key: string;
  parts: { skin: Skin; seed: number }[];
  wall: { pos: Float32Array; idx: Uint32Array };
  options: RefineOptions;
}

const plans = new Map<string, Blueprint>();
async function plan(mech: string): Promise<Blueprint> {
  let b = plans.get(mech);
  if (!b) {
    b = ((await import(`./mech/${mech}.ts`)) as { default: () => Blueprint }).default();
    plans.set(mech, b);
  }
  return b;
}

async function carve(job: CarveJob): Promise<Carved> {
  const b = await plan(job.mech), p = b.parts[job.part]!;
  const { soft, trims } = sort(p.solid, job.errors.length, b.ease.map((k) => k * job.coarse));
  const own = soft ?? p.solid;
  const fields = job.errors.map((_, k) => compile(own, p.mat, k));
  const body = compile(p.solid, p.mat, 3);
  const pins = compilePins(p.solid);
  const steps = [p.h, Math.max(0.03, p.h), 0.07].map((h, k) => (k < 2 ? h * job.coarse : h));
  const key = hash("carve", ...fields.map((f) => f.source), body.source, steps.join(), job.errors.join(), p.solid.lo.join(), p.solid.hi.join(), ...(pins ? [pins.source, "1"] : []), ...(p.slack === 1 ? [] : [`slack${p.slack}`]), ...(trims.length ? ["trim", print(trims), String(p.armor), String(!soft)] : []));
  const out = await kept(key, async () => {
    if (p.solid.lo.some((v) => v < -100) || p.solid.hi.some((v) => v > 100)) throw new Error(`${job.mech} ${p.bone} ${p.name}: unbounded solid`);
    const levels: Skin[] = [];
    let last: Raw | null = null;
    for (const [k, e] of job.errors.entries()) {
      if (!soft) {
        levels.push(attach(null, trims[k]!, p.mat));
        continue;
      }
      const f = fields[k]!;
      last = contour(f.dist, own.lo, own.hi, steps[k]!);
      const skin = split(last, f.mat);
      const thin = lean(await reduce(k > 1 ? plain(skin, 31) : skin, (k ? e : (e * p.h) / 0.025) * (k < 2 ? p.slack : 1), k > 0), f.dist);
      const skin1 = k || !pins ? thin : hammer(thin, rivets(last, f, pins, steps[k]!));
      levels.push(trims.length ? attach(skin1, trims[k]!, p.mat) : skin1);
    }
    if (trims.length && !p.armor) return { levels, solid: { pos: new Float32Array(0), idx: new Uint32Array(0) } };
    return { levels, solid: await proxy(!trims.length && body.source === fields[2]!.source ? last! : contour(body.dist, p.solid.lo, p.solid.hi, steps[2]!), 0.05) };
  });
  return { key, ...out };
}

function join(list: { skin: Skin; seed: number }[]): Shaded[] {
  return list.map(({ skin, seed }) => shade(compact(skin), seed));
}

async function light(job: LightJob): Promise<Lit[]> {
  return kept(job.key, () => {
    const tree = plant(job.wall.pos, job.wall.idx);
    return join(job.parts).map((s) => refine(s, tree, job.options));
  });
}

parentPort?.on("message", (m: { id: number; job: CarveJob | LightJob }) => {
  const run = m.job.kind === "carve" ? carve(m.job) : light(m.job);
  run.then((value) => parentPort!.postMessage({ id: m.id, value }), (e: unknown) => parentPort!.postMessage({ id: m.id, error: e instanceof Error ? (e.stack ?? e.message) : String(e) }));
});

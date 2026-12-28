import { publishPage } from "#/publish.ts";
import { MACHINES, STAGES, unitsOf } from "#/tuning/index.ts";
import { PLANS } from "./plan.ts";

const HEAVY = /\.(mp3|json|jpg)$/;
const FOE = 0;
const fighting = [FOE, ...PLANS.map((p) => p.machine)];
const shown = new Set(fighting.flatMap((i) => [MACHINES[i]!.id, ...unitsOf(i)]));
const UNSEEN = MACHINES.flatMap(({ id }) => (shown.has(id) ? [] : [`${id}.`]));
const FLAT = MACHINES.flatMap(({ id }) => [`${id}.webp`, `${id}.bust.webp`]);
const ELSEWHERE = STAGES.slice(1).map(({ id }) => `${id}.`);

export async function publishRoutes(out: string): Promise<void> {
  if (!out) throw new Error("node bin/routes.ts <書き出し先>");
  await publishPage({
    page: "routes.html",
    out,
    spare: (f) =>
      HEAVY.test(f) ||
      /^stage\d+\.webp$/.test(f) ||
      FLAT.includes(f) ||
      [...UNSEEN, ...ELSEWHERE].some((at) => f.startsWith(at)),
  });
}

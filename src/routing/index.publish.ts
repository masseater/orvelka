import { writeFileSync } from "node:fs";
import { publishPage } from "#/publish.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";
import { ruleOf } from "./change.ts";
import { scoresOf } from "./gains.ts";
import { PLANS } from "./plan.ts";
import { under } from "./play.ts";

const HEAVY = /\.(mp3|json|jpg)$/;
const FLAT = MACHINES.flatMap(({ id }) => [`${id}.webp`, `${id}.bust.webp`]);
const ELSEWHERE = STAGES.slice(1).map(({ id }) => `${id}.`);

function measure(): void {
  const all = PLANS.map(({ machine, cards }) => {
    const now = scoresOf(machine);
    const rule = ruleOf(
      machine,
      cards.flatMap((c) => c.changes),
    );
    const plan = cards.length ? under(machine, rule, () => scoresOf(machine)) : now;
    return [MACHINES[machine]!.id, { now, plan }] as const;
  });
  writeFileSync(
    `${import.meta.dirname}/gains.json`,
    `${JSON.stringify(Object.fromEntries(all), null, 2)}\n`,
  );
}

export async function publishRoutes(out: string): Promise<void> {
  if (!out) throw new Error("node bin/routes.ts <書き出し先>");
  measure();
  await publishPage({
    page: "routes.html",
    out,
    spare: (f) =>
      HEAVY.test(f) ||
      /^stage\d+\.webp$/.test(f) ||
      FLAT.includes(f) ||
      ELSEWHERE.some((at) => f.startsWith(at)),
  });
}

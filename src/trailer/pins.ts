import { readFileSync, writeFileSync } from "node:fs";
import { machineIndex } from "#/tuning/index.ts";
import { CAMPAIGNS, ROLES } from "./campaigns.ts";
import { Footage } from "./footage.ts";
import { JUDGES, debut } from "./judges.ts";
import { scout } from "./scout.ts";
import { setupOf, type Take } from "./take.ts";

const FILE = new URL("./takes.json", import.meta.url);

export type Takes = Record<string, Take>;

function holds(role: string, take: Take | undefined): boolean {
  if (take?.stage !== CAMPAIGNS.find((c) => c.roles.includes(role))!.stage) return false;
  if (!take.slots.every(([id]) => machineIndex(id) >= 0)) return false;
  const film = new Footage(setupOf(take));
  return (
    film.hash === take.hash &&
    (JUDGES[role] ?? debut)(film, take.seat).some(
      ({ at, since }) => at === take.at && since === take.since,
    )
  );
}

export async function pinned(again: readonly string[]): Promise<Takes> {
  const pins = JSON.parse(readFileSync(FILE, "utf8")) as Takes;
  const lost = ROLES.filter((role) => again.includes(role) || !holds(role, pins[role]));
  if (!lost.length) return pins;
  const finds = await scout(lost);
  const used = new Set(Object.values(pins).map((t) => t.seed));
  for (const role of lost) {
    const best = finds.find((f) => f.role === role && !used.has(f.seed));
    if (!best) throw new Error(`${role} に使える場面が見つからない`);
    const { role: _, score, ...take } = best;
    console.log(role, score.toFixed(1), take.seed, take.at);
    used.add(take.seed);
    pins[role] = take;
  }
  const kept = Object.fromEntries(ROLES.map((role) => [role, pins[role]!]));
  writeFileSync(FILE, `${JSON.stringify(kept, null, 2)}\n`);
  return kept;
}

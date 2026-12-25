import { readFileSync, writeFileSync } from "node:fs";
import { STAGES, machineIndex } from "#/tuning/index.ts";
import { ROLES } from "./campaigns.ts";
import { scout } from "./scout.ts";
import { playTake, type Take } from "./take.ts";

const FILE = new URL("./takes.json", import.meta.url);

export type Takes = Record<string, Take>;

const holds = (take: Take | undefined): boolean =>
  !!take &&
  STAGES.some((s) => s.id === take.stage) &&
  take.slots.every(([id]) => machineIndex(id) >= 0) &&
  playTake(take).hash === take.hash;

export async function pinned(again: readonly string[]): Promise<Takes> {
  const pins = JSON.parse(readFileSync(FILE, "utf8")) as Takes;
  const lost = ROLES.filter((role) => again.includes(role) || !holds(pins[role]));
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

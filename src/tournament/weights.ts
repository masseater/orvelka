import { readFileSync } from "node:fs";
import { PLAYS } from "#/ai/index.ts";
import { CPU, type Weights } from "#/tuning/index.ts";

export type Tried = Weights & { use: Record<string, number> };

export function weightsOf(text = ""): Tried {
  const weights = { ...structuredClone(CPU.weights), use: {} } as Tried;
  const groups = weights as unknown as Record<string, Record<string, number>>;
  const pairs = text
    .split(",")
    .filter(Boolean)
    .flatMap((part): [string, string | number][] =>
      part.endsWith(".json")
        ? Object.entries(JSON.parse(readFileSync(part, "utf8")) as Record<string, number>)
        : [part.split("=") as [string, string]],
    );
  for (const [path, value] of pairs) {
    const [group, key] = path.split(".") as [string, string];
    if (PLAYS.has(path)) weights.use[path] = Number(value);
    else if (key in (groups[group] ?? {})) groups[group]![key] = Number(value);
    else throw new Error(`${path} がない`);
  }
  return weights;
}

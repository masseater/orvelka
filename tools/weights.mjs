import { readFileSync } from "node:fs";
import { weightsAt } from "../src/tuning.ts";
import { PLAYS } from "../src/ai/book.ts";

export function weightsOf(text = "", level = 4) {
  const weights = { ...structuredClone(weightsAt(level)), use: {} };
  const pairs = text.split(",").filter(Boolean).flatMap((part) => (part.endsWith(".json") ? Object.entries(JSON.parse(readFileSync(part, "utf8"))) : [part.split("=")]));
  for (const [path, value] of pairs) {
    const [group, key] = path.split(".");
    if (PLAYS.has(path)) weights.use[path] = Number(value);
    else if (key in (weights[group] ?? {})) weights[group][key] = Number(value);
    else throw new Error(`${path} がない`);
  }
  return weights;
}

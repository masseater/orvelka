import { readFileSync } from "node:fs";
import { witsAt } from "../src/tuning.ts";
import { PLAYS } from "../src/ai/book.ts";

export function witsOf(text = "", level = 4) {
  const wits = { ...structuredClone(witsAt(level)), use: {} };
  const pairs = text.split(",").filter(Boolean).flatMap((part) => (part.endsWith(".json") ? Object.entries(JSON.parse(readFileSync(part, "utf8"))) : [part.split("=")]));
  for (const [path, value] of pairs) {
    const [group, key] = path.split(".");
    if (PLAYS.has(path)) wits.use[path] = Number(value);
    else if (key in (wits[group] ?? {})) wits[group][key] = Number(value);
    else throw new Error(`${path} がない`);
  }
  return wits;
}

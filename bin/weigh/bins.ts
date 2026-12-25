import { readFileSync } from "node:fs";
import { PARTS, PER_MS, unpacked, type Drawing, type PackedTable } from "#/frames/index.server.ts";

const SPANS = [0, 2, 5, 10, 20, 40, 80, 1e9];
const at = (l: number[], q: number): string =>
  (l.toSorted((a, b) => a - b)[Math.floor(l.length * q)] ?? NaN).toFixed(1).padStart(6);

export async function tellBins(text: string): Promise<void> {
  const all = JSON.parse(text) as (Drawing<PackedTable> | { bouts: unknown })[];
  const drawn = await Promise.all(all.filter((p) => "table" in p).map(unpacked));
  const bins = new Map<string, { js: number[]; gap: number[]; parts: number[][] }>();
  for (const { table: t, rows, from } of drawn) {
    let time = 0;
    for (let i = 0; i < rows; i++) {
      time += t.gap[i]! / PER_MS;
      const k = SPANS.findLastIndex((s) => s * 1000 <= time);
      const key = `${from ? "2+" : "1 "} ${String(SPANS[k]).padStart(2)}s`;
      const b = bins.get(key) ?? { js: [], gap: [], parts: PARTS.map(() => []) };
      b.js.push(t.js[i]! / PER_MS);
      b.gap.push(t.gap[i]! / PER_MS);
      PARTS.forEach((p, q) => b.parts[q]!.push(t[p][i]! / PER_MS));
      bins.set(key, b);
    }
  }
  console.log(`bin     n    js50   js90   js99  jsmax | gap50 gap99 | 90%: ${PARTS.join(" ")}`);
  for (const [key, b] of [...bins].sort(([a], [c]) => a.localeCompare(c, "en", { numeric: true })))
    console.log(
      `${key} ${String(b.js.length).padStart(5)} ${at(b.js, 0.5)} ${at(b.js, 0.9)} ${at(b.js, 0.99)} ${at(b.js, 0.9999)} | ${at(b.gap, 0.5)} ${at(b.gap, 0.99)} | ${b.parts.map((p) => at(p, 0.9)).join(" ")}`,
    );
}

if (process.argv[1]?.endsWith("bins.ts")) await tellBins(readFileSync(process.argv[2]!, "utf8"));

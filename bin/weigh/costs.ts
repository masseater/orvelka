import { readFileSync } from "node:fs";

interface Event {
  name: string;
  ph: string;
  ts: number;
  dur?: number;
  pid: number;
  tid: number;
  args?: Record<string, unknown>;
}

const SPANS = [0, 2, 5, 10, 20, 40, 80, 1e9];
const LONG = 12_000;

export function tellCosts(path: string): void {
  const { traceEvents: all } = JSON.parse(readFileSync(path, "utf8")) as { traceEvents: Event[] };
  const mark =
    all.find((e) => e.name === "orvelka-begun") ??
    all.find((e) => e.name.startsWith("orvelka-late"));
  if (!mark) return console.log("始まりの印が無い", all.length);
  const late = all.filter((e) => e.name.startsWith("orvelka-late"));
  const [, , since = "0"] = mark.name.split(" ");
  const zero = mark.name === "orvelka-begun" ? mark.ts : mark.ts - Number(since) * 1000;
  const own = all.filter(
    (e) => e.ph === "X" && e.pid === mark.pid && e.tid === mark.tid && e.ts >= zero,
  );
  const bins = SPANS.slice(0, -1).map(
    () => new Map<string, { ms: number; n: number; most: number }>(),
  );
  let last = 0;
  for (const e of own) {
    const k = SPANS.findLastIndex((s) => s * 1e6 <= e.ts - zero);
    last = Math.max(last, e.ts - zero);
    const b = bins[k]!.get(e.name) ?? { ms: 0, n: 0, most: 0 };
    b.ms += (e.dur ?? 0) / 1000;
    b.n++;
    b.most = Math.max(b.most, (e.dur ?? 0) / 1000);
    bins[k]!.set(e.name, b);
  }
  console.log(`== ${path} 出来事 ${all.length} 主役の糸 ${own.length} 25ms超え ${late.length}`);
  bins.forEach((bin, k) => {
    const wide = Math.min(SPANS[k + 1]!, last / 1e6) - SPANS[k]!;
    if (!bin.size || wide <= 0) return;
    console.log(
      `${SPANS[k]}秒から ${wide.toFixed(0)}秒間、1秒あたり: ${[...bin]
        .sort((a, b) => b[1].ms - a[1].ms)
        .slice(0, 16)
        .map(
          ([name, b]) => `${name} ${(b.ms / wide).toFixed(1)}ms(${b.n}回 最大${b.most.toFixed(0)})`,
        )
        .join(" ; ")}`,
    );
  });
  const tasks = own.filter((e) => e.name === "RunTask" && (e.dur ?? 0) > LONG);
  console.log(`-- ${LONG / 1000}ms を超えた仕事 ${tasks.length}`);
  for (const t of tasks.slice(0, 60)) {
    const inside = own
      .filter(
        (e) =>
          e !== t && e.ts >= t.ts && e.ts + (e.dur ?? 0) <= t.ts + t.dur! && (e.dur ?? 0) > 1500,
      )
      .sort((a, b) => b.dur! - a.dur!)
      .slice(0, 7);
    console.log(
      `${((t.ts - zero) / 1e6).toFixed(2)}秒 ${(t.dur! / 1000).toFixed(0)}ms | ${inside.map((e) => `${e.name} ${(e.dur! / 1000).toFixed(1)}`).join(" ; ")}`,
    );
  }
}

if (process.argv[1]?.endsWith("costs.ts")) tellCosts(process.argv[2]!);

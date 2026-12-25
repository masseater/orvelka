import { readFileSync } from "node:fs";

interface Event {
  name: string;
  ph: string;
  ts: number;
  dur?: number;
  args?: { label?: string };
}

const MAKING =
  /CreatePipelineAsyncEvent::Initialize|ShaderModule::CreateFunction|InitializeRenderPipeline/;

export function tellLate(path: string): void {
  const { traceEvents: all } = JSON.parse(readFileSync(path, "utf8")) as { traceEvents: Event[] };
  all.sort((a, b) => a.ts - b.ts);
  const begun = all.filter((e) => e.name === "orvelka-begun").map((e) => e.ts);
  const names = Map.groupBy(all, (e) => e.name);
  console.log(`== ${path} 出来事 ${all.length} 試合の始まり ${begun.length}`);
  for (const [name, l] of [...names].sort((a, b) => b[1].length - a[1].length).slice(0, 12))
    console.log(`   ${name} ${l.length}`);
  const made = all.filter((e) => MAKING.test(e.name) && e.ph === "X");
  const from = begun[0] ?? Infinity;
  const canvas = made.filter((e) => e.args?.label?.startsWith("RP("));
  console.log(
    `幕の前 ${made.filter((e) => e.ts < from).length} うち2次元 ${canvas.filter((e) => e.ts < from).length}`,
  );
  for (const e of canvas.filter((q) => q.ts < from))
    console.log(
      `前 ${((e.ts - from) / 1e6).toFixed(2)}秒 ${((e.dur ?? 0) / 1000).toFixed(1)}ms ${e.args?.label}`,
    );
  console.log(`幕のあと ${made.filter((e) => e.ts >= from).length}`);
  for (const e of made.filter((q) => q.ts >= from)) {
    const k = begun.findLastIndex((b) => b <= e.ts);
    console.log(
      `${k + 1}回目の印から ${((e.ts - begun[k]!) / 1e6).toFixed(2)}秒 ${((e.dur ?? 0) / 1000).toFixed(1)}ms ${e.name} ${e.args?.label ?? ""}`,
    );
  }
}

if (process.argv[1]?.endsWith("late.ts")) tellLate(process.argv[2]!);

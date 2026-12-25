import { readFileSync } from "node:fs";

interface Event {
  name: string;
  cat: string;
  ph: string;
  ts: number;
  dur?: number;
  pid: number;
  tid: number;
  id?: string;
  args?: Record<string, never>;
}
interface Node {
  id: number;
  parent?: number;
  callFrame: { functionName: string; url?: string; lineNumber?: number };
}

const SKIP =
  /^(RunTask|ThreadControllerImpl.*|Scheduler::RunTask|RunMicrotasks|FireAnimationFrame|FunctionCall|v8\.callFunction|V8\.Execute|Layerize|PrePaint|Commit|GpuChannel::.*|GpuChannelHost::.*|CommandBuffer.*|ImplementationBase::.*)$/;

export function tellTrace(path: string): void {
  const { traceEvents: all } = JSON.parse(readFileSync(path, "utf8")) as { traceEvents: Event[] };
  const threads = new Map<string, string>();
  for (const e of all)
    if (e.ph === "M" && e.name === "thread_name")
      threads.set(`${e.pid}/${e.tid}`, String((e.args as unknown as { name: string }).name));
  const begun = all.filter((e) => e.name === "orvelka-begun").map((e) => e.ts);
  const late = all.filter((e) => e.name.startsWith("orvelka-late")).sort((a, b) => a.ts - b.ts);
  const spans = all.filter((e) => e.ph === "X" && (e.dur ?? 0) > 1000 && !SKIP.test(e.name));
  const nodes = new Map<string, Map<number, Node>>();
  const samples: { ts: number; dt: number; key: string; id: number }[] = [];
  const clocks = new Map<string, number>();
  for (const e of all) {
    if (e.name === "Profile")
      clocks.set(
        `${e.pid}/${e.id}`,
        (e.args as unknown as { data: { startTime: number } }).data.startTime,
      );
    if (e.name !== "ProfileChunk") continue;
    const key = `${e.pid}/${e.id}`;
    const { data } = e.args as unknown as {
      data: { cpuProfile?: { nodes?: Node[]; samples?: number[] }; timeDeltas?: number[] };
    };
    const own = nodes.get(key) ?? new Map<number, Node>();
    nodes.set(key, own);
    for (const n of data.cpuProfile?.nodes ?? []) own.set(n.id, n);
    let at = clocks.get(key) ?? 0;
    data.cpuProfile?.samples?.forEach((id, i) => {
      const dt = data.timeDeltas?.[i] ?? 0;
      at += dt;
      samples.push({ ts: at, dt, key, id });
    });
    clocks.set(key, at);
  }
  const main = samples.length
    ? [...Map.groupBy(samples, (s) => s.key)].sort((a, b) => b[1].length - a[1].length)[0]!
    : null;
  const own = main ? nodes.get(main[0])! : new Map<number, Node>();
  console.log(`== ${path} 出来事 ${all.length} 遅れたコマ ${late.length} 始まり ${begun.length}`);
  const totals = new Map<string, number>();
  for (const l of late) {
    const [, gap, at] = l.name.split(" ") as [string, string, string];
    const from = l.ts - Number(gap) * 1000 - 4000;
    const hit = spans
      .flatMap((e) => {
        const over = Math.min(e.ts + e.dur!, l.ts) - Math.max(e.ts, from);
        return over > 1500 ? [{ e, over }] : [];
      })
      .sort((a, b) => b.over - a.over);
    const told = [
      ...Map.groupBy(hit, ({ e }) => `${threads.get(`${e.pid}/${e.tid}`) ?? e.tid}:${e.name}`),
    ]
      .map(([k, list]) => [k, list.reduce((s, h) => s + h.over, 0) / 1000, list.length] as const)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 9);
    for (const [k, ms] of told) totals.set(k, (totals.get(k) ?? 0) + ms);
    const selfs = new Map<string, number>();
    for (const s of main?.[1] ?? [])
      if (s.ts >= from && s.ts <= l.ts) {
        const names: string[] = [];
        for (
          let n = own.get(s.id);
          n && names.length < 3;
          n = n.parent ? own.get(n.parent) : undefined
        )
          names.push(n.callFrame.functionName || "?");
        const key = names.join("<");
        selfs.set(key, (selfs.get(key) ?? 0) + s.dt / 1000);
      }
    const js = [...selfs]
      .filter(([k]) => !k.startsWith("(idle)") && !k.startsWith("(program)"))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([k, v]) => `${k} ${v.toFixed(1)}`);
    console.log(
      `${(Number(at) / 1000).toFixed(2)}秒 ${gap}ms | ${told.map(([k, ms, n]) => `${k}${n > 1 ? `×${n}` : ""} ${ms.toFixed(1)}`).join(" ; ")} | JS ${js.join(" ; ")}`,
    );
  }
  console.log("-- 合計");
  for (const [k, ms] of [...totals].sort((a, b) => b[1] - a[1]).slice(0, 25))
    console.log(`${ms.toFixed(0)}ms ${k}`);
}

if (process.argv[1]?.endsWith("trace.ts")) tellTrace(process.argv[2]!);

import { readFileSync } from "node:fs";

interface Event {
  name: string;
  cat?: string;
  ph: string;
  ts: number;
  dur?: number;
  pid: number;
  tid: number;
  args?: Record<string, unknown>;
}

interface Span extends Event {
  dur: number;
}

const LEAST = 6000;
const MAKING = /compile|shader|pipeline|MTLLibrary|precompile|program/i;

function spans(all: Event[]): Span[] {
  const open = new Map<string, Event[]>();
  const out: Span[] = [];
  for (const e of all) {
    if (e.ph === "X") out.push({ ...e, dur: e.dur ?? 0 });
    const key = `${e.pid}/${e.tid}`;
    if (e.ph === "B") open.set(key, [...(open.get(key) ?? []), e]);
    if (e.ph === "E") {
      const from = open.get(key)?.pop();
      if (from) out.push({ ...from, dur: e.ts - from.ts });
    }
  }
  return out;
}

const told = (e: Span): string => {
  const {
    src_func: func,
    src_file: file,
    ...rest
  } = (e.args ?? {}) as Record<string, unknown> & {
    src_func?: string;
    src_file?: string;
  };
  const more = func ? `${func}@${file?.split("/").at(-1)}` : JSON.stringify(rest);
  return `${e.name} ${(e.dur / 1000).toFixed(1)}ms ${more.slice(0, 110)}`;
};

export function tellStalls(path: string, long = 40): void {
  const { traceEvents: all } = JSON.parse(readFileSync(path, "utf8")) as { traceEvents: Event[] };
  all.sort((a, b) => a.ts - b.ts);
  const names = new Map<string, string>();
  for (const e of all) {
    if (e.name === "process_name") names.set(`${e.pid}`, String(e.args!.name));
    if (e.name === "thread_name") names.set(`${e.pid}/${e.tid}`, String(e.args!.name));
  }
  const who = (e: Event): string =>
    `${names.get(`${e.pid}`) ?? e.pid}:${names.get(`${e.pid}/${e.tid}`) ?? e.tid}`;
  const late = all.filter((e) => e.name.startsWith("orvelka-late"));
  const first = late[0];
  if (!first) return console.log("遅れた印が無い", all.length);
  const zero = first.ts - Number(first.name.split(" ")[2]) * 1000;
  const list = spans(all);
  console.log(`== ${path} 出来事 ${all.length} 25ms超え ${late.length}`);
  const cats = Map.groupBy(list, (e) => `${who(e).split(":")[0]} ${e.cat}`);
  for (const [key, l] of [...cats].sort((a, b) => b[1].length - a[1].length).slice(0, 14))
    console.log(`   ${key} ${l.length}`);
  const making = list.filter((e) => MAKING.test(e.name) && e.ts >= zero);
  const rows = Map.groupBy(making, (e) => `${who(e)} ${e.name}`);
  for (const [key, l] of [...rows]
    .sort((a, b) => b[1].reduce((s, e) => s + e.dur, 0) - a[1].reduce((s, e) => s + e.dur, 0))
    .slice(0, 24))
    console.log(
      `作る ${l.length}回 計${(l.reduce((s, e) => s + e.dur, 0) / 1000).toFixed(1)}ms ${key} | ${l
        .toSorted((a, b) => b.dur - a.dur)
        .slice(0, 8)
        .map((e) => `${((e.ts - zero) / 1e6).toFixed(2)}秒 ${(e.dur / 1000).toFixed(1)}`)
        .join("、")}`,
    );
  for (const mark of late) {
    const gap = Number(mark.name.split(" ")[1]);
    if (gap < long) continue;
    const [from, to] = [mark.ts - gap * 1000 - 8000, mark.ts];
    const seen = list
      .map((e) => ({ e, over: Math.min(to, e.ts + e.dur) - Math.max(from, e.ts) }))
      .filter((s) => s.over > LEAST && s.e.dur < 3e6);
    console.log(`-- ${((mark.ts - zero) / 1e6).toFixed(2)}秒 ${gap}ms`);
    for (const [key, l] of Map.groupBy(seen, (s) => who(s.e)))
      console.log(
        `   ${key} | ${l
          .sort((a, b) => a.e.dur - b.e.dur)
          .slice(0, 9)
          .map((s) => told(s.e))
          .join(" ; ")}`,
      );
  }
}

if (process.argv[1]?.endsWith("stalls.ts"))
  tellStalls(process.argv[2]!, Number(process.argv[3] ?? 40));

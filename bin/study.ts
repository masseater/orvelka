import { parseArgs } from "node:util";
import { studyLogs } from "#/study/index.ts";

const { values, positionals: files } = parseArgs({
  allowPositionals: true,
  options: {
    set: { type: "string", multiple: true, default: [] },
    sweep: { type: "boolean", default: false },
    mode: { type: "string" },
    machine: { type: "string" },
    since: { type: "string", default: "1970-01-01" },
    cpu: { type: "string", default: "0" },
    json: { type: "string" },
  },
});
const bouts = Number(values.cpu);
if (!files.length && !bouts)
  throw new Error(
    "node bin/study.ts <書き出した対戦ログ> [--set=inertia.lose.air=0.002 | --sweep] [--mode=tag,online] [--machine=halyard] [--since=2026-12-24T18:00+09:00] [--cpu=<動きまで調べる CPU 同士の試合の数>] [--json=<出力先>]",
  );
await studyLogs({
  files,
  since: Date.parse(values.since),
  modes: values.mode?.split(","),
  machines: values.machine?.split(","),
  bouts,
  edits: values.set.map((edit) => {
    const [path, to] = edit.split("=") as [string, string];
    return { path, to: Number(to) };
  }),
  sweep: values.sweep,
  out: values.json,
});

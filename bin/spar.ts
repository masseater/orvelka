import { parseArgs } from "node:util";
import { spar } from "#/tournament/index.ts";

const { values, positionals: tries } = parseArgs({
  allowPositionals: true,
  options: {
    reps: { type: "string", default: "8" },
    level: { type: "string", default: "4" },
    against: { type: "string" },
    with: { type: "string" },
    each: { type: "boolean", default: false },
  },
});
await spar({
  tries,
  reps: Number(values.reps),
  level: Number(values.level),
  against: Number(values.against ?? values.level),
  teams: values.with?.split(","),
  each: values.each,
});

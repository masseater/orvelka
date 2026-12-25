import { parseArgs } from "node:util";
import { sway } from "#/tournament/index.ts";

const { values } = parseArgs({
  options: {
    matches: { type: "string", default: "24000" },
    seed: { type: "string", default: "1" },
    from: { type: "string" },
    out: { type: "string" },
  },
});
await sway({ ...values, matches: Number(values.matches), seed: Number(values.seed) });

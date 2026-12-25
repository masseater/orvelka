import { parseArgs } from "node:util";
import { clouds } from "#/clouds/index.ts";

const { values, positionals: stages } = parseArgs({
  allowPositionals: true,
  options: {
    n: { type: "string", default: "2048" },
    fold: { type: "string", default: "2" },
    quality: { type: "string", default: "84" },
  },
});
await clouds(stages, {
  n: Number(values.n),
  fold: Number(values.fold),
  quality: Number(values.quality),
  out: new URL("../public/sky/", import.meta.url).pathname,
});

import { parseArgs } from "node:util";
import { smoke } from "#/smoke/index.ts";

const { values, positionals: names } = parseArgs({
  allowPositionals: true,
  options: {
    n: { type: "string", default: "128" },
    res: { type: "string", default: "144" },
    quality: { type: "string", default: "82" },
  },
});
await smoke(names, {
  n: Number(values.n),
  res: Number(values.res),
  quality: Number(values.quality),
  out: new URL("../public/fx/", import.meta.url).pathname,
});

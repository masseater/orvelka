import { parseArgs } from "node:util";
import { forge } from "#/forge/index.ts";

const { values, positionals: ids } = parseArgs({
  allowPositionals: true,
  options: {
    coarse: { type: "string", default: "1" },
    heavy: { type: "string" },
    out: { type: "string", default: new URL("../public/mech/", import.meta.url).pathname },
  },
});
await forge(ids, {
  coarse: Number(values.coarse),
  heavy: values.heavy === undefined ? undefined : Number(values.heavy),
  out: values.out,
});

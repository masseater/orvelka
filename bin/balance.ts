import { parseArgs } from "node:util";
import { balance } from "#/tournament/index.ts";

const { values } = parseArgs({
  options: {
    share: { type: "string", default: "1" },
    level: { type: "string", default: "4" },
    set: { type: "string", multiple: true, default: [] },
    out: { type: "string" },
  },
});
await balance({
  share: Number(values.share),
  level: Number(values.level),
  edits: values.set.map((edit) => {
    const [path, value] = edit.split("=") as [string, string];
    return { path: path.split("."), value: JSON.parse(value) as unknown };
  }),
  out: values.out,
});

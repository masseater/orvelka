import { parseArgs } from "node:util";
import { reportTremors } from "#/posture/index.ts";
import { MACHINES, machineIndex } from "#/tuning/index.ts";

const {
  values: { top, beat, bone },
  positionals: ids,
} = parseArgs({
  allowPositionals: true,
  options: {
    top: { type: "string", default: "8" },
    beat: { type: "string" },
    bone: { type: "string" },
  },
});
await reportTremors(
  ids.length ? ids.map(machineIndex) : MACHINES.flatMap((m, i) => (m.draft ? [] : [i])),
  Number(top),
  beat && bone ? { beat, bone } : undefined,
);

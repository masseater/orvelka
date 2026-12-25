import { publish } from "#/tuner/index.ts";

const [out] = process.argv.slice(2);
if (!out) throw new Error("node bin/tuner.ts <書き出し先>");
await publish(out);

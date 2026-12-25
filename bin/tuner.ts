import { publish } from "#/tuner/index.ts";

const [name = "", out = ""] = process.argv.slice(2);
await publish(name, out);

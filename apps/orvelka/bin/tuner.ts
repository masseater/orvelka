import { publish } from "#/tuner/index.ts";

await publish(process.argv[2] ?? "");

import { PAGES, publish } from "#/tuner/index.ts";

const [name, out] = process.argv.slice(2);
const page = PAGES.find((p) => p === name);
if (!page || !out) throw new Error(`node bin/tuner.ts <${PAGES.join("|")}> <書き出し先>`);
await publish(page, out);

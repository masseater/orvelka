import { drawViews } from "#/playtest/index.ts";

await drawViews(process.argv.slice(2), new URL("../views/", import.meta.url).pathname);
process.exit();

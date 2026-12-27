import { drawCatalog } from "#/playtest/index.ts";

await drawCatalog(process.argv.slice(2), new URL("../catalog/", import.meta.url).pathname);
process.exit();

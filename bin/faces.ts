import { drawFaces } from "#/playtest/index.ts";

await drawFaces(process.argv.slice(2), new URL("../public/faces/", import.meta.url).pathname);
process.exit();

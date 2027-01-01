import { measureLoad } from "#/playtest/index.ts";

const [root, ...queries] = process.argv.slice(2);
if (!root || !queries.length)
  throw new Error("node bin/load.ts <作業フォルダー> <bench.html の指定>...");
await measureLoad(root, queries);
process.exit();

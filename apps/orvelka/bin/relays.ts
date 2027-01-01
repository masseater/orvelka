import { checkRelays } from "#/playtest/index.ts";

process.exit((await checkRelays()) ? 0 : 1);

import { compareEngines } from "#/playtest/index.ts";

const [names = "chromium,firefox,webkit", matches = "120"] = process.argv.slice(2);
process.exit((await compareEngines(names.split(","), Number(matches))) ? 0 : 1);

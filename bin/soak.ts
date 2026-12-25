import { soak } from "#/playtest/index.ts";

const [seconds = "90", query = "auto=tag&seed=7&cpu=1"] = process.argv.slice(2);
process.exit((await soak(Number(seconds), query)) ? 0 : 1);

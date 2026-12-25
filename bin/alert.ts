import { reportAlarms } from "#/threats/index.server.ts";

const [games = "60", level = "3"] = process.argv.slice(2);
await reportAlarms(Number(games), Number(level));

import { publishRoutes } from "#/routing/index.publish.ts";

await publishRoutes(process.argv[2] ?? "");

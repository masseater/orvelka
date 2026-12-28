import { publishViewer } from "#/showcase/index.publish.ts";

await publishViewer(process.argv[2] ?? "", process.argv[3] ?? "");

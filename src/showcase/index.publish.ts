import { publishPage } from "#/publish.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";

const HEAVY = /\.(mp3|json|jpg)$/;
const FLAT = MACHINES.flatMap(({ id }) => [`${id}.webp`, `${id}.bust.webp`]);
const ELSEWHERE = STAGES.slice(1).map(({ id }) => `${id}.`);

export async function publishViewer(out: string): Promise<void> {
  if (!out) throw new Error("node bin/viewer.ts <書き出し先>");
  await publishPage({
    page: "viewer.html",
    out,
    spare: (f) =>
      HEAVY.test(f) ||
      /^stage\d+\.webp$/.test(f) ||
      FLAT.includes(f) ||
      ELSEWHERE.some((at) => f.startsWith(at)),
  });
}

import { publishPage } from "#/publish.ts";
import { MACHINES, STAGES, machineIndex, unitsOf } from "#/tuning/index.ts";

const RIVALS = ["fid", "skipjack"];
const HEAVY = /\.(mp3|json|jpg)$/;
const ELSEWHERE = STAGES.slice(1).map(({ id }) => `${id}.`);

export async function publishViewer(out: string, id: string): Promise<void> {
  const machine = MACHINES.find((m) => m.id === id);
  if (!out || !machine) throw new Error("node bin/viewer.ts <書き出し先> <機体>");
  const crew = new Set([
    id,
    ...RIVALS,
    ...[id, ...RIVALS].flatMap((m) => unitsOf(machineIndex(m))),
  ]);
  const absent = MACHINES.flatMap((m) => (crew.has(m.id) ? [] : [`${m.id}.`]));
  await publishPage({
    page: "viewer.html",
    out,
    spare: (f) =>
      HEAVY.test(f) ||
      /^stage\d+\.webp$|\.bust\.webp$/.test(f) ||
      MACHINES.some((m) => f === `${m.id}.webp`) ||
      [...absent, ...ELSEWHERE].some((at) => f.startsWith(at)),
    dress: (html) =>
      html
        .replace("<html", `<html data-machine="${id}"`)
        .replaceAll("機体ビュワー", `${machine.kana}のビュワー`),
  });
}

import { publishPage } from "#/publish.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";

const HEARD = /^(sfx|more|cues)\b/;
const HEAVY = /\.(mp3|json|jpg)$/;
const UNSHOWN = [
  ...STAGES.flatMap(({ id }, i) => [`stage${i}.webp`, ...(i ? [`${id}.`] : [])]),
  ...MACHINES.flatMap(({ id }) => [`${id}.webp`, `${id}.bust.webp`]),
];

export async function publish(out: string): Promise<void> {
  if (!out) throw new Error("node bin/tuner.ts <書き出し先>");
  await publishPage({
    page: "tuner.html",
    out,
    spare: (f) => UNSHOWN.some((at) => f.startsWith(at)) || (HEAVY.test(f) && !HEARD.test(f)),
  });
}

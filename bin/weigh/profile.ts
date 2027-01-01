import { begin, settle } from "./house.ts";

interface Spot {
  id: number;
  callFrame: { functionName: string; url: string; lineNumber: number };
  children?: number[];
}
interface Profile {
  nodes: Spot[];
  samples: number[];
  timeDeltas: number[];
}
interface Gpu {
  updateFrame(): void;
  backend: { device: { queue: { onSubmittedWorkDone(): Promise<void> } } };
}

const [root, out, stage = "0", lead = "500", frames = "160", top = "40"] = process.argv.slice(
  2,
) as [string, string, string?, string?, string?, string?];
const BEAT = 4;

const house = await settle(root, out);
await begin(house, stage);
const play = (): Promise<number[]> =>
  house.page.evaluate(async (beat) => {
    const { orvelka } = window;
    const { renderer } = orvelka.shell as unknown as { renderer: Gpu };
    const all: number[] = [];
    for (let i = 0; i < beat; i++) {
      renderer.updateFrame();
      const from = performance.now();
      orvelka.drive(1);
      all.push(performance.now() - from);
    }
    await renderer.backend.device.queue.onSubmittedWorkDone();
    return all;
  }, BEAT);

await house.page.evaluate((n) => window.orvelka.drive(n, false), Number(lead));
await play();
const wire = await house.page.context().newCDPSession(house.page);
await wire.send("Profiler.enable");
await wire.send("Profiler.setSamplingInterval", { interval: 100 });
await wire.send("Profiler.start");
const spent: number[] = [];
while (spent.length < Number(frames)) spent.push(...(await play()));
const { profile } = (await wire.send("Profiler.stop")) as unknown as { profile: Profile };

const own = new Map<number, number>();
profile.samples.forEach((id, i) =>
  own.set(id, (own.get(id) ?? 0) + profile.timeDeltas[i]! / 1000 / spent.length),
);
const spots = new Map(profile.nodes.map((n) => [n.id, n]));
const called = new Set(profile.nodes.flatMap((n) => n.children ?? []));
const nameOf = ({ callFrame: { functionName, url, lineNumber } }: Spot): string =>
  `${functionName || "名無し"} ${url.split("/").at(-1)}:${lineNumber + 1}`;
const [alone, within] = [new Map<string, number>(), new Map<string, number>()];
const add = (to: Map<string, number>, name: string, ms: number): void =>
  void to.set(name, (to.get(name) ?? 0) + ms);
const walk = (id: number, above: ReadonlySet<string>): number => {
  const spot = spots.get(id)!;
  const name = nameOf(spot);
  const mine = own.get(id) ?? 0;
  add(alone, name, mine);
  const inside = new Set([...above, name]);
  const all = (spot.children ?? []).reduce((ms, c) => ms + walk(c, inside), mine);
  if (!above.has(name)) add(within, name, all);
  return all;
};
for (const { id } of profile.nodes) if (!called.has(id)) walk(id, new Set());

const sorted = spent.toSorted((a, b) => a - b);
console.log(
  `ステージ${stage} ${spent.length}コマ 1コマのJS 平均${(spent.reduce((a, b) => a + b, 0) / spent.length).toFixed(2)} 中央${sorted[Math.floor(spent.length / 2)]!.toFixed(2)} 95%${sorted[Math.floor(spent.length * 0.95)]!.toFixed(2)}`,
);
for (const [title, sums] of [
  ["呼んだ先も含む時間", within],
  ["その関数だけの時間", alone],
] as const) {
  console.log(title);
  for (const [name, ms] of [...sums].toSorted((a, b) => b[1] - a[1]).slice(0, Number(top)))
    console.log(`${ms.toFixed(3)}ms ${name}`);
}
await house.leave();

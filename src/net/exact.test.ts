import { afterEach, expect, test, vi } from "vite-plus/test";

const EXACT: ReadonlySet<string> = new Set([
  "abs",
  "ceil",
  "clz32",
  "floor",
  "fround",
  "imul",
  "max",
  "min",
  "round",
  "sign",
  "sqrt",
  "trunc",
]);
type Calc = (...v: number[]) => number;

afterEach(() => vi.restoreAllMocks());

test("戦闘の計算と CPU は、ブラウザによって値が変わりうる関数を使わない", async () => {
  const calcs = Math as unknown as Record<string, Calc>;
  const used = new Set<string>();
  let watching = true;
  for (const name of Object.getOwnPropertyNames(Math)) {
    const calc = calcs[name];
    if (typeof calc !== "function" || EXACT.has(name)) continue;
    vi.spyOn(calcs, name).mockImplementation((...v) => {
      if (watching) used.add(name);
      return calc(...v);
    });
  }
  vi.resetModules();
  const [{ createWorld }, { stepWorld }, { Cpu }, { MACHINES }] = await Promise.all([
    import("#/sim/index.ts"),
    import("#/sim/index.ts"),
    import("#/ai/index.ts"),
    import("#/tuning/index.ts"),
  ]);
  for (let seed = 0; seed < 12; seed++) {
    const slots = [0, 1, 2, 3].map((n) => ({
      machine: (seed * 4 + n) % MACHINES.length,
      burst: ((seed + n) % 4) as 0 | 1 | 2 | 3,
    }));
    const w = createWorld({ stage: seed % 3, seed, slots });
    const minds = slots.map((_, n) => new Cpu(n, (seed + n) % 5, seed));
    while (!w.over)
      stepWorld(
        w,
        minds.map((m) => m.think(w)),
      );
  }
  watching = false;
  expect([...used]).toEqual([]);
});

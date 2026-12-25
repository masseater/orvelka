import { Cpu } from "#/ai/index.ts";
import { finishDraws } from "#/render/index.ts";
import { createWorld, stepWorld } from "#/sim/index.ts";
import { battleView, loadBattle, screen } from "./album.ts";
import { lists, numbers } from "./query.ts";

const middle = (list: number[]): number =>
  Number(list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)]!.toFixed(2));

export async function weigh(q: URLSearchParams): Promise<void> {
  const num = numbers(q);
  const list = lists(q)("p", "0,1,2,3");
  const [cw, ch, from, every, count] = [
    num("cw", 1280),
    num("ch", 720),
    num("from", 200),
    num("every", 60),
    num("n", 16),
  ];
  const renderer = await screen(q, cw, ch, 1);
  document.body.append(renderer.domElement);
  const seed = num("seed", 11);
  const w = createWorld({
    stage: num("s", 0),
    seed,
    slots: list.map((machine) => ({ machine, burst: 0 })),
  });
  await loadBattle(renderer, w);
  const view = battleView(renderer, q, w, { quality: "high" });
  await finishDraws(renderer);
  const minds = w.fighters.map((f) => new Cpu(f.slot, 2, seed));
  const { queue } = (
    renderer.backend as unknown as { device: { queue: { onSubmittedWorkDone(): Promise<void> } } }
  ).device;
  const [tick, frame, draw]: number[][] = [[], [], []];
  const seen: number[] = [];
  for (let t = 0; seen.length < count; t++) {
    stepWorld(
      w,
      minds.map((m) => m.think(w)),
    );
    const a = performance.now();
    view.tick();
    tick!.push(performance.now() - a);
    if (t < from || (t - from) % every) continue;
    for (let k = 0; k < 3; k++) {
      await new Promise(requestAnimationFrame);
      const b = performance.now();
      view.frame(1, () => cw / ch);
      const c = performance.now();
      await queue.onSubmittedWorkDone();
      if (!k) continue;
      frame!.push(c - b);
      draw!.push(performance.now() - c);
    }
    seen.push(renderer.info.render.triangles);
  }
  window.benchInfo = {
    tick: middle(tick!),
    frame: middle(frame!),
    draw: middle(draw!),
    triangles: middle(seen),
  };
}

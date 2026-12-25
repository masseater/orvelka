import type { WebGPURenderer } from "three/webgpu";
import { Cpu } from "../ai/cpu.ts";
import { crew } from "../app/foundry.ts";
import { refine } from "../mech/index.ts";
import { stock } from "../mech/munition.ts";
import { createWorld } from "../sim/state.ts";
import { stepWorld } from "../sim/world.ts";
import { MACHINES } from "../tuning.ts";
import { createRenderer } from "../view/arena.ts";
import { BattleView } from "../view/battle.ts";
import { finishDraws } from "../view/ahead.ts";
import type { Quality } from "../view/pipeline.ts";
import { plumes } from "../view/plume.ts";

const middle = (list: number[]): number => Number(list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)]!.toFixed(2));

export async function weigh(q: URLSearchParams): Promise<void> {
  const num = (k: string, v: number): number => Number(q.get(k) ?? v);
  const list = (q.get("p") ?? "0,1,2,3").split(",").map(Number);
  const [cw, ch, from, every, count] = [num("cw", 1280), num("ch", 720), num("from", 200), num("every", 60), num("n", 16)];
  const renderer: WebGPURenderer = await createRenderer(false, false);
  renderer.setPixelRatio(1);
  renderer.setSize(cw, ch);
  document.body.append(renderer.domElement);
  const seed = num("seed", 11);
  const w = createWorld({ stage: num("s", 0), seed, slots: list.map((machine) => ({ machine, burst: 0 })) });
  await Promise.all([stock(), plumes(), ...crew(list).map((i) => refine(MACHINES[i]!.id))]);
  const view = new BattleView(renderer, w, [{ slot: 0, target: null }], (q.get("quality") ?? "high") as Quality);
  await finishDraws(renderer);
  const minds = w.fighters.map((f) => new Cpu(f.slot, 2, seed));
  const { queue } = (renderer.backend as unknown as { device: { queue: { onSubmittedWorkDone(): Promise<void> } } }).device;
  const [tick, frame, draw]: number[][] = [[], [], []];
  const seen: number[] = [];
  for (let t = 0; seen.length < count; t++) {
    stepWorld(w, minds.map((m) => m.think(w)));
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
  (window as unknown as { benchInfo: unknown }).benchInfo = { tick: middle(tick!), frame: middle(frame!), draw: middle(draw!), triangles: middle(seen) };
}

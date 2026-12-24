import { expect, test } from "vitest";
import { Cpu } from "../src/ai/cpu.ts";
import { createWorld } from "../src/sim/state.ts";
import { stepWorld } from "../src/sim/world.ts";
import { Actor } from "../src/view/actor.ts";
import { Clearance } from "../src/view/clearance.ts";

const PAIRS = (["L", "R"] as const).flatMap((n) => [
  [`shoulder${n}`, "chest"], [`elbow${n}`, "chest"], [`pauldron${n}`, `shoulder${n}`], [`pauldron${n}`, "head"], [`skirtF${n}`, `hip${n}`], [`skirtS${n}`, `hip${n}`], [`toe${n}`, `knee${n}`],
] as const);

test("めり込みの直しを1コマおきに解く遠い機体でも、部位が重なる深さは、毎コマ解く機体とほとんど変わらない", () => {
  const w = createWorld({ stage: 0, seed: 5, slots: [0, 1, 2, 3].map((machine) => ({ machine, burst: 0 })) });
  const minds = w.fighters.map((f) => new Cpu(f.slot, 3, 5));
  const [every, half] = [false, true].map((remote) => w.fighters.map((f) => {
    const a = new Actor(f.slot, f);
    a.motion.remote = remote;
    return { a, gauge: new Clearance(a.rig.model, a.rig.bones).gauge(PAIRS), sum: 0 };
  }));
  let ticks = 0;
  for (; ticks < 500 && !w.over; ticks++) {
    stepWorld(w, minds.map((m) => m.think(w)));
    for (const set of [every!, half!]) for (const q of set) {
      const f = w.fighters.find((o) => o.slot === q.a.slot)!;
      q.a.tick(w, f, (slot) => set.find((o) => o.a.slot === slot)?.a.motion);
      q.a.place(w, f, 1);
      q.sum += q.gauge();
    }
  }
  every!.forEach((q, i) => expect(half![i]!.sum / ticks, q.a.rig.model.id).toBeLessThan(q.sum / ticks + 0.03));
}, 60_000);

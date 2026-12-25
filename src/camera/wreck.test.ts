import { describe, expect, it } from "vite-plus/test";
import { ST, bySlot, createWorld, rouseIn, type SimEvent, type World } from "#/sim/index.ts";
import { ruinOf, sink, told, type Ruin } from "./wreck.ts";

const HIGH = 140;

function shot(up: number): { w: World; r: Ruin } {
  const w = createWorld({
    stage: 0,
    seed: 3,
    slots: [0, 1, 2, 3].map((machine) => ({ machine, burst: 0 })),
  });
  const f = bySlot(w, 2)!;
  Object.assign(f, { x: 130, z: 180, y: up, hp: 0 });
  const kill: SimEvent = { ...told("kill", f), b: 0 };
  return { w, r: ruinOf(w, kill) };
}

describe("止めを刺された機体", () => {
  it("高い所から落ちる間、体勢を立て直さない", () => {
    const { w, r } = shot(HIGH);
    for (let steps = 0; steps < 90 && r.flying; steps++)
      expect(rouseIn(sink(w, bySlot(w, 2)!, r, steps, false).body), `${steps}`).toBeGreaterThan(0);
  });

  it("爆発したら姿を消し、その場から動かない", () => {
    const { w, r } = shot(HIGH);
    for (let steps = 0; steps < 20; steps++) sink(w, bySlot(w, 2)!, r, steps, false);
    const { x, y, z } = sink(w, bySlot(w, 2)!, r, 20, true).body;
    for (let steps = 21; steps < 80; steps++)
      expect(sink(w, bySlot(w, 2)!, r, steps, true).body).toMatchObject({
        x,
        y,
        z,
        state: ST.dead,
      });
  });
});

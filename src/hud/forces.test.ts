import { describe, expect, it } from "vite-plus/test";
import type { Brush } from "#/lettering/index.ts";
import { createWorld } from "#/sim/index.ts";
import { Forces } from "./forces.ts";

const slots = [0, 1, 2, 3].map((machine) => ({ machine, burst: 0 as const }));

function hear(by: number, order: number): Forces {
  const w = createWorld({ stage: 0, seed: 1, slots });
  const forces = new Forces({} as Brush);
  w.fighters.find((f) => f.slot === by)!.order = order;
  w.events = [{ t: "order", a: by, b: -1, x: 0, y: 0, z: 0, v: order, s: "" }];
  forces.tick(
    w,
    w.fighters.find((f) => f.slot === 0)!,
  );
  w.events = [];
  return forces;
}

describe("相方の合図", () => {
  it("相方が出した合図は、相方の言葉として出る", () => {
    expect(hear(1, 2).said).toEqual({ 1: "サガレ" });
  });

  it("自分が出した指示と敵が出した指示は、相方の言葉にしない", () => {
    expect(hear(0, 2).said).toEqual({});
    expect(hear(2, 2).said).toEqual({});
  });

  it("相方の言葉は、しばらくすると消える", () => {
    const forces = hear(1, 1);
    const w = createWorld({ stage: 0, seed: 1, slots });
    for (let i = 0; i < 200; i++) forces.tick(w, w.fighters[0]!);
    expect(forces.said).toEqual({});
  });
});

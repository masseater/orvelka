import { readFile } from "node:fs/promises";
import { InstancedMesh, Scene, Vector3 } from "three/webgpu";
import { beforeAll, expect, it, vi } from "vite-plus/test";
import { Effects } from "#/effects/index.ts";
import { stock } from "#/mech/index.ts";
import { Actor } from "#/motion/index.ts";
import { Mirror } from "#/render/index.ts";
import { NEUTRAL, createWorld, stepWorld } from "#/sim/index.ts";
import { LOOKS, Lamps } from "#/stage/index.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";

const field = STAGES[0]!;

beforeAll(async () => {
  vi.stubGlobal("fetch", async () => new Response(await readFile("public/mech/munition.bin")));
  await stock();
  vi.unstubAllGlobals();
});

it.each(MACHINES.map((m, i) => [m.name, i] as const))(
  "%s が覚醒技を使うまで、その技の物は1つも見えない",
  (_, machine) => {
    const w = createWorld({
      stage: 0,
      seed: 1,
      slots: Array.from({ length: 4 }, () => ({ machine, burst: 0 as const })),
    });
    const actors = w.fighters.map((f) => new Actor(f.slot, f));
    const effects = new Effects(
      { lamps: new Lamps(), field, wet: () => 0, scene: new Scene(), mirror: new Mirror([]) },
      LOOKS[field.id]!,
      actors,
    );
    for (let i = 0; i < 30; i++) {
      stepWorld(w, [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
      effects.tick(w, actors);
    }
    effects.frame(w, actors, 1, new Vector3(0, 30, 0));
    const seen = effects.group.children.filter((o) => o instanceof InstancedMesh && o.visible);
    expect(seen.map((o) => (o as InstancedMesh).count)).toEqual([]);
  },
);

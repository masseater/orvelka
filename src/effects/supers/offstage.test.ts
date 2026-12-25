import { readFile } from "node:fs/promises";
import { InstancedMesh, Scene, Vector3 } from "three/webgpu";
import { beforeAll, describe, expect, it, vi } from "vite-plus/test";
import { Effects } from "#/effects/index.ts";
import { munition, stock } from "#/mech/index.ts";
import { Actor } from "#/motion/index.ts";
import { Mirror } from "#/render/index.ts";
import { NEUTRAL, createWorld, stepWorld } from "#/sim/index.ts";
import { LOOKS, Lamps } from "#/stage/index.ts";
import { parse } from "#/trials/index.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";

const field = STAGES[0]!;

beforeAll(async () => {
  vi.stubGlobal("fetch", async () => new Response(await readFile("public/mech/munition.bin")));
  await stock();
  vi.unstubAllGlobals();
});

function played(machine: number) {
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
  const step = (word = NEUTRAL): void => {
    stepWorld(w, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
    effects.tick(w, actors);
  };
  const seen = (): number[] => {
    effects.frame(w, actors, 1, new Vector3(0, 30, 0));
    return effects.group.children
      .filter((o) => o instanceof InstancedMesh && o.visible)
      .map((o) => (o as InstancedMesh).count);
  };
  return { w, effects, step, seen };
}

it.each(MACHINES.map((m, i) => [m.name, i] as const))(
  "%s が覚醒技を使うまで、その技の物は1つも見えない",
  (_, machine) => {
    const { step, seen } = played(machine);
    for (let i = 0; i < 30; i++) step();
    expect(seen()).toEqual([]);
  },
);

function burst(id: string) {
  const play = played(MACHINES.findIndex((m) => m.id === id));
  const [me, , foe] = play.w.fighters;
  Object.assign(foe!, { x: 130, z: 180, y: 0, hp: 9000, stood: 1 });
  Object.assign(me!, { x: 130, z: 225, y: 0, yaw: Math.PI, burstLeft: 900, target: 2 });
  for (const word of parse("5*4 5E")) play.step(word);
  return play;
}

describe("BALLASTの錘", () => {
  const weights = ({ effects, seen }: ReturnType<typeof burst>): number => {
    seen();
    return effects.group.children
      .filter((o) => o instanceof InstancedMesh && o.geometry === munition("weight"))
      .reduce((sum, o) => sum + (o as InstancedMesh).count, 0);
  };

  it("相手の左右に落ちて立ち、その場所を塞ぐ", () => {
    const play = burst("ballast");
    for (let t = 0; t < 90; t++) play.step();
    expect(weights(play)).toBe(3);
    const blocked = [-26, 26].map((x) => play.effects.solid(130 + x, 4, 180));
    expect(blocked).toEqual([true, true]);
    expect(play.effects.solid(130, 4, 225)).toBe(false);
  });

  it("試合が決まると、まだ空中にある錘は降ってこない", () => {
    const play = burst("ballast");
    for (let t = 0; t < 60 && weights(play) < 2; t++) play.step();
    expect(weights(play)).toBe(2);
    play.w.over = play.w.frame;
    for (let t = 0; t < 60; t++) play.step();
    expect(weights(play)).toBe(0);
  });
});

it("DAVITの巨大な腕は、1度も描かれていなくても、相手までのあいだを塞ぐ", () => {
  const { effects, step } = burst("davit");
  const blocked = (): boolean =>
    Array.from({ length: 24 }, (_, i) => 4 + i * 2).some((y) => effects.solid(130, y, 200));
  const beats = Array.from({ length: 260 }, () => {
    step();
    return blocked();
  });
  expect(beats[0]).toBe(false);
  expect(beats.filter(Boolean).length).toBeGreaterThan(8);
  expect(beats.at(-1)).toBe(false);
});

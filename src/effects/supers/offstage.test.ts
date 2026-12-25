import { readFile } from "node:fs/promises";
import { InstancedMesh, Scene, Vector3 } from "three/webgpu";
import { beforeAll, describe, expect, it, vi } from "vite-plus/test";
import { Effects } from "#/effects/index.ts";
import { munition, stock } from "#/mech/index.ts";
import { Actor } from "#/motion/index.ts";
import { Mirror } from "#/render/index.ts";
import {
  NEUTRAL,
  ST,
  bySlot,
  createWorld,
  endAction,
  setState,
  stepWorld,
  type World,
} from "#/sim/index.ts";
import { LOOKS, Lamps, MOVES } from "#/stage/index.ts";
import { enter, parse, rig } from "#/trials/index.ts";
import { CARDS, MACHINES, STAGES, machineIndex } from "#/tuning/index.ts";

const field = STAGES[0]!;
const EYE = new Vector3(0, 30, 0);
const STOPPED = 40;

beforeAll(async () => {
  vi.stubGlobal("fetch", async () => new Response(await readFile("public/mech/munition.bin")));
  await stock();
  vi.unstubAllGlobals();
});

interface Show {
  w: World;
  effects: Effects;
  step(word?: number): void;
  seen(): InstancedMesh[];
}

function played(w: World): Show {
  const actors = w.fighters.map((f) => new Actor(f.slot, f));
  const effects = new Effects(
    { lamps: new Lamps(), field, wet: () => 0, scene: new Scene(), mirror: new Mirror([]) },
    LOOKS[field.id]!,
    actors,
  );
  const motionOf = (slot: number) => actors.find((a) => a.slot === slot)?.motion;
  return {
    w,
    effects,
    step(word = NEUTRAL) {
      stepWorld(w, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
      w.fighters.forEach((f, i) => actors[i]!.tick(w, f, motionOf));
      effects.tick(w, actors);
    },
    seen() {
      w.fighters.forEach((f, i) => actors[i]!.place(w, f, 1));
      effects.frame(w, actors, 1, EYE);
      return effects.group.children.filter(
        (o): o is InstancedMesh => o instanceof InstancedMesh && o.visible,
      );
    },
  };
}

const crowd = (machine: number): World =>
  createWorld({
    stage: 0,
    seed: 1,
    slots: Array.from({ length: 4 }, () => ({ machine, burst: 0 as const })),
  });
const many = (list: readonly InstancedMesh[]): number => list.reduce((n, o) => n + o.count, 0);

it.each(MACHINES.map((m, i) => [m.name, i] as const))(
  "%s が覚醒技を使うまで、その技の物は1つも見えない",
  (_, machine) => {
    const show = played(crowd(machine));
    for (let i = 0; i < 30; i++) show.step();
    expect(show.seen().map((o) => o.count)).toEqual([]);
  },
);

it.each(MACHINES.map((m, i) => [m, i] as const))(
  "$name の覚醒技は、撃っている途中で止められても、残っている弾のほかに物を残さない",
  ({ id }, machine) => {
    const show = played(rig([machine, null, 0, null], { dist: 80 }).w);
    const me = bySlot(show.w, 0)!;
    for (const word of parse(`${enter(me, CARDS.get(`${id}.super`)!)} 5*300`)) {
      show.step(word);
      if (me.moveFrame === STOPPED) {
        endAction(me);
        setState(me, ST.stun, STOPPED);
      }
    }
    const left = show.seen().filter((o) => o.layers.isEnabled(MOVES));
    expect(many(left)).toBe(show.w.shots.length);
  },
);

function unleashed(machine: string): Show {
  const show = played(crowd(machineIndex(machine)));
  const [me, , foe] = show.w.fighters;
  Object.assign(foe!, { x: 130, z: 180, y: 0, hp: 9000, stood: 1 });
  Object.assign(me!, { x: 130, z: 225, y: 0, yaw: Math.PI, burstLeft: 900, target: 2 });
  for (const word of parse("5*4 5E")) show.step(word);
  return show;
}

describe("BALLASTの錘", () => {
  const weights = (show: Show): number =>
    many(show.seen().filter((o) => o.geometry === munition("weight")));

  it("相手の左右に落ちて立ち、その場所を塞ぐ", () => {
    const show = unleashed("ballast");
    for (let t = 0; t < 90; t++) show.step();
    expect(weights(show)).toBe(3);
    const blocked = [-26, 26].map((x) => show.effects.solid(130 + x, 4, 180));
    expect(blocked).toEqual([true, true]);
    expect(show.effects.solid(130, 4, 225)).toBe(false);
  });

  it("試合が決まると、まだ空中にある錘は降ってこない", () => {
    const show = unleashed("ballast");
    for (let t = 0; t < 60 && weights(show) < 2; t++) show.step();
    expect(weights(show)).toBe(2);
    show.w.over = show.w.frame;
    for (let t = 0; t < 60; t++) show.step();
    expect(weights(show)).toBe(0);
  });
});

it("KEDGEの船は、浮いている間だけ、その場所を塞ぐ", () => {
  const show = unleashed("kedge");
  const blocks = (): number => {
    let n = 0;
    for (let x = 90; x <= 170; x += 4)
      for (let y = 2; y <= 34; y += 4)
        for (let z = 205; z <= 245; z += 4) n += Number(show.effects.solid(x, y, z));
    return n;
  };
  expect(blocks()).toBe(0);
  for (let t = 0; t < 60; t++) show.step();
  expect(blocks()).toBeGreaterThan(60);
  for (let t = 0; t < 180; t++) show.step();
  expect(blocks()).toBe(0);
});

it("DAVITの巨大な腕は、1度も描かれていなくても、相手までのあいだを塞ぐ", () => {
  const show = unleashed("davit");
  const blocked = (): boolean =>
    Array.from({ length: 24 }, (_, i) => 4 + i * 2).some((y) => show.effects.solid(130, y, 200));
  const beats = Array.from({ length: 260 }, () => {
    show.step();
    return blocked();
  });
  expect(beats[0]).toBe(false);
  expect(beats.filter(Boolean).length).toBeGreaterThan(8);
  expect(beats.at(-1)).toBe(false);
});

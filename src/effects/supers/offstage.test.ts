import { readFile } from "node:fs/promises";
import { InstancedMesh, Scene, Vector3 } from "three/webgpu";
import { beforeAll, expect, it, vi } from "vite-plus/test";
import { Effects } from "#/effects/index.ts";
import { stock } from "#/mech/index.ts";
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
import { CARDS, MACHINES, STAGES } from "#/tuning/index.ts";

const field = STAGES[0]!;
const EYE = new Vector3(0, 30, 0);
const STOPPED = 40;

beforeAll(async () => {
  vi.stubGlobal("fetch", async () => new Response(await readFile("public/mech/munition.bin")));
  await stock();
  vi.unstubAllGlobals();
});

function troupe(w: World): { tick: () => void; frame: () => void; seen: () => InstancedMesh[] } {
  const actors = w.fighters.map((f) => new Actor(f.slot, f));
  const effects = new Effects(
    { lamps: new Lamps(), field, wet: () => 0, scene: new Scene(), mirror: new Mirror([]) },
    LOOKS[field.id]!,
    actors,
  );
  const motionOf = (slot: number) => actors.find((a) => a.slot === slot)?.motion;
  return {
    tick() {
      w.fighters.forEach((f, i) => actors[i]!.tick(w, f, motionOf));
      effects.tick(w, actors);
    },
    frame() {
      w.fighters.forEach((f, i) => actors[i]!.place(w, f, 1));
      effects.frame(w, actors, 1, EYE);
    },
    seen: () =>
      effects.group.children.filter(
        (o): o is InstancedMesh => o instanceof InstancedMesh && o.visible,
      ),
  };
}

it.each(MACHINES.map((m, i) => [m.name, i] as const))(
  "%s が覚醒技を使うまで、その技の物は1つも見えない",
  (_, machine) => {
    const w = createWorld({
      stage: 0,
      seed: 1,
      slots: Array.from({ length: 4 }, () => ({ machine, burst: 0 as const })),
    });
    const show = troupe(w);
    for (let i = 0; i < 30; i++) {
      stepWorld(w, [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
      show.tick();
    }
    show.frame();
    expect(show.seen().map((o) => o.count)).toEqual([]);
  },
);

it.each(MACHINES.map((m, i) => [m, i] as const))(
  "$name の覚醒技は、撃っている途中で止められても、残っている弾のほかに物を残さない",
  ({ id }, machine) => {
    const { w } = rig([machine, null, 0, null], { dist: 80 });
    const me = bySlot(w, 0)!;
    const show = troupe(w);
    for (const word of parse(`${enter(me, CARDS.get(`${id}.super`)!)} 5*300`)) {
      stepWorld(w, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
      if (me.moveFrame === STOPPED) {
        endAction(me);
        setState(me, ST.stun, STOPPED);
      }
      show.tick();
    }
    show.frame();
    const left = show.seen().filter((o) => o.layers.isEnabled(MOVES));
    expect(left.reduce((n, o) => n + o.count, 0)).toBe(w.shots.length);
  },
);

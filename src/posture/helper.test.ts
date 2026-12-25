import { Scene } from "three/webgpu";
import { expect, test } from "vite-plus/test";
import { Helpers, type Actor } from "#/motion/index.ts";
import { NEUTRAL, bySlot, type Fighter, type World } from "#/sim/index.ts";
import { enter, parse, rig } from "#/trials/index.ts";
import { CARDS, MACHINES, isMelee, machineIndex, type MoveCard } from "#/tuning/index.ts";
import { Watch, sceneOf } from "./flow.ts";

const CALLER = 0;
const RIVAL = MACHINES.findIndex((m) => m.id === "fender");
const CALLS = [...CARDS.values()].filter(
  ({ def }) => !isMelee(def) && def.assist?.some((q) => machineIndex(q.unit) >= 0),
);
const each = test.each(CALLS.map((c) => [c.id, c] as const));

type Look = (helper: { f: Fighter; actor: Actor; faded: number }, all: World) => void;

function call(c: MoveCard, look: Look, times = 1, rest = 330): Helpers {
  const r = rig([c.machine, null, RIVAL, null]);
  const me = r.w.fighters[CALLER]!;
  const helpers = new Helpers(new Scene(), r.w);
  const words = parse(Array.from({ length: times }, () => enter(me, c)).join(" 5*45 "));
  for (let i = 0; i < words.length + rest; i++) {
    r.step([words[i] ?? NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
    const all = helpers.follow(r.w);
    helpers.tick(
      all,
      () => undefined,
      () => "whole",
    );
    helpers.frame(r.w, 1);
    for (const actor of helpers.out)
      look({ f: bySlot(all, actor.slot)!, actor, faded: helpers.faded(actor.slot) }, all);
  }
  return helpers;
}

const away = (a: { x: number; z: number }, b: { x: number; z: number }): number =>
  Math.hypot(a.x - b.x, a.z - b.z);

const seatOf = (w: World, f: Fighter) =>
  w.assists
    .filter((q) => q.machine === f.machine && q.state !== "go")
    .toSorted((a, b) => away(a, f) - away(b, f))[0];

each("%s の支援機は、離れた所から飛び込み、撃つより前に呼ばれた場所へ着く", (_, c) => {
  const [first, ready] = [new Map<number, number>(), new Map<number, number>()];
  call(c, ({ f }, w) => {
    const q = seatOf(w, f);
    if (!q) return;
    if (!first.has(f.slot)) first.set(f.slot, away(q, f));
    if (q.state === "work" && q.stateFrame === (q.spec.spawns?.[0]?.at ?? 10))
      ready.set(f.slot, away(q, f));
  });
  expect(Math.min(...first.values())).toBeGreaterThan(20);
  expect(ready.size).toBe(first.size);
  expect(Math.max(...ready.values())).toBeLessThan(0.5);
});

each("%s の支援機は、来てから帰るまで、体も関節も1コマで飛び移らない", (_, c) => {
  const watches = new Map<Actor, Watch>();
  const steps: number[] = [];
  call(c, ({ f, actor }) => {
    const watch = watches.get(actor) ?? new Watch(actor);
    if (watches.has(actor)) steps.push(Math.hypot(f.vx, f.vy, f.vz));
    watches.set(actor, watch);
    watch.take(sceneOf(f), f.hitstop > 0 || f.meleePhase === 1);
  });
  expect(Math.max(...steps)).toBeLessThan(6);
  expect([...watches.values()].flatMap((watch) => watch.jumps(1, 4))).toEqual([]);
});

each("%s の支援機の弾と打撃は、呼んだ機体ではなく、支援機の銃口と体から出る", (_, c) => {
  const [shots, blows]: [number[], number[]] = [[], []];
  const mine: string[] = [];
  call(c, ({ f, actor }, w) => {
    for (const e of w.events) {
      if (e.t === "hit" && e.b === f.slot) blows.push(away(e, f));
      if (e.t !== "shoot") continue;
      if (e.a === CALLER && e.s.startsWith(`${c.id}|`)) mine.push(e.s);
      if (e.a === f.slot)
        shots.push(
          Math.min(
            ...Object.keys(actor.rig.model.muzzles).map((name) => actor.point(name).distanceTo(e)),
          ),
        );
    }
  });
  const rushes = !isMelee(c.def) && c.def.assist!.every((q) => q.style === "rush");
  expect([shots.length > 0, blows.length > 0]).toEqual([rushes, rushes]);
  expect(Math.max(0, ...shots)).toBeLessThan(5);
  expect(Math.max(0, ...blows)).toBeLessThan(15);
  expect(mine).toEqual([]);
});

each("%s の支援機は、薄れきってから消え、体はまた呼べるように空く", (_, c) => {
  let last = 0;
  const helpers = call(c, ({ faded }) => (last = faded));
  expect(last).toBeGreaterThan(0.9);
  expect(helpers.out).toEqual([]);
});

test("HALYARD が続けて呼ぶと、帰りかけの1機を残して、別の1機が飛び込んでくる", () => {
  const out = new Map<number, Fighter[]>();
  call(
    CARDS.get("halyard.spshot.side")!,
    ({ f }, w) => out.set(w.frame, [...(out.get(w.frame) ?? []), { ...f }]),
    2,
  );
  const [pair] = [...out.values()].filter((list) => list.length > 1);
  expect(pair?.length).toBe(2);
  expect(away(pair![0]!, pair![1]!)).toBeGreaterThan(10);
});

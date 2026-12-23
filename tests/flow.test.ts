import { expect, test } from "vitest";
import { MACHINES } from "../src/tuning.ts";
import { scripted } from "./flow.ts";

test.each(MACHINES.flatMap((m, i) => (m.draft ? [] : [[m.id, i] as const])))("%s は、立つ、歩く、止まる、横へ歩くあいだ、どの骨も1コマで1ラジアン以上跳ばない", (_, machine) => {
  const jumps = scripted(machine, "5*30 8*90 5*30 6*60 5*30 4*60 2*60").jumps(1, 4);
  expect(jumps.map((j) => `${j.bone} ${j.turn} ${j.slip} ${j.was} > ${j.now}`)).toEqual([]);
}, 60000);

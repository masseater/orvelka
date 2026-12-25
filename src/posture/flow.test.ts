import { expect, test } from "vite-plus/test";
import { Actor } from "#/motion/index.ts";
import { NEUTRAL, ST, endAction, meleeOf, setState } from "#/sim/index.ts";
import { parse, ready, rig } from "#/trials/index.ts";
import { CARDS, MACHINES, isMelee, machineIndex } from "#/tuning/index.ts";
import { Watch, sceneOf, scripted } from "./flow.ts";

test.each(MACHINES.flatMap((m, i) => (m.draft ? [] : [[m.id, i] as const])))(
  "%s は、立つ、歩く、止まる、横へ歩くあいだ、どの骨も1コマで1ラジアン以上跳ばない",
  (_, machine) => {
    const jumps = scripted(machine, "5*30 8*90 5*30 6*60 5*30 4*60 2*60").jumps(1, 4);
    expect(jumps.map((j) => `${j.bone} ${j.turn} ${j.slip} ${j.was} > ${j.now}`)).toEqual([]);
  },
  60000,
);

test("相手がどの間合いにいても、殴る手を伸ばしかけた所で技を止められたら、腕は跳ばずに構えへ戻る", () => {
  const boxer = machineIndex("bollard");
  const reaching = `5*4 5B 5*${MACHINES[boxer]!.melee.n!.stages[0]!.start - 3}`;
  for (let far = 16; far < 21; far += 0.1) {
    const { w, step } = rig([boxer, null, 0], {
      dist: far,
    });
    const [me, foe] = w.fighters;
    const watch = new Watch(new Actor(0, me!));
    const beat = (word: number): void => {
      step([word, NEUTRAL, NEUTRAL, NEUTRAL]);
      if (meleeOf(me!))
        Object.assign(foe!, {
          x: me!.x + Math.sin(me!.yaw) * far,
          y: me!.y,
          z: me!.z + Math.cos(me!.yaw) * far,
        });
      watch.actor.tick(w, me!);
      watch.actor.place(w, me!, 1);
      watch.take("", false);
    };
    for (const word of parse(reaching)) beat(word);
    endAction(me!);
    setState(me!, ST.ground);
    for (const word of parse("5*12")) beat(word);
    expect(watch.jumps(1, 4), `間合い ${far.toFixed(1)}`).toEqual([]);
  }
}, 60000);

const GLIDES = [...CARDS.values()].filter(
  (c) =>
    !MACHINES[c.machine]!.draft && !isMelee(c.def) && c.def.glide?.toward === "lever" && !c.fly,
);
const ASIDE: Record<string, readonly [left: string, right: string]> = {
  "2": ["1", "3"],
  "5": ["4", "6"],
  "6": ["4", "6"],
  "8": ["7", "9"],
};

test.each(GLIDES.map((c) => [c.id, c] as const))(
  "%s は、横へ飛んで敵へ背や肩を向けた所から滑り出しても、体の回る側が途中で返らない",
  (_, c) => {
    const found: string[] = [];
    for (const dash of ["4", "6", "2"])
      for (const hand of [0, 1] as const) {
        const { w, step } = rig([c.machine, null, c.machine === 6 ? 0 : 6], { dist: 90 });
        const me = w.fighters[0]!;
        const watch = new Watch(new Actor(0, me));
        const run = (script: string): void => {
          for (const word of parse(script)) {
            step([word, NEUTRAL, NEUTRAL, NEUTRAL]);
            watch.actor.tick(w, me);
            watch.actor.place(w, me, 1);
            watch.take(sceneOf(me), me.hitstop > 0);
          }
        };
        run(`5*10 ${dash}C ${dash} ${dash}C ${dash}*9`);
        run(`${ready(me, c).replace(/\d/g, (key) => ASIDE[key]?.[hand] ?? key)} 5*50`);
        for (const { bone, turn, now } of watch.jumps(0.6, 99))
          if (bone === "pelvis") found.push(`${dash}から${hand ? "右" : "左"} ${turn} ${now}`);
      }
    expect(found).toEqual([]);
  },
  60000,
);

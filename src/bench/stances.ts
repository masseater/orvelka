import { Actor, type ShowName } from "#/motion/index.ts";
import { NEUTRAL } from "#/sim/index.ts";
import { parse, rig } from "#/trials/index.ts";
import { MACHINES, isMelee } from "#/tuning/index.ts";
import { cardOf, during, open } from "./pick.ts";

const SETTLE = 40;
const APART = 80;

export type Stance = "ready" | { show: ShowName; at: number } | { move: string; late?: number };

const LANDED: Stance = { show: "enter", at: 62 };
const ROUSED: Stance = { show: "burst", at: 60 };

const STANCES: Partial<Record<string, { whole?: Stance; bust?: Stance }>> = {
  halyard: { whole: { move: "chargeShot", late: -7 }, bust: "ready" },
  bollard: { whole: { move: "main" } },
  kedge: { whole: { move: "spMelee", late: 8 } },
  fresnel: { whole: { move: "chargeShot" }, bust: "ready" },
  fid: { whole: { move: "chargeShot", late: 4 }, bust: LANDED },
  sextant: { whole: { move: "chargeShot" } },
  harpoon: { whole: { move: "melee.n", late: -3 } },
  foghorn: { whole: { move: "chargeShot" } },
  limpet: { whole: ROUSED },
  semaphore: { whole: { move: "spMelee", late: 4 }, bust: ROUSED },
  skipjack: { whole: { move: "sub", late: -1 } },
  outrigger: { whole: { show: "win", at: 66 } },
  capstan: { whole: { move: "main" }, bust: ROUSED },
  davit: { whole: { move: "chargeShot" } },
};

export function stanceOf(machine: number, bust: boolean): Stance {
  const { whole = LANDED, bust: near = whole } = STANCES[MACHINES[machine]!.id] ?? {};
  return bust ? near : whole;
}

export function posed(machine: number, stance: Stance): Actor {
  const { w, step } = rig([machine, null, machine ? 0 : 1, null], { dist: APART });
  const f = w.fighters[0]!;
  const actor = new Actor(0, f);
  const go = (word = NEUTRAL): void => {
    step([word, NEUTRAL, NEUTRAL, NEUTRAL]);
    actor.tick(w, f);
  };
  for (let t = 0; t < SETTLE; t++) go();
  if (stance !== "ready" && "show" in stance)
    for (let t = 0; t <= stance.at; t++) {
      actor.motion.show = { name: stance.show, t };
      actor.motion.tick(w, f);
    }
  if (stance !== "ready" && "move" in stance) {
    const card = cardOf(f, stance.move);
    const { start } = isMelee(card.def) ? card.def.stages[0]! : card.def;
    for (const word of parse(`${open(f, card)} 5*200`)) {
      go(word);
      if (during(f, card) && f.moveFrame >= start + (stance.late ?? 0)) break;
    }
  }
  actor.place(w, f, 1);
  return actor;
}

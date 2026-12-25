import { crew } from "../app/foundry.ts";
import { refine } from "../mech/index.ts";
import { stock } from "../mech/munition.ts";
import { NEUTRAL } from "../sim/input.ts";
import { goalAt, launch } from "../sim/shots.ts";
import { groundAt } from "../sim/stage.ts";
import { type SimEvent, bySlot, emit } from "../sim/state.ts";
import { stepWorld } from "../sim/world.ts";
import { type ActionDef, CARDS, MACHINES, isMelee } from "../tuning.ts";
import { BattleView } from "../view/battle.ts";
import type { Quality } from "../view/pipeline.ts";
import { plumes } from "../view/plume.ts";
import { Album, field, screen } from "./album.ts";

const WARM = 30;

export async function plant(q: URLSearchParams): Promise<void> {
  const num = (k: string, v: number): number => Number(q.get(k) ?? v);
  const pair = (k: string, v: string): number[] => (q.get(k) ?? v).split(",").map(Number);
  const items = (q.get("cards") ?? "").split(",");
  const ages = pair("rel", "4,14,60,200");
  const [near, far] = [pair("near", "34,-14"), pair("far", "56,14")];
  const [cw, ch] = [num("cw", 640), num("ch", 360)];
  const list = [num("m", 6), null, num("foe", 4), null];
  const renderer = await screen(q, cw, ch, 1);
  await Promise.all([stock(), plumes(renderer), ...crew(list.filter((i) => i !== null)).map((i) => refine(MACHINES[i]!.id))]);
  const make = () => field(q, list, num("dist", 100));
  const w = make();
  const view = new BattleView(renderer, w, [{ slot: 0, target: null }], (q.get("quality") ?? "mid") as Quality);
  const album = new Album(renderer, cw, ch, ages.length, items.length);
  for (const [row, item] of items.entries()) {
    const c = CARDS.get(item);
    const [t0, v0] = item.slice(1).split(":");
    Object.assign(w, make());
    view.effects.clear();
    for (const a of view.actors) a.snap(bySlot(w, a.slot)!);
    view.viewers[0]!.follow.reset();
    for (let t = 0; t <= WARM + Math.max(...ages); t++) {
      stepWorld(w, [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
      if (t === WARM) for (const [slot, [ahead, side]] of [[0, near], [2, far]] as const) {
        const me = bySlot(w, 0)!;
        const [s, k] = [Math.sin(me.yaw), Math.cos(me.yaw)];
        if (!c || isMelee(c.def)) {
          const f = bySlot(w, slot)!;
          if (t0 === "slow") f.slow = Number(v0);
          else emit(w, t0 as SimEvent["t"], f, Number(v0 ?? 0));
          continue;
        }
        const { spawns, barrier } = c.def as ActionDef;
        for (const sp of spawns ?? [{ from: [0, 9, 0], shot: barrier!.split! }]) {
          const [x, z] = [me.x + s * (ahead! + sp.from[2]) - k * (side! + sp.from[0]), me.z + k * (ahead! + sp.from[2]) + s * (side! + sp.from[0])];
          const shot = launch(w, bySlot(w, slot)!, sp.shot, [x, groundAt(w.stage, x, z, 60) + sp.from[1], z], slot ? 0 : me.yaw, 0, 0, c.id, 1, goalAt(slot ? 0 : 2, bySlot(w, slot ? 0 : 2), false));
          if (sp.shot.look === "pool") shot.y = groundAt(w.stage, x, z, 60);
        }
      }
      view.tick();
      const col = ages.indexOf(t - WARM);
      if (col < 0) continue;
      await album.shoot(col, row, () => view.frame(1, () => cw / ch), `${col ? "" : `${item} `}${t - WARM}`);
    }
  }
}

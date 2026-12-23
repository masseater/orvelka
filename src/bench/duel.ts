import { parse, rig } from "../../tests/drive.ts";
import { crew } from "../app/foundry.ts";
import { refine } from "../mech/index.ts";
import { stock } from "../mech/munition.ts";
import { STAGES } from "../sim/stage.ts";
import { NEUTRAL } from "../sim/input.ts";
import { stepWorld } from "../sim/world.ts";
import { type BurstId, MACHINES } from "../tuning.ts";
import { createRenderer } from "../view/arena.ts";
import { BattleView } from "../view/battle.ts";
import { Hud } from "../ui/hud.ts";
import { loadTypeface } from "../ui/typeface.ts";
import type { Quality } from "../view/pipeline.ts";

export async function duel(q: URLSearchParams): Promise<void> {
  const renderer = await createRenderer(false, q.has("gl"));
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(innerWidth, innerHeight);
  document.body.append(renderer.domElement);
  const pick = (q.get("p") ?? "0,-,1,-").split(",").map((v) => (v === "-" ? null : Number(v)));
  const { w } = rig(pick, { dist: Number(q.get("dist") ?? 90), stage: Number(q.get("s") ?? 0), burst: Number(q.get("burst") ?? 0) as BurstId });
  if (!q.has("flat")) w.stage = STAGES[Number(q.get("s") ?? 0)]!;
  for (const f of w.fighters) f.ex = Number(q.get("ex") ?? 0);
  const words = [q.get("in") ?? "5*1", "5*1", q.get("foe") ?? "5*1", "5*1"].map(parse);
  const until = Number(q.get("t") ?? 60);
  await Promise.all([loadTypeface(), stock(), ...crew(pick.filter((i) => i !== null)).map((i) => refine(MACHINES[i]!.id))]);
  const view = new BattleView(renderer, w, [{ slot: Number(q.get("me") ?? 0), target: null }], (q.get("quality") ?? "mid") as Quality);
  const board = document.createElement("canvas");
  board.width = innerWidth * devicePixelRatio;
  board.height = innerHeight * devicePixelRatio;
  board.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  if (!q.has("bare")) document.body.append(board);
  const hud = new Hud(board, Number(q.get("me") ?? 0), 0);
  for (let t = 0; t < until; t++) {
    stepWorld(w, words.map((l) => l[t] ?? NEUTRAL));
    view.tick();
    hud.tick(w);
  }
  view.frame(1, () => innerWidth / innerHeight);
  view.frame(1, () => innerWidth / innerHeight);
  hud.draw(w, view);
  (window as unknown as { benchInfo: unknown }).benchInfo = { tris: renderer.info.render.triangles, calls: renderer.info.render.drawCalls, st: w.fighters.map((f) => [f.st, f.hp, Math.round(f.boost)]) };
}

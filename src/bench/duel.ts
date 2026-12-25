import { parse, rig } from "../../tests/drive.ts";
import { STAGES } from "../sim/stage.ts";
import { NEUTRAL } from "../sim/input.ts";
import { stepWorld } from "../sim/world.ts";
import type { BurstId } from "../tuning.ts";
import { Hud } from "../ui/hud.ts";
import { finishDraws } from "../view/ahead.ts";
import { battleView, loadBattle, screen } from "./album.ts";
import { numbers, seats } from "./query.ts";

export async function duel(q: URLSearchParams): Promise<void> {
  const renderer = await screen(q);
  document.body.append(renderer.domElement);
  const num = numbers(q);
  const [stage, me] = [num("s", 0), num("me", 0)];
  const { w } = rig(seats(q.get("p") ?? "0,-,1,-"), { dist: num("dist", 90), stage, burst: num("burst", 0) as BurstId });
  if (!q.has("flat")) w.stage = STAGES[stage]!;
  for (const f of w.fighters) f.ex = num("ex", 0);
  const words = [q.get("in") ?? "5*1", "5*1", q.get("foe") ?? "5*1", "5*1"].map(parse);
  const until = num("t", 60);
  await loadBattle(renderer, w);
  const view = battleView(renderer, q, w, { slots: [me] });
  await finishDraws(renderer);
  const board = document.createElement("canvas");
  board.width = innerWidth * devicePixelRatio;
  board.height = innerHeight * devicePixelRatio;
  board.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  if (!q.has("bare")) document.body.append(board);
  const hud = new Hud(board, me, 0);
  for (let t = 0; t < until; t++) {
    stepWorld(w, words.map((l) => l[t] ?? NEUTRAL));
    view.tick();
    hud.tick(w);
  }
  view.frame(1, () => innerWidth / innerHeight);
  view.frame(1, () => innerWidth / innerHeight);
  hud.draw(w, view);
  window.benchInfo = { tris: renderer.info.render.triangles, calls: renderer.info.render.drawCalls, st: w.fighters.map((f) => [f.st, f.hp, Math.round(f.boost)]) };
}

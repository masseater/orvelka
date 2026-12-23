import { close, parse, rig } from "../../tests/drive.ts";
import { crew } from "../app/foundry.ts";
import { refine } from "../mech/index.ts";
import { stock } from "../mech/munition.ts";
import { NEUTRAL } from "../sim/input.ts";
import { STAGES } from "../sim/stage.ts";
import { stepWorld } from "../sim/world.ts";
import { type BurstId, CARDS, MACHINES, derived } from "../tuning.ts";
import { Hud } from "../ui/hud.ts";
import { loadTypeface } from "../ui/typeface.ts";
import { createRenderer } from "../view/arena.ts";
import { BattleView } from "../view/battle.ts";
import type { Quality } from "../view/pipeline.ts";
import { plumes } from "../view/plume.ts";
import { during, open } from "./pick.ts";

export async function reel(q: URLSearchParams): Promise<void> {
  const num = (k: string, v: number): number => Number(q.get(k) ?? v);
  const card = q.get("card") ? CARDS.get(q.get("card")!)! : null;
  const list = (q.get("p") ?? (card ? `${card.machine},-,${card.machine ? 0 : 6},-` : "0,-,1,-")).split(",").map((v) => (v === "-" ? null : Number(v)));
  const [cw, ch, cols] = [num("cw", 640), num("ch", 360), num("cols", 4)];
  const from = num("from", 0);
  const every = num("every", 5);
  const count = num("n", 16);
  const renderer = await createRenderer(false, q.has("gl"));
  renderer.setPixelRatio(1);
  renderer.setSize(cw, ch);
  const { w } = rig(list, { dist: num("dist", card && close(card) ? 40 : 80), stage: num("s", 0), burst: num("burst", 0) as BurstId });
  if (!q.has("flat")) w.stage = STAGES[num("s", 0)]!;
  const [cx, cz] = [num("x", 0), num("z", 0)];
  for (const f of w.fighters) {
    f.x += cx;
    f.z += cz;
    f.ex = num("ex", 0);
    f.hp = Number((q.get("hp") ?? "").split(",")[f.slot] || f.hp);
  }
  await Promise.all([loadTypeface(), stock(), plumes(), ...crew(list.filter((i) => i !== null)).map((i) => refine(MACHINES[i]!.id))]);
  const view = new BattleView(renderer, w, [{ slot: 0, target: null }], (q.get("quality") ?? "mid") as Quality);
  const board = document.createElement("canvas");
  board.width = cw * cols;
  board.height = ch * Math.ceil(count / cols);
  document.body.append(board);
  const ctx = board.getContext("2d")!;
  const layer = document.createElement("canvas");
  layer.width = cw;
  layer.height = ch;
  const hud = new Hud(layer, 0, 0);
  const warm = num("warm", 14);
  const me = w.fighters[0]!;
  let words = parse(`5*${warm}`);
  const foe = parse(q.get("foe") ?? "5*1");
  let n = 0;
  const air = num("air", 0);
  if (air) words = parse(`5C*${air} 5*${Math.max(2, warm - air)}`);
  let zero = card && derived(card) ? 9999 : warm;
  for (let t = 0; n < count && t < 1200; t++) {
    if (t === words.length && !q.has("in")) words = words.concat(parse(card ? `${open(me, card)} 5*300` : "5*300"));
    else if (t === warm && q.has("in")) words = words.slice(0, warm).concat(parse(q.get("in")!));
    stepWorld(w, [words[t] ?? NEUTRAL, NEUTRAL, foe[t] ?? NEUTRAL, NEUTRAL]);
    view.tick();
    hud.tick(w);
    if (card && zero === 9999 && during(me, card)) zero = t;
    const at = t - zero - from;
    if (at < 0 || at % every) continue;
    for (let k = n ? 1 : 0; k < 2; k++) {
      await new Promise(requestAnimationFrame);
      view.frame(1, () => cw / ch);
    }
    const [x, y] = [(n % cols) * cw, Math.floor(n / cols) * ch];
    ctx.drawImage(renderer.domElement, x, y, cw, ch);
    if (!q.has("bare")) {
      hud.draw(w, view);
      ctx.drawImage(layer, x, y);
    }
    ctx.fillStyle = "#fff";
    ctx.font = "14px monospace";
    ctx.fillText(`${t - zero}F st${me.st} af${me.af}${me.mk ? ` ${me.mk}${me.mStage}.${me.mPhase}` : ""}`, x + cw / 2 - 60, y + 40);
    n++;
  }
}

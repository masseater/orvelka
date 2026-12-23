import { crew } from "../app/foundry.ts";
import { refine } from "../mech/index.ts";
import { stock } from "../mech/munition.ts";
import { NEUTRAL } from "../sim/input.ts";
import { groundAt } from "../sim/stage.ts";
import { ST, bySlot, createWorld, spec } from "../sim/state.ts";
import { stepWorld } from "../sim/world.ts";
import { MACHINES } from "../tuning.ts";
import { Hud } from "../ui/hud.ts";
import { loadTypeface } from "../ui/typeface.ts";
import { createRenderer } from "../view/arena.ts";
import { BattleView } from "../view/battle.ts";
import type { Quality } from "../view/pipeline.ts";
import { plumes } from "../view/plume.ts";
import { parse } from "../../tests/drive.ts";

export async function cue(q: URLSearchParams): Promise<void> {
  const num = (k: string, v: number): number => Number(q.get(k) ?? v);
  const list = (q.get("p") ?? "0,1,2,3").split(",").map((v) => (v === "-" ? null : Number(v)));
  const [cw, ch, cols] = [num("cw", 640), num("ch", 360), num("cols", 4)];
  const times = (q.get("t") ?? "0,20,40,60").split(",").map(Number);
  const kind = q.get("kind") ?? "full";
  const renderer = await createRenderer(false, q.has("gl"));
  renderer.setPixelRatio(1);
  renderer.setSize(cw, ch);
  const w = createWorld({ stage: num("s", 0), seed: 1, slots: list.map((m) => (m === null ? null : { machine: m, burst: 0 })) });
  await Promise.all([loadTypeface(), stock(), plumes(), ...crew(list.filter((i) => i !== null)).map((i) => refine(MACHINES[i]!.id))]);
  const slots = (q.get("me") ?? "0").split(",").map(Number);
  const born = performance.now();
  const view = new BattleView(renderer, w, slots.map((slot) => ({ slot, target: null })), (q.get("quality") ?? "mid") as Quality, { opening: kind === "end" ? null : (kind as "full" | "brief"), ends: true });
  const made = Math.round(performance.now() - born);
  const board = document.createElement("canvas");
  board.width = cw * cols;
  board.height = ch * Math.ceil(times.length / cols);
  document.body.append(board);
  const ctx = board.getContext("2d")!;
  const layer = document.createElement("canvas");
  layer.width = cw;
  layer.height = ch;
  const hud = new Hud(layer, slots[0]!, 0);
  if (q.has("title")) hud.heading = { mark: "ダイ2セン", title: q.get("title")! };
  if (q.has("names")) hud.names = Object.fromEntries(q.get("names")!.split(",").map((n, i) => [i, n]));
  const s = view.staging;
  if (kind === "end") {
    const foe = bySlot(w, num("foe", 2))!;
    const me = bySlot(w, num("by", 0))!;
    const far = num("dist", 40);
    const [x, z] = [num("x", 130), num("z", 180)];
    Object.assign(foe, { x, z, y: groundAt(w.stage, x, z, 4) + num("up", 0), yaw: num("yaw", 0), hp: 1, target: me.slot });
    if (num("up", 0)) Object.assign(foe, { st: ST.fall, grounded: 0 });
    Object.assign(me, { x, z: z + far, y: groundAt(w.stage, x, z + far, 4), yaw: Math.PI, target: foe.slot });
    w.gauge[foe.team] = q.has("time") ? 6000 : spec(foe).cost;
    if (q.has("time")) w.timeLeft = 30;
    const words = parse(q.get("in") ?? "5*4 5B 5*300");
    for (let t = 0; s.phase === "play" && t < 400; t++) {
      stepWorld(w, w.fighters.length === 4 ? [0, 1, 2, 3].map((i) => (i === me.slot ? (words[t] ?? NEUTRAL) : NEUTRAL)) : [words[t] ?? NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
      s.watch(w);
      view.tick();
      hud.tick(w);
    }
  }
  let flow = 0;
  const cues: string[] = [];
  let n = 0;
  const skips = (q.get("skip") ?? "").split(",").filter(Boolean).map(Number);
  for (let t = kind === "end" ? 1 : 0; n < times.length && t < 900; t++) {
    s.beat(skips.includes(t));
    for (const c of s.cues) cues.push(`${t}:${c.name}${c.slot ?? ""}`);
    if (s.holds) view.tick();
    else {
      flow += s.pace;
      if (flow >= 1) {
        flow -= 1;
        stepWorld(w, [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
        s.watch(w);
        view.tick();
        hud.tick(w);
      }
    }
    if (!times.includes(t)) continue;
    const alpha = s.holds ? 1 : Math.min(1, Math.max(0, flow) + s.pace);
    for (let k = n ? 1 : 0; k < 2; k++) {
      await new Promise(requestAnimationFrame);
      view.frame(alpha, () => cw / ch, 1);
    }
    const [x, y] = [(n % cols) * cw, Math.floor(n / cols) * ch];
    ctx.drawImage(renderer.domElement, x, y, cw, ch);
    if (!q.has("bare")) {
      hud.draw(w, view);
      ctx.drawImage(layer, x, y);
    }
    ctx.fillStyle = "#fff";
    ctx.font = "13px monospace";
    ctx.fillText(`${t} ${s.phase}`, x + 6, y + 14);
    n++;
  }
  (window as unknown as { benchInfo: unknown }).benchInfo = { made, cues };
}

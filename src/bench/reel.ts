import { Vector3 } from "three/webgpu";
import { close, parse, rig } from "../../tests/drive.ts";
import { crew } from "../app/foundry.ts";
import { refine } from "../mech/index.ts";
import { stock } from "../mech/munition.ts";
import { NEUTRAL } from "../sim/input.ts";
import { STAGES } from "../sim/stage.ts";
import type { Fighter } from "../sim/state.ts";
import { stepWorld } from "../sim/world.ts";
import { type BurstId, CARDS, MACHINES, derived } from "../tuning.ts";
import { Hud } from "../ui/hud.ts";
import { loadTypeface } from "../ui/typeface.ts";
import { BattleView } from "../view/battle.ts";
import type { Follow } from "../view/camera.ts";
import type { Quality } from "../view/pipeline.ts";
import { plumes } from "../view/plume.ts";
import { Album, screen } from "./album.ts";
import { drain, during, open, strike } from "./pick.ts";

const ROOM = 36;

export function beside(follow: Follow, [a, b]: readonly [Fighter, Fighter], lift: number, wide: number): () => void {
  const frame = follow.frame.bind(follow);
  const fov = 34;
  let turn = Math.PI / 2;
  let span = wide;
  follow.frame = (alpha, at, stage, aspect) => {
    const far = span / 2 / Math.tan((fov * Math.PI) / 360) / aspect;
    const e = (lift * Math.PI) / 180;
    const look = new Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 + 9, (a.z + b.z) / 2);
    const eye = new Vector3(Math.sin(turn) * Math.cos(e), Math.sin(e), Math.cos(turn) * Math.cos(e)).multiplyScalar(far).add(look);
    frame(alpha, at, stage, aspect, { eye, look, fov, roll: 0 });
  };
  return () => {
    const [x, z] = [b.x - a.x, b.z - a.z];
    span += (Math.max(wide, Math.hypot(x, z) + ROOM, (Math.abs(b.y - a.y) + ROOM) * 1.6) - span) * 0.3;
    if (Math.hypot(x, z) < 6) return;
    const gap = Math.atan2(x, z) + Math.PI / 2 - turn;
    turn += (gap - Math.round(gap / Math.PI) * Math.PI) * 0.3;
  };
}

export async function reel(q: URLSearchParams): Promise<void> {
  const num = (k: string, v: number): number => Number(q.get(k) ?? v);
  const card = q.get("card") ? CARDS.get(q.get("card")!)! : null;
  const list = (q.get("p") ?? (card ? `${card.machine},-,${card.machine ? 0 : 6},-` : "0,-,1,-")).split(",").map((v) => (v === "-" ? null : Number(v)));
  const [cw, ch, cols] = [num("cw", 640), num("ch", 360), num("cols", 4)];
  const from = num("from", 0);
  const every = num("every", 5);
  const count = num("n", 16);
  const renderer = await screen(q, cw, ch, 1);
  const { w } = rig(list, { dist: num("dist", card && close(card) ? 40 : 80), stage: num("s", 0), burst: num("burst", 0) as BurstId });
  if (!q.has("flat")) w.stage = STAGES[num("s", 0)]!;
  const [cx, cz] = [num("x", 0), num("z", 0)];
  for (const f of w.fighters) {
    f.x += cx;
    f.z += cz;
    f.ex = num("ex", 0);
    f.hp = Number((q.get("hp") ?? "").split(",")[f.slot] || f.hp);
    if (q.has("dry")) drain(f);
  }
  await Promise.all([loadTypeface(), stock(), plumes(renderer), ...crew(list.filter((i) => i !== null)).map((i) => refine(MACHINES[i]!.id))]);
  const view = new BattleView(renderer, w, [{ slot: 0, target: null }], (q.get("quality") ?? "mid") as Quality);
  const album = new Album(renderer, cw, ch, cols, Math.ceil(count / cols));
  const hud = new Hud(album.layer, 0, 0);
  const over = q.has("bare") ? undefined : () => hud.draw(w, view);
  const warm = num("warm", 14);
  const me = w.fighters[0]!;
  const side = q.get("side")?.split(",").map(Number);
  const pace = side && beside(view.viewers[0]!.follow, [me, w.fighters.find((o) => o.slot === 2)!], side[0]!, side[1] ?? 70);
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
    if (t === warm) {
      strike(w, me, q.get("struck"));
      strike(w, w.fighters.find((o) => o.slot === 2)!, q.get("hurt"), 0);
    }
    view.tick();
    pace?.();
    hud.tick(w);
    if (card && zero === 9999 && during(me, card)) zero = t;
    const at = t - zero - from;
    if (at < 0 || at % every) continue;
    await album.shoot(n % cols, Math.floor(n / cols), () => view.frame(1, () => cw / ch), `${t - zero}F st${me.st} af${me.af}${me.mk ? ` ${me.mk}${me.mStage}.${me.mPhase}` : ""}`, { over, px: 14, at: [cw / 2 - 60, 40] });
    n++;
  }
}

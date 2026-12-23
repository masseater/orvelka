import { close, parse, rig } from "../../tests/drive.ts";
import { crew } from "../app/foundry.ts";
import { refine } from "../mech/index.ts";
import { stock } from "../mech/munition.ts";
import { NEUTRAL } from "../sim/input.ts";
import { STAGES } from "../sim/stage.ts";
import { type World, bySlot } from "../sim/state.ts";
import { stepWorld } from "../sim/world.ts";
import { type BurstId, CARDS, MACHINES, derived, isMelee } from "../tuning.ts";
import { createRenderer } from "../view/arena.ts";
import { BattleView } from "../view/battle.ts";
import type { Quality } from "../view/pipeline.ts";
import { plumes } from "../view/plume.ts";
import { during, open } from "./pick.ts";

const WARM = 14;

export async function arms(q: URLSearchParams): Promise<void> {
  const num = (k: string, v: number): number => Number(q.get(k) ?? v);
  const machine = num("m", 0);
  const id = MACHINES[machine]!.id;
  const keys = (q.get("cards") ?? "").split(",").filter(Boolean);
  const cards = keys.length ? keys.map((k) => CARDS.get(k.includes(".") && CARDS.has(k) ? k : `${id}.${k}`)!) : [...CARDS.values()].filter((c) => c.machine === machine && c.id === c.base);
  const rel = (q.get("rel") ?? "-6,1,4,8,14,24").split(",").map(Number);
  const [cw, ch, rows] = [num("cw", 480), num("ch", 270), num("rows", 0)];
  const list = [machine, null, num("foe", machine ? 0 : 6), null];
  const reply = parse(q.get("reply") ?? "5*1");
  const way = q.get("way");
  const press = (f: World["fighters"][number], c: (typeof cards)[number]): string => (way ? open(f, c).replace(/\d(?=[A-Z]+\s*$)/, way) : open(f, c));
  const renderer = await createRenderer(false, q.has("gl"));
  renderer.setPixelRatio(1);
  renderer.setSize(cw, ch);
  const make = (melee: boolean): World => {
    const { w } = rig(list, { dist: num("dist", melee ? 34 : 90), stage: num("s", 0), burst: num("burst", 0) as BurstId });
    w.stage = STAGES[num("s", 0)]!;
    for (const f of w.fighters) {
      f.x += num("x", 130);
      f.z += num("z", 180);
      f.ex = 0;
    }
    return w;
  };
  await Promise.all([stock(), plumes(), ...crew(list.filter((i) => i !== null)).map((i) => refine(MACHINES[i]!.id))]);
  const w = make(false);
  const view = new BattleView(renderer, w, [{ slot: 0, target: null }], (q.get("quality") ?? "low") as Quality);
  const board = document.createElement("canvas");
  const shown = rows || cards.length;
  board.width = cw * rel.length;
  board.height = ch * shown;
  document.body.append(board);
  const ctx = board.getContext("2d")!;
  const doing = (world: World, i: number): boolean => !derived(cards[i]!) || during(world.fighters[0]!, cards[i]!);
  const notes: string[] = [];
  for (let i = 0; i < shown && i < cards.length; i++) {
    const c = cards[i]!;
    const melee = isMelee(c.def);
    const run = (world: World, seen: (t: number) => boolean | Promise<boolean>): Promise<void> => (async () => {
      let words: number[] = [];
      for (let t = 0; t < 420; t++) {
        if (t === WARM) words = parse(`${press(world.fighters[0]!, c)} ${way ?? 5}*400`);
        stepWorld(world, [t < WARM ? NEUTRAL : (words[t - WARM] ?? NEUTRAL), NEUTRAL, reply[t] ?? NEUTRAL, NEUTRAL]);
        if (await seen(t)) return;
      }
    })();
    const dry = make(close(c));
    let zero = -1;
    let opened = -1;
    await run(dry, (t) => {
      if (!doing(dry, i)) return false;
      if (opened < 0 && dry.fighters[0]!.st === 11) opened = t;
      if (dry.events.some((e) => (melee ? e.t === "hit" && e.b === 0 : (e.t === "shoot" || e.t === "call" || e.t === "mode") && (e.a === 0 || e.b === 0)))) zero = t;
      return zero >= 0;
    });
    if (zero < 0) zero = opened + 12;
    notes.push(`${c.id}@${zero - WARM}`);
    Object.assign(w, make(close(c)));
    view.effects.clear();
    for (const a of view.actors) a.snap(bySlot(w, a.slot)!);
    view.viewers[0]!.follow.reset();
    let n = 0;
    await run(w, async (t) => {
      view.tick();
      if (!rel.includes(t - zero)) return n >= rel.length || t - zero > Math.max(...rel);
      for (let k = i || n ? 1 : 0; k < 2; k++) {
        await new Promise(requestAnimationFrame);
        view.frame(1, () => cw / ch);
      }
      ctx.drawImage(renderer.domElement, rel.indexOf(t - zero) * cw, i * ch, cw, ch);
      ctx.fillStyle = "#fff";
      ctx.font = "13px monospace";
      ctx.fillText(`${rel.indexOf(t - zero) ? "" : `${c.id} `}${t - zero}`, rel.indexOf(t - zero) * cw + 6, i * ch + 14);
      n++;
      return false;
    });
  }
  (window as unknown as { benchInfo: unknown }).benchInfo = notes;
}

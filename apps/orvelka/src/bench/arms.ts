import { Vector3 } from "three/webgpu";
import { NEUTRAL, bySlot, stepWorld, type World } from "#/sim/index.ts";
import { close, parse } from "#/trials/index.ts";
import { CARDS, MACHINES, derived, isMelee, type BurstId } from "#/tuning/index.ts";
import { Album, battleView, field, loadBattle, screen } from "./album.ts";
import { during, open } from "./pick.ts";
import { lists, numbers } from "./query.ts";

const WARM = 14;
const HEART = 10;

export async function arms(q: URLSearchParams): Promise<void> {
  const num = numbers(q);
  const machine = num("m", 0);
  const id = MACHINES[machine]!.id;
  const keys = (q.get("cards") ?? "").split(",").filter(Boolean);
  const cards = keys.length
    ? keys.map((k) => CARDS.get(k.includes(".") && CARDS.has(k) ? k : `${id}.${k}`)!)
    : [...CARDS.values()].filter((c) => c.machine === machine && c.id === c.base);
  const rel = lists(q)("rel", "-6,1,4,8,14,24");
  const [cw, ch, rows, zoom] = [num("cw", 480), num("ch", 270), num("rows", 0), num("zoom", 1)];
  const list = [machine, null, num("foe", machine ? 0 : 6), null];
  const reply = parse(q.get("reply") ?? "5*1");
  const way = q.get("way");
  const landed = q.get("on") === "hit";
  const press = (f: World["fighters"][number], c: (typeof cards)[number]): string =>
    way ? open(f, c).replace(/\d(?=[A-Z]+\s*$)/, way) : open(f, c);
  const renderer = await screen(q, cw * zoom, ch * zoom, 1);
  const make = (melee: boolean): World => {
    const made = field(q, list, num("dist", melee ? 34 : 90), num("burst", 0) as BurstId);
    for (const f of made.fighters) f.ex = 0;
    return made;
  };
  const w = make(false);
  await loadBattle(renderer, w);
  const view = battleView(renderer, q, w, { quality: "low" });
  const shown = rows || cards.length;
  const album = new Album(renderer, cw, ch, rel.length, shown);
  const onFoe = (): [number, number] => {
    const { x, y } = view.actors
      .find((a) => a.slot !== 0)!
      .at.clone()
      .add(new Vector3(0, HEART, 0))
      .project(view.viewers[0]!.follow.camera);
    return [(((x + 1) * zoom - 1) * cw) / 2, (((1 - y) * zoom - 1) * ch) / 2];
  };
  const doing = (world: World, i: number): boolean =>
    !derived(cards[i]!) || during(world.fighters[0]!, cards[i]!);
  const notes: string[] = [];
  for (let i = 0; i < shown && i < cards.length; i++) {
    const c = cards[i]!;
    const melee = isMelee(c.def);
    const run = (world: World, seen: (t: number) => boolean | Promise<boolean>): Promise<void> =>
      (async () => {
        let words: number[] = [];
        for (let t = 0; t < 420; t++) {
          if (t === WARM) words = parse(`${press(world.fighters[0]!, c)} ${way ?? 5}*400`);
          stepWorld(world, [
            t < WARM ? NEUTRAL : (words[t - WARM] ?? NEUTRAL),
            NEUTRAL,
            reply[t] ?? NEUTRAL,
            NEUTRAL,
          ]);
          if (await seen(t)) return;
        }
      })();
    const dry = make(close(c));
    let zero = -1;
    let opened = -1;
    await run(dry, (t) => {
      if (!doing(dry, i)) return false;
      if (opened < 0 && dry.fighters[0]!.state === 11) opened = t;
      if (
        dry.events.some((e) =>
          melee || landed
            ? e.t === "hit" && e.b === 0
            : (e.t === "shoot" || e.t === "call" || e.t === "mode") && (e.a === 0 || e.b === 0),
        )
      )
        zero = t;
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
      const col = rel.indexOf(t - zero);
      await album.shoot(
        col,
        i,
        () => view.frame(1, () => cw / ch),
        `${col ? "" : `${c.id} `}${t - zero}`,
        { corner: zoom > 1 ? onFoe : undefined },
      );
      n++;
      return false;
    });
  }
  window.benchInfo = notes;
}

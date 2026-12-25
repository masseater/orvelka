import type { Opening } from "#/camera/index.ts";
import { Hud } from "#/hud/index.ts";
import { NEUTRAL, ST, bySlot, createWorld, groundAt, spec, stepWorld } from "#/sim/index.ts";
import { parse } from "#/trials/index.ts";
import { Album, battleView, loadBattle, screen } from "./album.ts";
import { lists, numbers, seats } from "./query.ts";

export async function cue(q: URLSearchParams): Promise<void> {
  const [num, listed] = [numbers(q), lists(q)];
  const list = seats(q.get("p") ?? "0,1,2,3");
  const [cw, ch, cols] = [num("cw", 640), num("ch", 360), num("cols", 4)];
  const times = listed("t", "0,20,40,60");
  const kind = q.get("kind") ?? "full";
  const renderer = await screen(q, cw, ch, 1);
  const w = createWorld({
    stage: num("s", 0),
    seed: 1,
    slots: list.map((m) => (m === null ? null : { machine: m, burst: 0 })),
  });
  await loadBattle(renderer, w);
  const slots = listed("me", "0");
  const born = performance.now();
  const view = battleView(renderer, q, w, {
    slots,
    craft: { opening: kind === "end" ? null : (kind as Opening), ends: true },
  });
  const made = Math.round(performance.now() - born);
  const album = new Album(renderer, cw, ch, cols, Math.ceil(times.length / cols));
  const hud = new Hud(album.layer, slots[0]!, 0);
  if (q.has("title")) hud.heading = { leg: 2, title: q.get("title")! };
  if (q.has("names"))
    hud.names = Object.fromEntries(
      q
        .get("names")!
        .split(",")
        .map((n, i) => [i, n]),
    );
  const s = view.staging;
  const [left, right, top, bottom] = listed("vacant", "");
  if (bottom) s.vacant = () => ({ left: left!, right: right!, top: top!, bottom });
  if (kind === "end") {
    const foe = bySlot(w, num("foe", 2))!;
    const me = bySlot(w, num("by", 0))!;
    const far = num("dist", 40);
    const [x, z] = [num("x", 130), num("z", 180)];
    Object.assign(foe, {
      x,
      z,
      y: groundAt(w.stage, x, z, 4) + num("up", 0),
      yaw: num("yaw", 0),
      hp: 1,
      stood: 1,
      target: me.slot,
    });
    if (num("up", 0)) Object.assign(foe, { state: ST.fall, grounded: 0 });
    Object.assign(me, {
      x,
      z: z + far,
      y: groundAt(w.stage, x, z + far, 4),
      yaw: Math.PI,
      target: foe.slot,
    });
    w.gauge[foe.team] = q.has("time") ? 6000 : spec(foe).cost;
    if (q.has("time")) w.timeLeft = 30;
    const words = parse(q.get("in") ?? "5*4 5B 5*300");
    for (let t = 0; s.phase === "play" && t < 400; t++) {
      stepWorld(
        w,
        w.fighters.length === 4
          ? [0, 1, 2, 3].map((i) => (i === me.slot ? (words[t] ?? NEUTRAL) : NEUTRAL))
          : [words[t] ?? NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL],
      );
      s.watch(w);
      view.tick();
      hud.tick(w);
    }
  }
  const over = q.has("bare") ? undefined : () => hud.draw(w, view);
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
    await album.shoot(
      n % cols,
      Math.floor(n / cols),
      () => view.frame(alpha, () => cw / ch, 1),
      `${t} ${s.phase}`,
      { over },
    );
    n++;
  }
  window.benchInfo = { made, cues };
}

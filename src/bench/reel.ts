import { Vector3 } from "three/webgpu";
import type { Follow } from "#/camera/index.ts";
import { Hud } from "#/hud/index.ts";
import { NEUTRAL, stepWorld } from "#/sim/index.ts";
import { close, parse, rig } from "#/trials/index.ts";
import { CARDS, STAGES, derived, type BurstId } from "#/tuning/index.ts";
import { Album, battleView, loadBattle, screen } from "./album.ts";
import { drain, during, open, strike } from "./pick.ts";
import { numbers, seats } from "./query.ts";

const ROOM = 36;

interface Spot {
  x: number;
  y: number;
  z: number;
}

export function beside(
  follow: Follow,
  [a, b]: readonly [Spot, Spot],
  lift: number,
  wide: number,
  from = 90,
): () => void {
  const frame = follow.frame.bind(follow);
  const fov = 34;
  let turn = (from * Math.PI) / 180;
  let span = wide;
  follow.frame = (alpha, at, stage, aspect) => {
    const far = span / 2 / Math.tan((fov * Math.PI) / 360) / aspect;
    const e = (lift * Math.PI) / 180;
    const look = new Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 + 9, (a.z + b.z) / 2);
    const eye = new Vector3(Math.sin(turn) * Math.cos(e), Math.sin(e), Math.cos(turn) * Math.cos(e))
      .multiplyScalar(far)
      .add(look);
    frame(alpha, at, stage, aspect, { eye, look, fov, roll: 0 });
  };
  return () => {
    if (a === b) return;
    const [x, z] = [b.x - a.x, b.z - a.z];
    span +=
      (Math.max(wide, Math.hypot(x, z) + ROOM, (Math.abs(b.y - a.y) + ROOM) * 1.6) - span) * 0.3;
    if (Math.hypot(x, z) < 6) return;
    const gap = Math.atan2(x, z) + Math.PI / 2 - turn;
    turn += (gap - Math.round(gap / Math.PI) * Math.PI) * 0.3;
  };
}

export async function reel(q: URLSearchParams): Promise<void> {
  const num = numbers(q);
  const card = q.get("card") ? CARDS.get(q.get("card")!)! : null;
  const list = seats(
    q.get("p") ?? (card ? `${card.machine},-,${card.machine ? 0 : 6},-` : "0,-,1,-"),
  );
  const [cw, ch, cols] = [num("cw", 640), num("ch", 360), num("cols", 4)];
  const from = num("from", 0);
  const every = num("every", 5);
  const count = num("n", 16);
  const renderer = await screen(q, cw, ch, 1);
  const { w } = rig(list, {
    dist: num("dist", card && close(card) ? 40 : 80),
    stage: num("s", 0),
    burst: num("burst", 0) as BurstId,
  });
  if (!q.has("flat")) w.stage = STAGES[num("s", 0)]!;
  if (q.has("gauge")) w.gauge.fill(num("gauge", 0));
  const [cx, cz] = [num("x", 0), num("z", 0)];
  for (const f of w.fighters) {
    f.x += cx;
    f.z += cz;
    f.ex = num("ex", 0);
    f.hp = Number((q.get("hp") ?? "").split(",")[f.slot] || f.hp);
    if (q.has("dry")) drain(f);
  }
  await loadBattle(renderer, w);
  const view = battleView(renderer, q, w);
  const album = new Album(renderer, cw, ch, cols, Math.ceil(count / cols));
  const hud = new Hud(album.layer, 0, 0);
  const over = q.has("bare") ? undefined : () => hud.draw(w, view);
  const warm = num("warm", 14);
  const me = w.fighters[0]!;
  const side = q.get("side")?.split(",").map(Number);
  const near = q.get("near")?.split(",").map(Number);
  const { follow } = view.viewers[0]!;
  const seen: Spot = q.has("guest") ? { x: me.x, y: me.y, z: me.z } : me;
  const pace = near
    ? beside(follow, [seen, seen], near[1]!, near[2]!, near[0])
    : side && beside(follow, [me, w.fighters.find((o) => o.slot === 2)!], side[0]!, side[1] ?? 70);
  let words = parse(`5*${warm}`);
  const foe = parse(q.get("foe") ?? "5*1");
  let n = 0;
  const air = num("air", 0);
  if (air) words = parse(`5C*${air} 5*${Math.max(2, warm - air)}`);
  let zero = card && derived(card) ? 9999 : warm;
  for (let t = 0; n < count && t < 1200; t++) {
    if (t === words.length && !q.has("in"))
      words = words.concat(parse(card ? `${open(me, card)} 5*300` : "5*300"));
    else if (t === warm && q.has("in")) words = words.slice(0, warm).concat(parse(q.get("in")!));
    stepWorld(w, [words[t] ?? NEUTRAL, NEUTRAL, foe[t] ?? NEUTRAL, NEUTRAL]);
    if (t === warm) {
      strike(w, me, q.get("struck"));
      strike(
        w,
        w.fighters.find((o) => o.slot === 2)!,
        q.get("hurt"),
        0,
      );
    }
    view.tick();
    if (seen !== me)
      view.helpers.present(({ to }) => Object.assign(seen, { x: to.x, y: to.y, z: to.z }));
    pace?.();
    hud.tick(w);
    if (card && zero === 9999 && during(me, card)) zero = t;
    const at = t - zero - from;
    if (at < 0 || at % every) continue;
    await album.shoot(
      n % cols,
      Math.floor(n / cols),
      () => view.frame(1, () => cw / ch),
      `${t - zero}F st${me.state} af${me.moveFrame}${me.meleeKey ? ` ${me.meleeKey}${me.meleeStage}.${me.meleePhase}` : ""}`,
      { over, px: 14, at: [cw / 2 - 60, 40] },
    );
    n++;
  }
}

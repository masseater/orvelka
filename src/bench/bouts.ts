import { beside } from "#/camera/index.ts";
import { NEUTRAL, stepWorld, type Fighter, type World } from "#/sim/index.ts";
import { close, parse } from "#/trials/index.ts";
import { CARDS, MACHINES, isMelee, trunk, type MoveCard } from "#/tuning/index.ts";
import { Album, battleView, field, loadBattle, screen } from "./album.ts";
import { during, open } from "./pick.ts";
import { numbers } from "./query.ts";

const REST = 40;
const TAIL = 200;
const AROUND = "-5,-1,2,7";

const swings = (c: MoveCard): boolean =>
  close(c) && (isMelee(c.def) || !!c.def.blow || !!c.def.dive || trunk(c.key) === "melee");
const wordsOf = (me: Fighter, c: MoveCard): number[] => [
  ...parse(`5*${REST}`),
  ...parse(`${open(me, c)} 5*${TAIL}`),
];

function beatsOf(
  run: () => { w: World; me: Fighter },
  c: MoveCard,
  around: readonly number[],
): { at: number[]; from: number } {
  const { w, me } = run();
  const at = new Set<number>();
  let [from, was, landed, swung] = [-1, false, -1, -1];
  for (const [t, word] of wordsOf(me, c).entries()) {
    stepWorld(w, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
    const on = during(me, c);
    if (was && !on && at.size) break;
    if (on && !was && from < 0) from = t;
    if (on && me.meleeKey && me.meleePhase === 1 && swung < 0) swung = t;
    if (on && w.events.some((e) => e.t === "hit" && e.b === me.slot))
      for (const k of around) at.add(t + k);
    if (on && me.action?.dive) {
      if (me.stateFrame % 4 === 1) at.add(t);
      if (me.grounded && landed < 0 && me.moveFrame > me.action.dive.from)
        for (const k of [0, 4, 12]) at.add((landed = t) + k);
    }
    was = on;
  }
  if (!at.size && from >= 0) for (let k = -1; k < 8; k++) at.add(Math.max(from, swung) + k * 4);
  const last = Math.max(...at);
  return {
    from,
    at: [...at, last + 8, last + 18]
      .filter((t) => t >= from)
      .sort((a, b) => a - b)
      .filter((t, i, all) => !i || t > all[i - 1]!),
  };
}

export async function bouts(q: URLSearchParams): Promise<void> {
  const num = numbers(q);
  const m = num("m", 0);
  const foe = num("foe", m === 6 ? 0 : 6);
  const [cw, ch, cols] = [num("cw", 400), num("ch", 240), num("cols", 10)];
  const keys = q.get("moves")?.split(",");
  const around = (q.get("around") ?? AROUND).split(",").map(Number);
  const cards = [...CARDS.values()].filter(
    (c) =>
      c.machine === m &&
      swings(c) &&
      (!keys || keys.some((k) => c.id === `${MACHINES[m]!.id}.${k}` || c.key === k)),
  );
  const stand = (): { w: World; me: Fighter } => {
    const w = field(q, [m, null, foe, null], num("dist", 40));
    for (const f of w.fighters) f.ex = 0;
    return { w, me: w.fighters[0]! };
  };
  const films = cards
    .map((card) => ({ card, ...beatsOf(stand, card, around) }))
    .filter((c) => c.from >= 0);
  const rows = films.map((c) => Math.ceil(c.at.length / cols));
  const renderer = await screen(q, cw, ch, 1);
  const { w, me } = stand();
  await loadBattle(renderer, w);
  const fresh = structuredClone(w.fighters);
  const view = battleView(renderer, q, w);
  const album = new Album(
    renderer,
    cw,
    ch,
    cols,
    rows.reduce((a, b) => a + b, 0),
  );
  const side = q.has("back")
    ? null
    : beside(
        view.viewers[0]!.follow,
        [me, w.fighters.find((o) => o.slot === 2)!],
        num("el", 8),
        num("wide", 62),
      );
  let row = 0;
  for (const [i, { card, at, from }] of films.entries()) {
    w.fighters.forEach((f, n) => Object.assign(f, structuredClone(fresh[n])));
    Object.assign(w, { shots: [], assists: [], events: [] });
    const words = wordsOf(me, card);
    let n = 0;
    for (let t = 0; n < at.length; t++) {
      stepWorld(w, [words[t] ?? NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
      view.tick();
      side?.();
      if (t !== at[n]) continue;
      await album.shoot(
        n % cols,
        row + Math.floor(n / cols),
        () => view.frame(1, () => cw / ch),
        `${n ? "" : `${card.key} `}${t - from}F ${me.meleeKey ? `${me.meleeStage + 1}.${me.moveFrame}` : me.action ? `af${me.moveFrame}` : ""}`,
        { px: 14 },
      );
      n++;
    }
    row += rows[i]!;
  }
}

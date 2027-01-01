import { BTN, isReacting } from "#/sim/index.ts";
import { push, type Bout, type Press } from "#/sparring/index.ts";
import { CARDS, type MoveCard } from "#/tuning/index.ts";
import { faceOff, swinging, type Beat, type Combo, type Follow } from "./combos.ts";
import { gripOf, heldOf, loops, strokesOf } from "./strokes.ts";
import type { Take } from "./takes.ts";

const APART = [
  [70, 50],
  [38, 28],
  [1, 14],
] as const;
const USUAL = 28;
const PATIENCE = 26;
const LONGEST = 200;
const TAIL = 40;

function lead(b: Bout, by: Beat["lead"]): void {
  if (by === "step") for (const x of [1, 0, 1] as const) b.step({ btn: 0, x, y: 0 });
  if (by !== "dash") return;
  for (const btn of [BTN.jump, 0, BTN.jump]) b.step({ btn, x: 0, y: 1 });
  b.wait(4, { btn: 0, x: 0, y: 1 });
}

export function play({ id, burst }: Follow, { beats }: Combo, apart: number): Take {
  const first = CARDS.get(id)!;
  const { machine, mode } = first;
  const b = faceOff({ machine, mode: Math.max(0, mode), held: heldOf(first), burst }, apart);
  const from = b.at;
  const hits = [...new Set(beats.flatMap((q) => q.hits))].sort((p, q) => p - q);
  let before: MoveCard | undefined;
  let kept: Press | undefined;
  const hold = (): Press | undefined => (isReacting(b.foe) ? undefined : kept);
  for (const [i, { id: to, by, lead: way, at }] of beats.entries()) {
    const c = CARDS.get(to)!;
    if (i) {
      const seen = hits.filter((h) => h <= at);
      const struck = (): number => new Set(b.blows.map((k) => k.at)).size;
      for (let n = 0; n < LONGEST && (struck() < seen.length || swinging(b)); n++) b.step(hold());
      while (b.at < b.last + at - seen.at(-1)! - (way ? 2 : 0)) b.step(hold());
    }
    lead(b, way);
    const { button, lever } = gripOf(c, way ? "open" : by, before);
    const press = push(button, lever);
    if (heldOf(c)) b.held = 0;
    else b.begin(press, PATIENCE);
    if (!i && loops(c)) kept = press;
    before = way ? undefined : c;
  }
  b.until((q) => q.forced >= 0 || !isReacting(q.foe), LONGEST);
  return { bout: b, strokes: strokesOf(b, from, b.at) };
}

export const spotsOf = ({ reach }: Combo): readonly number[] =>
  reach ? APART.filter(([least]) => reach >= least).map(([, apart]) => apart) : [USUAL];
export const keeps = ({ bout }: Take, { beats }: Combo): boolean =>
  bout.forced >= 0 &&
  bout.moves
    .filter((m) => !m.auto && m.id.includes("."))
    .map((m) => m.id)
    .join() === beats.map((q) => q.id).join();

const known = new WeakMap<Combo, Take>();
export function playOf(follow: Follow, combo: Combo): Take {
  const had = known.get(combo);
  if (had) return had;
  const all = spotsOf(combo).map((apart) => play(follow, combo, apart));
  const take = all.find((t) => keeps(t, combo)) ?? all.at(-1)!;
  take.bout.wait(TAIL);
  known.set(combo, take);
  return take;
}

import { BTN, bySlot, isReacting, meleeOf, type World } from "#/sim/index.ts";
import { CARDS, MACHINES, SYSTEM, type Button, type Lever } from "#/tuning/index.ts";
import { HERO, push, type Bout, type Move, type Way } from "./bout.ts";

const BUTTONS: readonly Button[] = ["main", "sub", "spShot", "spMelee", "melee"];
const LEVERS: readonly (Lever | undefined)[] = [undefined, "fore", "side", "back"];
const PATIENCE = 26;
const REACH = 90;
const STALE = 30;

export type Token = (b: Bout) => boolean;

function step(b: Bout, x: Way, y: Way): boolean {
  const n = b.moves.length;
  for (const on of [1, 0, 1]) b.step({ btn: 0, x: (x * on) as Way, y: (y * on) as Way });
  b.until((q) => q.moves.length > n, 12, { btn: 0, x, y });
  return b.moves.at(-1)?.by === "step";
}
export function dash(b: Bout, frames: number, x: Way = 0, y: Way = 1): boolean {
  const n = b.moves.length;
  for (const on of [1, 0, 1]) b.step({ btn: on ? BTN.jump : 0, x, y });
  b.until((q) => q.moves.length > n, 16, { btn: 0, x, y });
  b.wait(frames, { btn: 0, x, y });
  return b.moves.at(-1)?.by === "dash";
}
export const release: Token = (b) => {
  if (!b.held) return false;
  const n = b.moves.length;
  b.held = 0;
  return b.until((q) => q.moves.length > n, 12);
};
const hops = LEVERS.map(
  (lever): Token =>
    (b) =>
      step(b, lever === "side" ? -1 : 1, 0) && b.begin(push("melee", lever), 12),
);
const dashes = ([undefined, "side", "back"] as const).map(
  (lever): Token =>
    (b) =>
      dash(b, 4) && b.begin(push("melee", lever), 12),
);
const known = new Map<number, readonly Token[]>();
export function tokensOf(machine: number): readonly Token[] {
  const had = known.get(machine);
  if (had) return had;
  const cards = [...CARDS.values()].filter((c) => c.machine === machine && !c.fly);
  const heard = (button: Button, lever: Lever | undefined): boolean =>
    !lever ||
    button === "melee" ||
    cards.some(
      (c) =>
        c.key === `${button}.${lever}` ||
        c.forks.some((f) => f.press === button && f.lever === lever),
    );
  const presses = BUTTONS.flatMap((button) =>
    LEVERS.filter((lever) => heard(button, lever)).map((lever): Token => {
      const p = push(button, lever);
      return (b) => !(b.held & p.btn) && b.begin(p, PATIENCE);
    }),
  );
  const list = [...presses, ...hops, ...dashes, release];
  known.set(machine, list);
  return list;
}

function pending({ hero, w }: Bout): boolean {
  const d = meleeOf(hero);
  if (d) {
    const { hits } = d.stages[hero.meleeStage]!;
    return (
      (d.auto === true && hero.meleeStage < d.stages.length - 1) ||
      (hits !== undefined && hero.hitsLanded < hits)
    );
  }
  const a = hero.action;
  if (!a) return false;
  if (a.blow?.hits && hero.hitsLanded < a.blow.hits) return true;
  return (
    (a.spawns ?? []).some((s) => s.at > hero.moveFrame) ||
    w.shots.some((s) => s.owner === HERO && s.source === a.id && s.spec.kind === "laser" && !s.dead)
  );
}

export function land(b: Bout, token: Token): Bout | null {
  const c = b.copy();
  const { length } = c.blows;
  if (!token(c)) return null;
  for (let i = 0; i < REACH && c.blows.length === length; i++) {
    if (length && !isReacting(c.foe)) return null;
    c.step();
  }
  if (c.blows.length === length) return null;
  c.until((q) => q.forced >= 0 || !pending(q), REACH * 2);
  return c.loose > b.loose ? null : c;
}

export interface Taste {
  shown: ReadonlySet<string>;
  first?: (m: Move) => boolean;
  need?: (b: Bout) => boolean;
  avoid?: ReadonlySet<Move["by"]>;
  used?: ReadonlySet<string>;
  tokens?: readonly Token[];
  long?: number;
  deep?: number;
  wide?: number;
  fresh?: number;
}

export const struck = (b: Bout): Move[] => b.moves.filter((m) => !m.auto && m.id.includes("."));

function worth(b: Bout, { shown, used, long = 230, fresh = 16 }: Taste): number {
  const list = struck(b);
  const kinds = new Set(list.map((m) => m.id));
  const again = list.length - new Set(list.map((m) => `${m.id}${m.stage}`)).size;
  const unseen = [...kinds].filter((id) => !shown.has(id)).length;
  const stale = [...kinds].filter((id) => used?.has(id)).length;
  return (
    b.dealt +
    kinds.size * 12 +
    unseen * fresh -
    stale * STALE +
    new Set(b.moves.map((m) => m.by)).size * 8 -
    again * 30 -
    Math.max(0, b.last - b.moves[0]!.at - long) * 0.6 +
    (b.forced >= 0 ? 20 : 0)
  );
}

const room = ({ foe, forced }: Bout): number =>
  forced >= 0
    ? 0
    : 90 *
      Math.max(SYSTEM.damage.floor, 1 - foe.correction) *
      (1 - foe.downValue / SYSTEM.damage.downLimit);

export function primed(w: World, by: "shot" | "melee"): World {
  const f = bySlot(w, HERO)!;
  const { charge } = MACHINES[f.machine]!;
  Object.assign(
    f.input,
    by === "shot"
      ? { btn: BTN.shot, shotHold: charge.shot }
      : { btn: BTN.melee, meleeHold: charge.melee },
  );
  return w;
}

interface Found {
  b: Bout;
  v: number;
}

export function seek(root: Bout, taste: Taste): Bout | null {
  const { first, need, avoid, tokens = tokensOf(root.hero.machine), deep = 7, wide = 14 } = taste;
  let beam = [root];
  let best: Found | null = null;
  for (let depth = 0; depth < deep && beam.length; depth++) {
    const next = new Map<string, Found>();
    for (const b of beam) {
      for (const token of tokens) {
        const c = land(b, token);
        if (!c || c.moves.some((m, i) => i >= b.moves.length && avoid?.has(m.by))) continue;
        if (
          !depth &&
          (c.moves[root.moves.length]!.id !== struck(c)[0]?.id || (first && !first(struck(c)[0]!)))
        )
          continue;
        const v = worth(c, taste);
        if ((!best || v > best.v) && (!need || need(c))) best = { b: c, v };
        if (c.forced >= 0) continue;
        const key = c.moves.map((m) => `${m.by}:${m.id}:${m.stage}`).join();
        const full = v + room(c);
        const had = next.get(key);
        if (!had || had.v < full) next.set(key, { b: c, v: full });
      }
    }
    beam = [...next.values()]
      .sort((p, q) => q.v - p.v)
      .slice(0, wide)
      .map((n) => n.b);
  }
  return best?.b ?? null;
}

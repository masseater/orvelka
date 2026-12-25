import { NEUTRAL, ST, bySlot, isReacting } from "#/sim/index.ts";
import {
  Bout,
  HERO,
  dash,
  land,
  primed,
  push,
  release,
  setting,
  squirm,
  struck,
  tokensOf,
  type Blow,
  type By,
  type Habit,
  type Move,
  type Press,
  type Token,
} from "#/sparring/index.ts";
import {
  BURSTS,
  CARDS,
  MACHINES,
  SYSTEM,
  derived,
  isMelee,
  trunk,
  type BurstId,
  type Button,
  type Lever,
  type MoveCard,
} from "#/tuning/index.ts";

export interface Beat {
  id: string;
  by: By;
  lead: "step" | "dash" | null;
  at: number;
  hits: number[];
  damage: number;
}

export interface Combo {
  beats: readonly Beat[];
  damage: number;
  frames: number;
  reach: number;
}

export interface Follow {
  id: string;
  burst: BurstId | null;
  quick: Combo;
  full: Combo | null;
}

interface Risk {
  after: number;
  rate: number;
}
const WATCHED: Risk = { after: 50, rate: 0.6 / 60 };
const ALONE: Risk = { after: 50, rate: 0.12 / 60 };
const CUT = 120;
const FELLED = 40;
const SLIP = 0.97;
const MORE = 1.15;
const ADDS = 0.21;
const LONG = 240;

const SPOT = { x: 50, z: 150, yaw: 0 };
const LEAD = 70;
const BOOST = 0.6;
const CLOSE = [10, 14, 18] as const;
const NEAR = [18, 28, 38] as const;
const FAR = [30, 50, 70] as const;
const STRIDE = 10;
const LATE = [0, 6] as const;
const HUMAN = 4;
const PATIENCE = 26;
const FLIGHT = 45;
const REACH = 90;
const ALIKE = 0.9;
const WIDE = 32;
const GLANCE = 8;
const DEEP = 6;
const TRIES = 16;
const LANES = 16;
const LINES = 21;

interface Trail {
  b: Bout;
  end: Bout;
  path: readonly Token[];
}
export interface Post {
  machine: number;
  mode: number;
  held: "shot" | "melee" | null;
  burst: BurstId | null;
}

const TANK = MACHINES.reduce((n, m, i) => (!m.draft && m.hp > MACHINES[n]!.hp ? i : n), 0);
export const CREW = MACHINES.flatMap((m, i) => (m.draft ? [] : [i]));
const inputs = (b: Bout): Move[] => b.moves.filter((m) => !m.auto);

const mash: Habit = (b) => (isReacting(b.foe) ? squirm(b) : NEUTRAL);

function odds(b: Bout, { after, rate }: Risk): number {
  const from = b.blows[0]!.at + after;
  const alive = (t: number): number => Math.exp(-rate * Math.max(0, t - from));
  const sure = (t: number): number => alive(t) * SLIP ** inputs(b).filter((m) => m.at <= t).length;
  return (
    b.blows.reduce((n, k) => n + k.dmg * sure(k.at), 0) +
    (b.forced >= 0 ? FELLED * sure(b.last) : 0) -
    CUT * (1 - alive(b.last))
  );
}

const room = ({ foe }: Bout): number =>
  90 *
  Math.max(SYSTEM.damage.floor, 1 - foe.correction) *
  (1 - foe.downValue / SYSTEM.damage.downLimit);

export function faceOff({ machine, mode, held, burst }: Post, apart: number, foe = TANK): Bout {
  const w = setting(
    { stage: 0, machines: [machine, 0, foe, 0], burst: burst ?? 0, whole: false },
    SPOT,
    apart,
  );
  const f = bySlot(w, HERO)!;
  f.mode = mode;
  if (held) primed(w, held);
  if (burst !== null) f.ex = 100;
  const b = new Bout(w, mash);
  b.wait(LEAD);
  if (burst === null) b.hero.boost = SYSTEM.boostMax * BOOST;
  else {
    b.begin(push("super"));
    b.until((q) => q.hero.state !== ST.burst, 90);
  }
  return b;
}

const later =
  (frames: number, token: Token): Token =>
  (b) => {
    b.wait(frames);
    return token(b);
  };
const tap =
  (p: Press): Token =>
  (b) =>
    b.begin(p, PATIENCE);
const grip =
  (p: Press): Token =>
  (b) => {
    if (!b.begin(p, PATIENCE)) return false;
    b.until((q) => isReacting(q.foe) || !q.hero.action, FLIGHT, p);
    return true;
  };
const lunge: Token = (b) => dash(b, 4) && b.begin(push("melee"), 12);

export const swinging = ({ hero }: Bout): boolean =>
  (hero.meleeKey !== "" || hero.action?.blow !== undefined) && hero.hitsLanded === 0;
const flying = ({ w, hero }: Bout): boolean =>
  w.shots.some((s) => s.owner === HERO && !s.dead) ||
  (hero.action?.spawns ?? []).some((s) => s.at > hero.moveFrame);
function rest(b: Bout): Bout {
  const over = (q: Bout): boolean =>
    q.forced >= 0 || !isReacting(q.foe) || !(swinging(q) || flying(q));
  if (over(b)) return b;
  const c = b.copy();
  c.until(over, REACH * 2);
  return c;
}

function volley(root: Bout, token: Token): Bout | null {
  const b = root.copy();
  return token(b) && b.until((q) => isReacting(q.foe), REACH) ? b : null;
}
function open(root: Bout, token: Token): Bout | null {
  const b = land(root, token) ?? volley(root, token);
  return b?.until((q) => isReacting(q.foe), FLIGHT) ? b : null;
}

const walk = (root: Bout, [first, ...more]: readonly Token[], late: number): Bout | null =>
  more.reduce((b: Bout | null, t) => b && land(b, later(late, t)), open(root, first!));

function trails(start: Trail, tokens: readonly Token[], wide = WIDE): Trail[] {
  const all = [start];
  let beam = [start];
  for (let depth = 1; depth < DEEP && beam.length; depth++) {
    const next = new Map<string, Trail & { hope: number }>();
    for (const { b, path } of beam) {
      const ready = b.copy();
      ready.wait(HUMAN);
      for (const token of tokens) {
        const c = land(ready, token);
        if (!c) continue;
        const end = rest(c);
        const trail = {
          b: c,
          end,
          path: [...path, token],
          hope: Math.max(odds(end, WATCHED), odds(end, ALONE)) + room(c),
        };
        all.push(trail);
        if (c.forced >= 0) continue;
        const key = c.moves.map((m) => `${m.by}${m.id}${m.stage}`).join();
        if ((next.get(key)?.hope ?? -Infinity) < trail.hope) next.set(key, trail);
      }
    }
    beam = [...next.values()].sort((p, q) => q.hope - p.hope).slice(0, wide);
  }
  return all;
}

const same = (a: Bout, b: Bout | null): boolean => {
  const end = b && rest(b);
  return end !== null && end.forced >= 0 && end.dealt >= a.dealt * ALIKE;
};

function comboOf(b: Bout, reach = 0): Combo {
  const from = b.blows[0]!.at;
  const beats: Beat[] = [];
  let lead: Move | null = null;
  for (const m of inputs(b)) {
    if (m.id === "step" || m.id === "dash") lead = m;
    else if (m.id.includes(".")) {
      beats.push({
        id: m.id,
        by: m.by,
        lead: lead && (lead.id as "step" | "dash"),
        at: (lead ?? m).at - from,
        hits: [],
        damage: 0,
      });
      lead = null;
    }
  }
  const before =
    (k: Blow) =>
    (q: Beat): boolean =>
      q.at <= k.at - from;
  for (const k of b.blows) {
    const beat =
      beats.findLast((q) => q.id === k.id && before(k)(q)) ??
      beats.findLast(before(k)) ??
      beats[0]!;
    beat.damage += k.dmg;
    if (beat.hits.at(-1) !== k.at - from) beat.hits.push(k.at - from);
  }
  return { beats, damage: b.dealt, frames: b.last - from, reach };
}

const whole = ({ end }: Trail): boolean => {
  const { beats, frames } = comboOf(end);
  return end.forced >= 0 && frames <= LONG && beats.length > 1 && beats.every((q) => q.damage > 0);
};
function pick(
  post: Post,
  all: readonly Trail[],
  risk: Risk,
  from: readonly number[],
): Trail | null {
  const ranked = all
    .filter(whole)
    .map((t) => ({ ...t, v: odds(t.end, risk) }))
    .sort((p, q) => q.v - p.v)
    .slice(0, TRIES);
  return (
    ranked.find(({ end, path }) =>
      from.every((apart, i) =>
        LATE.every((late, k) =>
          same(
            end,
            walk(faceOff(post, apart, CREW[(i * 5 + k * 3 + 1) % CREW.length]), path, late),
          ),
        ),
      ),
    ) ?? null
  );
}

const mine = (machine: number): MoveCard[] =>
  [...CARDS.values()].filter((c) => c.machine === machine && !c.fly && c.weapon !== "counter");
const LEAN: Record<string, Lever> = { f: "fore", s: "side", b: "back" };
const press = ({ key, lever }: MoveCard): Press =>
  push(trunk(key) as Button, lever ?? LEAN[key.split(".")[1]!]);
const loops = ({ def }: MoveCard): boolean =>
  !isMelee(def) && def.loop !== undefined && !!def.spawns?.length;
const guns = (machine: number, mode: number): Token[] =>
  mine(machine)
    .filter((c) => loops(c) && (c.mode < 0 || c.mode === mode))
    .map((c) => grip(press(c)));
const slashes = (c: MoveCard): boolean => trunk(c.key) === "melee";
export const heldOf = ({ weapon }: MoveCard): Post["held"] =>
  weapon === "chargeShot" ? "shot" : weapon === "chargeMelee" ? "melee" : null;

const opener = (c: MoveCard): Token => {
  if (heldOf(c)) return release;
  if (c.key === "melee.d") return lunge;
  return loops(c) ? grip(press(c)) : tap(press(c));
};
function startOf(root: Bout, c: MoveCard): Trail | null {
  const token = opener(c);
  const b = open(root, token);
  return b && struck(b).every((m) => m.id === c.id) ? { b, end: rest(b), path: [token] } : null;
}

function reachOf(post: Post, { end, path }: Trail, from: number): number {
  const { lock, modes } = MACHINES[post.machine]!;
  const far = modes[post.mode]!.reach ?? lock;
  let at = from;
  while (
    at + STRIDE <= far &&
    LATE.every((late) => same(end, walk(faceOff(post, at + STRIDE), path, late)))
  )
    at += STRIDE;
  return at;
}

function pairOf(
  post: Post,
  all: readonly Trail[],
  from: readonly number[],
): [quick: Trail, full: Trail | null] | null {
  const quick = pick(post, all, WATCHED, from);
  return (
    quick && [
      quick,
      pick(
        post,
        all.filter((t) => t.end.dealt >= quick.end.dealt * MORE),
        ALONE,
        from,
      ),
    ]
  );
}

function followOf(c: MoveCard): Follow | null {
  const post: Post = {
    machine: c.machine,
    mode: Math.max(0, c.mode),
    held: heldOf(c),
    burst: null,
  };
  const tokens = [...tokensOf(c.machine), ...guns(c.machine, post.mode)];
  for (const from of slashes(c) ? [NEAR, CLOSE] : [FAR, NEAR, CLOSE]) {
    const start = startOf(faceOff(post, from[1]), c);
    const found = start && pairOf(post, trails(start, tokens), from);
    const drawn = (t: Trail): Combo =>
      comboOf(t.end, slashes(c) && from === NEAR ? 0 : reachOf(post, t, from[2]));
    if (found)
      return { id: c.id, burst: null, quick: drawn(found[0]), full: found[1] && drawn(found[1]) };
  }
  return null;
}

function climaxOf(machine: number): Follow | null {
  const tokens = [...tokensOf(machine), tap(push("super"))];
  const starters = mine(machine).filter(
    (c) => c.key === "melee.n" || (c.weapon === "main" && c.mode <= 0),
  );
  const best = BURSTS.flatMap(({ id: burst }) => {
    const post: Post = { machine, mode: 0, held: null, burst };
    const root = faceOff(post, NEAR[1]);
    return starters.flatMap((c) => {
      const start = startOf(root, c);
      const both = start && pairOf(post, trails(start, tokens, GLANCE), NEAR);
      return both
        ? [{ post, start, v: odds((both[1] ?? both[0]).end, ALONE) + odds(both[0].end, WATCHED) }]
        : [];
    });
  }).sort((p, q) => q.v - p.v)[0];
  const both = best && pairOf(best.post, trails(best.start, tokens), NEAR);
  return both
    ? {
        id: struck(best.start.b)[0]!.id,
        burst: best.post.burst,
        quick: comboOf(both[0].end),
        full: both[1] && comboOf(both[1].end),
      }
    : null;
}

const gainOf = ({ quick }: Follow): number => quick.damage - quick.beats[0]!.damage;
const swellOf = ({ quick, full }: Follow): number => (full ? full.damage / quick.damage : 0);
function trimmed(list: readonly Follow[], lanes: number, lines: number): Follow[] {
  const best = new Set(list.toSorted((p, q) => gainOf(q) - gainOf(p)).slice(0, lanes));
  const kept = list.filter((f) => best.has(f));
  const least = kept.map(swellOf).sort((p, q) => q - p)[lines - kept.length] ?? 0;
  return kept.map((f) => (swellOf(f) > least ? f : { ...f, full: null }));
}

export function searchFollows(machine: number): Follow[] {
  const all = mine(machine)
    .filter((c) => !derived(c) && c.weapon !== "super")
    .flatMap((c) => followOf(c) ?? []);
  const usual = all.map((f) => f.quick.damage).sort((p, q) => p - q)[all.length >> 1]!;
  return [
    ...trimmed(
      all.filter((f) => gainOf(f) >= usual * ADDS),
      LANES - 1,
      LINES - 2,
    ),
    climaxOf(machine) ?? [],
  ].flat();
}

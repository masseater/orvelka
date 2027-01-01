import {
  BTN,
  NEUTRAL,
  ST,
  bySlot,
  isReacting,
  packPad,
  setState,
  unpackPad,
  type World,
} from "#/sim/index.ts";
import {
  Bout,
  HERO,
  MATE,
  primed,
  push,
  setting,
  stand,
  still,
  type Habit,
  type Press,
} from "#/sparring/index.ts";
import { SOAR, parse, sourceOf } from "#/trials/index.ts";
import {
  BURSTS,
  CARDS,
  MACHINES,
  actionsOf,
  formAfter,
  isMelee,
  trunk,
  type ActionDef,
  type BurstId,
  type Button,
  type MoveCard,
  type ShotSpec,
} from "#/tuning/index.ts";
import { SPOT, TANK, opener } from "./combos.ts";
import { heldOf, strokesOf, type Stroke } from "./strokes.ts";

export interface Take {
  bout: Bout;
  strokes: readonly Stroke[];
}

const LEAD = 24;
const CLOSE = 32;
const [NEAREST, FARTHEST] = [14, 76];
const LONGEST = 260;
const CALM = 30;
const TRIES = 8;
const PATIENCE = 60;
const SETTLED = 90;
const BREATH = 16;
const ROUSED = 900;
const PLAIN = BURSTS.findIndex((b) => b.shot === 1 && b.melee === 1) as BurstId;
const AHEAD = [-26, -20, -14, -8, -2] as const;
const ESCORT = { ahead: 34, aside: -18 };
const STROLL: Press = { btn: 0, x: 1, y: 0 };
const REST: Press = { btn: 0, x: 0, y: 0 };

const acts = (c: MoveCard): ActionDef | null => (isMelee(c.def) ? null : c.def);
const guards = ({ counter, barrier, spawns }: ActionDef): boolean =>
  counter !== undefined ||
  barrier !== undefined ||
  (spawns ?? []).some(({ shot }) => shot.lure || shot.hp !== undefined);
const escorts = ({ tow, aid, glide, spawns }: ActionDef): boolean =>
  tow === true ||
  aid !== undefined ||
  glide?.toward === "ally" ||
  (spawns ?? []).some((s) => s.place === "ally");

function guardOf(c: MoveCard): MoveCard {
  return [...CARDS.values()].find((q) => q.machine === c.machine && acts(q)?.counter)!;
}
const leadOf = (c: MoveCard): MoveCard | undefined =>
  c.weapon === "counter" ? guardOf(c) : sourceOf(c);
function rootOf(c: MoveCard): MoveCard {
  const lead = leadOf(c);
  return lead ? rootOf(lead) : c;
}

function apartOf(c: MoveCard): number {
  const most = trunk(c.key) === "melee" ? CLOSE : FARTHEST;
  const [near, far] = acts(c)?.use?.at ?? [CLOSE, CLOSE];
  return Math.min(most, Math.max(NEAREST, (near + Math.min(far, FARTHEST)) / 2));
}

function lineUp(c: MoveCard): World {
  const root = rootOf(c);
  const { machine } = c;
  const w = setting(
    { stage: 0, machines: [machine, machine, TANK, TANK], burst: PLAIN, whole: false },
    SPOT,
    apartOf(root),
  );
  const held = heldOf(root);
  if (held) primed(w, held);
  const me = bySlot(w, HERO)!;
  const release = acts(c)?.mode?.release;
  me.ammo = actionsOf(MACHINES[machine]!).map((a) => a?.ammo?.max ?? 0);
  me.mode = release ? release - 1 : Math.max(0, c.mode, root.mode);
  if (c.weapon === "super" || c.forks[0]?.burst)
    Object.assign(me, { burstLeft: ROUSED, superUsed: 0 });
  const need = acts(root);
  if (!need || !escorts(need)) return w;
  const [s, k] = [Math.sin(SPOT.yaw), Math.cos(SPOT.yaw)];
  const mate = stand(w, MATE, {
    x: SPOT.x + s * ESCORT.ahead + k * ESCORT.aside,
    z: SPOT.z + k * ESCORT.ahead - s * ESCORT.aside,
    yaw: SPOT.yaw,
  });
  setState(mate, need.tow ? ST.stun : ST.ground, LEAD + PATIENCE);
  return w;
}

const once =
  (at: number, btn: number): Habit =>
  (b) =>
    b.at === at ? packPad({ x: 0, y: 0, btn }) : NEUTRAL;
function habitsFor(c: MoveCard): readonly Habit[] {
  const def = acts(rootOf(c));
  if (!def || !guards(def)) return [still];
  const shot = c.def === MACHINES[c.machine]!.counterShot || !def.counter;
  return AHEAD.map((k) => once(LEAD + k, shot ? BTN.shot : BTN.melee));
}

function soars(b: Bout): boolean {
  for (const word of parse(SOAR)) b.step(unpackPad(word));
  return b.hero.state === ST.morph;
}

const came = (b: Bout, c: MoveCard): boolean => b.moves.at(-1)?.id === c.id;
function begins(b: Bout, c: MoveCard): boolean {
  if (c.fly) return soars(b) && b.begin(push(trunk(c.key) as Button), PATIENCE);
  const lead = leadOf(c);
  if (!lead) return opener(c)(b);
  if (!begins(b, lead)) return false;
  if (c.weapon === "counter") return b.until((q) => came(q, c), PATIENCE);
  const { press, lever } = c.forks[0]!;
  for (let i = 0; i < TRIES && b.begin(push(press, lever), PATIENCE); i++)
    if (came(b, c)) return true;
  return false;
}

function swings(b: Bout, c: MoveCard): void {
  if (!isMelee(c.def) || c.def.auto) return;
  const last = c.def.stages.length - 1;
  while (
    b.hero.meleeKey &&
    b.hero.meleeStage < last &&
    b.begin(push("melee"), PATIENCE) &&
    came(b, c)
  );
}

const relaysOf = ({ relay = [], child, leave }: ShotSpec): string[] => [
  ...relay,
  ...(child ? relaysOf(child) : []),
  ...(leave ? relaysOf(leave) : []),
];
const answersTo = (d: ActionDef): string[] => [
  ...(d.spawns ?? []).flatMap((s) => relaysOf(s.shot)),
  ...(d.assist ?? []).flatMap((a) => a.with ?? []),
];
const fits = (b: Bout, c: MoveCard): boolean =>
  !c.fly && (c.mode < 0 || c.mode === b.hero.mode) && !c.forks.length;

function nextOf(b: Bout, c: MoveCard): MoveCard | undefined {
  const def = acts(c);
  if (!def || c.fly) return undefined;
  const ids = answersTo(def);
  const answer = ids.map((id) => CARDS.get(id)!).find((q) => fits(b, q));
  if (answer) return answer;
  const { mode } = def;
  const from = mode?.release ? mode.release - 1 : Math.max(0, c.mode);
  return c.weapon !== "main" && !def.blow && formAfter(def, from) !== from
    ? [...CARDS.values()].find((q) => q.machine === c.machine && q.key === "main" && fits(b, q))
    : undefined;
}

const rests = (b: Bout): boolean =>
  !b.hero.action &&
  !b.hero.meleeKey &&
  !isReacting(b.foe) &&
  !b.w.shots.some((s) => s.owner === HERO && !s.dead) &&
  !b.w.assists.some((a) => a.owner === HERO) &&
  b.at - Math.max(b.last, b.moves.at(-1)?.at ?? 0) > CALM;

function shoot(c: MoveCard, habit: Habit, before?: MoveCard): Take | null {
  const bout = new Bout(lineUp(before ?? c), habit);
  const def = acts(c);
  const walk = def?.move === "free" && !def.glide && !c.fly && !heldOf(c) ? STROLL : REST;
  if (before) {
    bout.wait(BREATH);
    if (!opener(before)(bout)) return null;
    bout.until((b) => !b.hero.action && !isReacting(b.foe), SETTLED);
  }
  bout.wait(LEAD, walk);
  const press = bout.at;
  if (!begins(bout, c)) return null;
  swings(bout, c);
  const strokes = strokesOf(bout, press, bout.at);
  bout.until((b) => !b.hero.action, SETTLED, def?.loop ? undefined : walk);
  const next = nextOf(bout, c);
  if (next) {
    bout.wait(BREATH, walk);
    opener(next)(bout);
  }
  bout.until(rests, LONGEST, walk);
  return { bout, strokes };
}

const worth = ({ bout }: Take): number =>
  bout.dealt + bout.notes.filter(({ t }) => t === "deflect" || t === "counter").length * 1000;

const known = new Map<string, Take | null>();
export function takeOf(c: MoveCard): Take | null {
  const had = known.get(c.id);
  if (had !== undefined) return had;
  const all = habitsFor(c).flatMap((habit) => shoot(c, habit) ?? []);
  const best = all.sort((p, q) => worth(q) - worth(p))[0] ?? null;
  const sender = [...CARDS.values()].find((q) => acts(q) && answersTo(acts(q)!).includes(c.id));
  const take =
    sender && c.weapon !== "main" && !best?.bout.dealt ? (shoot(c, still, sender) ?? best) : best;
  known.set(c.id, take);
  return take;
}

export const powersIn = (machine: number): Record<string, number> =>
  Object.fromEntries(
    [...CARDS.values()].flatMap((c) =>
      c.machine === machine ? [[c.id, takeOf(c)?.bout.dealt ?? 0]] : [],
    ),
  );

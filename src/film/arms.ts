import { armsOf, type Arm, type Exit, type Link } from "#/links.ts";
import { BTN, NEUTRAL, ST, bySlot, packPad, setState, type World } from "#/sim/index.ts";
import {
  Bout,
  FOE,
  HERO,
  MATE,
  dash,
  primed,
  push,
  release,
  setting,
  stand,
  still,
  type Casting,
  type Habit,
  type Press,
  type Spot,
  type Token,
  type Way,
} from "#/sparring/index.ts";
import {
  CARDS,
  MACHINES,
  actionsOf,
  formAfter,
  trunk,
  type ActionDef,
  type Button,
  type Fork,
  type MoveCard,
} from "#/tuning/index.ts";

export const LEAD = 70;
const LONGEST = 200;
const SPAN = 110;
const QUIET = 40;
const APART = [16, 26, 40, 55, 70, 90] as const;
const NEAR = 55;
const QUOTA: Record<Exit, number> = { enter: 2, fall: 1, leave: 0 };
const POOR = 30;

export interface Scene {
  bout: Bout;
  press: number;
  last: number;
  heads: readonly string[];
  exit: Exit | null;
}
interface Trial extends Scene {
  score: number;
}
interface Next {
  press: Press;
  linked: boolean;
}
interface Plan {
  card: MoveCard;
  first: MoveCard;
  mode: number;
  next: readonly Next[];
  exit: Exit | null;
}

const once =
  (at: number, btn: number): Habit =>
  ({ w }) =>
    w.frame === at ? packPad({ x: 0, y: 0, btn }) : NEUTRAL;
const stroll: Habit = ({ blows }) => packPad({ x: blows.length ? 0 : 1, y: 0, btn: 0 });
const AHEAD = [-26, -20, -14, -8, -2] as const;

const slips = (d: ActionDef): boolean => d.evade !== undefined || d.glide?.toward === "lever";
function habitsFor(d: ActionDef): readonly Habit[] {
  if (d.counter) return AHEAD.map((k) => once(LEAD + k, BTN.melee));
  if (d.barrier || slips(d)) return [...AHEAD.map((k) => once(LEAD + k, BTN.shot)), still];
  return [stroll, still];
}

type Run = (b: Bout) => void;
const wait: Run = (b) => b.wait(LEAD);
const slide =
  (x: Way, y: Way): Run =>
  (b) => {
    b.wait(LEAD - 14);
    dash(b, 9, x, y);
  };
const leap: Run = (b) => {
  b.wait(LEAD - 22);
  b.wait(20, { btn: BTN.jump, x: 0, y: 0 });
  b.wait(2);
};
const runsFor = (d: ActionDef, exit: Exit | null, held: boolean): readonly Run[] =>
  exit === "fall"
    ? [leap]
    : held || d.barrier || d.counter || d.ground
      ? [wait]
      : d.move === "free"
        ? [slide(1, 0), slide(-1, 0), wait]
        : [slide(0, 1), wait];

const pressOf = (c: MoveCard, hand: Way): Press => push(trunk(c.key) as Button, c.lever, hand);
const forkPress = (f: Pick<Fork, "press" | "lever">): Next => ({
  press: push(f.press, f.lever),
  linked: true,
});
function linkPress({ to, fork }: Link): Next {
  if (fork) return forkPress(fork);
  const [base, lever] = to.split(".") as [Button, string?];
  return {
    press: push(base, lever === "fore" || lever === "side" || lever === "back" ? lever : undefined),
    linked: true,
  };
}

const needsMate = (d: ActionDef): boolean =>
  d.tow === true ||
  d.aid !== undefined ||
  d.glide?.toward === "ally" ||
  (d.spawns ?? []).some((s) => s.place === "ally");

function lineUp(cast: Casting, spot: Spot, { card, first, mode }: Plan, apart: number): World {
  const w = setting(cast, spot, apart);
  if (first.weapon === "chargeShot") primed(w, "shot");
  if (first.weapon === "chargeMelee") primed(w, "melee");
  const f = bySlot(w, HERO)!;
  f.ammo = actionsOf(MACHINES[f.machine]!).map((a) => a?.ammo?.max ?? 0);
  f.mode = mode;
  const d = card.def as ActionDef;
  if (!needsMate(d)) return w;
  const [s, k] = [Math.sin(spot.yaw), Math.cos(spot.yaw)];
  const far = d.tow ? 40 : 16;
  const mate = stand(w, MATE, {
    x: spot.x + k * far + s * 14,
    z: spot.z - s * far + k * 14,
    yaw: spot.yaw,
  });
  setState(mate, d.tow ? ST.stun : ST.ground, LEAD + 40);
  return w;
}

function follow(b: Bout, limit: number): number {
  let last = b.at;
  while (b.at < limit) {
    const n = b.blows.length + b.notes.length;
    b.step();
    if (b.blows.length + b.notes.length > n) last = b.at;
    if (
      b.at - last > QUIET &&
      !b.hero.action &&
      !b.hero.meleeKey &&
      !b.w.shots.some((s) => s.owner === HERO)
    )
      break;
  }
  return last;
}

function perform(b: Bout, { first, next }: Plan, hand: Way): boolean {
  const n = b.moves.length;
  const go: Token =
    first.weapon === "chargeShot" || first.weapon === "chargeMelee"
      ? release
      : (q) =>
          q.begin(pressOf(hand ? { ...first, lever: first.lever ?? "side" } : first, hand || 1));
  if (!go(b) || b.moves[n]!.id !== first.id) return false;
  return next.every(
    ({ press, linked }) => b.begin(press, 60) && (!linked || b.moves.at(-1)!.by !== "open"),
  );
}

function scoreOf(
  b: Bout,
  { card, first }: Plan,
  press: number,
  last: number,
  shown: ReadonlySet<string>,
): number {
  const def = card.def as ActionDef;
  const ids = new Set([
    card.id,
    ...(def.counter
      ? [...CARDS.values()]
          .filter((q) => q.machine === card.machine && q.weapon === "counter")
          .map((q) => q.id)
      : []),
  ]);
  const own = b.blows.filter((q) => ids.has(q.id));
  const saw = (t: string): boolean => b.notes.some((n) => n.t === t);
  let v = own.length
    ? 90 +
      Math.min(60, own.reduce((n, q) => n + q.dmg, 0) * 0.4) +
      Math.min(6, own.length) * 4 -
      (own[0]!.at - press) * 0.4
    : 0;
  if ((def.barrier && saw("deflect")) || (def.counter && saw("counter"))) v += 100;
  if (slips(def) && saw("cut")) v += 60;
  if (def.mode && saw("mode")) v += 40;
  if ((def.tow || def.aid) && saw("tow")) v += 80;
  const others = new Set(
    b.moves.map((m) => m.id).filter((id) => id.includes(".") && !ids.has(id) && id !== first.id),
  );
  for (const id of others) if (b.blows.some((q) => q.id === id)) v += shown.has(id) ? 15 : 35;
  const [me, foe] = [bySlot(b.start, HERO)!, bySlot(b.start, FOE)!];
  return (
    v -
    b.hurt * 80 -
    Math.abs(Math.hypot(me.x - foe.x, me.z - foe.z) - NEAR) * 0.2 -
    Math.max(0, last - press - 80) * 0.5
  );
}

function play(cast: Casting, spot: Spot, plan: Plan, shown: ReadonlySet<string>): Trial | null {
  const { card, first, next, exit } = plan;
  const lead = first.def as ActionDef;
  const [near, far] = (card.def as ActionDef).use?.at ?? [APART[1], APART[5]];
  const fit = APART.filter((d) => d >= near - 6 && d <= far);
  const hands: readonly Way[] =
    lead.glide?.toward === "lever" && !first.lever
      ? [0, 1, -1]
      : [first.lever === "side" ? 1 : 0, ...(first.lever === "side" ? [-1 as const] : [])];
  let best: Trial | null = null;
  for (const apart of fit.length ? fit : [Math.min(near, 110)]) {
    const start = lineUp(cast, spot, plan, apart);
    for (const habit of habitsFor(lead)) {
      for (const run of runsFor(lead, exit, bySlot(start, HERO)!.input.btn !== 0)) {
        for (const hand of hands) {
          const b = new Bout(start, habit);
          run(b);
          const press = b.at;
          if (!perform(b, plan, hand) || b.hero.turnedAround) continue;
          const linked = b.at;
          const last = follow(b, press + LONGEST);
          if (exit && !b.blows.some((q) => q.at >= linked && q.id !== card.id)) continue;
          const score =
            scoreOf(b, plan, press, last, shown) +
            (run === wait ? 0 : 6) +
            (habit === stroll ? 6 : 0) +
            (hand ? 0 : 1) -
            next.length * 2;
          if (!best || score > best.score)
            best = {
              bout: b,
              press,
              last: Math.min(last, press + SPAN),
              score,
              heads: [...new Set([first.id, card.id])],
              exit,
            };
        }
      }
    }
  }
  return best;
}

const fits = (c: MoveCard, mode: number): boolean => c.mode < 0 || c.mode === mode;

function plansFor(
  arm: Arm,
  arms: readonly Arm[],
  shown: ReadonlySet<string>,
): { alone: Plan[]; linked: Plan[] } {
  const { fork, cards } = arm;
  const root = fork && arms.find((a) => fork.from.includes(a.key as never));
  const plan = (mode: number, more: readonly Next[], exit: Exit | null): Plan => {
    const card = cards.find((c) => fits(c, mode)) ?? cards[0]!;
    return {
      card,
      first: root ? (root.cards.find((c) => fits(c, mode)) ?? root.cards[0]!) : card,
      mode,
      next: [...(fork ? [forkPress(fork)] : []), ...more],
      exit,
    };
  };
  const card = cards[0]!;
  const def = card.def as ActionDef;
  const mode = def.mode?.release ? def.mode.release - 1 : (fork?.mode ?? Math.max(0, card.mode));
  const after = formAfter(def, mode);
  const forms =
    after === mode
      ? []
      : (["main", "sub"] as const).filter((k) =>
          [...CARDS.values()].some(
            (c) =>
              c.machine === card.machine && c.key === k && c.mode === after && !shown.has(c.id),
          ),
        );
  const open = (k: Button): Next => ({ press: push(k), linked: false });
  const alone = [
    plan(mode, [], null),
    ...forms.map((k) => plan(mode, [open(k)], null)),
    ...(forms.length > 1 ? [plan(mode, forms.map(open), null)] : []),
  ];
  const linked = arm.links
    .filter((l) => l.exit === "enter" || l.exit === "fall")
    .map((l) => plan(l.modes[0]!, [linkPress(l)], l.exit));
  return { alone, linked };
}

const top = (list: readonly (Trial | null)[]): Trial | undefined =>
  list.filter((t) => t !== null).sort((p, q) => q.score - p.score)[0];

export function armory(cast: Casting, spot: Spot, shown: Set<string>): Scene[] {
  const arms = armsOf(cast.machines[HERO]);
  const left = { ...QUOTA };
  const opens = (arm: Arm): boolean =>
    arms.some(
      (a) =>
        a.fork?.from[0] === arm.key &&
        (a.fork.mode === undefined || fits(arm.cards[0]!, a.fork.mode)),
    );
  return arms
    .filter((arm) => !opens(arm))
    .flatMap((arm): Scene[] => {
      const { alone, linked } = plansFor(arm, arms, shown);
      const solo = top(alone.map((p) => play(cast, spot, p, shown)));
      const poor = !solo || solo.score < POOR;
      const link = top(
        linked.filter((p) => left[p.exit!] > 0 || poor).map((p) => play(cast, spot, p, shown)),
      );
      const pick =
        link && (poor || (link.last - link.press < 100 && link.score > 60)) ? link : solo;
      if (!pick) return [];
      if (pick.exit) left[pick.exit]--;
      for (const m of pick.bout.moves) if (m.id.includes(".")) shown.add(m.id);
      return [pick];
    });
}

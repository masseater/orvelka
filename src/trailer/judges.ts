import type { Choice } from "#/film/index.lens.ts";
import { ST, groundAt } from "#/sim/index.ts";
import { CARDS, MACHINES, SYSTEM, beamOf, isMelee, type Weapon } from "#/tuning/index.ts";
import type { Deed, Footage } from "./footage.ts";
import { portrait, veil, type Pose } from "./portrait.ts";
import { LASTS, OPENER, PACE, SHOWCASES, landsOn } from "./showcase.ts";

export interface Moment {
  at: number;
  since?: number;
  score: number;
}
type Judge = (f: Footage, seat: number) => Moment[];

const sum = (list: readonly Deed[]): number => list.reduce((n, e) => n + e.v, 0);
const near = (v: number, full: number, none: number): number =>
  Math.max(0, Math.min(1, (none - v) / (none - full)));
const calm = (f: Footage, seat: number, from: number, to: number): boolean =>
  from > 60 &&
  to < f.frames - 60 &&
  f.body(seat, from).hp > 0 &&
  !f.hurts(seat, from, to).length &&
  !f.some("burst", from - 50, to).length;

const HIDES_BELOW = 3;
function framing(f: Footage, seat: number, foe: number, at: number): number {
  const seen = [at - 20, at - 10, at];
  const steep = Math.max(
    ...seen.map((t) => f.pitch(seat, foe, t)).map((p) => (p > 0 ? HIDES_BELOW * p : -p)),
  );
  const far = f.far(seat, foe, at);
  return (
    4 * near(steep, 0.12, 0.45) +
    3 * near(far, 75, 130) +
    (seen.every((t) => f.clear(seat, foe, t)) ? 2 : -4) +
    (seen.every((t) => f.body(seat, t).target === foe) ? 1 : -2) -
    3 * near(f.alone(seat, at, foe), 12, 24)
  );
}

const bladed = (id: string): boolean => {
  const card = CARDS.get(id);
  return !!card && isMelee(card.def);
};
const FLAIR: Partial<Record<Weapon, number>> = {
  super: 4,
  chargeShot: 2,
  chargeMelee: 2,
  spShot: 2,
  spMelee: 2,
  sub: 1.5,
};
const flair = (id: string): number =>
  FLAIR[CARDS.get(id)?.weapon as Weapon] ?? (bladed(id) ? 1 : 0);

const SETUP = { least: 20, most: 118, ideal: 70 } as const;
const BEAT = 23;
const HEIGHT = 18;
const SKY = 999;
const OVERHEAD = [0, 1, 0] as const;

const THICK = 5;
const thick = (id: string): boolean => {
  const card = CARDS.get(id.split("|")[0]!);
  return !!card && !isMelee(card.def) && (beamOf(card.def)?.shot.radius ?? 0) > THICK;
};
const drowned = (f: Footage, seat: number, from: number, to: number): boolean =>
  f.some("shoot", from, to).some((e) => e.a !== seat && thick(e.s));

function framed(
  f: Footage,
  pose: Omit<Pose, "steps" | "order">,
  from: number,
  beats: number,
): Choice {
  const { stage } = f;
  const inside = (x: number, y: number, z: number): boolean => groundAt(stage, x, z, SKY) > y;
  const steps = f.steps(from, beats * BEAT);
  return portrait({ ...pose, steps, order: 0 }, () => HEIGHT, stage, inside, OVERHEAD);
}

function posing(f: Footage, seat: number, from: number): number {
  const { verdict, views, yaw } = framed(f, { seat, rival: null }, from, PACE.near);
  const times = Array.from({ length: (PACE.near * BEAT) / 8 }, (_, i) => from + i * 8);
  const bodies = times.map((t) => f.body(seat, t));
  const share = (of: (body: (typeof bodies)[number]) => number): number =>
    bodies.reduce((n, body) => n + of(body), 0) / bodies.length;
  const veiled = Math.max(
    ...views.map((view, i) => veil(view, f.body(seat, from + i), f.others(seat, from + i))),
  );
  return (
    5 * near(-verdict.tall, -0.75, -0.45) -
    6 * (verdict.hidden + verdict.clutter + verdict.worst) -
    4 * near(Math.min(...times.map((t) => f.alone(seat, t, seat))), 12, 28) +
    2 * share((body) => Math.cos(yaw - body.yaw)) -
    8 * share((body) => Number(body.reacts)) -
    8 * near(-veiled, -0.3, -0.05)
  );
}

export const debut: Judge = (f, seat) => {
  const { id, setup, payoff, more, proves } = SHOWCASES.find((s) => s.id === f.idOf(seat))!;
  const names = payoff.map((move) => `${id}.${move}`);
  const blows = f.hits(seat, 0, f.frames).filter((e) => names.includes(e.s));
  return blows.flatMap((e, i) => {
    const { at } = e;
    if (at - (blows[i - 1]?.at ?? 0) < SETUP.least) return [];
    const since = f.cues(seat, setup, at - SETUP.most, at - SETUP.least)[0]?.at;
    if (!since || (proves && !proves(f, e, since))) return [];
    const from = at - landsOn(since, at) * BEAT;
    if (!calm(f, seat, from, at + LASTS)) return [];
    const run = f.hits(seat, at, at + LASTS).filter((h) => h.a === e.a);
    const [own, other] = [true, false].map((q) => run.filter((h) => names.includes(h.s) === q));
    const kill = f.kills(seat, at, at + LASTS).find((k) => k.a === e.a);
    return [
      {
        at,
        since,
        score:
          (kill ? (own!.some((h) => h.at === kill.at) ? 4 : 2) : 0) * near(-sum(run), -60, 0) +
          Math.min(4, sum(own!) / 40) +
          Math.min(2, sum(other!) / 60) +
          1.5 * Math.min(3, more ? f.cues(seat, more, since, at + LASTS).length : 0) +
          2 * near(Math.abs(at - since - SETUP.ideal), 10, 50) -
          (f.body(seat, at).roused ? 5 : 0) -
          2 * near(f.body(seat, at).hp, 60, 120) -
          (drowned(f, seat, at - SETUP.most, at + LASTS) ? 4 : 0) +
          framing(f, seat, e.a, at) +
          posing(f, seat, from),
      },
    ];
  });
};

const landing: Judge = (f, seat) =>
  f.landings
    .filter(({ hit }) => hit.b === seat && f.foes(seat).includes(hit.a))
    .flatMap(({ at, hit, since }) => {
      if (!calm(f, seat, at - 125, at + 60)) return [];
      const kill = f.kills(seat, at, at + 4).some((k) => k.a === hit.a);
      const rise = Math.max(...[45, 30, 15].map((d) => f.body(hit.a, at - since - d).y));
      return [
        {
          at,
          score:
            (kill ? 8 : 0) +
            hit.v / 25 +
            (since >= 2 && since <= 14 ? 2 : 0) +
            2 * near(-rise, -30, 0) +
            (f.body(seat, at - since).state === ST.ground ? 1 : 0) +
            framing(f, seat, hit.a, at),
        },
      ];
    });

const dodge: Judge = (f, seat) =>
  f.threats
    .filter((t) => t.slot === seat && t.near < 60)
    .flatMap(({ at, many, near: gap }) => {
      if (!calm(f, seat, at - 50, at + 140)) return [];
      const back = f.hits(seat, at + 5, at + 125);
      const first = back[0];
      return [
        {
          at,
          score:
            Math.min(8, many) +
            3 * near(gap, 25, 60) +
            Math.min(
              3,
              f.threats.filter((t) => t.slot === seat && t.at > at && t.at < at + 70).length,
            ) +
            (first ? 2 + Math.min(4, sum(back) / 40) + framing(f, seat, first.a, first.at) : 0),
        },
      ];
    });

const GAP = 60;
const chain: Judge = (f, seat) => {
  const runs: Deed[][] = [];
  for (const e of f.hits(seat, 100, f.frames)) {
    const last = runs.at(-1)?.at(-1);
    if (last && last.a === e.a && e.at - last.at <= GAP) runs.at(-1)!.push(e);
    else runs.push([e]);
  }
  return runs.flatMap((run) => {
    const [from, to] = [run[0]!.at, run.at(-1)!.at];
    const melee = run.filter((e) => bladed(e.s)).length;
    if (melee < 4 || to - from > 160 || !calm(f, seat, from - 20, to + 30)) return [];
    const hops = f.some("step", from, to).filter((e) => e.a === seat && e.v).length;
    const kill = f.kills(seat, to, to + 4).length;
    return [
      {
        at: to,
        score:
          sum(run) / 40 +
          new Set(run.map((e) => e.s)).size +
          2 * Math.min(3, hops) +
          (kill ? 4 : 0) +
          3 * near(Math.abs(to - from - 130), 0, 60) +
          framing(f, seat, run[0]!.a, from),
      },
    ];
  });
};

const pair: Judge = (f, seat) =>
  f.hits(seat, 160, f.frames - 100).flatMap((e) => {
    const mate = f.mate(seat);
    const [from, to] = [e.at - 110, e.at + 70];
    if (![seat, mate].every((s) => calm(f, s, from, to))) return [];
    const [own, other] = [f.hits(seat, from, to), f.hits(mate, from, to)];
    if (!other.length) return [];
    const same = other.some((o) => o.a === e.a);
    const lead = other.find((o) => o.a === e.a) ?? other[0]!;
    const kills = f.kills(seat, from, to).length + f.kills(mate, from, to).length;
    return [
      {
        at: e.at,
        score:
          Math.min(5, sum(own) / 40) +
          Math.min(5, sum(other) / 40) +
          (same ? 2 : 0) +
          3 * Math.min(2, kills) +
          framing(f, seat, e.a, e.at) / 2 +
          framing(f, mate, lead.a, lead.at) / 2,
      },
    ];
  });

const rescue: Judge = (f, seat) =>
  f.hits(seat, 160, f.frames - 100).flatMap((e) => {
    const mate = f.mate(seat);
    const beaten = f.hurts(mate, e.at - 60, e.at - 1).filter((h) => h.b === e.a);
    const saves = f.body(mate, e.at - 1).reacts && f.body(e.a, e.at - 1).swings;
    if (!saves || !beaten.length || !calm(f, seat, e.at - 110, e.at + 70)) return [];
    const after = f.hits(seat, e.at, e.at + 70);
    return [
      {
        at: e.at,
        score:
          Math.min(4, beaten.length) +
          Math.min(4, sum(after) / 40) +
          3 * f.kills(seat, e.at, e.at + 70).length +
          (f.body(mate, e.at + 60).hp > 0 ? 1 : -4) +
          framing(f, seat, e.a, e.at),
      },
    ];
  });

export const COMEBACK = 942;
const DRIFT = 90;
const comeback: Judge = (f, seat) => {
  const last = f.kills(seat, f.frames, f.frames)[0];
  const rouse = f
    .some("burst", f.frames - COMEBACK - DRIFT, f.frames - COMEBACK + DRIFT)
    .find((e) => e.a === seat);
  const own = f.gauge[seat < 2 ? 0 : 1];
  if (f.winner !== (seat < 2 ? 0 : 1) || !last || !rouse || own > 1500) return [];
  if (f.kills(f.foes(seat)[0]!, rouse.at, f.frames).length) return [];
  if (f.kills(f.foes(seat)[1]!, rouse.at, f.frames).length) return [];
  const since = (t: Deed["t"]): Deed[] =>
    f.some(t, rouse.at, f.frames).filter((e) => e.a === seat || e.b === seat);
  const gives = f.hits(seat, rouse.at, f.frames);
  const marks = [rouse.at, ...gives.map((e) => e.at), ...since("hit").map((e) => e.at), f.frames];
  const lull = Math.max(...marks.sort((a, b) => a - b).map((v, i) => v - (marks[i - 1] ?? v)));
  const lead =
    SYSTEM.teamGauge - sum(f.some("kill", 0, rouse.at).filter((e) => f.foes(seat).includes(e.a)));
  return [
    {
      at: f.frames,
      score:
        2 * Math.min(4, lead / 1000) +
        near(own, 500, 1500) * 2 +
        Math.min(4, sum(gives) / 150) +
        (since("super").some((e) => e.a === seat) ? 2 : 0) +
        2 * f.kills(seat, rouse.at, f.frames).length +
        near(f.body(seat, f.frames).hp, 80, 400) * 2 -
        Math.max(0, (lull - 120) / 60) +
        flair(last.s) / 2 +
        MACHINES[f.setup.slots[last.a]!.machine]!.cost / 1500 -
        Math.abs(f.frames - COMEBACK - rouse.at) / 60,
    },
  ];
};

const strike: Judge = (f, seat) =>
  f.kills(seat, 160, f.frames - 100).flatMap(({ a, at }) => {
    const run = f.hits(seat, at - 80, at).filter((h) => h.a === a);
    const cuts = run.filter((h) => bladed(h.s));
    if (cuts.length < 3 || cuts.at(-1)!.at !== at || !calm(f, seat, at - 100, at + 60)) return [];
    const others = [at - 60, at - 30, at].map((t) => f.alone(seat, t, a));
    const from = at - OPENER.lands * BEAT;
    return [
      {
        at,
        score:
          10 +
          Math.min(5, cuts.length) +
          new Set(cuts.map((h) => h.s)).size +
          Math.min(4, sum(run) / 60) -
          6 * near(Math.min(...others), 30, 70) -
          (f.body(seat, at).roused ? 3 : 0) +
          framed(f, { seat, rival: a }, from, OPENER.beats).verdict.score,
      },
    ];
  });

const hook: Judge = (f, seat) =>
  dodge(f, seat).map((m) => ({
    ...m,
    score: m.score + Math.min(8, sum(f.hits(seat, m.at + 5, m.at + 130)) / 20),
  }));

export const JUDGES: Partial<Record<string, Judge>> = {
  strike,
  hook,
  landing,
  dodge,
  chain,
  comeback,
  pair,
  rescue,
};

import { writeFileSync } from "node:fs";
import type { Tally } from "#/ai/index.ts";
import { BURSTS, CARDS, MACHINES, derived, machineIndex, type BurstId } from "#/tuning/index.ts";
import { playAll, type Edit } from "./bouts.ts";
import { fit, logistic } from "./fit.ts";

type Pair = readonly [number, number];

interface Meeting {
  x: Pair;
  y: Pair;
  seed: number;
  stage: number;
  bursts: BurstId[];
}

type Row = Meeting & { t: Tally };

interface Balancing {
  share: number;
  level: number;
  edits: readonly Edit[];
  out?: string;
}

const COSTS = [...new Set(MACHINES.map((m) => m.cost))];
const SORTS = COSTS.flatMap((a, i) => COSTS.slice(i).map((b) => `${a}+${b}`));
const sortOf = (p: Pair): number =>
  SORTS.indexOf(
    p
      .map((i) => MACHINES[i]!.cost)
      .sort((a, b) => b - a)
      .join("+"),
  );
const nameOf = (i: number): string => MACHINES[i]!.name;
const pct = (a: number, b: number): number => +((100 * a) / Math.max(1, b)).toFixed(1);
const total = <T>(list: readonly T[], of: (one: T) => number): number =>
  list.reduce((n, one) => n + of(one), 0);

function schedule(share: number): Meeting[] {
  const pairs = MACHINES.flatMap((_, a) =>
    MACHINES.map((__, b): Pair => [a, b]).filter(([p, q]) => p <= q),
  );
  const list: Meeting[] = [];
  let seed = 100;
  for (let round = 0; round < Math.ceil(share); round++)
    for (const x of pairs)
      for (const y of pairs) {
        seed += 7919;
        if ((seed * 48271) % 2147483647 > Math.min(1, share) * 2147483647) continue;
        const bursts = [0, 1, 2, 3].map((i) => (Math.imul(seed + i, 2654435761) >>> 30) as BurstId);
        list.push({ x, y, seed, stage: list.length % 3, bursts });
      }
  return list;
}

async function meet(list: readonly Meeting[], level: number, edits: readonly Edit[]) {
  const tallies = await playAll(
    list.map(({ x, y, seed, stage, bursts }) => ({
      setup: {
        stage,
        seed,
        slots: [...x, ...y].map((machine, i) => ({ machine, burst: bursts[i]! })),
      },
      levels: level,
    })),
    edits,
  );
  return list.map((m, i): Row => ({ ...m, t: tallies[i]! }));
}

function sumUp(rows: readonly Row[]) {
  const deeds: Record<string, number> = {};
  const opens: Record<string, number> = {};
  const actions: Tally["byAction"] = {};
  const add = (o: Record<string, number>, k: string, n: number): void => {
    o[k] = (o[k] ?? 0) + n;
  };
  for (const { t } of rows) {
    for (const [k, v] of Object.entries(t.deeds)) add(deeds, k, v);
    for (const [k, v] of Object.entries(t.opens)) add(opens, k.includes(".") ? "act" : k, v);
    for (const [k, v] of Object.entries(t.byAction)) {
      const a = (actions[k] ??= { uses: 0, hits: 0, damage: 0 });
      a.uses += v.uses;
      a.hits += v.hits;
      a.damage += v.damage;
    }
  }
  return { deeds, opens, actions };
}

function rate(fair: readonly Row[]) {
  const weights = fit(
    fair.map((r) => {
      const features = Array<number>(MACHINES.length + SORTS.length).fill(0);
      for (const i of r.x) features[i]!++;
      for (const i of r.y) features[i]!--;
      features[MACHINES.length + sortOf(r.x)]!++;
      features[MACHINES.length + sortOf(r.y)]!--;
      return { features, won: r.t.winner === 0 };
    }),
  );
  const ofSort = (sort: number): number => weights[MACHINES.length + sort]!;
  const power = (p: Pair): number => total(p, (i) => weights[i]!) + ofSort(sortOf(p));
  return {
    ofMachine: (i: number): number => weights[i]!,
    ofSort,
    chance: (p: Pair, q: Pair): number => logistic(power(p) - power(q)),
  };
}

function standings(rows: readonly Row[], fair: readonly Row[], rating: ReturnType<typeof rate>) {
  const machines = MACHINES.map(() => ({ played: 0, won: 0, dealt: 0, seen: 0 }));
  const bursts = BURSTS.map((b) => ({ name: b.name, played: 0, won: 0 }));
  const teams: Record<string, { sort: string; played: number; won: number }> = {};
  const duels = MACHINES.map(() => MACHINES.map(() => ({ n: 0, won: 0, due: 0 })));
  for (const { x, y, t } of rows)
    [...x, ...y].forEach((i, slot) => {
      machines[i]!.dealt += t.dealt[slot]!;
      machines[i]!.seen++;
    });
  for (const { x, y, bursts: chosen, t } of fair) {
    chosen.forEach((b, i) => {
      bursts[b]!.played++;
      if (t.winner === i >> 1) bursts[b]!.won++;
    });
    const due = rating.chance(x, y);
    for (const [p, q, won, d] of [
      [x, y, t.winner === 0, due],
      [y, x, t.winner === 1, 1 - due],
    ] as const) {
      const team = (teams[p.map(nameOf).join("+")] ??= {
        sort: SORTS[sortOf(p)]!,
        played: 0,
        won: 0,
      });
      team.played++;
      if (won) team.won++;
      for (const i of p) {
        machines[i]!.played++;
        if (won) machines[i]!.won++;
        for (const j of q) {
          const c = duels[i]![j]!;
          c.n++;
          c.due += d;
          if (won) c.won++;
        }
      }
    }
  }
  return { machines, bursts, teams, duels };
}

function reportOf(rows: readonly Row[], level: number) {
  const matches = rows.length;
  const each = (n: number, digits = 1): number => +(n / matches).toFixed(digits);
  const sorted = (o: Record<string, number>): [string, number][] =>
    Object.entries(o).sort((a, b) => b[1] - a[1]);
  const minutes = total(rows, (r) => r.t.frames) / 3600;
  const { deeds, opens, actions } = sumUp(rows);
  const fair = rows.filter((r) => r.t.winner !== 2 && r.x.join() !== r.y.join());
  const rating = rate(fair);
  const { machines, bursts, teams, duels } = standings(rows, fair, rating);
  const byRate = Object.entries(teams)
    .map(([team, e]) => ({ team, sort: e.sort, win: pct(e.won, e.played), played: e.played }))
    .sort((a, b) => b.win - a.win);
  const starts = total(Object.values(opens), (n) => n);
  const damage = total(Object.values(actions), (a) => a.damage);
  const edge = (i: number, j: number): number => {
    const { n, won, due } = duels[i]![j]!;
    return +((100 * (won - due)) / Math.max(1, n)).toFixed(1);
  };
  return {
    matches,
    level,
    seconds: +((minutes * 60) / matches).toFixed(1),
    draws: rows.filter((r) => r.t.winner === 2).length,
    first: pct(
      rows.filter((r) => r.t.winner === 0).length,
      rows.filter((r) => r.t.winner !== 2).length,
    ),
    landings: each(deeds["land"] ?? 0),
    caught: each(
      total(rows, (r) => r.t.caught),
      2,
    ),
    starts: each(starts),
    opens: Object.fromEntries(sorted(opens).map(([k, v]) => [k, pct(v, starts)])),
    deeds: Object.fromEntries(sorted(deeds).map(([k, v]) => [k, each(v, 2)])),
    bursts: Object.fromEntries(bursts.map((b) => [b.name, pct(b.won, b.played)])),
    spread: {
      teams: byRate.length,
      best: byRate[0],
      worst: byRate.at(-1),
      inside: byRate.filter((q) => q.win >= 40 && q.win <= 60).length,
    },
    sorts: Object.fromEntries(
      SORTS.map((k, i) => {
        const list = Object.values(teams).filter((e) => e.sort === k);
        const win = pct(
          total(list, (e) => e.won),
          total(list, (e) => e.played),
        );
        return [k, { win, weight: +rating.ofSort(i).toFixed(2) }];
      }),
    ),
    mechs: machines.map((m, i) => {
      const cards = [...CARDS.values()].filter((c) => c.machine === i);
      const own = Object.entries(actions)
        .filter(([id]) => CARDS.get(id)?.machine === i)
        .sort((a, b) => b[1].damage - a[1].damage);
      const uses = (id: string): number => (actions[id]?.uses ?? 0) / m.seen;
      const sum = total(own, ([, a]) => a.damage);
      return {
        name: nameOf(i),
        win: pct(m.won, m.played),
        weight: +rating.ofMachine(i).toFixed(2),
        dealt: Math.round(m.dealt / m.seen),
        perMinute: +(total(own, ([, a]) => a.uses) / m.seen / (minutes / matches)).toFixed(1),
        top: own
          .slice(0, 4)
          .map(([id, a]) => `${CARDS.get(id)!.def.label}${pct(a.damage, sum)}`)
          .join(" "),
        forks: cards
          .filter(derived)
          .map((c) => `${c.def.label}${uses(c.id).toFixed(2)}`)
          .join(" "),
        idle: cards
          .filter(
            (c) => (c.weapon !== "melee" || derived(c)) && uses(c.id) < (derived(c) ? 0.05 : 0.25),
          )
          .map((c) => c.def.label)
          .join(" "),
      };
    }),
    intents: MACHINES.flatMap((m, i) =>
      [
        ...m.character.beats.map((id) => [id, 1] as const),
        ...m.character.fears.map((id) => [id, -1] as const),
      ].map(([id, sign]) => {
        const e = edge(i, machineIndex(id));
        return {
          who: m.name,
          versus: nameOf(machineIndex(id)),
          want: sign > 0 ? "有利" : "不利",
          edge: e,
          holds: e * sign > 0,
        };
      }),
    ),
    edges: MACHINES.map((_, i) => MACHINES.map((_, j) => edge(i, j))),
    teams: byRate,
    actions: Object.entries(actions)
      .map(([id, a]) => ({
        id,
        uses: each(a.uses, 2),
        hits: each(a.hits, 2),
        share: pct(a.damage, damage),
      }))
      .sort((a, b) => b.share - a.share),
  };
}

export async function balance({ share, level, edits, out }: Balancing): Promise<void> {
  const report = reportOf(await meet(schedule(share), level, edits), level);
  if (out) writeFileSync(out, JSON.stringify(report, null, 1));
  const { mechs, teams, intents, edges: _, actions, sorts, ...whole } = report;
  console.log(JSON.stringify(whole));
  console.table(mechs);
  console.table(sorts);
  console.table(teams.filter((q) => q.win < 40 || q.win > 60));
  console.table(actions.slice(0, 8));
  console.table(intents);
}

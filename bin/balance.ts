import { writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import type { Tally } from "#/ai/index.ts";
import { flagsOf } from "#/flags.ts";
import type { MatchSetup } from "#/sim/index.ts";
import {
  BURSTS,
  CARDS,
  MACHINES,
  SYSTEM,
  derived,
  machineIndex,
  type BurstId,
} from "#/tuning/index.ts";

type Pair = readonly [number, number];
type Tree = { [key: string]: Tree };

interface Edit {
  path: string[];
  value: unknown;
}

interface Bout {
  x: Pair;
  y: Pair;
  setup: MatchSetup;
}

interface Row {
  x: Pair;
  y: Pair;
  bursts: BurstId[];
  t: Tally;
}

const flags = flagsOf(process.argv.slice(2));
const share = Number(flags.get("share") ?? 1);
const level = Number(flags.get("level") ?? 4);
const edits = [...flags]
  .filter(([k]) => k.startsWith("set:"))
  .map(([k, v]): Edit => ({ path: k.slice(4).split("."), value: JSON.parse(v) }));

function edit({ path, value }: Edit): void {
  const own = MACHINES.find((m) => m.id === path[0]);
  const keys = own ? path.slice(1) : path;
  const last = keys.at(-1) ?? "";
  const at = keys
    .slice(0, -1)
    .reduce<Tree | undefined>((o, k) => o?.[k], (own ?? SYSTEM) as unknown as Tree);
  if (!at || !(last in at)) throw new Error(`${path.join(".")} がない`);
  at[last] = value as Tree;
}

function schedule(): Bout[] {
  const pairs = MACHINES.flatMap((_, a) =>
    MACHINES.map((__, b): Pair => [a, b]).filter(([p, q]) => p <= q),
  );
  const jobs: Bout[] = [];
  let seed = 100;
  for (let round = 0; round < Math.ceil(share); round++)
    for (const x of pairs)
      for (const y of pairs) {
        seed += 7919;
        if ((seed * 48271) % 2147483647 > Math.min(1, share) * 2147483647) continue;
        const slots = [...x, ...y].map((machine, i) => ({
          machine,
          burst: (Math.imul(seed + i, 2654435761) >>> 30) as BurstId,
        }));
        jobs.push({ x, y, setup: { stage: jobs.length % 3, seed, slots } });
      }
  return jobs;
}

const logistic = (v: number): number => 1 / (1 + Math.exp(-v));
function solve(a: number[][], b: number[]): number[] {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(a[r]![i]!) > Math.abs(a[p]![i]!)) p = r;
    [a[i], a[p]] = [a[p]!, a[i]!];
    [b[i], b[p]] = [b[p]!, b[i]!];
    for (let r = i + 1; r < n; r++) {
      const k = a[r]![i]! / a[i]![i]!;
      for (let c = i; c < n; c++) a[r]![c]! -= k * a[i]![c]!;
      b[r]! -= k * b[i]!;
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let c = i + 1; c < n; c++) b[i]! -= a[i]![c]! * b[c]!;
    b[i]! /= a[i]![i]!;
  }
  return b;
}
function fit(rows: readonly Row[], features: (r: Row) => number[]): number[] {
  const n = features(rows[0]!).length;
  let w = Array<number>(n).fill(0);
  for (let turn = 0; turn < 12; turn++) {
    const h = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 0.5 : 0)),
    );
    const g = w.map((v) => -0.5 * v);
    for (const r of rows) {
      const f = features(r);
      const p = logistic(f.reduce((s, v, i) => s + v * w[i]!, 0));
      const e = (r.t.winner === 0 ? 1 : 0) - p;
      for (let i = 0; i < n; i++)
        if (f[i]) {
          g[i]! += f[i]! * e;
          for (let j = 0; j < n; j++) if (f[j]) h[i]![j]! += f[i]! * f[j]! * p * (1 - p);
        }
    }
    const d = solve(h, g);
    w = w.map((v, i) => v + d[i]!);
  }
  return w;
}

async function run(jobs: readonly Bout[]): Promise<Row[]> {
  const n = Math.max(1, cpus().length);
  return (
    await Promise.all(
      Array.from(
        { length: n },
        (_, i) =>
          new Promise<Row[]>((ok, no) => {
            const w = new Worker(new URL(import.meta.url), {
              workerData: jobs.filter((_, k) => k % n === i),
              argv: process.argv.slice(2),
            });
            w.once("message", ok);
            w.once("error", no);
          }),
      ),
    )
  ).flat();
}

if (!isMainThread) {
  edits.forEach(edit);
  const { playMatch } = await import("#/ai/index.ts");
  parentPort!.postMessage(
    (workerData as Bout[]).map((j): Row => ({
      x: j.x,
      y: j.y,
      bursts: j.setup.slots.map((s) => s!.burst),
      t: playMatch(j.setup, level),
    })),
  );
} else {
  const rows = await run(schedule());
  const M = rows.length;
  const each = (n: number, digits = 1): number => +(n / M).toFixed(digits);
  const pct = (a: number, b: number): number => +((100 * a) / Math.max(1, b)).toFixed(1);
  const name = (i: number): string => MACHINES[i]!.name;
  const add = (o: Record<string, number>, k: string, n: number): void => {
    o[k] = (o[k] ?? 0) + n;
  };
  const minutes = rows.reduce((n, r) => n + r.t.frames, 0) / 3600;

  const deeds: Record<string, number> = {};
  const opens: Record<string, number> = {};
  const act: Tally["byAction"] = {};
  for (const { t } of rows) {
    for (const [k, v] of Object.entries(t.deeds)) add(deeds, k, v);
    for (const [k, v] of Object.entries(t.opens)) add(opens, k.includes(".") ? "act" : k, v);
    for (const [k, v] of Object.entries(t.byAction)) {
      const a = (act[k] ??= { uses: 0, hits: 0, damage: 0 });
      a.uses += v.uses;
      a.hits += v.hits;
      a.damage += v.damage;
    }
  }

  const costs = [...new Set(MACHINES.map((m) => m.cost))];
  const sorts = costs.flatMap((a, i) => costs.slice(i).map((b) => `${a}+${b}`));
  const sortOf = (p: Pair): number =>
    sorts.indexOf(
      p
        .map((i) => MACHINES[i]!.cost)
        .sort((a, b) => b - a)
        .join("+"),
    );
  const fair = rows.filter((r) => r.t.winner !== 2 && r.x.join() !== r.y.join());
  const weights = fit(fair, (r) => {
    const f = Array<number>(MACHINES.length + sorts.length).fill(0);
    for (const i of r.x) f[i]!++;
    for (const i of r.y) f[i]!--;
    f[MACHINES.length + sortOf(r.x)]!++;
    f[MACHINES.length + sortOf(r.y)]!--;
    return f;
  });
  const power = (p: Pair): number =>
    p.reduce((s, i) => s + weights[i]!, 0) + weights[MACHINES.length + sortOf(p)]!;

  const mechs = MACHINES.map((m) => ({ name: m.name, played: 0, won: 0, dealt: 0, seen: 0 }));
  const bursts = BURSTS.map((b) => ({ name: b.name, played: 0, won: 0 }));
  for (const r of fair)
    r.bursts.forEach((b, i) => {
      bursts[b]!.played++;
      if (r.t.winner === i >> 1) bursts[b]!.won++;
    });
  const teams: Record<string, { sort: string; played: number; won: number }> = {};
  const duel = MACHINES.map(() => MACHINES.map(() => ({ n: 0, won: 0, due: 0 })));
  for (const r of rows) {
    [r.x, r.y].forEach((p, s) =>
      p.forEach((i, k) => {
        mechs[i]!.dealt += r.t.dealt[s * 2 + k]!;
        mechs[i]!.seen++;
      }),
    );
  }
  for (const r of fair) {
    const due = logistic(power(r.x) - power(r.y));
    (
      [
        [r.x, r.y, r.t.winner === 0, due],
        [r.y, r.x, r.t.winner === 1, 1 - due],
      ] as const
    ).forEach(([p, q, won, d]) => {
      const e = (teams[p.map(name).join("+")] ??= { sort: sorts[sortOf(p)]!, played: 0, won: 0 });
      e.played++;
      if (won) e.won++;
      for (const i of p) {
        mechs[i]!.played++;
        if (won) mechs[i]!.won++;
        for (const j of q) {
          const c = duel[i]![j]!;
          c.n++;
          c.due += d;
          if (won) c.won++;
        }
      }
    });
  }
  const rate = Object.entries(teams)
    .map(([k, e]) => ({ team: k, sort: e.sort, win: pct(e.won, e.played), played: e.played }))
    .sort((a, b) => b.win - a.win);
  const starts = Object.values(opens).reduce((a, b) => a + b, 0);
  const damage = Object.values(act).reduce((s, a) => s + a.damage, 0);
  const edge = (i: number, j: number): number => {
    const { n, won, due } = duel[i]![j]!;
    return +((100 * (won - due)) / Math.max(1, n)).toFixed(1);
  };
  const kin = (id: string): number => CARDS.get(id)?.machine ?? -1;
  const report = {
    matches: M,
    level,
    seconds: +((minutes * 60) / M).toFixed(1),
    draws: rows.filter((r) => r.t.winner === 2).length,
    first: pct(
      rows.filter((r) => r.t.winner === 0).length,
      rows.filter((r) => r.t.winner !== 2).length,
    ),
    landings: each(deeds.land ?? 0),
    caught: each(
      rows.reduce((n, r) => n + r.t.caught, 0),
      2,
    ),
    starts: each(starts),
    opens: Object.fromEntries(
      Object.entries(opens)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => [k, pct(v, starts)]),
    ),
    deeds: Object.fromEntries(
      Object.entries(deeds)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => [k, each(v, 2)]),
    ),
    bursts: Object.fromEntries(bursts.map((b) => [b.name, pct(b.won, b.played)])),
    spread: {
      teams: rate.length,
      best: rate[0],
      worst: rate.at(-1),
      inside: rate.filter((q) => q.win >= 40 && q.win <= 60).length,
    },
    sorts: Object.fromEntries(
      sorts.map((k, i) => {
        const list = Object.values(teams).filter((e) => e.sort === k);
        return [
          k,
          {
            win: pct(
              list.reduce((n, e) => n + e.won, 0),
              list.reduce((n, e) => n + e.played, 0),
            ),
            weight: +weights[MACHINES.length + i]!.toFixed(2),
          },
        ];
      }),
    ),
    mechs: mechs.map((m, i) => {
      const own = Object.entries(act)
        .filter(([id]) => kin(id) === i)
        .sort((a, b) => b[1].damage - a[1].damage);
      const sum = own.reduce((s, [, a]) => s + a.damage, 0);
      return {
        name: m.name,
        win: pct(m.won, m.played),
        weight: +weights[i]!.toFixed(2),
        dealt: Math.round(m.dealt / m.seen),
        perMinute: +(own.reduce((s, [, a]) => s + a.uses, 0) / m.seen / (minutes / M)).toFixed(1),
        top: own
          .slice(0, 4)
          .map(([id, a]) => `${CARDS.get(id)!.def.label}${pct(a.damage, sum)}`)
          .join(" "),
        forks: [...CARDS.values()]
          .filter((c) => c.machine === i && derived(c))
          .map((c) => `${c.def.label}${((act[c.id]?.uses ?? 0) / m.seen).toFixed(2)}`)
          .join(" "),
        idle: [...CARDS.values()]
          .filter(
            (c) =>
              c.machine === i &&
              (c.weapon !== "melee" || derived(c)) &&
              (act[c.id]?.uses ?? 0) / m.seen < (derived(c) ? 0.05 : 0.25),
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
          versus: name(machineIndex(id)),
          want: sign > 0 ? "有利" : "不利",
          edge: e,
          holds: e * sign > 0,
        };
      }),
    ),
    edges: MACHINES.map((_, i) => MACHINES.map((_, j) => edge(i, j))),
    teams: rate,
    actions: Object.entries(act)
      .map(([id, a]) => ({
        id,
        uses: each(a.uses, 2),
        hits: each(a.hits, 2),
        share: pct(a.damage, damage),
      }))
      .sort((a, b) => b.share - a.share),
  };
  const out = flags.get("out");
  if (out) writeFileSync(out, JSON.stringify(report, null, 1));
  const {
    mechs: byMech,
    teams: byTeam,
    intents,
    edges: _,
    actions,
    sorts: bySort,
    ...whole
  } = report;
  console.log(JSON.stringify(whole));
  console.table(byMech);
  console.table(bySort);
  console.table(byTeam.filter((q) => q.win < 40 || q.win > 60));
  console.table(actions.slice(0, 8));
  console.table(intents);
}

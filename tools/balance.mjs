import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { cpus } from "node:os";
import { readFileSync, writeFileSync } from "node:fs";
import { BURSTS, CARDS, CPU, MACHINES, SYSTEM, derived, machineIndex } from "../src/tuning.ts";

const flags = new Map();
for (let i = 2; i < process.argv.length; i++) {
  const [key, value] = process.argv[i].split(/=(.*)/s);
  flags.set(key.replace(/^--/, ""), value ?? "1");
}
const share = Number(flags.get("share") ?? 1);
const level = Number(flags.get("level") ?? 4);
const edits = [...flags].filter(([k]) => k.startsWith("set:")).map(([k, v]) => [k.slice(4).split("."), JSON.parse(v)]);

function edit([path, value]) {
  const own = MACHINES.find((m) => m.id === path[0]);
  const keys = own ? path.slice(1) : path;
  const at = keys.slice(0, -1).reduce((o, k) => o?.[k], own ?? SYSTEM);
  if (!at || !(keys.at(-1) in at)) throw new Error(`${path.join(".")} がない`);
  at[keys.at(-1)] = value;
}

function schedule() {
  const pairs = MACHINES.flatMap((_, a) => MACHINES.map((_, b) => [a, b]).filter(([p, q]) => p <= q));
  const jobs = [];
  let seed = 100;
  for (let round = 0; round < Math.ceil(share); round++) for (const x of pairs) for (const y of pairs) {
    seed += 7919;
    if ((seed * 48271) % 2147483647 > Math.min(1, share) * 2147483647) continue;
    const slots = [...x, ...y].map((machine, i) => ({ machine, burst: Math.imul(seed + i, 2654435761) >>> 30 }));
    jobs.push({ x, y, setup: { stage: jobs.length % 3, seed, slots } });
  }
  return jobs;
}

const logistic = (v) => 1 / (1 + Math.exp(-v));
function solve(a, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
    [a[i], a[p]] = [a[p], a[i]];
    [b[i], b[p]] = [b[p], b[i]];
    for (let r = i + 1; r < n; r++) {
      const k = a[r][i] / a[i][i];
      for (let c = i; c < n; c++) a[r][c] -= k * a[i][c];
      b[r] -= k * b[i];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let c = i + 1; c < n; c++) b[i] -= a[i][c] * b[c];
    b[i] /= a[i][i];
  }
  return b;
}
function fit(rows, features) {
  const n = features(rows[0]).length;
  let w = Array(n).fill(0);
  for (let turn = 0; turn < 12; turn++) {
    const h = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0.5 : 0)));
    const g = w.map((v) => -0.5 * v);
    for (const r of rows) {
      const f = features(r);
      const p = logistic(f.reduce((s, v, i) => s + v * w[i], 0));
      const e = (r.t.winner === 0 ? 1 : 0) - p;
      for (let i = 0; i < n; i++) if (f[i]) {
        g[i] += f[i] * e;
        for (let j = 0; j < n; j++) if (f[j]) h[i][j] += f[i] * f[j] * p * (1 - p);
      }
    }
    const d = solve(h, g);
    w = w.map((v, i) => v + d[i]);
  }
  return w;
}

async function run(jobs) {
  const n = Math.max(1, cpus().length);
  return (await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, k) => k % n === i), argv: process.argv.slice(2) });
    w.once("message", ok);
    w.once("error", no);
  })))).flat();
}

if (!isMainThread) {
  edits.forEach(edit);
  const { playMatch } = await import("../src/ai/league.ts");
  parentPort.postMessage(workerData.map((j) => ({ x: j.x, y: j.y, bursts: j.setup.slots.map((s) => s.burst), t: playMatch(j.setup, level) })));
} else {
  const rows = await run(schedule());
  const M = rows.length;
  const each = (n, digits = 1) => +(n / M).toFixed(digits);
  const pct = (a, b) => +((100 * a) / Math.max(1, b)).toFixed(1);
  const name = (i) => MACHINES[i].name;
  const add = (o, k, n = 1) => (o[k] = (o[k] ?? 0) + n);
  const minutes = rows.reduce((n, r) => n + r.t.frames, 0) / 3600;

  const deeds = {};
  const opens = {};
  const act = {};
  for (const { t } of rows) {
    for (const [k, v] of Object.entries(t.deeds)) add(deeds, k, v);
    for (const [k, v] of Object.entries(t.opens)) add(opens, k.includes(".") ? "act" : k, v);
    for (const [k, v] of Object.entries(t.byAction)) {
      const a = (act[k] ??= { uses: 0, hits: 0, damage: 0 });
      for (const q in v) a[q] += v[q];
    }
  }

  const costs = [...new Set(MACHINES.map((m) => m.cost))];
  const sorts = costs.flatMap((a, i) => costs.slice(i).map((b) => `${a}+${b}`));
  const sortOf = (p) => sorts.indexOf(p.map((i) => MACHINES[i].cost).sort((a, b) => b - a).join("+"));
  const fair = rows.filter((r) => r.t.winner !== 2 && r.x.join() !== r.y.join());
  const weights = fit(fair, (r) => {
    const f = Array(MACHINES.length + sorts.length).fill(0);
    for (const i of r.x) f[i]++;
    for (const i of r.y) f[i]--;
    f[MACHINES.length + sortOf(r.x)]++;
    f[MACHINES.length + sortOf(r.y)]--;
    return f;
  });
  const power = (p) => p.reduce((s, i) => s + weights[i], 0) + weights[MACHINES.length + sortOf(p)];

  const mechs = MACHINES.map((m) => ({ name: m.name, played: 0, won: 0, dealt: 0, seen: 0 }));
  const bursts = BURSTS.map((b) => ({ name: b.name, played: 0, won: 0 }));
  for (const r of fair) r.bursts.forEach((b, i) => {
    bursts[b].played++;
    if (r.t.winner === i >> 1) bursts[b].won++;
  });
  const teams = {};
  const duel = MACHINES.map(() => MACHINES.map(() => ({ n: 0, won: 0, due: 0 })));
  for (const r of rows) {
    [r.x, r.y].forEach((p, s) => p.forEach((i, k) => {
      mechs[i].dealt += r.t.dealt[s * 2 + k];
      mechs[i].seen++;
    }));
  }
  for (const r of fair) {
    const due = logistic(power(r.x) - power(r.y));
    [[r.x, r.y, r.t.winner === 0, due], [r.y, r.x, r.t.winner === 1, 1 - due]].forEach(([p, q, won, d]) => {
      const e = (teams[p.map(name).join("+")] ??= { sort: sorts[sortOf(p)], played: 0, won: 0 });
      e.played++;
      if (won) e.won++;
      for (const i of p) {
        mechs[i].played++;
        if (won) mechs[i].won++;
        for (const j of q) {
          const c = duel[i][j];
          c.n++;
          c.due += d;
          if (won) c.won++;
        }
      }
    });
  }
  const rate = Object.entries(teams).map(([k, e]) => ({ team: k, sort: e.sort, win: pct(e.won, e.played), played: e.played })).sort((a, b) => b.win - a.win);
  const starts = Object.values(opens).reduce((a, b) => a + b, 0);
  const damage = Object.values(act).reduce((s, a) => s + a.damage, 0);
  const edge = (i, j) => +((100 * (duel[i][j].won - duel[i][j].due)) / Math.max(1, duel[i][j].n)).toFixed(1);
  const kin = (id) => CARDS.get(id)?.machine ?? -1;
  const report = {
    matches: M, level, seconds: +((minutes * 60) / M).toFixed(1), draws: rows.filter((r) => r.t.winner === 2).length, first: pct(rows.filter((r) => r.t.winner === 0).length, rows.filter((r) => r.t.winner !== 2).length),
    landings: each(deeds.land ?? 0), caught: each(rows.reduce((n, r) => n + r.t.caught, 0), 2), starts: each(starts),
    opens: Object.fromEntries(Object.entries(opens).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, pct(v, starts)])),
    deeds: Object.fromEntries(Object.entries(deeds).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, each(v, 2)])),
    bursts: Object.fromEntries(bursts.map((b) => [b.name, pct(b.won, b.played)])),
    spread: { teams: rate.length, best: rate[0], worst: rate.at(-1), inside: rate.filter((q) => q.win >= 40 && q.win <= 60).length },
    sorts: Object.fromEntries(sorts.map((k, i) => {
      const list = Object.values(teams).filter((e) => e.sort === k);
      return [k, { win: pct(list.reduce((n, e) => n + e.won, 0), list.reduce((n, e) => n + e.played, 0)), weight: +weights[MACHINES.length + i].toFixed(2) }];
    })),
    mechs: mechs.map((m, i) => {
      const own = Object.entries(act).filter(([id]) => kin(id) === i).sort((a, b) => b[1].damage - a[1].damage);
      const sum = own.reduce((s, [, a]) => s + a.damage, 0);
      return {
        name: m.name, win: pct(m.won, m.played), weight: +weights[i].toFixed(2), dealt: Math.round(m.dealt / m.seen), perMinute: +(own.reduce((s, [, a]) => s + a.uses, 0) / m.seen / (minutes / M)).toFixed(1),
        top: own.slice(0, 4).map(([id, a]) => `${CARDS.get(id).def.label}${pct(a.damage, sum)}`).join(" "),
        forks: [...CARDS.values()].filter((c) => c.machine === i && derived(c)).map((c) => `${c.def.label}${((act[c.id]?.uses ?? 0) / m.seen).toFixed(2)}`).join(" "),
        idle: [...CARDS.values()].filter((c) => c.machine === i && (c.weapon !== "melee" || derived(c)) && (act[c.id]?.uses ?? 0) / m.seen < (derived(c) ? 0.05 : 0.25)).map((c) => c.def.label).join(" "),
      };
    }),
    intents: MACHINES.flatMap((m, i) => [...m.character.beats.map((id) => [id, 1]), ...m.character.fears.map((id) => [id, -1])].map(([id, sign]) => {
      const e = edge(i, machineIndex(id));
      return { who: m.name, versus: name(machineIndex(id)), want: sign > 0 ? "有利" : "不利", edge: e, holds: e * sign > 0 };
    })),
    edges: MACHINES.map((_, i) => MACHINES.map((_, j) => edge(i, j))),
    teams: rate,
    actions: Object.entries(act).map(([id, a]) => ({ id, uses: each(a.uses, 2), hits: each(a.hits, 2), share: pct(a.damage, damage) })).sort((a, b) => b.share - a.share),
  };
  if (flags.has("out")) writeFileSync(flags.get("out"), JSON.stringify(report, null, 1));
  if (flags.has("write")) {
    const page = new URL("../docs/results.md", import.meta.url);
    const byCost = [...report.mechs.entries()].sort(([a], [b]) => MACHINES[b].cost - MACHINES[a].cost).map(([i, m]) => [m.name, `${MACHINES[i].cost}`, `${m.win.toFixed(1)}%`, `${m.dealt}`]);
    const opened = { land: "着地の隙", act: "武装の途中", melee: "格闘の途中", fall: "落下中", dash: "ダッシュ中", rise: "上昇中", ground: "地上", dashEnd: "ダッシュの終わり", slide: "滑り", step: "ステップ中", recoil: "弾かれた隙", guard: "盾のあいだ" };
    const starts = Object.entries(report.opens).slice(0, 4).map(([k, v]) => `${opened[k] ?? k} ${v}%`).join("、");
    const [top] = report.actions;
    const table = (rows) => rows.map((r) => `| ${r.join(" | ")} |`).join("\n");
    const forks = report.actions.filter((a) => derived(CARDS.get(a.id))).reduce((n, a) => n + a.uses, 0);
    const section = `## CPU 同士の総当たり

2対2の組み合わせを、3ステージに散らして${M}試合戦わせた。CPU の強さは${CPU.levels[level].name}。${MACHINES.some((m) => m.draft) ? `まだ選べない ${MACHINES.filter((m) => m.draft).map((m) => m.name).join("、")} も含む。` : ""}\`node tools/balance.mjs --write\` がこの節を書き出す。

${table([["機体", "コスト", "勝率", "1試合の与ダメージ"], ["---", "---", "---", "---"], ...byCost])}

${table([["", "値"], ["---", "---"], ["勝率が40〜60%に収まる組", `${rate.length}組のうち${report.spread.inside}組`],
    ["最も勝つ組", `${report.spread.best.team.replace("+", " と ")} ${report.spread.best.win}%`], ["最も負ける組", `${report.spread.worst.team.replace("+", " と ")} ${report.spread.worst.win}%`],
    ["ダメージに占める割合が最大の行動", `${MACHINES[kin(top.id)].name} の${CARDS.get(top.id).def.label} ${top.share}%`], ["攻めの始まり", starts],
    ["着地の隙に当てた回数", `1試合に${report.caught.toFixed(1)}回`], ["派生技を出した回数", `1試合に${forks.toFixed(1)}回`], ["1試合の長さ", `${report.seconds}秒`], ["引き分け", `${report.draws}試合`]])}

`;
    writeFileSync(page, readFileSync(page, "utf8").replace(/## CPU 同士の総当たり\n[^]*?(?=\n## )/, () => section.trimEnd() + "\n"));
  }
  const { mechs: byMech, teams: byTeam, intents, edges: _, actions, sorts: bySort, ...whole } = report;
  console.log(JSON.stringify(whole));
  console.table(byMech);
  console.table(bySort);
  console.table(byTeam.filter((q) => q.win < 40 || q.win > 60));
  console.table(actions.slice(0, 8));
  console.table(intents);
}

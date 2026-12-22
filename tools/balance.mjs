import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { cpus } from "node:os";
import { writeFileSync } from "node:fs";
import { playMatch } from "../src/ai/league.ts";

const [rounds = "2", level = "4", out = "", splice = "1"] = process.argv.slice(2);
if (!isMainThread) {
  const rows = [];
  for (const j of workerData.jobs) rows.push({ ...j, t: playMatch(j.setup, workerData.level) });
  parentPort.postMessage(rows);
} else {
  const pairs = [];
  for (let a = 0; a < 4; a++) for (let b = a; b < 4; b++) pairs.push([a, b]);
  const jobs = [];
  let seed = 100;
  for (const x of pairs) for (const y of pairs) for (let r = 0; r < +rounds; r++) {
    seed += 7919;
    const slots = [x[0], x[1], y[0], y[1]].map((machine, i) => ({ machine, burst: (seed + i) % 4 }));
    jobs.push({ x, y, setup: { stage: (jobs.length + r) % 3, seed, slots, noSplice: splice !== "1" } });
  }
  const n = Math.max(1, cpus().length);
  const parts = Array.from({ length: n }, (_, i) => jobs.filter((_, k) => k % n === i));
  const rows = (await Promise.all(parts.map((p) => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { jobs: p, level: +level }, argv: process.argv.slice(2) });
    w.once("message", ok);
    w.once("error", no);
  })))).flat();
  const pct = (a, b) => `${((100 * a) / Math.max(1, b)).toFixed(1)}%`;
  const mech = ["HALYARD", "CUTWATER", "BOLLARD", "KEDGE"].map((name) => ({ name, played: 0, won: 0, dealt: 0 }));
  const team = {};
  const act = {};
  const opens = {};
  let frames = 0, land = 0, hits = 0, spl = 0, draw = 0, left = 0;
  for (const { x, y, t } of rows) {
    frames += t.frames; land += t.landHits; hits += t.hits; spl += t.splices;
    for (const [k, v] of Object.entries(t.opens)) opens[k] = (opens[k] ?? 0) + v;
    if (t.winner === 2) draw++;
    if (t.winner === 0) left++;
    [x, y].forEach((p, s) => {
      const k = p.map((i) => mech[i].name).join("+");
      const e = (team[k] ??= { played: 0, won: 0 });
      const mirror = x[0] === y[0] && x[1] === y[1];
      p.forEach((i, m) => { mech[i].dealt += t.dealt[s * 2 + m]; if (!mirror) { mech[i].played++; if (t.winner === s) mech[i].won++; } else mech[i].dealtOnly = 1; mech[i].seen = (mech[i].seen ?? 0) + 1; });
      if (!mirror) { e.played++; if (t.winner === s) e.won++; }
    });
    for (const [k, v] of Object.entries(t.byAction)) { const e = (act[k] ??= { uses: 0, hits: 0, damage: 0 }); e.uses += v.uses; e.hits += v.hits; e.damage += v.damage; }
  }
  const total = Object.values(act).reduce((s, a) => s + a.damage, 0);
  const starts = Object.values(opens).reduce((x, y) => x + y, 0);
  const report = {
    opens: Object.fromEntries(Object.entries(opens).sort((p, q) => q[1] - p[1]).map(([k, v]) => [k, pct(v, starts)])), startsPerMatch: +(starts / rows.length).toFixed(1),
    matches: rows.length, level: +level, splice: splice === "1", seconds: +(frames / rows.length / 60).toFixed(1), landing: pct(land, hits), splicePerMatch: +(spl / rows.length).toFixed(1), draws: draw, firstSide: pct(left, rows.length - draw),
    mechs: mech.map((m) => ({ name: m.name, win: pct(m.won, m.played), dealtPerMatch: Math.round(m.dealt / m.seen) })),
    teams: Object.entries(team).map(([k, v]) => ({ team: k, win: pct(v.won, v.played), played: v.played })).sort((p, q) => parseFloat(q.win) - parseFloat(p.win)),
    actions: Object.entries(act).map(([id, a]) => ({ id, uses: +(a.uses / rows.length).toFixed(1), share: pct(a.damage, total), damage: Math.round(a.damage / rows.length) })).sort((p, q) => q.damage - p.damage),
  };
  if (out) writeFileSync(out, JSON.stringify(report, null, 1));
  console.log(JSON.stringify({ ...report, teams: undefined, actions: undefined }));
  console.table(report.teams);
  console.table(report.actions);
}

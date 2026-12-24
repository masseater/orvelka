import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { Room } from "../src/net/room.ts";
import { lostInputs, wifi } from "../tests/net/match.ts";
import { randomMishaps } from "../tests/net/mishaps.ts";
import { Network } from "../tests/net/network.ts";
import { HEIR_RETURNS, freezes, hostFailsAroundReturn, hostFailsWhileHeirReturns, leaves, losesLine, vanishes } from "../tests/net/scenes.ts";

const [mode = "random", ...rest] = process.argv.slice(2);
const SEASONS = [
  ["2〜5人、7秒までの障害", {}],
  ["2〜5人、70秒までの障害", { long: true }],
  ["5〜8人、7秒までの障害", { many: true }],
  ["5〜8人、70秒までの障害", { long: true, many: true }],
];
const HOST_TROUBLES = [
  ["落ちる", vanishes],
  ["抜ける", leaves],
  ...[700, 1100, 1190, 1250, 1300, 1500, 1700, 2000, 2500].flatMap((ms) => ["読む", "描く"].map((first) => [`画面が${ms}ミリ秒固まり、起きてすぐ${first}`, freezes(ms, first)])),
  ...[["声", "声だけが"], ["耳", "耳だけが"], ["両方", "回線が"]].flatMap(([way, what]) => [400, 700, 1000, 1190, 1300, 1500, 1700, 2000, 2300, 2600, 3000, 5000].map((ms) => [`${what}${ms}ミリ秒切れる`, losesLine(ms, way)])),
];
const range = (from, to, step) => Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step);
const SWEEPS = {
  returns: {
    gaps: range(-1600, 400, 100),
    cases: HOST_TROUBLES.flatMap(([what, trouble]) => [3, 4].flatMap((n) => [false, true].map((hostWasReplaced) => [
      `${n}人、${hostWasReplaced ? "代わった" : "はじめの"}まとめ役の${what}`,
      (seed, gap) => hostFailsAroundReturn({ seed, n, hostWasReplaced, gap, trouble }),
    ]))),
  },
  heirs: {
    gaps: range(0, 1600, 50),
    cases: [["落ちて", vanishes], ["回線が切れて", losesLine(6000)]].flatMap(([how, hostFails]) => Object.entries(HEIR_RETURNS).flatMap(([what, heirReturns]) => [4, 5, 6].flatMap((n) => [1, n - 1].map((nthInLine) => [
      `${n}人、まとめ役の${how}、${nthInLine}番目に代わる人の${what}`,
      (seed, gap) => hostFailsWhileHeirReturns({ seed: seed + gap, quality: wifi, n, hostFails, nthInLine, heir: heirReturns(gap) }),
    ])))),
  },
};
const TOLERATED_REWIND = 15;

function playRandomMishaps({ season, seed, until }) {
  const [name, weather] = SEASONS[season];
  const unaffected = { ownLineKnown: { all: 0, harmed: 0 }, ownLineUnknown: { all: 0, harmed: 0 } };
  let matches = 0;
  let faults = 0;
  for (let k = seed; Date.now() < until; k++) {
    const { fault, log, players, affected, network } = randomMishaps(k, weather);
    const report = (what) => parentPort.postMessage({ line: `${name} 種${k} ${players.length}人 ${what}\n  ${log.join(" / ")}` });
    matches++;
    if (fault) {
      faults++;
      report(fault);
    }
    for (const p of players) {
      if (affected.has(p) || !p.bouts.length) continue;
      const count = network.siteUnreachable ? unaffected.ownLineUnknown : unaffected.ownLineKnown;
      const lost = lostInputs(p);
      count.all++;
      if (p.rewound < 2 && !lost) continue;
      count.harmed++;
      report(`${p.id} の巻き戻り${p.rewound}コマ、消えた操作${lost}コマ${network.siteUnreachable ? "（自分の回線を確かめられない）" : ""}`);
    }
  }
  const { ownLineKnown: known, ownLineUnknown: unknown } = unaffected;
  parentPort.postMessage({ line: `${name}: ${matches}件、食い違い${faults}件。障害のない人${known.all}人のうち、巻き戻るか操作が消えた人${known.harmed}人（自分の回線を確かめられないときは${unknown.all}人のうち${unknown.harmed}人）`, done: true });
}

function playSweep({ sweep, seed, worker, workers }) {
  const { gaps, cases } = SWEEPS[sweep];
  for (const [name, play] of cases.filter((_, i) => i % workers === worker)) {
    const damages = gaps.map((gap) => ({ gap, ...play(seed, gap) }));
    const notable = damages.filter((d) => d.rewound > TOLERATED_REWIND || d.lostInputs || !d.united);
    const line = notable.length ? `${name}: ${notable.map((d) => `${d.gap}ミリ秒で巻き戻り${d.rewound}、消えた操作${d.lostInputs}${d.united ? "" : "、ばらばら"}`).join(" / ")}` : "";
    parentPort.postMessage({ line, damages, done: false });
  }
  parentPort.postMessage({ line: "", done: true });
}

function trace(seed, season) {
  let network;
  const { at } = Network.prototype;
  Network.prototype.at = function (...args) {
    if (this.base.delay) network = this;
    return at.apply(this, args);
  };
  const before = new Map();
  const { tick } = Room.prototype;
  Room.prototype.tick = function () {
    tick.call(this);
    if (!this.succession || !network) return;
    const { bout } = this;
    const decidedUntil = bout?.decidedUntil ?? 0;
    const last = before.get(this) ?? { view: "", bout: null, decidedUntil: 0 };
    const rewound = last.bout === bout ? last.decidedUntil - decidedUntil : 0;
    const view = `${this.no}番 まとめ役${this.host}${this.isHost ? "（自分）" : ""} 声が届く人[${this.heardOthers.map((m) => m.no)}] いない人[${this.others.filter((m) => this.isGone(m.no)).map((m) => m.no)}] 自分の回線${{ true: "よい", false: "切れている", null: "-" }[this.siteReached]}${bout?.over ? " 決着" : ""}`;
    if (view !== last.view || rewound > 0) console.log(`${Math.round(network.now)} ${this.transport.me} ${view} 確定${decidedUntil}${rewound > 0 ? `（${rewound}コマ巻き戻り）` : ""} いま${Math.round(bout?.frameAt(this.options.now()) ?? 0)}`);
    before.set(this, { view, bout, decidedUntil });
  };
  const { fault, log } = randomMishaps(seed, season);
  console.log(fault ?? "食い違いなし", log.join(" / "));
}

const runInWorkers = (jobs) => Promise.all(jobs.map((job) => new Promise((done, fail) => {
  const damages = [];
  const worker = new Worker(new URL(import.meta.url), { workerData: job });
  worker.on("error", fail);
  worker.on("message", (m) => {
    if (m.line) console.log(m.line);
    if (m.damages) damages.push(...m.damages);
    if (m.done) done(damages);
  });
})));

if (!isMainThread) (workerData.sweep ? playSweep : playRandomMishaps)(workerData);
else if (mode === "random") {
  const [seconds = 850, seed = 1] = rest.map(Number);
  await runInWorkers(SEASONS.map((_, season) => ({ season, seed: seed + season * 10000, until: Date.now() + seconds * 1000 })));
} else if (SWEEPS[mode]) {
  const [seed = 275] = rest.map(Number);
  const workers = availableParallelism();
  const damages = (await runInWorkers(range(0, workers - 1, 1).map((worker) => ({ sweep: mode, seed, worker, workers })))).flat();
  console.log(`${damages.length}件、まとまらない${damages.filter((d) => !d.united).length}件。続けていた人の巻き戻りは最大${Math.max(...damages.map((d) => d.rewound))}コマ、消えた操作は最大${Math.max(...damages.map((d) => d.lostInputs))}コマ`);
} else if (mode === "trace") trace(Number(rest[0]), { long: rest.includes("long"), many: rest.includes("many") });
else throw new Error(`${mode} は random、returns、heirs、trace のどれでもない`);

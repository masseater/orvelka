import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { MEANWHILE, breaks, falls, freezes, homecoming, quits, succession } from "../tests/net/homecoming.ts";
import { Sea } from "../tests/net/sea.ts";
import { storm } from "../tests/net/storm.ts";
import { dropped, seatOf, wifi } from "../tests/net/voyage.ts";
import { Room } from "../src/net/room.ts";

const [mode = "random", ...rest] = process.argv.slice(2);
const SEASONS = [
  ["2〜5人、7秒までの障害", {}],
  ["2〜5人、70秒までの障害", { long: true }],
  ["5〜8人、7秒までの障害", { many: true }],
  ["5〜8人、70秒までの障害", { long: true, many: true }],
];
const TROUBLES = [
  ["落ちる", falls],
  ["抜ける", quits],
  ...[700, 1100, 1190, 1250, 1300, 1500, 1700, 2000, 2500].flatMap((ms) => ["読む", "描く"].map((first) => [`画面が${ms}ミリ秒固まり、起きてすぐ${first}`, freezes(ms, first)])),
  ...[["声", "声だけが"], ["耳", "耳だけが"], ["両方", "回線が"]].flatMap(([way, what]) => [400, 700, 1000, 1190, 1300, 1500, 1700, 2000, 2300, 2600, 3000, 5000].map((ms) => [`${what}${ms}ミリ秒切れる`, breaks(ms, way)])),
];
const steps = (from, to, step) => Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step);
const SCENES = {
  returns: {
    gaps: steps(-1600, 400, 100),
    entries: TROUBLES.flatMap(([what, strike]) => [3, 4].flatMap((n) => [false, true].map((heir) => [`${n}人、${heir ? "代わった" : "はじめの"}まとめ役の${what}`, (seed, gap) => homecoming(seed, n, heir, gap, strike)]))),
  },
  heirs: {
    gaps: steps(0, 1600, 50),
    entries: [["落ちて", falls], ["回線が切れて", breaks(6000)]].flatMap(([how, strike]) => Object.entries(MEANWHILE).flatMap(([what, plight]) => [4, 5, 6].flatMap((n) => [1, n - 1].map((nth) => [`${n}人、まとめ役の${how}、${nth}番目に代わる人の${what}`, (seed, gap) => succession(seed + gap, wifi, n, strike, nth, plight(gap))])))),
  },
};

const cruise = ({ season, seed, until }) => {
  const [name, weather] = SEASONS[season];
  const sum = { runs: 0, faults: 0, sure: [0, 0], blind: [0, 0] };
  for (let k = seed; Date.now() < until; k++) {
    const { fault, log, crew, struck, sea } = storm(k, weather);
    sum.runs++;
    if (fault) {
      sum.faults++;
      parentPort.postMessage({ line: `${name} 種${k} ${crew.length}人 ${fault}\n  ${log.join(" / ")}` });
    }
    for (const c of crew) {
      if (struck.has(c) || !c.bouts.length) continue;
      const lost = seatOf(c) < 0 ? 0 : dropped(c, seatOf(c));
      const well = sea.mute ? sum.blind : sum.sure;
      well[0]++;
      if (c.fell < 2 && !lost) continue;
      well[1]++;
      parentPort.postMessage({ line: `${name} 種${k} ${crew.length}人 ${c.id} の巻き戻り${c.fell}コマ、消えた操作${lost}コマ${sea.mute ? "（自分の回線を確かめられない）" : ""}\n  ${log.join(" / ")}` });
    }
  }
  parentPort.postMessage({ line: `${name}: ${sum.runs}件、食い違い${sum.faults}件。障害のない人${sum.sure[0]}人のうち、巻き戻るか操作が消えた人${sum.sure[1]}人（自分の回線を確かめられないときは${sum.blind[0]}人のうち${sum.blind[1]}人）`, done: true });
};

const sweep = ({ scene, seed, lane, lanes }) => {
  const { gaps, entries } = SCENES[scene];
  for (const [name, play] of entries.filter((_, i) => i % lanes === lane)) {
    const ends = gaps.map((gap) => ({ gap, ...play(seed, gap) }));
    const odd = ends.filter((e) => e.fell > 15 || e.lost || !e.united);
    const line = odd.length ? `${name}: ${odd.map((e) => `${e.gap}ミリ秒で巻き戻り${e.fell}、消えた操作${e.lost}${e.united ? "" : "、ばらばら"}`).join(" / ")}` : "";
    parentPort.postMessage({ line, ends, done: false });
  }
  parentPort.postMessage({ line: "", done: true });
};

const trace = (seed, season) => {
  let sea;
  const { at } = Sea.prototype;
  Sea.prototype.at = function (...a) {
    if (this.base.delay) sea = this;
    return at.apply(this, a);
  };
  const was = new Map();
  const { tick } = Room.prototype;
  Room.prototype.tick = function () {
    tick.call(this);
    if (!this.line || !sea) return;
    const { bout } = this;
    const old = was.get(this) ?? { is: "", bout: null, final: 0 };
    const back = old.bout === bout ? old.final - (bout?.final ?? 0) : 0;
    const is = `${this.no}番 まとめ役${this.host}${this.hosting ? "（自分）" : ""} 声が届く人[${this.near.map((m) => m.no)}] いない人[${this.others.filter((m) => this.gone(m.no)).map((m) => m.no)}] 自分の回線${{ true: "よい", false: "切れている", null: "-" }[this.online]}${bout?.over ? " 決着" : ""}`;
    if (is !== old.is || back > 0) console.log(`${Math.round(sea.now)} ${this.wire.me} ${is} 確定${bout?.final ?? 0}${back > 0 ? `（${back}コマ巻き戻り）` : ""} いま${Math.round(bout?.phase(this.options.now()) ?? 0)}`);
    was.set(this, { is, bout, final: bout?.final ?? 0 });
  };
  const { fault, log } = storm(seed, season);
  console.log(fault ?? "食い違いなし", log.join(" / "));
};

const crowd = (jobs) => Promise.all(jobs.map((job) => new Promise((done, fail) => {
  const ends = [];
  const worker = new Worker(new URL(import.meta.url), { workerData: job });
  worker.on("error", fail);
  worker.on("message", (m) => {
    if (m.line) console.log(m.line);
    if (m.ends) ends.push(...m.ends);
    if (m.done) done(ends);
  });
})));

if (!isMainThread) (workerData.scene ? sweep : cruise)(workerData);
else if (mode === "random") {
  const [seconds = 850, seed = 1] = rest.map(Number);
  await crowd(SEASONS.map((_, season) => ({ season, seed: seed + season * 10000, until: Date.now() + seconds * 1000 })));
} else if (SCENES[mode]) {
  const [seed = 275] = rest.map(Number);
  const lanes = availableParallelism();
  const ends = (await crowd(Array.from({ length: lanes }, (_, lane) => ({ scene: mode, seed, lane, lanes })))).flat();
  console.log(`${ends.length}件、まとまらない${ends.filter((e) => !e.united).length}件。続けていた人の巻き戻りは最大${Math.max(...ends.map((e) => e.fell))}コマ、消えた操作は最大${Math.max(...ends.map((e) => e.lost))}コマ`);
} else if (mode === "trace") trace(Number(rest[0]), { long: rest.includes("long"), many: rest.includes("many") });
else throw new Error(`${mode} は random、returns、heirs、trace のどれでもない`);

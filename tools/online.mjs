import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { CPU_PLAYS } from "../src/net/timeline.ts";
import { NEUTRAL } from "../src/sim/input.ts";
import { launch } from "./browser.mjs";
import { must, open, runAll } from "./driver.mjs";
import { LocalRelays } from "./localrelays.mjs";
import { differs } from "./rerun.mjs";
import { serve, site } from "./serve.mjs";

const only = process.argv[2]?.split(",");
const badLine = process.argv[3]?.split(",");
const { MEETING, PLAYER, WITHOUT_RENDERING, START_AT = "0", ROUNDS = "4" } = process.env;
const MEETING_PLAYERS = ["ミナミ", "カワセミ"];
const HEADLESS_SHELL = "/opt/pw-browsers/chromium_headless_shell";
const SAVE_KEY = "orvelka.save.v1";
const WAIT_MS = MEETING ? 1200000 : 240000;
const RESULT_IGNORES_KEYS_FOR_FRAMES = 40;
const ROUND_MS = 75000;
const SECOND_ENTERS_AFTER_S = [0, 3, 10, 25];
const CONNECTS_WITHIN_MS = 40000;
const OPENING_FRAMES = 600;
const STURDY_MACHINE = { save: { last: { me: 10 } } };
const CLOCK_ERROR_MS = { ミナミ: -1200000, カワセミ: 1200000 };
const server = await serve(badLine && "0.0.0.0");
const browsers = new Map();
const line = badLine && spawn("python3", [`${import.meta.dirname}/badline.py`, "4", ...badLine], { stdio: ["pipe", "pipe", "inherit"] });
await (line && new Promise((done) => line.stdout.once("data", done)));

function browserOnPc(n) {
  const pc = line ? n : 0;
  if (!browsers.has(pc)) {
    const options = {};
    const flags = MEETING ? [] : ["--disable-features=WebRtcHideLocalIpsWithMdns"];
    if (line) {
      options.executablePath = `${mkdtempSync(`${tmpdir()}/pc`)}/run`;
      writeFileSync(options.executablePath, `#!/bin/sh\nexec ip netns exec pc${n} ${HEADLESS_SHELL} "$@"\n`);
      chmodSync(options.executablePath, 0o755);
      flags.push("--host-resolver-rules=MAP localhost 10.9.0.1");
    }
    browsers.set(pc, launch(flags, options));
  }
  return browsers.get(pc);
}

function cutPc(n, seconds, from = [0, 1, 2, 3, 4]) {
  for (const other of from) if (other !== n) line.stdin.write(`cut ${n} ${other} ${seconds * 1000}\n`);
}

const dropConnectionsOfPc = (n) => line.stdin.write(`drop ${n}\n`);

async function newRoom(opened, speed = 2) {
  const relays = new LocalRelays();
  if (!line) return { opened, relays, speed };
  line.stdin.write("restore\n");
  const { urls } = await relays.listen(8);
  return { opened, relays, speed: 1, route: ["**/src/net/relays.ts*", (r) => r.fulfill({ contentType: "text/javascript", body: `export const RELAYS = ${JSON.stringify(urls)};` })] };
}

const speedUpClock = (speed) => `(() => {
  const real = performance.now.bind(performance);
  const from = real();
  performance.now = () => from + (real() - from) * ${speed};
})()`;

const misSetClock = (ms) => `Date.now = ((real) => () => real() + ${ms})(Date.now)`;

const recordConnections = (stopsGatheringEarly) => {
  const Real = window.RTCPeerConnection;
  const brief = (candidate) => (([base, , , , , port, , type]) => `${type}:${port} ${base.slice(-4)}`)(candidate.split(" "));
  const sinceStart = () => Math.round(performance.now() - window.connectionsSince);
  window.connections = [];
  window.connectionsSince = 0;
  window.RTCPeerConnection = class extends Real {
    constructor(...args) {
      super(...args);
      this.log = { made: sinceStart(), answered: Number.NaN, states: [], ownCandidates: [], theirCandidates: [] };
      window.connections.push(this.log);
      this.addEventListener("iceconnectionstatechange", () => this.log.states.push(`${this.iceConnectionState} ${sinceStart()}`));
      this.addEventListener("icecandidate", ({ candidate: c }) => {
        if (!c?.candidate) return;
        this.log.ownCandidates.push(brief(c.candidate));
        if (stopsGatheringEarly) setTimeout(() => this.dispatchEvent(new RTCPeerConnectionIceEvent("icecandidate")), 100);
      });
    }

    setRemoteDescription(d) {
      this.log.answered = sinceStart();
      this.log.theirCandidates = d.sdp.split("\r\n").filter((l) => l.startsWith("a=candidate:")).map(brief);
      return super.setRemoteDescription(d);
    }
  };
};

const PLAY_WITHOUT_RENDERING = async ([code, name, founder, players]) => {
  const [{ Mesh }, { Party }, { ROOM_REV }, { Cpu }] = await Promise.all(["net/mesh", "app/party", "app/rev", "ai/cpu"].map((m) => import(`/src/${m}.ts`)));
  const now = () => performance.now();
  const party = new Party({ code, founder, name, openAfterMs: founder ? 0 : Number.POSITIVE_INFINITY, inputDelay: 0, rev: ROOM_REV, hands: [{ machine: 2, burst: 0 }], connect: Mesh.enter, moveToVersion: async () => false, now, wallClock: Date.now, random: Math.random });
  const app = { shell: { party }, match: null, sheet: null };
  window.orvelka = app;
  window.news = [];
  setInterval(() => {
    for (const { what, name: who } of party.tick()) window.news.push(`${who} ${what}`);
    const { boutToEnter, room, playback } = party;
    if (boutToEnter) {
      const cpus = boutToEnter.seats.map((_, slot) => new Cpu(slot, 3, 5));
      const { world } = party.enterBout(boutToEnter, (slot) => cpus[slot].think(world));
      room.reportLoaded(boutToEnter.id);
      app.match = { world, ended: null };
    } else if (playback?.frameAt(now()) >= 0) playback.advance(playback.due(now(), 1000 / 60).steps, () => undefined);
    else if (room?.table?.members.length === players && !party.isReady && !room.hasOpenRequests) party.request({ do: "ready", ready: true });
    if (!playback?.over || room.table.lastResult?.bout !== playback.plan.id) return;
    const { hash, winner, frame: frames } = playback.bout.timeline.end;
    app.match.ended = { hash, winner, frames, replay: { hash } };
    app.sheet = true;
  }, 1000 / 60);
};

const KEEP_DRIVING = (speed) => {
  const app = window.orvelka;
  const { devices, signals } = app.shell;
  const pilots = new Map();
  const readHand = devices.read.bind(devices);
  const MOVES_ONLY = 15 | ((4 | 8) << 4);
  window.pilot = false;
  devices.read = (own) => {
    const m = app.match;
    const seat = m?.cfg.humans.find((h) => h.devices.join() === own.join());
    if (!window.pilot || !seat || devices.away) return readHand(own);
    const key = `${m.cfg.setup.seed} ${seat.slot}`;
    if (!pilots.has(key)) pilots.set(key, app.pilot(seat.slot, 3, 5));
    const word = pilots.get(key).think(m.world);
    return window.pilot === "moves only" ? word & MOVES_ONLY : word;
  };
  const tell = signals.tell.bind(signals);
  window.news = [];
  signals.tell = (sign, text, now) => {
    window.news.push(text);
    tell(sign, text, now);
  };
  window.resume = () => (window.driving = setInterval(() => app.drive(1, false), 1000 / 60 / speed));
  window.freeze = () => clearInterval(window.driving);
  window.resume();
};

function addOnlineMethods(opened, name, t) {
  opened.push(t);
  t.name = name;
  t.until = (f, arg) => t.page.waitForFunction(f, arg, { timeout: WAIT_MS, polling: 50 });
  t.untilScreen = (screen) => t.until((s) => window.orvelka.shell.menu.page === s && window.orvelka.sheet, screen);
  t.untilStage = (stage) => t.until((s) => window.orvelka.shell.party?.stage === s, stage);
  t.untilMembers = (n) => t.until((k) => window.orvelka.shell.party.room.table.members.length === k, n);
  t.untilFrame = (n) => t.until((k) => (window.orvelka.match?.world.frame ?? 0) >= k || window.orvelka.match?.ended, n);
  t.untilFighting = () => t.until(() => window.orvelka.match && !window.orvelka.match.ended && window.orvelka.shell.party?.room.bout && !window.orvelka.sheet);
  t.untilWarned = (text) => t.until((s) => document.querySelector(".warn")?.textContent.includes(s), text);
  t.untilNews = (text, times = 1) => t.until(([s, n]) => window.news.filter((x) => x === s).length >= n, [text, times]);
  t.untilReturned = (who) => t.until((n) => {
    const times = (what) => window.news.filter((x) => x === `${n} ${what}`).length;
    return times("の接続が切れた") === times("が戻った");
  }, who);
  t.news = () => t.page.evaluate(() => window.news);
  t.connections = () => t.page.evaluate(() => window.connections);
  t.letPilotPlay = (how = "fully") => t.page.evaluate((v) => (window.pilot = v), how);
  t.request = (request) => t.page.evaluate((r) => window.orvelka.shell.party.request(r), request);
  t.state = () => t.page.evaluate(() => {
    const { shell, match: m } = window.orvelka;
    const { room, playback, connection } = shell.party ?? {};
    const { table, bout } = room ?? {};
    const textOf = (selector) => document.querySelector(selector)?.innerText.replace(/\s+/g, " ");
    return {
      fatal: document.querySelector(".fatal")?.innerText, screen: shell.menu?.page, stage: shell.party?.stage, trouble: shell.party?.trouble, relays: connection?.relays, unconnected: connection?.unconnected,
      rows: shell.menu?.spec?.rows.map((r) => `${r.id}|${r.label}|${r.value?.() ?? ""}|${r.off ?? ""}`), seats: textOf(".crew"), hiddenMachines: document.querySelectorAll(".crew .veiled").length, lead: document.querySelector(".lead")?.textContent, warn: document.querySelector(".warn")?.textContent, signals: textOf(".signals"), news: window.news,
      match: m && { frame: m.world.frame, over: m.world.over, hint: m.huds?.[0].hint, ended: m.ended && { winner: m.ended.winner, hash: m.ended.hash, frames: m.ended.frames } },
      bout: bout && { id: bout.plan.id, me: bout.me, present: Math.round(bout.frameAt(performance.now())), decidedUntil: bout.decidedUntil, head: bout.timeline.headFrame, inputDelay: bout.inputDelay },
      room: table && { no: room.no, host: room.host, isHost: room.isHost, reigns: room.reignCount, revision: table.revision, bout: table.bout?.id, started: table.startsAt !== null, lastResult: table.lastResult?.bout, results: table.results.length, playing: playback?.plan.id, members: table.members.map((x) => `${x.no}${x.name} ${room.link(x.no) ? "直" : ""}${room.isHeard(x.no) ? "" : "切"}`) },
    };
  });
  t.fail = async () => {
    for (const x of opened) console.log(x.name, JSON.stringify(await x.state()), "回線", JSON.stringify(await x.connections()));
  };
  t.measureRepredictions = () => t.page.evaluate((from) => {
    const { room } = window.orvelka.shell.party;
    const advanceBout = room.advanceBout.bind(room);
    window.advances = [];
    room.advanceBout = (to, read) => {
      const { headFrame } = room.bout.timeline;
      const advance = advanceBout(to, read);
      if (to > from) window.advances.push({ redone: advance.redoneFrom < 0 ? 0 : headFrame - advance.redoneFrom, undecided: room.bout.frameAt(performance.now()) - room.bout.decidedUntil, at: performance.now() });
      return advance;
    };
  }, OPENING_FRAMES);
  t.repredictions = () => t.page.evaluate(() => {
    const { advances } = window;
    const { room } = window.orvelka.shell.party;
    const quantiles = (list, ...shares) => shares.map((k) => +([...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * k)] ?? 0).toFixed(1));
    const redone = advances.map((a) => a.redone).filter((n) => n);
    const seconds = (advances.at(-1).at - advances[0].at) / 1000;
    const links = room.table.members.filter((m) => m.no !== room.no).map((m) => room.link(m.no)).filter(Boolean);
    return { inputDelay: room.bout.inputDelay, roundTrips: links.map((l) => `${Math.round(l.oneWay * 2)}±${Math.round(l.jitter)}`), redonePerSecond: +(redone.length / seconds).toFixed(2), redoneFrames: quantiles(redone, 0.5, 0.95, 1), undecidedFrames: quantiles(advances.map((a) => a.undecided), 0.5, 0.99, 1) };
  });
  t.measureRewind = () => t.page.evaluate(() => {
    const { room } = window.orvelka.shell.party;
    const tick = room.tick.bind(room);
    let decidedAtMost = 0;
    window.rewound = 0;
    room.tick = () => {
      tick();
      const { decidedUntil } = room.bout;
      window.rewound = Math.max(window.rewound, decidedAtMost - decidedUntil);
      decidedAtMost = Math.max(decidedAtMost, decidedUntil);
    };
  });
  t.routes = () => t.page.evaluate(async () => {
    const { connection: mesh } = window.orvelka.shell.party;
    return Promise.all(Object.values(mesh.room.getPeers()).map(async ({ connection }) => {
      const byId = new Map(await connection.getStats());
      const all = [...byId.values()];
      const selected = all.find((s) => s.type === "transport")?.selectedCandidatePairId;
      const pair = byId.get(selected) ?? all.find((s) => s.type === "candidate-pair" && s.state === "succeeded" && s.nominated);
      const end = ({ candidateType, protocol }) => `${candidateType}/${protocol}`;
      return `${end(byId.get(pair.localCandidateId))} - ${end(byId.get(pair.remoteCandidateId))} ${Math.round(pair.currentRoundTripTime * 1000)}ms`;
    }));
  });
  t.result = async () => {
    await t.until(() => window.orvelka.match?.ended && window.orvelka.sheet);
    return t.page.evaluate(() => {
      const { winner, hash, frames, replay } = window.orvelka.match.ended;
      const { lastResult, members } = window.orvelka.shell.party.room.table;
      return { winner, hash, frames, disputed: lastResult?.disputed, saved: replay.hash, scores: members.map((m) => `${m.name} ${m.wins}-${m.losses}`).sort() };
    });
  };
  return t;
}

async function openWithoutRendering(opened, name) {
  const ctx = await (await browserOnPc(1)).newContext();
  const t = addOnlineMethods(opened, name, { ctx, page: await ctx.newPage(), errors: [] });
  t.page.on("pageerror", (e) => t.errors.push(String(e.stack || e).slice(0, 400)));
  await t.page.addInitScript(`(${recordConnections})(false)`);
  await t.page.route("**/blank", (r) => r.fulfill({ contentType: "text/html", body: `<script type="module" src="/@vite/env"></script>` }));
  await t.page.goto(`${server.url}blank`);
  await t.page.evaluate(PLAY_WITHOUT_RENDERING, [codeFrom(MEETING), name, MEETING_PLAYERS.indexOf(name) === 0, MEETING_PLAYERS.length]);
  return t;
}

async function openPage(room, name, { hash = "", save = {}, page: options = {} } = {}) {
  const { opened, relays, route, speed } = room;
  room.pcs = (room.pcs ?? 0) + 1;
  const init = [speedUpClock(speed), misSetClock(CLOCK_ERROR_MS[name] ?? 0), `localStorage.getItem("${SAVE_KEY}") ?? localStorage.setItem("${SAVE_KEY}", ${JSON.stringify(JSON.stringify({ online: { name }, ...save }))})`, `(${recordConnections})(${!MEETING})`];
  const t = addOnlineMethods(opened, name, await open(await browserOnPc(room.pcs), { url: room.url ?? server.url, query: `?manual&short&seed=11${hash}`, init, relays, route, ...options }));
  if (MEETING) t.page.on("pageerror", (e) => console.log(name, new Date().toISOString(), String(e)));
  await t.page.evaluate(KEEP_DRIVING, speed);
  t.freeze = () => t.page.evaluate(() => window.freeze());
  t.resume = () => t.page.evaluate(() => window.resume());
  t.untilPageReloaded = async () => {
    await t.until(() => window.orvelka && !window.driving);
    await t.page.evaluate(KEEP_DRIVING, speed);
  };
  t.reload = async () => {
    await t.page.reload({ waitUntil: "commit" });
    await t.untilPageReloaded();
  };
  const setHidden = (hidden) => t.page.evaluate((v) => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => v });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
  t.hide = async () => {
    await setHidden(true);
    await t.freeze();
  };
  t.show = async () => {
    await t.resume();
    await setHidden(false);
  };
  return t;
}

const DRIVE_BY_HAND_ONCE_MOVED = `location.pathname.startsWith("/assets/") && history.replaceState(history.state, "", location.href.replace("?", "?manual&"))`;

async function reloadWithMachinesHeldBackUntilMoved(t) {
  let hasMoved = false;
  t.page.on("framenavigated", (f) => (hasMoved ||= f.url().includes("/assets/")));
  await t.page.route("**/*.bin", (r) => hasMoved && r.continue());
  await t.page.addInitScript(DRIVE_BY_HAND_ONCE_MOVED);
  const runningByItself = t.page.url().replace("manual&", "");
  await t.page.goto(runningByItself, { waitUntil: "commit" });
  await t.untilPageReloaded();
}

async function pressCreateRoom(t) {
  await t.press("Enter");
  await t.untilScreen("home");
  await t.choose("ツウシンタイセン");
  await t.untilScreen("online");
  await t.choose("部屋をつくる");
}

async function createRoom(room, name, options) {
  const t = await openPage(room, name, options);
  await pressCreateRoom(t);
  await t.untilStage("in");
  t.hash = await t.page.evaluate(() => location.hash);
  return t;
}

async function pressEnterRoom(t) {
  await t.press("Enter");
  await t.untilScreen("online");
  await t.press("Enter");
}

async function enterRoom(t) {
  await pressEnterRoom(t);
  await t.untilStage("in");
  return t;
}

const join = async (room, name, hash, options) => enterRoom(await openPage(room, name, { hash, ...options }));

async function gather(opened, guests, options, speed) {
  const room = await newRoom(opened, speed);
  const a = await createRoom(room, "ミナミ", options);
  const others = await Promise.all(guests.map((name) => join(room, name, a.hash, options)));
  await a.untilMembers(guests.length + 1);
  return { room, players: [a, ...others] };
}

function eachMeetingPlayer(opened, enter) {
  const room = { opened, relays: null, speed: 1 };
  return Promise.all((PLAYER ? [PLAYER] : MEETING_PLAYERS).map((name) => enter(room, name)));
}

const codeFrom = (text) => {
  const digest = createHash("sha256").update(text).digest();
  return Array.from({ length: 6 }, (_, i) => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[digest[i] % 31]).join("");
};

const enterByCode = (t, code, founder) => t.page.evaluate(([c, first]) => window.orvelka.shell.enterRoom(c, first), [code, founder]);

const useWeakestCpu = (t, duel = false) => t.request({ do: "rule", rule: { duel, cpuLevel: 0 } });

async function startBout(players) {
  for (const t of players) {
    await t.drive(RESULT_IGNORES_KEYS_FOR_FRAMES);
    await t.pick((await t.page.evaluate(() => window.orvelka.sheet.spec.rows.find((r) => r.id === "go" || r.id === "again").label)));
    await t.press("Enter");
  }
  await Promise.all(players.map((t) => t.untilFighting()));
}

async function startLongBout(players) {
  await useWeakestCpu(players[0]);
  await startBout(players);
  for (const t of players) await t.letPilotPlay("moves only");
  await players[0].untilFrame(300);
}

async function mustSeeSameResult(players) {
  const all = await Promise.all(players.map((t) => t.result()));
  const [first] = all;
  for (const [i, r] of all.entries()) must(JSON.stringify(r) === JSON.stringify(first), `結果が違う ${players[0].name} ${JSON.stringify(first)} / ${players[i].name} ${JSON.stringify(r)}`);
  must(first.disputed === false, `結果の申告が食い違った ${JSON.stringify(first)}`);
  return `${first.winner + 1}組 ${first.frames}F ${first.scores.join(" ")}`;
}

async function measureBout(players) {
  for (const t of players) {
    await t.measureRepredictions();
    await t.letPilotPlay();
  }
  return mustSeeSameResult(players);
}

async function mustBeInSameState(players) {
  const presents = await Promise.all(players.map((t) => t.page.evaluate(() => window.orvelka.shell.party.room.bout.frameAt(performance.now()))));
  const frame = Math.ceil(Math.max(...presents) / 60 + 10) * 60;
  await Promise.all(players.map((t) => t.until((f) => window.orvelka.match.ended || window.orvelka.shell.party.room.bout.timeline.hashes.has(f), frame)));
  if (await players[0].page.evaluate(() => !!window.orvelka.match.ended)) return mustSeeSameResult(players);
  const all = await Promise.all(players.map((t) => t.page.evaluate((f) => {
    const { timeline, repairs } = window.orvelka.shell.party.room.bout;
    return { repairs, hash: timeline.hashes.get(f) };
  }, frame)));
  must(all.every(({ repairs, hash }) => !repairs && hash === all[0].hash), `${frame}Fの状態が違う ${JSON.stringify(all)}`);
  return `${frame}Fの状態が${players.length}人で一致`;
}

const scenes = {
  async room(opened) {
    const room = await newRoom(opened);
    const options = { page: { context: { permissions: ["clipboard-read", "clipboard-write", "screen-wake-lock"] } } };
    const a = await createRoom(room, "ミナミ", options);
    await a.choose("招待リンクをコピー");
    const link = await a.page.evaluate(() => navigator.clipboard.readText());
    must(link.endsWith(a.hash), `リンクが違う ${link}`);
    const b = await join(room, "カワセミ", a.hash, options);
    await a.untilMembers(2);
    const screenStaysOn = (t) => t.page.evaluate(() => window.orvelka.shell.wakeLock.lock?.released === false);
    for (const t of [a, b]) {
      must(await screenStaysOn(t), "部屋にいるのに、画面が消える");
      const { seats } = await t.state();
      must(seats.includes("ミナミ") && seats.includes("カワセミ"), `名前が無い ${seats}`);
      const connections = await t.connections();
      must(connections.every((c) => c.theirCandidates.length), `相手の経路が届いていない ${JSON.stringify(connections)}`);
      must(await t.page.title() === "2人 ORVELKA", `タブの名前が違う ${await t.page.title()}`);
    }
    await b.pick("機体");
    await b.press("ArrowRight");
    must((await a.state()).hiddenMachines === 1, "相手の機体が見える");
    await b.choose("試合の決まり");
    must((await b.row()).off.includes("ミナミ"), "決まりを誰でも変えられる");
    await b.press("Escape");
    await b.untilScreen("room");
    await startBout([a, b]);
    for (const t of [a, b]) await t.letPilotPlay();
    await a.untilFrame(240);
    for (const t of [a, b]) {
      await t.press("Escape");
      await t.choose("試合を切り上げる");
    }
    for (const t of [a, b]) await t.untilScreen("room");
    await startBout([a, b]);
    const together = await mustSeeSameResult([a, b]);
    await startBout([a, b]);
    await b.untilFrame(600);
    await b.press("Escape");
    await b.choose("部屋を出る");
    await b.untilScreen("online");
    await b.drive(2);
    must(!(await screenStaysOn(b)), "部屋を出ても、画面が消えない");
    await a.untilNews("カワセミ が部屋を出た");
    const alone = await mustSeeSameResult([a]);
    for (const t of [a, b]) {
      const logs = await t.page.evaluate(() => window.orvelka.shell.logbook.pages());
      must(logs.length === 3 && logs.every((e) => e.mode === "online" && e.own.length === 1 && !JSON.stringify(e).includes("カワセミ")), `対戦ログが足りないか、名前が入っている ${JSON.stringify(logs.map((e) => ({ ...e, words: "" })))}`);
      const names = await t.page.evaluate(() => window.orvelka.save.replays.map((r) => Object.values(r.names).sort().join()));
      must(names.length === (t === a ? 2 : 1) && names.every((n) => n === "CPU,CPU,カワセミ,ミナミ"), `リプレイの名前が違う ${names}`);
      must(!logs.some(differs), `対戦ログを再計算すると違う結果になる ${logs.map(differs)}`);
    }
    return `${together} / ひとりで ${alone} / 切り上げ、完走、途中退室の対戦ログを再計算して一致`;
  },
  async idle(opened) {
    const { players: [a, b] } = await gather(opened, ["カワセミ"]);
    await b.hide();
    await a.drive(RESULT_IGNORES_KEYS_FOR_FRAMES);
    await a.choose("ジュンビ");
    await a.until(() => document.querySelector(".sheet h1").textContent.includes("あと"));
    await a.untilFighting();
    await a.letPilotPlay();
    const result = await mustSeeSameResult([a, b]);
    await b.until(() => document.querySelector(".lead").textContent.includes("席を空けた"));
    await a.until(() => window.orvelka.shell.party.room.table.seats.filter((seat) => seat.no !== null).length === 1);
    const from = Date.now();
    await startBout([a]);
    return `${result}、次の試合は${Math.round((Date.now() - from) / 1000)}秒で始まる`;
  },
  async cut(opened) {
    const { room, players: [a, b, closed] } = await gather(opened, ["カワセミ", "ツバメ"], STURDY_MACHINE, 1);
    await startLongBout([a, b, closed]);
    await b.freeze();
    await a.untilNews("カワセミ の接続が切れた");
    await b.resume();
    await a.untilNews("カワセミ が戻った");
    const { room: { no } } = await closed.state();
    await closed.page.close();
    opened.splice(opened.indexOf(closed), 1);
    await a.untilNews("ツバメ の接続が切れた");
    const c = await openPage(room, "ツバメ", { page: { beside: closed } });
    await c.press("Enter");
    await c.untilScreen("home");
    await c.choose("ツウシンタイセン");
    await c.untilScreen("online");
    await c.choose(`${a.hash.slice(-6)} ニ モドル`);
    await c.untilFighting();
    must((await c.state()).room.no === no, "タブを閉じて戻ると、別の席に着く");
    await c.letPilotPlay("moves only");
    await a.untilNews("ツバメ が戻った");
    await c.until(() => window.orvelka.match.huds[0].hint === "");
    for (const t of [a, b, c]) await t.letPilotPlay();
    return mustBeInSameState([a, b, c]);
  },
  async host(opened) {
    const { room, players: [a, b, c] } = await gather(opened, ["カワセミ", "ツバメ"]);
    await startBout([a, b, c]);
    for (const t of [a, b, c]) await t.letPilotPlay();
    await a.untilFrame(900);
    await a.ctx.close();
    opened.splice(opened.indexOf(a), 1);
    for (const t of [b, c]) await t.untilNews("ミナミ の接続が切れた");
    const withoutHost = await mustSeeSameResult([b, c]);
    const d = await join(room, "モズ", a.hash);
    for (const t of [b, c]) await t.untilMembers(3);
    for (const t of [b, c]) await t.choose("部屋へ戻る");
    await startBout([b, c, d]);
    for (const t of [b, c, d]) await t.letPilotPlay();
    return `${withoutHost} / 引き継いだ部屋で ${await mustSeeSameResult([b, c, d])}`;
  },
  async watch(opened) {
    const { room, players: [a, b] } = await gather(opened, ["カワセミ"], STURDY_MACHINE);
    const c = await openPage(room, "ツバメ", { hash: a.hash });
    await startLongBout([a, b]);
    await enterRoom(c);
    await c.untilScreen("room");
    await c.drive(4);
    await c.pick("シアイ ヲ ミル");
    await c.press("Enter");
    await c.untilFighting();
    await c.press("ArrowRight");
    await c.until(() => document.querySelector(".booth.open")?.textContent.includes("視点"));
    await c.press("Escape");
    await c.choose("部屋へ戻る");
    await c.untilScreen("room");
    await c.pick("シアイ ヲ ミル");
    await c.press("Enter");
    await c.untilFighting();
    for (const t of [a, b]) await t.letPilotPlay();
    return mustBeInSameState([a, b, c]);
  },
  async couch(opened) {
    const room = await newRoom(opened);
    const a = await createRoom(room, "ミナミ", { save: { online: { name: "ミナミ", hands: 2 }, last: { me: -1, mate: -1, devA: 1, devB: 2 } } });
    const b = await join(room, "カワセミ", a.hash);
    await a.untilMembers(2);
    const machinesOfPair = (t) => t.page.evaluate(() => window.orvelka.match.cfg.setup.slots.slice(0, 2).map((s) => s.machine));
    await a.drive(80);
    await startBout([a, b]);
    must((await a.page.evaluate(() => window.orvelka.match.huds.length)) === 2, "画面が分かれない");
    const first = await machinesOfPair(a);
    for (const t of [a, b]) await t.letPilotPlay();
    const result = await mustSeeSameResult([a, b]);
    await startBout([a, b]);
    const [second, seenByOther] = [await machinesOfPair(a), await machinesOfPair(b)];
    must(second.join() === seenByOther.join() && second.every((m, i) => m !== first[i]), `ランダムの機体が ${first} の次に ${second}、相手の画面で ${seenByOther}`);
    return `${result}、ランダムの機体は ${first} の次に ${second}`;
  },
  async away(opened) {
    const { players: [a, b] } = await gather(opened, ["カワセミ"]);
    await startLongBout([a, b]);
    await b.hide();
    await a.untilFrame(1200);
    await b.until(() => {
      const { bout } = window.orvelka.shell.party.room;
      return bout.frameAt(performance.now()) - bout.timeline.headFrame < 30;
    });
    await a.untilReturned("カワセミ");
    await b.show();
    await a.page.evaluate(() => {
      dispatchEvent(new Event("blur"));
      document.dispatchEvent(new Event("fullscreenchange"));
    });
    await a.press("Escape");
    await a.untilScreen("pause");
    await a.page.keyboard.down("KeyW");
    const from = (await a.state()).bout.present + 10;
    await a.untilFrame(from + 80);
    const words = await a.page.evaluate((frame) => {
      const { bout } = window.orvelka.shell.party.room;
      return Array.from({ length: 60 }, (_, i) => bout.pressed[bout.ownSlots[0]].at(frame + i));
    }, from);
    const byHand = words.filter((w) => w >= 0 && w < CPU_PLAYS);
    must(words.some((w) => w >= 0) && byHand.every((w) => w === NEUTRAL), `メニューの操作が試合に入った ${words}`);
    await a.page.keyboard.up("KeyW");
    for (const t of [a, b]) await t.letPilotPlay();
    const result = await mustSeeSameResult([a, b]);
    const { rows } = await a.state();
    must(rows[0].startsWith("again|") && rows.at(-1).startsWith("quit|"), `結果の行 ${rows}`);
    return `${result}（片方はメニューを開いたまま）`;
  },
  async storm(opened) {
    const { players } = await gather(opened, ["カワセミ", "ツバメ"]);
    await players[0].page.waitForTimeout(3000);
    await startBout(players);
    const result = await measureBout(players);
    for (const t of players) console.log(t.name, JSON.stringify(await t.repredictions()), (await t.news()).slice(2).join(" "));
    return result;
  },
  async sever(opened) {
    const room = await newRoom(opened);
    const a = await createRoom(room, "ミナミ");
    const b = await join(room, "カワセミ", a.hash);
    const c = await join(room, "ツバメ", a.hash);
    await a.untilMembers(3);
    await startBout([a, b, c]);
    for (const t of [a, b, c]) {
      await t.measureRewind();
      await t.letPilotPlay();
    }
    await a.untilFrame(600);
    for (const [pc, name, seconds] of [[2, "カワセミ", 3], [1, "ミナミ", 3], [3, "ツバメ", 12]]) {
      const from = await c.page.evaluate(() => window.news.length);
      cutPc(pc, seconds);
      const stayed = [a, b, c].filter((t) => t.name !== name);
      await stayed[0].untilNews(`${name} の接続が切れた`);
      await stayed[0].untilNews(`${name} が戻った`);
      await a.page.waitForTimeout(2000);
      const rewound = await Promise.all(stayed.map((t) => t.page.evaluate(() => window.rewound)));
      console.log(name, seconds, rewound, JSON.stringify((await c.news()).slice(from)));
      must(!rewound.some((n) => n > 15), `${name} の回線が切れて、ほかの人の試合が ${rewound} コマ巻き戻った`);
      for (const t of [a, b, c]) await t.page.evaluate(() => (window.rewound = 0));
    }
    return mustSeeSameResult([a, b, c]);
  },
  async blackout(opened) {
    const room = await newRoom(opened);
    const a = await createRoom(room, "ミナミ", STURDY_MACHINE);
    await useWeakestCpu(a, true);
    const b = await join(room, "カワセミ", a.hash, STURDY_MACHINE);
    await a.untilMembers(2);
    await startBout([a, b]);
    for (const t of [a, b]) await t.letPilotPlay("moves only");
    await a.untilFrame(300);
    const returned = [];
    for (const [k, { seconds, dropsConnection }] of [{ seconds: 15, dropsConnection: false }, { seconds: 25, dropsConnection: true }].entries()) {
      cutPc(2, seconds);
      if (dropsConnection) dropConnectionsOfPc(2);
      const until = Date.now() + seconds * 1000;
      await a.untilNews("カワセミ の接続が切れた", k + 1);
      await a.until((n) => window.news.filter((x) => ["カワセミ が戻った", "カワセミ が部屋に入った"].includes(x)).length > n, k + 1);
      const isOver = (await a.state()).match.over > 0;
      returned.push(`${seconds}秒切れたあと${((Date.now() - until) / 1000).toFixed(1)}秒${isOver ? "（相手の試合は終わっていた）" : ""}`);
      console.log(returned.at(-1), JSON.stringify((await b.connections()).map(({ made, answered, states }) => ({ made, answered, states }))), (await b.news()).join(" "));
      if (isOver) break;
      await a.page.waitForTimeout(3000);
    }
    for (const t of [a, b]) await t.letPilotPlay();
    const { hash } = await a.result();
    await b.until((h) => window.orvelka.match?.ended?.hash === h, hash);
    return `${await mustSeeSameResult([a, b])} 回線が戻ってから席に戻るまで ${returned.join("、")}`;
  },
  async bridge(opened) {
    const room = await newRoom(opened);
    const a = await createRoom(room, "ミナミ");
    const b = await openPage(room, "カワセミ", { hash: a.hash });
    cutPc(1, 3600, [2]);
    await pressEnterRoom(b);
    for (const t of [a, b]) {
      await t.until(() => window.orvelka.shell.party.trouble === "own");
      await t.untilWarned("3人目を招く");
    }
    const c = await join(room, "ツバメ", a.hash);
    await b.untilStage("in");
    for (const t of [a, b, c]) await t.untilMembers(3);
    for (const t of [a, b]) await t.until(() => !document.querySelector(".warn") && document.querySelector(".ties")?.textContent.includes("人づて"));
    await startBout([a, b, c]);
    const result = await measureBout([a, b, c]);
    for (const t of [a, b, c]) console.log(t.name, JSON.stringify(await t.repredictions()));
    return result;
  },
  async crossing(opened) {
    const players = await eachMeetingPlayer(opened, async (room, name) => {
      const t = await (WITHOUT_RENDERING ? openWithoutRendering(opened, name) : openPage(room, name));
      if (!WITHOUT_RENDERING) {
        await t.press("Enter");
        await t.untilScreen("home");
      }
      const from = Date.now();
      if (!WITHOUT_RENDERING) await enterByCode(t, codeFrom(MEETING), name === MEETING_PLAYERS[0]);
      await t.until(([n, givesUpAfter]) => {
        const { room: entered, trouble } = window.orvelka.shell.party;
        window.refusedSince = ["own", "far", "direct"].includes(trouble) ? window.refusedSince || performance.now() : Number.NaN;
        return (entered?.me && entered.table.members.length === n) || performance.now() - window.refusedSince > givesUpAfter;
      }, [MEETING_PLAYERS.length, CONNECTS_WITHIN_MS]);
      const { trouble } = await t.state();
      must(!trouble, `回線が直接の通信を通さない組だった（原因は${{ own: "自分の側", far: "相手の側" }[trouble] ?? "わからない"}）`);
      console.log(name, `${Math.round((Date.now() - from) / 1000)}秒で相手とつながった`, JSON.stringify((await t.state()).relays), ...(await t.routes()));
      await t.page.waitForTimeout(3000);
      return t;
    });
    await (WITHOUT_RENDERING ? players[0].untilFighting() : startBout(players));
    const result = await measureBout(players);
    for (const t of players) {
      console.log(t.name, JSON.stringify(await t.repredictions()), (await t.news()).join(" "));
      const { relays: { open: connected, all } } = await t.state();
      const relayErrors = t.errors.filter((e) => e.includes("wss://"));
      console.log(t.name, `中継 ${connected}/${all}`, ...relayErrors);
      must(connected * 2 > all, "中継の半分以上につながらない");
      t.errors.splice(0, t.errors.length, ...t.errors.filter((e) => !relayErrors.includes(e)));
    }
    return result;
  },
  async meet(opened) {
    const players = await eachMeetingPlayer(opened, async (room, name) => {
      const t = await openPage(room, name);
      t.relayTraffic = new Map();
      t.page.on("websocket", (ws) => {
        const traffic = { sent: 0, received: 0, refusals: new Set() };
        t.relayTraffic.set(new URL(ws.url()).host, traffic);
        ws.on("framesent", ({ payload }) => (traffic.sent += String(payload).startsWith('["EVENT"') ? 1 : 0));
        ws.on("framereceived", ({ payload }) => {
          const [kind, a, b, reason] = JSON.parse(String(payload));
          if (kind === "EVENT") traffic.received++;
          else if (kind === "OK" && !b) traffic.refusals.add(reason);
          else if (kind === "NOTICE") traffic.refusals.add(a);
          else if (kind === "CLOSED") traffic.refusals.add(b);
        });
      });
      await t.press("Enter");
      await t.untilScreen("home");
      return t;
    });
    const from = Number(START_AT) * 1000 || Date.now() + 5000;
    const sleepUntil = (at) => new Promise((done) => setTimeout(done, Math.max(0, at - Date.now())));
    const outcomes = { つながった: 0, 回線が通さない: 0, わからない: 0 };
    for (let k = 0; k < Number(ROUNDS); k++) {
      const firstEntersAt = from + k * ROUND_MS;
      if (firstEntersAt < Date.now()) continue;
      const lateBy = SECOND_ENTERS_AFTER_S[k % SECOND_ENTERS_AFTER_S.length];
      const bothAreInAt = firstEntersAt + lateBy * 1000;
      await Promise.all(players.map(async (t) => {
        const isFirst = t.name === MEETING_PLAYERS[0];
        await sleepUntil(isFirst ? firstEntersAt : bothAreInAt);
        t.relayTraffic.clear();
        await t.page.evaluate(() => {
          window.connections.length = 0;
          window.connectionsSince = performance.now();
        });
        await enterByCode(t, codeFrom(`${MEETING} ${k}`), isFirst);
        const secondsSinceBoth = () => ((Date.now() - bothAreInAt) / 1000).toFixed(1);
        const withinLimit = { timeout: bothAreInAt + CONNECTS_WITHIN_MS - Date.now(), polling: 50 };
        const explained = t.page.waitForFunction(() => ["own", "far"].includes(window.orvelka.shell.party?.trouble), null, withinLimit).then(secondsSinceBoth, () => null);
        const met = await t.page.waitForFunction((n) => window.orvelka.shell.party?.room?.table?.members.length === n && window.orvelka.shell.party.room.me, MEETING_PLAYERS.length, withinLimit).then(() => true, () => false);
        const took = secondsSinceBoth();
        const { fatal, stage, trouble, relays, unconnected, lead, warn } = await t.state();
        console.log(t.name, `${lateBy}秒ずらす`, met ? `${took}秒でつながった ${await t.routes()}` : `つながらない。原因が出たのは${await explained}秒 ${JSON.stringify({ fatal, stage, trouble, unconnected, lead, warn })}`, `中継 ${relays?.open}/${relays?.all}`, [...t.relayTraffic].map(([host, r]) => `${host} 送${r.sent} 受${r.received}${r.refusals.size ? ` ${[...r.refusals]}` : ""}`).join("、"));
        console.log(t.name, "回線", JSON.stringify(await t.connections()));
        outcomes[met ? "つながった" : ["own", "far"].includes(trouble) ? "回線が通さない" : "わからない"]++;
      }));
      await sleepUntil(bothAreInAt + CONNECTS_WITHIN_MS + 1000);
      for (const t of players) await t.page.evaluate(() => window.orvelka.shell.leaveRoom());
    }
    for (const t of players) t.errors.splice(0, t.errors.length, ...t.errors.filter((e) => !e.includes("wss://")));
    const summary = Object.entries(outcomes).map(([what, n]) => `${what} ${n}回`).join("、");
    must(outcomes.つながった + outcomes.回線が通さない && !outcomes.わからない, summary);
    return summary;
  },
  async barred(opened) {
    const { url, publish, close } = await site();
    await publish(1);
    const room = await newRoom(opened);
    const a = await createRoom({ ...room, url }, "ミナミ");
    const ofOtherVersion = await openPage(room, "カワセミ", { hash: a.hash });
    await ofOtherVersion.page.route("**/*.html", (r) => r.fulfill({ status: 404 }));
    await pressEnterRoom(ofOtherVersion);
    await ofOtherVersion.untilStage("refused");
    await ofOtherVersion.untilWarned("ゲームのバージョンが、部屋の人と違う");
    must(ofOtherVersion.errors.splice(0).every((e) => e.includes("404")), "ほかのエラーがある");
    const withWrongCode = await openPage({ ...room, relays: new LocalRelays() }, "ツバメ", { hash: "#room=ABCDEF" });
    await pressEnterRoom(withWrongCode);
    await withWrongCode.untilWarned("この番号の部屋は開いていない");
    await withWrongCode.choose("この番号で部屋を開く");
    await withWrongCode.untilStage("in");
    await withWrongCode.reload();
    await withWrongCode.untilStage("in");
    must((await withWrongCode.page.evaluate(() => window.orvelka.shell.party.room.options.openAfterMs)) === 0, "1人でいた部屋を開き直すのに、人を探して待つ");
    const closedRelays = new LocalRelays();
    closedRelays.close();
    const withoutRelays = await openPage({ ...room, relays: closedRelays }, "モズ", { hash: "#room=ABCDEF" });
    await pressEnterRoom(withoutRelays);
    await withoutRelays.untilWarned("中継サーバーにつながらない");
    await close();
    return "バージョン違い、相手なし、中継なしを画面で伝える";
  },
  async edition(opened) {
    const { url, publish, close } = await site();
    await publish(1);
    const room = { ...(await newRoom(opened, 1)), url };
    const a = await createRoom(room, "ミナミ", STURDY_MACHINE);
    const openedBefore = await openPage(room, "ツバメ");
    await publish(2);
    const b = await openPage(room, "カワセミ", { hash: a.hash });
    await pressEnterRoom(b);
    await b.untilPageReloaded();
    await b.untilStage("in");
    await a.untilMembers(2);
    await startLongBout([a, b]);
    await reloadWithMachinesHeldBackUntilMoved(b);
    await b.untilFighting();
    for (const t of [a, b]) await t.letPilotPlay();
    const agreed = await mustBeInSameState([a, b]);
    await pressCreateRoom(openedBefore);
    await openedBefore.untilPageReloaded();
    await openedBefore.untilStage("in");
    const versions = await Promise.all([a, b, openedBefore].map((t) => t.page.evaluate(() => [window.orvelka.shell.party.room.options.rev, location.pathname].join(" "))));
    must(versions.join() === "1 /,1 /,2 /", `バージョンか番地が違う ${versions}`);
    await close();
    return `公開の前の部屋に、公開の後に開いた人が入り、途中で読み直しても戻って ${agreed}。前から開いていた人が作る部屋は新しいバージョン`;
  },
};

const NEEDS_MEETING = ["crossing", "meet"];
const NEEDS_BAD_LINE = ["blackout", "sever", "bridge"];
const NEEDS_GOOD_LINE = ["edition"];
for (const name of [...(MEETING ? [] : NEEDS_MEETING), ...(line ? NEEDS_GOOD_LINE : NEEDS_BAD_LINE)]) delete scenes[name];
const ok = await runAll(scenes, only, Number(process.env.WIDTH ?? 1), () => undefined);
for (const b of browsers.values()) await (await b).close();
line?.stdin.end();
await server.close();
process.exit(ok ? 0 : 1);

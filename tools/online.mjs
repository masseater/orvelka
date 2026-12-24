import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { launch } from "./browser.mjs";
import { must, open, runAll } from "./driver.mjs";
import { Harbor } from "./harbor.mjs";
import { differs } from "./rerun.mjs";
import { serve, site } from "./serve.mjs";

const only = process.argv[2]?.split(",");
const weather = process.argv[3]?.split(",");
const { CROSSING, SHIP, BARE, FLEET = "ミナミ,カワセミ", START = "0", ROUNDS = "4" } = process.env;
const NAMES = FLEET.split(",");
const SHELL = "/opt/pw-browsers/chromium_headless_shell";
const SAVE = "orvelka.save.v1";
const WAIT = CROSSING ? 1200000 : 240000;
const GUARD = 40;
const ROUND = 75000;
const LATE = [0, 3, 10, 25];
const LIMIT = 40000;
const OPENING = 600;
const TOUGH = { save: { last: { me: 10 } } };
const CLOCKS = { ミナミ: -1200000, カワセミ: 1200000 };
const server = await serve(weather && "0.0.0.0");
const hulls = new Map();
const strait = weather && spawn("python3", [`${import.meta.dirname}/strait.py`, "4", ...weather], { stdio: ["pipe", "pipe", "inherit"] });
await (strait && new Promise((done) => strait.stdout.once("data", done)));

function hull(n) {
  const at = strait ? n : 0;
  if (!hulls.has(at)) {
    const more = {};
    const flags = CROSSING ? [] : ["--disable-features=WebRtcHideLocalIpsWithMdns"];
    if (strait) {
      more.executablePath = `${mkdtempSync(`${tmpdir()}/ship`)}/run`;
      writeFileSync(more.executablePath, `#!/bin/sh\nexec ip netns exec ship${n} ${SHELL} "$@"\n`);
      chmodSync(more.executablePath, 0o755);
      flags.push("--host-resolver-rules=MAP localhost 10.9.0.1");
    }
    hulls.set(at, launch(flags, more));
  }
  return hulls.get(at);
}

function cut(n, seconds, from = [0, 1, 2, 3, 4]) {
  for (const m of from) if (m !== n) strait.stdin.write(`cut ${n} ${m} ${seconds * 1000}\n`);
}

const sunder = (n) => strait.stdin.write(`sunder ${n}\n`);

async function fleetOf(opened, rush = 2) {
  const harbor = new Harbor();
  if (!strait) return { opened, harbor, rush };
  const { urls } = await harbor.moor(8);
  return { opened, harbor, rush: 1, route: ["**/src/net/relays.ts*", (r) => r.fulfill({ contentType: "text/javascript", body: `export const RELAYS = ${JSON.stringify(urls)};` })] };
}

const haste = (rush) => `(() => {
  const real = performance.now.bind(performance);
  const from = real();
  performance.now = () => from + (real() - from) * ${rush};
})()`;

const drift = (ms) => `Date.now = ((real) => () => real() + ${ms})(Date.now)`;

const tap = (dry) => {
  const Real = window.RTCPeerConnection;
  const brief = (line) => (([base, , , , , port, , type]) => `${type}:${port} ${base.slice(-4)}`)(line.split(" "));
  const at = () => Math.round(performance.now() - window.since);
  window.wires = [];
  window.since = 0;
  window.RTCPeerConnection = class extends Real {
    constructor(...args) {
      super(...args);
      this.log = { made: at(), told: Number.NaN, ice: [], out: [], in: [] };
      window.wires.push(this.log);
      this.addEventListener("iceconnectionstatechange", () => this.log.ice.push(`${this.iceConnectionState} ${at()}`));
      this.addEventListener("icecandidate", ({ candidate: c }) => {
        if (!c?.candidate) return;
        this.log.out.push(brief(c.candidate));
        if (dry) setTimeout(() => this.dispatchEvent(new RTCPeerConnectionIceEvent("icecandidate")), 100);
      });
    }

    setRemoteDescription(d) {
      this.log.told = at();
      this.log.in = d.sdp.split("\r\n").filter((l) => l.startsWith("a=candidate:")).map(brief);
      return super.setRemoteDescription(d);
    }
  };
};

const BLIND = async ([code, name, founder, crew]) => {
  const [{ Mesh }, { Party }, { ROOM_REV }, { Cpu }] = await Promise.all(["net/mesh", "app/party", "app/rev", "ai/cpu"].map((m) => import(`/src/${m}.ts`)));
  const now = () => performance.now();
  const party = new Party({ code, founder, name, opens: founder ? 0 : Number.POSITIVE_INFINITY, delay: 0, rev: ROOM_REV, hands: [{ machine: 2, burst: 0 }], reach: Mesh.reach, shift: async () => false, now, date: Date.now, random: Math.random });
  const o = { shell: { party }, match: null, sheet: null };
  window.orvelka = o;
  window.told = [];
  setInterval(() => {
    for (const { what, name: who } of party.tick()) window.told.push(`${who} ${what}`);
    const { call, room, voyage } = party;
    if (call) {
      const minds = call.seats.map((_, slot) => new Cpu(slot, 3, 5));
      const { world } = party.board(call, (slot) => minds[slot].think(world));
      room.loaded(call.id);
      o.match = { world, ended: null };
    } else if (voyage?.phase(now()) >= 0) voyage.step(voyage.due(now(), 1000 / 60).steps, () => undefined);
    else if (room?.table?.members.length === crew && !party.ready && !room.waiting) party.wish({ do: "ready", ready: true });
    if (!voyage?.over || room.table.last?.bout !== voyage.plan.id) return;
    const { hash, winner, frame: frames } = voyage.bout.timeline.end;
    o.match.ended = { hash, winner, frames, replay: { hash } };
    o.sheet = true;
  }, 1000 / 60);
};

const GOING = (rush) => {
  const o = window.orvelka;
  const { devices } = o.shell;
  const minds = new Map();
  const read = devices.read.bind(devices);
  const steer = 15 | ((4 | 8) << 4);
  window.bot = false;
  devices.read = (own) => {
    const m = o.match;
    const seat = m?.cfg.humans.find((h) => h.devices.join() === own.join());
    if (!window.bot || !seat || devices.away) return read(own);
    const key = `${m.cfg.setup.seed} ${seat.slot}`;
    if (!minds.has(key)) minds.set(key, o.pilot(seat.slot, 3, 5));
    const word = minds.get(key).think(m.world);
    return window.bot === "dodge" ? word & steer : word;
  };
  const { signals } = o.shell;
  const tell = signals.tell.bind(signals);
  window.told = [];
  signals.tell = (sign, text, now) => {
    window.told.push(text);
    tell(sign, text, now);
  };
  window.start = () => (window.going = setInterval(() => o.drive(1, false), 1000 / 60 / rush));
  window.stop = () => clearInterval(window.going);
  window.start();
};

function rig(opened, name, t) {
  opened.push(t);
  t.name = name;
  t.until = (f, arg) => t.page.waitForFunction(f, arg, { timeout: WAIT, polling: 50 });
  t.at = (page) => t.until((k) => window.orvelka.shell.menu.page === k && window.orvelka.sheet, page);
  t.stage = (stage) => t.until((k) => window.orvelka.shell.party?.stage === k, stage);
  t.see = () => t.page.evaluate(() => {
    const { shell, match: m } = window.orvelka;
    const { room, voyage, span } = shell.party ?? {};
    const b = room?.bout;
    const { table: t } = room ?? {};
    return {
      fatal: document.querySelector(".fatal")?.innerText, page: shell.menu?.page, stage: shell.party?.stage, trouble: shell.party?.trouble, relays: span?.relays, unmet: span?.unmet, rows: shell.menu?.spec?.rows.map((r) => `${r.id}|${r.label}|${r.value?.() ?? ""}|${r.off ?? ""}`), crew: document.querySelector(".crew")?.innerText.replace(/\s+/g, " "), veiled: document.querySelectorAll(".crew .veiled").length, lead: document.querySelector(".lead")?.textContent, warn: document.querySelector(".warn")?.textContent, note: document.querySelector(".signals")?.innerText.replace(/\s+/g, " "), told: window.told,
      match: m && { frame: m.world.frame, over: m.world.over, hint: m.huds?.[0].hint, ended: m.ended && { winner: m.ended.winner, hash: m.ended.hash, frames: m.ended.frames } }, bout: b && { id: b.plan.id, me: b.me, phase: Math.round(b.phase(performance.now())), final: b.final, head: b.timeline.head, delay: b.delay },
      table: t && { no: room.no, host: room.host, hosting: room.hosting, reigns: room.reigns, turn: t.turn, bout: t.bout?.id, start: t.start !== null, last: t.last?.bout, done: t.done.length, aboard: voyage?.plan.id, members: t.members.map((x) => `${x.no}${x.name} ${room.link(x.no) ? "直" : ""}${room.alive(x.no) ? "" : "切"}`) },
    };
  });
  t.told = () => t.page.evaluate(() => window.told);
  t.fail = async () => {
    for (const x of opened) console.log(x.name, JSON.stringify(await x.see()), "回線", JSON.stringify(await x.page.evaluate(() => window.wires)));
  };
  t.hears = (text, times = 1) => t.until(([v, n]) => window.told.filter((x) => x === v).length >= n, [text, times]);
  t.bot = (on = true) => t.page.evaluate((v) => (window.bot = v), on);
  t.wish = (wish) => t.page.evaluate((w) => window.orvelka.shell.party.wish(w), wish);
  t.frame = (n) => t.until((k) => (window.orvelka.match?.world.frame ?? 0) >= k || window.orvelka.match?.ended, n);
  t.fighting = () => t.until(() => window.orvelka.match && !window.orvelka.match.ended && window.orvelka.shell.party?.room.bout && !window.orvelka.sheet);
  t.gauge = () => t.page.evaluate((from) => {
    const { room } = window.orvelka.shell.party;
    const play = room.play.bind(room);
    window.marks = [];
    room.play = (to, read) => {
      const { head } = room.bout.timeline;
      const pass = play(to, read);
      if (to > from) window.marks.push([pass.redone < 0 ? 0 : head - pass.redone, room.bout.phase(performance.now()) - room.bout.final, performance.now()]);
      return pass;
    };
  }, OPENING);
  t.tally = () => t.page.evaluate(() => {
    const { marks } = window;
    const { bout, table, no } = window.orvelka.shell.party.room;
    const sort = (list) => list.sort((a, b) => a - b);
    const at = (list, k) => +(sort(list)[Math.floor((list.length - 1) * k)] ?? 0).toFixed(1);
    const back = marks.map(([d]) => d).filter((d) => d);
    const seconds = (marks.at(-1)[2] - marks[0][2]) / 1000;
    const links = table.members.filter((m) => m.no !== no).map((m) => window.orvelka.shell.party.room.link(m.no)).filter(Boolean);
    return { delay: bout.delay, trip: links.map((l) => `${Math.round(l.oneWay * 2)}±${Math.round(l.sway)}`), redoPerSec: +(back.length / seconds).toFixed(2), redo: [at(back, 0.5), at(back, 0.95), at(back, 1)], lag: [at(marks.map((m) => m[1]), 0.5), at(marks.map((m) => m[1]), 0.99), at(marks.map((m) => m[1]), 1)] };
  });
  t.track = () => t.page.evaluate(() => {
    const { room } = window.orvelka.shell.party;
    const tick = room.tick.bind(room);
    let most = 0;
    window.returned = 0;
    room.tick = () => {
      tick();
      const { final } = room.bout;
      window.returned = Math.max(window.returned, most - final);
      most = Math.max(most, final);
    };
  });
  t.lines = () => t.page.evaluate(async () => {
    const { span } = window.orvelka.shell.party;
    return Promise.all(Object.values(span.harbor.getPeers()).map(async ({ connection }) => {
      const all = new Map(await connection.getStats());
      const list = [...all.values()];
      const id = list.find((s) => s.type === "transport")?.selectedCandidatePairId;
      const pair = all.get(id) ?? list.find((s) => s.type === "candidate-pair" && s.state === "succeeded" && s.nominated);
      const end = ({ candidateType, protocol }) => `${candidateType}/${protocol}`;
      return `${end(all.get(pair.localCandidateId))} - ${end(all.get(pair.remoteCandidateId))} ${Math.round(pair.currentRoundTripTime * 1000)}ms`;
    }));
  });
  t.settled = async () => {
    await t.until(() => window.orvelka.match?.ended && window.orvelka.sheet);
    return t.page.evaluate(() => {
      const { winner, hash, frames, replay } = window.orvelka.match.ended;
      const { last, members } = window.orvelka.shell.party.room.table;
      return { winner, hash, frames, split: last?.split, saved: replay.hash, scores: members.map((m) => `${m.name} ${m.wins}-${m.losses}`).sort() };
    });
  };
  return t;
}

async function row(opened, name, crew) {
  const ctx = await (await hull(1)).newContext();
  const t = rig(opened, name, { ctx, page: await ctx.newPage(), errors: [] });
  t.page.on("pageerror", (e) => t.errors.push(String(e.stack || e).slice(0, 400)));
  await t.page.addInitScript(`(${tap})(false)`);
  await t.page.route("**/blank", (r) => r.fulfill({ contentType: "text/html", body: `<script type="module" src="/@vite/env"></script>` }));
  await t.page.goto(`${server.url}blank`);
  await t.page.evaluate(BLIND, [codeOf(CROSSING), name, crew.indexOf(name) === 0, crew.length]);
  return t;
}

async function sail(fleet, name, { hash = "", save = {}, page: more = {} } = {}) {
  const { opened, harbor, route, rush } = fleet;
  fleet.berths = (fleet.berths ?? 0) + 1;
  const init = [haste(rush), drift(CLOCKS[name] ?? 0), `localStorage.getItem("${SAVE}") ?? localStorage.setItem("${SAVE}", ${JSON.stringify(JSON.stringify({ online: { name }, ...save }))})`, `(${tap})(${!CROSSING})`];
  const t = rig(opened, name, await open(await hull(fleet.berths), { url: fleet.url ?? server.url, query: `?manual&short&seed=11${hash}`, init, harbor, route, ...more }));
  if (CROSSING) t.page.on("pageerror", (e) => console.log(name, new Date().toISOString(), String(e)));
  await t.page.evaluate(GOING, rush);
  t.stop = () => t.page.evaluate(() => window.stop());
  t.start = () => t.page.evaluate(() => window.start());
  t.again = async () => {
    await t.until(() => window.orvelka && !window.going);
    await t.page.evaluate(GOING, rush);
  };
  t.reload = async () => {
    await t.page.reload();
    await t.again();
  };
  const cover = (on) => t.page.evaluate((v) => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => v });
    document.dispatchEvent(new Event("visibilitychange"));
  }, on);
  t.hide = async () => {
    await cover(true);
    await t.stop();
  };
  t.show = async () => {
    await t.start();
    await cover(false);
  };
  return t;
}

async function make(t) {
  await t.press("Enter");
  await t.at("home");
  await t.choose("ツウシンタイセン");
  await t.at("online");
  await t.choose("部屋をつくる");
}

async function found(fleet, name, more) {
  const t = await sail(fleet, name, more);
  await make(t);
  await t.stage("in");
  t.hash = await t.page.evaluate(() => location.hash);
  return t;
}

async function visit(t) {
  await t.press("Enter");
  await t.at("online");
  await t.press("Enter");
}

async function enter(t) {
  await visit(t);
  await t.stage("in");
  return t;
}

const join = async (fleet, name, hash, more) => enter(await sail(fleet, name, { hash, ...more }));

const crewed = (t, n) => t.until((k) => window.orvelka.shell.party.room.table.members.length === k, n);

async function gather(opened, guests, more, rush) {
  const fleet = await fleetOf(opened, rush);
  const a = await found(fleet, "ミナミ", more);
  const rest = await Promise.all(guests.map((name) => join(fleet, name, a.hash, more)));
  await crewed(a, guests.length + 1);
  return { fleet, ships: [a, ...rest] };
}

function convoy(opened, board) {
  const fleet = { opened, harbor: null, rush: 1 };
  return Promise.all((SHIP ? [SHIP] : NAMES).map((name) => board(fleet, name)));
}

const codeOf = (text) => {
  const seed = createHash("sha256").update(text).digest();
  return Array.from({ length: 6 }, (_, i) => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[seed[i] % 31]).join("");
};

const berth = (t, code, founder) => t.page.evaluate(([c, first]) => window.orvelka.shell.enterRoom(c, first), [code, founder]);

const calm = (t, duel = false) => t.wish({ do: "rule", rule: { duel, level: 0 } });

const rejoined = (t, name) => t.until((n) => {
  const times = (what) => window.told.filter((x) => x === `${n} ${what}`).length;
  return times("の接続が切れた") === times("が戻った");
}, name);

async function sortie(ships) {
  for (const t of ships) {
    await t.drive(GUARD);
    await t.pick((await t.page.evaluate(() => window.orvelka.sheet.spec.rows.find((r) => r.id === "go" || r.id === "again").label)));
    await t.press("Enter");
  }
  await Promise.all(ships.map((t) => t.fighting()));
}

async function skirmish(ships) {
  await calm(ships[0]);
  await sortie(ships);
  for (const t of ships) await t.bot("dodge");
  await ships[0].frame(300);
}

async function same(ships) {
  const all = await Promise.all(ships.map((t) => t.settled()));
  const [a] = all;
  for (const [i, r] of all.entries()) must(JSON.stringify(r) === JSON.stringify(a), `結果が違う ${ships[0].name} ${JSON.stringify(a)} / ${ships[i].name} ${JSON.stringify(r)}`);
  must(a.split === false, `結果が割れた ${JSON.stringify(a)}`);
  return `${a.winner + 1}組 ${a.frames}F ${a.scores.join(" ")}`;
}

async function gauged(ships) {
  for (const t of ships) {
    await t.gauge();
    await t.bot();
  }
  return same(ships);
}

async function agree(ships) {
  const now = await Promise.all(ships.map((t) => t.page.evaluate(() => window.orvelka.shell.party.room.bout.phase(performance.now()))));
  const at = Math.ceil(Math.max(...now) / 60 + 10) * 60;
  await Promise.all(ships.map((t) => t.until((f) => window.orvelka.match.ended || window.orvelka.shell.party.room.bout.timeline.hashes.has(f), at)));
  if (await ships[0].page.evaluate(() => !!window.orvelka.match.ended)) return same(ships);
  const all = await Promise.all(ships.map((t) => t.page.evaluate((f) => {
    const { timeline, mended } = window.orvelka.shell.party.room.bout;
    return [mended, timeline.hashes.get(f)].join();
  }, at)));
  must(all.every((v) => v === `0,${all[0].split(",")[1]}`), `${at}Fの状態が違う ${all.join(" / ")}`);
  return `${at}Fの状態が${ships.length}人で一致`;
}

const scenes = {
  async room(opened) {
    const fleet = await fleetOf(opened);
    const more = { page: { context: { permissions: ["clipboard-read", "clipboard-write", "screen-wake-lock"] } } };
    const a = await found(fleet, "ミナミ", more);
    await a.choose("招待リンクをコピー");
    const link = await a.page.evaluate(() => navigator.clipboard.readText());
    must(link.endsWith(a.hash), `リンクが違う ${link}`);
    const b = await join(fleet, "カワセミ", a.hash, more);
    await crewed(a, 2);
    const awake = (t) => t.page.evaluate(() => window.orvelka.shell.vigil.lock?.released === false);
    for (const t of [a, b]) {
      must(await awake(t), "部屋にいるのに、画面が消える");
      const { crew } = await t.see();
      must(crew.includes("ミナミ") && crew.includes("カワセミ"), `名前が無い ${crew}`);
      const wires = await t.page.evaluate(() => window.wires);
      must(wires.every((w) => w.in.length), `相手の経路が届いていない ${JSON.stringify(wires)}`);
      must(await t.page.title() === "2人 ORVELKA", `タブの名前が違う ${await t.page.title()}`);
    }
    await b.pick("機体");
    await b.press("ArrowRight");
    must((await a.see()).veiled === 1, "相手の機体が見える");
    await b.choose("試合の決まり");
    must((await b.row()).off.includes("ミナミ"), "決まりを誰でも変えられる");
    await b.press("Escape");
    await b.at("room");
    await sortie([a, b]);
    for (const t of [a, b]) await t.bot();
    await a.frame(240);
    for (const t of [a, b]) {
      await t.press("Escape");
      await t.choose("試合を切り上げる");
    }
    for (const t of [a, b]) await t.at("room");
    await sortie([a, b]);
    const first = await same([a, b]);
    await sortie([a, b]);
    await b.frame(600);
    await b.press("Escape");
    await b.choose("部屋を出る");
    await b.at("online");
    await b.drive(2);
    must(!(await awake(b)), "部屋を出ても、画面が消えない");
    await a.hears("カワセミ が部屋を出た");
    const alone = await same([a]);
    for (const t of [a, b]) {
      const logs = await t.page.evaluate(() => window.orvelka.shell.logbook.pages());
      must(logs.length === 3 && logs.every((e) => e.mode === "online" && e.own.length === 1 && !JSON.stringify(e).includes("カワセミ")), `対戦ログが足りないか、名前が入っている ${JSON.stringify(logs.map((e) => ({ ...e, words: "" })))}`);
      const names = await t.page.evaluate(() => window.orvelka.save.replays.map((r) => Object.values(r.names).sort().join()));
      must(names.length === (t === a ? 2 : 1) && names.every((n) => n === "CPU,CPU,カワセミ,ミナミ"), `リプレイの名前が違う ${names}`);
      must(!logs.some(differs), `対戦ログを再計算すると違う結果になる ${logs.map(differs)}`);
    }
    return `${first} / ひとりで ${alone} / 切り上げ、完走、途中退室の対戦ログを再計算して一致`;
  },
  async idle(opened) {
    const { ships: [a, b] } = await gather(opened, ["カワセミ"]);
    await b.hide();
    await a.drive(GUARD);
    await a.choose("ジュンビ");
    await a.until(() => document.querySelector(".sheet h1").textContent.includes("あと"));
    await a.fighting();
    await a.bot();
    const end = await same([a, b]);
    await b.until(() => document.querySelector(".lead").textContent.includes("席を空けた"));
    await a.until(() => window.orvelka.shell.party.room.table.seats.filter((q) => q.no !== null).length === 1);
    const from = Date.now();
    await sortie([a]);
    return `${end}、次の試合は${Math.round((Date.now() - from) / 1000)}秒で始まる`;
  },
  async cut(opened) {
    const { fleet, ships: [a, b, gone] } = await gather(opened, ["カワセミ", "ツバメ"], TOUGH, 1);
    await skirmish([a, b, gone]);
    await b.stop();
    await a.hears("カワセミ の接続が切れた");
    await b.start();
    await a.hears("カワセミ が戻った");
    const { table: { no } } = await gone.see();
    await gone.page.close();
    opened.splice(opened.indexOf(gone), 1);
    await a.hears("ツバメ の接続が切れた");
    const c = await sail(fleet, "ツバメ", { page: { beside: gone } });
    await c.press("Enter");
    await c.at("home");
    await c.choose("ツウシンタイセン");
    await c.at("online");
    await c.choose(`${a.hash.slice(-6)} ニ モドル`);
    await c.fighting();
    must((await c.see()).table.no === no, "タブを閉じて戻ると、別の席に着く");
    await c.bot("dodge");
    await a.hears("ツバメ が戻った");
    await c.until(() => window.orvelka.match.huds[0].hint === "");
    for (const t of [a, b, c]) await t.bot();
    return agree([a, b, c]);
  },
  async host(opened) {
    const { fleet, ships: [a, b, c] } = await gather(opened, ["カワセミ", "ツバメ"]);
    await sortie([a, b, c]);
    for (const t of [a, b, c]) await t.bot();
    await a.frame(900);
    await a.ctx.close();
    opened.splice(opened.indexOf(a), 1);
    for (const t of [b, c]) await t.hears("ミナミ の接続が切れた");
    const first = await same([b, c]);
    const d = await join(fleet, "モズ", a.hash);
    for (const t of [b, c]) await crewed(t, 3);
    for (const t of [b, c]) await t.choose("部屋へ戻る");
    await sortie([b, c, d]);
    for (const t of [b, c, d]) await t.bot();
    return `${first} / 引き継いだ部屋で ${await same([b, c, d])}`;
  },
  async watch(opened) {
    const { fleet, ships: [a, b] } = await gather(opened, ["カワセミ"], TOUGH);
    const c = await sail(fleet, "ツバメ", { hash: a.hash });
    await skirmish([a, b]);
    await enter(c);
    await c.at("room");
    await c.drive(4);
    await c.pick("シアイ ヲ ミル");
    await c.press("Enter");
    await c.fighting();
    await c.press("ArrowRight");
    await c.until(() => document.querySelector(".booth.open")?.textContent.includes("視点"));
    await c.press("Escape");
    await c.choose("部屋へ戻る");
    await c.at("room");
    await c.pick("シアイ ヲ ミル");
    await c.press("Enter");
    await c.fighting();
    for (const t of [a, b]) await t.bot();
    return agree([a, b, c]);
  },
  async couch(opened) {
    const fleet = await fleetOf(opened);
    const a = await found(fleet, "ミナミ", { save: { online: { name: "ミナミ", hands: 2 }, last: { me: -1, mate: -1, devA: 1, devB: 2 } } });
    const b = await join(fleet, "カワセミ", a.hash);
    await crewed(a, 2);
    const aboard = (t) => t.page.evaluate(() => window.orvelka.match.cfg.setup.slots.slice(0, 2).map((s) => s.machine));
    await a.drive(80);
    await sortie([a, b]);
    must((await a.page.evaluate(() => window.orvelka.match.huds.length)) === 2, "画面が分かれない");
    const was = await aboard(a);
    for (const t of [a, b]) await t.bot();
    const end = await same([a, b]);
    await sortie([a, b]);
    const [is, seen] = [await aboard(a), await aboard(b)];
    must(is.join() === seen.join() && is.every((m, i) => m !== was[i]), `ランダムの機体が ${was} の次に ${is}、相手の画面で ${seen}`);
    return `${end}、ランダムの機体は ${was} の次に ${is}`;
  },
  async away(opened) {
    const { ships: [a, b] } = await gather(opened, ["カワセミ"]);
    await skirmish([a, b]);
    await b.hide();
    await a.frame(1200);
    await b.until(() => {
      const { bout } = window.orvelka.shell.party.room;
      return bout.phase(performance.now()) - bout.timeline.head < 30;
    });
    await rejoined(a, "カワセミ");
    await b.show();
    await a.page.evaluate(() => {
      dispatchEvent(new Event("blur"));
      document.dispatchEvent(new Event("fullscreenchange"));
    });
    await a.press("Escape");
    await a.at("pause");
    await a.page.keyboard.down("KeyW");
    const from = (await a.see()).bout.phase + 10;
    await a.frame(from + 80);
    const words = await a.page.evaluate((f) => {
      const { bout } = window.orvelka.shell.party.room;
      return Array.from({ length: 60 }, (_, i) => bout.said[bout.mine[0]].at(f + i));
    }, from);
    must(words.includes(5) && words.every((w) => w === 5 || w < 0), `メニューの操作が試合に入った ${words}`);
    await a.page.keyboard.up("KeyW");
    for (const t of [a, b]) await t.bot();
    const end = await same([a, b]);
    const { rows } = await a.see();
    must(rows[0].startsWith("again|") && rows.at(-1).startsWith("quit|"), `結果の行 ${rows}`);
    return `${end}（片方はメニューを開いたまま）`;
  },
  async storm(opened) {
    const { ships: [a, b, c] } = await gather(opened, ["カワセミ", "ツバメ"]);
    await a.page.waitForTimeout(3000);
    await sortie([a, b, c]);
    const end = await gauged([a, b, c]);
    for (const t of [a, b, c]) console.log(t.name, JSON.stringify(await t.tally()), (await t.told()).slice(2).join(" "));
    return end;
  },
  async sever(opened) {
    const fleet = await fleetOf(opened);
    const a = await found(fleet, "ミナミ");
    const b = await join(fleet, "カワセミ", a.hash);
    const c = await join(fleet, "ツバメ", a.hash);
    await crewed(a, 3);
    await sortie([a, b, c]);
    for (const t of [a, b, c]) {
      await t.track();
      await t.bot();
    }
    await a.frame(600);
    for (const [n, name, seconds] of [[2, "カワセミ", 3], [1, "ミナミ", 3], [3, "ツバメ", 12]]) {
      const from = await c.page.evaluate(() => window.told.length);
      cut(n, seconds);
      const stayed = [a, b, c].filter((t) => t.name !== name);
      await stayed[0].hears(`${name} の接続が切れた`);
      await stayed[0].hears(`${name} が戻った`);
      await a.page.waitForTimeout(2000);
      const returned = await Promise.all(stayed.map((t) => t.page.evaluate(() => window.returned)));
      console.log(name, seconds, returned, JSON.stringify((await c.told()).slice(from)));
      must(!returned.some((v) => v > 15), `${name} の回線が切れて、ほかの人の試合が ${returned} コマ巻き戻った`);
      for (const t of [a, b, c]) await t.page.evaluate(() => (window.returned = 0));
    }
    return same([a, b, c]);
  },
  async blackout(opened) {
    const fleet = await fleetOf(opened);
    const a = await found(fleet, "ミナミ", TOUGH);
    await calm(a, true);
    const b = await join(fleet, "カワセミ", a.hash, TOUGH);
    await crewed(a, 2);
    await sortie([a, b]);
    for (const t of [a, b]) await t.bot("dodge");
    await a.frame(300);
    const back = [];
    for (const [k, plan] of (process.env.BLACKOUT ?? "15,25t").split(",").entries()) {
      const seconds = parseFloat(plan);
      cut(2, seconds);
      if (plan.endsWith("t")) sunder(2);
      const until = Date.now() + seconds * 1000;
      await a.hears("カワセミ の接続が切れた", k + 1);
      await a.until((n) => window.told.filter((x) => ["カワセミ が戻った", "カワセミ が部屋に入った"].includes(x)).length > n, k + 1);
      const over = (await a.see()).match.over > 0;
      back.push(`${plan} ${((Date.now() - until) / 1000).toFixed(1)}${over ? "（相手の試合は終わっていた）" : ""}`);
      console.log(back.at(-1), JSON.stringify(await b.page.evaluate(() => window.wires.map((w) => ({ made: w.made, told: w.told, ice: w.ice })))), (await b.told()).join(" "));
      if (over) break;
      await a.page.waitForTimeout(3000);
    }
    for (const t of [a, b]) await t.bot();
    const { hash } = await a.settled();
    await b.until((h) => window.orvelka.match?.ended?.hash === h, hash);
    return `${await same([a, b])} 回線が戻ってから席に戻るまで ${back.join("、")}`;
  },
  async bridge(opened) {
    const fleet = await fleetOf(opened);
    const a = await found(fleet, "ミナミ");
    const b = await sail(fleet, "カワセミ", { hash: a.hash });
    cut(1, 3600, [2]);
    await b.press("Enter");
    await b.at("online");
    await b.press("Enter");
    for (const t of [a, b]) await t.until(() => window.orvelka.shell.party.trouble === "own" && document.querySelector(".warn")?.textContent.includes("3人目を招く"));
    const c = await join(fleet, "ツバメ", a.hash);
    await b.stage("in");
    for (const t of [a, b, c]) await crewed(t, 3);
    for (const t of [a, b]) await t.until(() => !document.querySelector(".warn") && document.querySelector(".ties")?.textContent.includes("人づて"));
    await sortie([a, b, c]);
    const end = await gauged([a, b, c]);
    for (const t of [a, b, c]) console.log(t.name, JSON.stringify(await t.tally()));
    return end;
  },
  async crossing(opened) {
    const ships = await convoy(opened, async (fleet, name) => {
      const t = await (BARE ? row(opened, name, NAMES) : sail(fleet, name));
      if (!BARE) {
        await t.press("Enter");
        await t.at("home");
      }
      const from = Date.now();
      if (!BARE) await berth(t, codeOf(CROSSING), name === NAMES[0]);
      await t.until(([n, most]) => {
        const { room, trouble } = window.orvelka.shell.party;
        window.barred = ["own", "far", "direct"].includes(trouble) ? window.barred || performance.now() : Number.NaN;
        return (room?.me && room.table.members.length === n) || performance.now() - window.barred > most;
      }, [NAMES.length, LIMIT]);
      const { trouble } = await t.see();
      must(!trouble, `回線が直接の通信を通さない組だった（原因は${{ own: "自分の側", far: "相手の側" }[trouble] ?? "わからない"}）`);
      console.log(name, `${Math.round((Date.now() - from) / 1000)}秒で相手とつながった`, JSON.stringify(await t.page.evaluate(() => window.orvelka.shell.party.span.relays)), ...(await t.lines()));
      await t.page.waitForTimeout(3000);
      return t;
    });
    await (BARE ? ships[0].fighting() : sortie(ships));
    const end = await gauged(ships);
    for (const t of ships) {
      console.log(t.name, JSON.stringify(await t.tally()), (await t.told()).join(" "));
      const { open, all } = await t.page.evaluate(() => window.orvelka.shell.party.span.relays);
      const dry = t.errors.filter((e) => e.includes("wss://"));
      console.log(t.name, `中継 ${open}/${all}`, ...dry);
      must(open * 2 > all, "中継の半分以上につながらない");
      t.errors.splice(0, t.errors.length, ...t.errors.filter((e) => !dry.includes(e)));
    }
    return end;
  },
  async meet(opened) {
    const ships = await convoy(opened, async (fleet, name) => {
      const t = await sail(fleet, name);
      t.lanes = new Map();
      t.page.on("websocket", (ws) => {
        const lane = { sent: 0, got: 0, bad: new Set() };
        t.lanes.set(new URL(ws.url()).host, lane);
        ws.on("framesent", ({ payload }) => (lane.sent += String(payload).startsWith('["EVENT"') ? 1 : 0));
        ws.on("framereceived", ({ payload }) => {
          const [kind, a, ok, why] = JSON.parse(String(payload));
          if (kind === "EVENT") lane.got++;
          else if (kind === "OK" && !ok) lane.bad.add(why);
          else if (kind === "NOTICE") lane.bad.add(a);
          else if (kind === "CLOSED") lane.bad.add(ok);
        });
      });
      await t.press("Enter");
      await t.at("home");
      return t;
    });
    const from = Number(START) * 1000 || Date.now() + 5000;
    const rest = (until) => new Promise((done) => setTimeout(done, Math.max(0, until - Date.now())));
    const tally = { つながった: 0, 回線が通さない: 0, わからない: 0 };
    for (let k = 0; k < Number(ROUNDS); k++) {
      const at = from + k * ROUND;
      if (at < Date.now()) continue;
      const late = LATE[k % LATE.length];
      const both = at + late * 1000;
      await Promise.all(ships.map(async (t) => {
        const first = t.name === NAMES[0];
        await rest(first ? at : both);
        t.lanes.clear();
        await t.page.evaluate(() => {
          window.wires.length = 0;
          window.since = performance.now();
        });
        await berth(t, codeOf(`${CROSSING} ${k}`), first);
        const blamed = t.page.waitForFunction(() => ["own", "far"].includes(window.orvelka.shell.party?.trouble), null, { timeout: both + LIMIT - Date.now(), polling: 50 }).then(() => ((Date.now() - both) / 1000).toFixed(1), () => null);
        const met = await t.page.waitForFunction((n) => window.orvelka.shell.party?.room?.table?.members.length === n && window.orvelka.shell.party.room.me, NAMES.length, { timeout: both + LIMIT - Date.now(), polling: 50 }).then(() => true, () => false);
        const took = ((Date.now() - both) / 1000).toFixed(1);
        const { fatal, stage, trouble, relays, unmet, lead, warn } = await t.see();
        console.log(t.name, `${late}秒ずらす`, met ? `${took}秒でつながった ${await t.lines()}` : `つながらない。原因が出たのは${await blamed}秒 ${JSON.stringify({ fatal, stage, trouble, unmet, lead, warn })}`, `中継 ${relays?.open}/${relays?.all}`, [...t.lanes].map(([host, l]) => `${host} 送${l.sent} 受${l.got}${l.bad.size ? ` ${[...l.bad]}` : ""}`).join("、"));
        console.log(t.name, "回線", JSON.stringify(await t.page.evaluate(() => window.wires)));
        tally[met ? "つながった" : ["own", "far"].includes(trouble) ? "回線が通さない" : "わからない"]++;
      }));
      await rest(both + LIMIT + 1000);
      for (const t of ships) await t.page.evaluate(() => window.orvelka.shell.leaveRoom());
    }
    for (const t of ships) t.errors.splice(0, t.errors.length, ...t.errors.filter((e) => !e.includes("wss://")));
    const said = Object.entries(tally).map(([what, n]) => `${what} ${n}回`).join("、");
    must(tally.つながった + tally.回線が通さない && !tally.わからない, said);
    return said;
  },
  async barred(opened) {
    const { url, publish, close } = await site();
    await publish(1);
    const fleet = await fleetOf(opened);
    const a = await found({ ...fleet, url }, "ミナミ");
    const b = await sail(fleet, "カワセミ", { hash: a.hash });
    await b.page.route("**/*.html", (r) => r.fulfill({ status: 404 }));
    await visit(b);
    await b.stage("refused");
    await b.until(() => document.querySelector(".warn")?.textContent.includes("ゲームのバージョンが、部屋の人と違う"));
    must(b.errors.splice(0).every((e) => e.includes("404")), "ほかのエラーがある");
    const lost = await sail({ ...fleet, harbor: new Harbor() }, "ツバメ", { hash: "#room=ABCDEF" });
    await visit(lost);
    await lost.until(() => document.querySelector(".warn")?.textContent.includes("この番号の部屋は開いていない"));
    await lost.choose("この番号で部屋を開く");
    await lost.stage("in");
    const shut = new Harbor();
    shut.close();
    const dry = await sail({ ...fleet, harbor: shut }, "モズ", { hash: "#room=ABCDEF" });
    await visit(dry);
    await dry.until(() => document.querySelector(".warn")?.textContent.includes("中継サーバーにつながらない"));
    await close();
    return "バージョン違い、相手なし、中継なしを画面で伝える";
  },
  async edition(opened) {
    const { url, publish, close } = await site();
    await publish(1);
    const fleet = { ...(await fleetOf(opened, 1)), url };
    const a = await found(fleet, "ミナミ", TOUGH);
    const c = await sail(fleet, "ツバメ");
    await publish(2);
    const b = await sail(fleet, "カワセミ", { hash: a.hash });
    await visit(b);
    await b.again();
    await b.stage("in");
    await crewed(a, 2);
    await skirmish([a, b]);
    await b.reload();
    await b.again();
    await b.fighting();
    for (const t of [a, b]) await t.bot();
    const end = await agree([a, b]);
    await make(c);
    await c.again();
    await c.stage("in");
    const all = await Promise.all([a, b, c].map((t) => t.page.evaluate(() => [window.orvelka.shell.party.room.options.rev, location.pathname].join(" "))));
    must(all.join() === "1 /,1 /,2 /", `バージョンか番地が違う ${all}`);
    await close();
    return `公開の前の部屋に、公開の後に開いた人が入り、途中で読み直しても戻って ${end}。前から開いていた人が作る部屋は新しいバージョン`;
  },
};

if (!CROSSING) {
  delete scenes.crossing;
  delete scenes.meet;
}
if (strait) delete scenes.edition;
else {
  delete scenes.blackout;
  delete scenes.sever;
  delete scenes.bridge;
}
const ok = await runAll(scenes, only, Number(process.env.WIDTH ?? 1), () => undefined);
for (const b of hulls.values()) await (await b).close();
strait?.stdin.end();
await server.close();
process.exit(ok ? 0 : 1);

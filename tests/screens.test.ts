import { beforeAll, describe, expect, it } from "vitest";
import { Cpu } from "../src/ai/cpu.ts";
import { COURSES } from "../src/app/course.ts";
import { type Cue, Devices, type Intent, type KeyPress, type PadLike } from "../src/app/devices.ts";
import { ANY, type Form, formOf } from "../src/app/form.ts";
import { Ledger } from "../src/app/ledger.ts";
import type { MatchConfig } from "../src/app/match.ts";
import { type Frame, Menu } from "../src/app/menu.ts";
import { REV } from "../src/app/rev.ts";
import { type SaveData, type SavedReplay, packWords, parse, trim } from "../src/app/save.ts";
import type { App, Desk } from "../src/app/screens/app.ts";
import { measured } from "../src/app/screens/bench.ts";
import { drilled } from "../src/app/screens/drills.ts";
import { home, title } from "../src/app/screens/home.ts";
import { pause } from "../src/app/screens/pause.ts";
import { type Outcome, result } from "../src/app/screens/result.ts";
import { setup } from "../src/app/screens/setup.ts";
import { Training } from "../src/app/training.ts";
import { STAGES } from "../src/sim/stage.ts";
import { createWorld } from "../src/sim/state.ts";
import { hashWorld, stepWorld } from "../src/sim/world.ts";
import { MACHINES } from "../src/tuning.ts";
import { spread } from "../src/ui/why.ts";

function fight(cfg: MatchConfig, frames = 700): Outcome {
  const w = createWorld({ ...cfg.setup, frames });
  const minds = w.fighters.map((f) => new Cpu(f.slot, 3, cfg.setup.seed));
  const ledger = new Ledger();
  const tracks: number[][] = [[], [], [], []];
  while (!w.over) {
    const words = [0, 1, 2, 3].map((s) => minds.find((m) => m.slot === s)?.think(w) ?? 5);
    words.forEach((v, i) => tracks[i]!.push(v));
    ledger.before(w);
    stepWorld(w, words);
    ledger.after(w);
  }
  const replay: SavedReplay = { name: "2対2 塩の原", at: 1, setup: cfg.setup, words: packWords(tracks), frames: w.frame, hash: hashWorld(w), winner: w.winner, seat: cfg.humans[0]?.slot ?? cfg.setup.slots.findIndex((s) => s), rev: REV, kept: false };
  return {
    cfg, seats: cfg.humans.length ? cfg.humans.map((h) => h.slot) : [cfg.setup.slots.findIndex((s) => s)], ledger, world: w,
    ended: { winner: w.winner, frames: w.frame, hash: replay.hash, replay, fighters: w.fighters.map((f) => ({ slot: f.slot, machine: f.machine, dealt: f.dealt, kills: f.kills, deaths: f.deaths, team: f.team })) },
  };
}

const PAD: PadLike = { id: "Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)", index: 0, connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };

class Stage implements App {
  readonly save: SaveData = parse(null);
  readonly form: Form = formOf({});
  readonly menu = new Menu(() => undefined);
  readonly devices: Devices;
  readonly desk: Desk;
  readonly visited = new Set<string>();
  readonly played: string[] = [];
  readonly pads: PadLike[] = [];
  private hear: Record<string, (e: KeyPress) => void> = {};
  private lobby: Frame[] = [];
  private bout: MatchConfig | null = null;
  private report: Frame[] | null = null;
  private n = 1;
  blocked = false;
  silent = false;
  now = 0;
  picked = "";
  stood = NaN;

  constructor(private shows: (cfg: MatchConfig) => Outcome, readonly random: () => number) {
    this.devices = new Devices(this.save.bindings, { listen: (t, f) => (this.hear[t] = f), pads: () => this.pads });
    let full = false;
    this.desk = {
      get full() { return full; }, canFull: true, gesture: () => this.random() < 0.8, fullscreen: (on) => { full = on; }, download: () => undefined, pickFile: (done) => done(this.picked), copy: () => Promise.resolve(true),
    };
    this.menu.put([title(this)]);
  }
  key(code: string): void {
    const e = { code, key: "", repeat: false, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, timeStamp: 0, preventDefault: () => undefined };
    this.hear["keydown"]!(e);
    this.hear["keyup"]!(e);
  }
  blip(): void {}
  volume(): void {}
  regrade(): void {}
  pose(): void {}
  show(m: number): void {
    expect(MACHINES[m]).toBeDefined();
  }
  stand(k: number): void {
    expect(k === ANY || STAGES[k]).toBeTruthy();
    this.stood = k;
  }
  keep(): void {
    this.save.last = { ...this.form };
  }
  seed(): number {
    return this.n++;
  }
  wipe(): void {
    this.visited.add("wipe");
    this.menu.put([title(this)]);
  }
  play(cfg: MatchConfig): void {
    expect(cfg.setup.slots.some((s) => s && !MACHINES[s.machine])).toBe(false);
    this.played.push(cfg.clip ? "clip" : (cfg.drill ?? cfg.kind ?? cfg.mode));
    const frames = this.menu.take();
    if (cfg.clip) this.report ??= frames;
    else if (!this.bout) this.lobby = frames;
    if (cfg.clip) return this.menu.put(this.report!);
    this.report = null;
    this.bout = cfg;
    const training = cfg.mode === "training" && !cfg.drill ? new Training(0, 2) : null;
    if (this.random() < 0.4) return this.menu.put([pause(this, { cfg, training, speed: 1, resetTraining: () => undefined })]);
    if (cfg.drill) return this.menu.put([drilled(this, cfg.drill)]);
    if (training) return this.leave("setup");
    const o = this.shows(cfg);
    if (cfg.mode !== "replay") this.save.replays = trim([{ ...o.ended.replay, at: this.n++ }, ...this.save.replays]);
    this.menu.put([result(this, { ...o, cfg })]);
  }
  again(): void {
    this.play(this.bout!);
  }
  resume(): void {
    this.leave("setup");
  }
  leave(page: string, at = ""): void {
    const k = this.lobby.findIndex((f) => f.page.id === page);
    const frames = k >= 0 ? this.lobby.slice(0, k + 1) : [{ page: home(this), at: page }];
    if (at) frames.at(-1)!.at = at;
    this.bout = null;
    this.report = null;
    this.menu.put(frames);
  }
  measure(): void {
    this.lobby = this.menu.take();
    this.menu.put([measured(this, { rows: [["平均", "60.0 FPS"]], verdict: "60fps を保てている", meanFps: 60, lowFps: 58, gpuMs: 3, frames: 10, adapter: "x" })]);
  }
  tick(cues: Cue[]): void {
    this.now += 200;
    this.devices.poll(this.now);
    if (this.menu.page === "title") {
      if (cues.length) this.menu.put([home(this)]);
    } else if (!this.devices.waiting) this.menu.feed(cues, this.now);
    this.devices.settle();
  }
}

const outcomes: Outcome[] = [];
beforeAll(() => {
  const s = (machine: number) => ({ machine, burst: 0 as const });
  for (const [k, slots] of [[s(0), s(1), s(2), s(3)], [s(1), s(0), s(4), s(5)], [s(2), null, s(6), null]].entries()) outcomes.push(fight({ setup: { stage: k, seed: 5 + k, slots }, humans: [{ slot: 0, devices: ["keysA"] }], levels: [], mode: "battle" }));
});
const shows = (cfg: MatchConfig): Outcome => {
  const o = outcomes[cfg.setup.slots[1] ? cfg.setup.seed % 2 : 2]!;
  const seats = cfg.humans.length ? cfg.humans.map((h) => h.slot) : [0];
  return { ...o, seats, ended: { ...o.ended, winner: cfg.setup.seed % 3 } };
};

function sound(s: Stage): void {
  const { menu } = s;
  const spec = menu.spec;
  const bad = (why: string): never => {
    throw new Error(`${menu.path.join(">")} ${menu.row?.id}: ${why}`);
  };
  if (!spec) return bad("画面が消えた");
  if (menu.page === "title") return;
  if (!menu.row) bad("選んでいる行が無い");
  if (new Set(spec.rows.map((r) => r.id)).size !== spec.rows.length) bad("行の id が重なっている");
  if (spec.rows.some((r) => !r.label)) bad("名前の無い行がある");
  if (!menu.hints().some((h) => h.on === "back" || (h.on === "ok" && menu.armed))) bad("戻れない");
  if (menu.hints().length > 3) bad("操作の案内が4つ以上ある");
  const said = [spec.title, spec.lead, spec.top, spec.body, menu.word, ...spec.rows.flatMap((r) => [r.label, r.sub, r.lead, r.head, r.off, r.value?.()]), (menu.row!.panel ?? spec.panel)?.()?.html];
  for (const t of said) if (/undefined|NaN|\[object|Infinity/.test(t ?? "")) bad(t!);
}

describe("全ての画面", () => {
  it("でたらめに3万回操作しても、行き止まり、壊れた表示、読み直すと変わる保存が無い", () => {
    let n = 7;
    const random = (): number => ((n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0) / 2 ** 32;
    const s = new Stage(shows, random);
    const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!;
    const went: Intent[] = ["down", "down", "down", "up", "left", "right", "right", "ok", "ok", "ok", "back", "start"];
    const pages = new Set<string>();
    const rows = new Set<string>();
    for (let i = 0; i < 30000; i++) {
      const { menu } = s;
      const spec = menu.spec!;
      const dice = random();
      if (s.devices.waiting) {
        if (dice < 0.5) s.key(pick(["KeyJ", "KeyM", "Digit7", "Escape", "KeyW", "ShiftLeft", "Enter"]));
        s.tick([]);
      } else if (dice < 0.75) s.tick([{ go: pick(went), again: random() < 0.1 }]);
      else if (dice < 0.77) {
        if (s.pads.length) s.pads.length = 0;
        else s.pads.push({ ...PAD, buttons: PAD.buttons.map((b, k) => (k === 3 ? { pressed: true, value: 1 } : b)) });
        s.tick([]);
      } else if (dice < 0.78) {
        const r = pick(outcomes).ended.replay;
        s.picked = pick(["", "{", "null", '{"a":1}', JSON.stringify(r), JSON.stringify({ ...r, at: i }), JSON.stringify({ ...r, rev: 0 }), JSON.stringify({ ...r, words: "??" })]);
      } else if (spec.rows.length) {
        const at = Math.floor(random() * spec.rows.length);
        const r = spec.rows[at]!;
        if (dice < 0.84) menu.hover(at);
        else if (dice < 0.96) menu.press(at, pick(["row", "row", "less", "more"]));
        else if (r.gauge) menu.slide(at, random() * 1.4 - 0.2);
        else if (menu.row?.table) menu.choose(pick(menu.row.table.columns.flat()));
        s.tick([]);
      } else s.tick([{ go: "ok", again: false }]);
      sound(s);
      if (menu.page) pages.add(menu.page);
      if (menu.row) rows.add(`${menu.page}/${menu.row.id}`);
      if (i % 50) continue;
      expect(formOf({ ...s.form })).toEqual(s.form);
      expect(parse(JSON.parse(JSON.stringify(s.save)))).toEqual(JSON.parse(JSON.stringify(s.save)));
    }
    expect([...pages].sort()).toEqual(["bench", "binds", "courses", "drilled", "drills", "guide", "home", "pause", "replay", "replays", "result", "settings", "setup", "title"]);
    expect(new Set(s.played)).toEqual(new Set([...s.played, "tag", "solo", "pair", "training", "replay", "clip"]));
    expect(s.visited.has("wipe")).toBe(true);
    expect(rows.size).toBeGreaterThan(120);
  }, 60000);
});

describe("背景のステージ", () => {
  it("選んだステージと、コースで選んだ戦いのステージになる", () => {
    const s = new Stage(shows, () => 0.5);
    s.form.stage = 2;
    s.menu.open(setup(s, "tag"));
    expect(s.stood).toBe(2);
    s.menu.spec!.rows.find((r) => r.id === "stage")!.table!.pick(1);
    expect([s.stood, s.form.stage, s.save.last.stage]).toEqual([1, 1, 1]);
    s.menu.open(setup(s, "course"));
    expect(s.stood).toBe(COURSES[0]!.legs[0]!.stage);
    s.save.course[COURSES[0]!.id] = 3;
    s.menu.refresh();
    s.menu.spec!.rows.find((r) => r.id === "leg")!.table!.pick(2);
    expect(s.stood).toBe(COURSES[0]!.legs[2]!.stage);
  });
});

describe("戦力の移り変わりの図", () => {
  it("近い時刻どうしの文字も、離して図の中に収める", () => {
    for (const at of [[], [5], [100, 104, 109], [398, 400, 419], [0, 1, 2], [20, 200, 380]]) {
      const x = spread(at);
      expect(x.length).toBe(at.length);
      for (const [i, v] of x.entries()) {
        expect(v).toBeGreaterThanOrEqual(20);
        expect(v).toBeLessThanOrEqual(400);
        if (i) expect(v - x[i - 1]!).toBeGreaterThanOrEqual(50);
      }
    }
    expect(spread([20, 200, 380])).toEqual([20, 200, 380]);
  });
});

describe("止めない試合", () => {
  const rig = () => {
    const s = new Stage(shows, () => 0.5);
    const did: string[] = [];
    const cfg: MatchConfig = { ...outcomes[0]!.cfg, live: { state: () => "", sure: "相手の勝ちになる", leave: () => did.push("leave"), rows: () => [{ id: "rematch", label: "もう一度", act: () => did.push("rematch") }] } };
    return { s, did, cfg };
  };
  const press = (s: Stage, ...list: Intent[]): void => list.forEach((go) => {
    for (let i = 0; i < 3; i++) s.tick([]);
    s.tick([{ go, again: false }]);
  });

  it("メニューにやり直しと編成が無く、抜けるには2回押す", () => {
    const { s, did, cfg } = rig();
    s.menu.put([pause(s, { cfg, training: null, speed: 1, resetTraining: () => undefined })]);
    expect(s.menu.spec!.rows.map((r) => r.id)).toEqual(["resume", "guide", "settings", "quit"]);
    press(s, "up", "ok");
    expect(did).toEqual([]);
    press(s, "ok");
    expect(did).toEqual(["leave"]);
    sound(s);
  });

  it("結果には部屋が渡した行と抜ける行が並び、戻るでは抜けない", () => {
    const { s, did, cfg } = rig();
    s.menu.put([result(s, { ...outcomes[0]!, cfg })]);
    const ids = s.menu.spec!.rows.map((r) => r.id);
    expect(ids[0]).toBe("rematch");
    expect(ids.at(-1)).toBe("quit");
    expect(ids).not.toContain("setup");
    press(s, "back");
    expect(s.menu.page).toBe("result");
    press(s, "ok");
    expect(did).toEqual(["rematch"]);
  });
});

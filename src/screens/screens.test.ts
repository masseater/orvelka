import { beforeAll, describe, expect, it } from "vite-plus/test";
import { Cpu } from "#/ai/index.ts";
import { Devices, type Cue, type Intent, type KeyPress, type PadLike } from "#/controls/index.ts";
import { Network, Player, connection } from "#/loopback/index.ts";
import { Endless } from "#/match/index.ts";
import { ROSTER } from "#/mech/index.ts";
import { Menu, type Frame, type Row } from "#/menu/index.ts";
import { ANY } from "#/net/index.ts";
import { Party } from "#/online/index.ts";
import { Ledger, lessonOf } from "#/records/index.ts";
import { REV, packWords, trim, type SavedReplay } from "#/replay/index.ts";
import { saveOf, type SaveData } from "#/save/index.ts";
import { ST, createWorld, hashWorld, stepWorld, type Slot } from "#/sim/index.ts";
import {
  COURSES,
  Lots,
  formOf,
  sortie,
  type Form,
  type Kind,
  type Live,
  type MatchConfig,
} from "#/sortie/index.ts";
import { Training } from "#/training/index.ts";
import { CARDS, MACHINES, STAGES } from "#/tuning/index.ts";
import { techOf } from "#/techniques.ts";
import type { App, Desk, Showing } from "./app.ts";
import { measured } from "./bench.ts";
import { fallsOf } from "./board.ts";
import { commandsHtml } from "./commands.ts";
import { drilled, drills } from "./drills.ts";
import { guide } from "./guide.ts";
import { home } from "./home.ts";
import { onlineMatch } from "./live.ts";
import { online } from "./online.ts";
import { pause } from "./pause.ts";
import { replayId, replays, toReplay } from "./replays.ts";
import { result, type Outcome } from "./result.ts";
import { handsOf, matchHands, room } from "./room.ts";
import { settings } from "./settings.ts";
import { setup } from "./setup.ts";
import { title } from "./title.ts";
import { spread, stretches } from "./tide.ts";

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
  const replay: SavedReplay = {
    name: "2対2 塩の原",
    at: 1,
    setup: cfg.setup,
    words: packWords(tracks),
    frames: w.frame,
    hash: hashWorld(w),
    winner: w.winner,
    seat: cfg.humans[0]?.slot ?? cfg.setup.slots.findIndex((s) => s),
    rev: REV,
    kept: false,
  };
  return {
    cfg,
    ledger,
    world: w,
    ended: {
      winner: w.winner,
      frames: w.frame,
      hash: replay.hash,
      replay,
      fighters: w.fighters.map((f) => ({
        slot: f.slot,
        machine: f.machine,
        dealt: f.dealt,
        kills: f.kills,
        deaths: f.deaths,
        team: f.team,
      })),
    },
  };
}

const PAD: PadLike = {
  id: "Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)",
  index: 0,
  connected: true,
  mapping: "standard",
  axes: [0, 0, 0, 0],
  buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
};

class Stage implements App {
  private shows: (cfg: MatchConfig) => Outcome;
  readonly random: () => number;
  readonly save: SaveData = saveOf(null);
  readonly logbook = {
    count: 2,
    endless: 0,
    blocked: false,
    pages: () => Promise.resolve([...this.save.replays]),
  };
  endless: Endless | null = null;
  readonly form: Form = formOf({});
  readonly lots: Lots;
  readonly menu = new Menu(() => undefined);
  readonly devices: Devices;
  readonly desk: Desk;
  readonly studio: App["studio"] = {
    able: true,
    busy: false,
    part: 0,
    left: 0,
    stop: () => undefined,
    start: () => Promise.resolve(null),
  };
  readonly visited = new Set<string>();
  readonly played: string[] = [];
  readonly bouts: MatchConfig[] = [];
  readonly pads: PadLike[] = [];
  private hear: Record<string, (e: KeyPress) => void> = {};
  private lobby: Frame[] = [];
  private bout: MatchConfig | null = null;
  private report: Frame[] | null = null;
  private n = 1;
  readonly network = new Network(5, { delay: 20, jitter: 5, loss: 0.02, duplicated: 0 });
  party: Party | null = null;
  blocked = false;
  silent = false;
  emulated = false;
  scale = 1;
  now = 0;
  encore = 0;
  picked = "";
  stood = NaN;
  shown = NaN;
  performed: Showing | null = null;

  constructor(shows: (cfg: MatchConfig) => Outcome, random: () => number) {
    this.shows = shows;
    this.random = random;
    this.lots = new Lots(() => this.save.lots, random);
    this.devices = new Devices(this.save.bindings, {
      listen: (t, f) => (this.hear[t] = f),
      pads: () => this.pads,
    });
    let full = false;
    this.desk = {
      get full() {
        return full;
      },
      canFull: true,
      gesture: () => this.random() < 0.8,
      fullscreen: (on) => {
        full = on;
      },
      download: () => undefined,
      page: "https://example.test/orvelka/",
      pickFile: (done) => done(this.picked),
      copy: () => Promise.resolve(true),
      reload: () => undefined,
      slim: false,
      tall: false,
    };
    this.menu.put([title(this)]);
  }
  key(code: string): void {
    const e = {
      code,
      key: "",
      repeat: false,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      shiftKey: false,
      timeStamp: 0,
      preventDefault: () => undefined,
    };
    this.hear["keydown"]!(e);
    this.hear["keyup"]!(e);
  }
  blip(): void {}
  suit(): void {}
  sample(): void {}
  regrade(): void {}
  pose(): void {}
  show(m: number): void {
    expect(m === ANY || MACHINES[m]).toBeTruthy();
    this.shown = m;
  }
  perform(show: Showing): void {
    this.performed = show;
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
    this.played.push(cfg.live ? "live" : cfg.clip ? "clip" : (cfg.drill ?? cfg.kind ?? cfg.mode));
    this.bouts.push(cfg);
    const frames = this.menu.take();
    if (cfg.clip) this.report ??= frames;
    else if (!this.bout) this.lobby = frames;
    if (cfg.clip) return this.menu.put(this.report!);
    this.report = null;
    this.bout = cfg;
    const training = cfg.mode === "training" && !cfg.drill ? new Training(0, 2) : null;
    if (this.random() < 0.4)
      return this.menu.put([
        pause(this, { cfg, training, speed: 1, resetTraining: () => undefined }),
      ]);
    if (cfg.drill) return this.menu.put([drilled(this, cfg.drill)]);
    if (training) return this.leave("setup");
    const o = this.shows(cfg);
    if (cfg.mode !== "replay")
      this.save.replays = trim([{ ...o.ended.replay, at: this.n++ }, ...this.save.replays]);
    this.menu.put([result(this, { ...o, cfg })]);
  }
  playEndlessly(): void {
    this.played.push("endless");
    const endless = new Endless({ ...this.form }, this.seed(), {
      add: () => Promise.resolve(),
      draw: () => Promise.resolve(),
    });
    for (let i = this.n % 40; i > 0; i--) {
      const { next: cfg } = endless;
      endless.write({
        cfg,
        world: { frame: 60 },
        ended: { frames: 60, winner: cfg.setup.seed % 3 },
        frames: null,
      });
    }
    this.endless = endless;
    this.bout = endless.next;
    this.lobby = this.menu.take();
    this.menu.put([
      pause(this, { cfg: this.bout, training: null, speed: 1, resetTraining: () => undefined }),
    ]);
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
    this.party?.leaveBout();
    this.endless = null;
    this.bout = null;
    this.report = null;
    this.menu.put(frames);
  }
  measure(): void {
    this.lobby = this.menu.take();
    this.menu.put([
      measured(this, {
        rows: [["平均", "60.0 FPS"]],
        steady: true,
        meanFps: 60,
        lowFps: 58,
        gpuMs: 3,
        frames: 10,
        adapter: "x",
      }),
    ]);
  }
  lastRoom = "";
  returnRoom(): void {
    this.enterRoom(this.lastRoom, true);
  }
  enterRoom(code: string, founder: boolean): void {
    const { name, hands, delay } = this.save.online;
    this.party = new Party({
      code,
      founder,
      openAfterMs: founder ? 0 : Infinity,
      name,
      inputDelay: delay,
      rev: 1,
      hands: handsOf(this, hands),
      connect: () => Promise.resolve(connection(this.network, "me")),
      moveToVersion: async () => false,
      now: () => this.network.now,
      wallClock: () => this.network.now,
      random: () => this.network.random(),
    });
    this.menu.open(room(this));
  }
  leaveRoom(): void {
    this.party?.close();
    this.party = null;
    if (this.bout) this.leave("online");
    else this.menu.to("online");
  }
  private sail(p: Party): void {
    this.network.run(this.network.now + 60);
    p.tick();
    if (p.boutToEnter) this.play(onlineMatch(this, p, p.boutToEnter, () => 5));
    else if (p.calledOff) this.leave("room");
    else matchHands(this);
  }
  tick(cues: Cue[]): void {
    this.now += 200;
    this.devices.poll(this.now);
    if (this.menu.page === "title") {
      if (cues.length) this.menu.put([home(this)]);
    } else if (!this.devices.waiting) this.menu.feed(cues, this.now);
    this.devices.settle();
    if (this.party) this.sail(this.party);
  }
}

const outcomes: Outcome[] = [];
beforeAll(() => {
  const s = (machine: number) => ({ machine, burst: 0 as const });
  for (const [k, slots] of [
    [s(0), s(1), s(2), s(3)],
    [s(1), s(0), s(4), s(5)],
    [s(2), null, s(6), null],
  ].entries())
    outcomes.push(
      fight({
        setup: { stage: k, seed: 5 + k, slots },
        humans: [{ slot: 0, devices: ["keysA"] }],
        levels: [],
        mode: "battle",
      }),
    );
});
const shows = (cfg: MatchConfig): Outcome => {
  const o = outcomes[cfg.setup.slots[1] ? cfg.setup.seed % 2 : 2]!;
  return { ...o, ended: { ...o.ended, winner: cfg.setup.seed % 3 } };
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
  if (!spec.view && menu.hints().length > 3) bad("操作の案内が4つ以上ある");
  const html = spec.view?.html() ?? "";
  const ids = new Set(spec.rows.map((r) => r.id));
  for (const id of [
    ...(spec.lines?.().flat() ?? []),
    ...Object.values(menu.row!.ways ?? {}),
    ...Array.from(html.matchAll(/data-id="([^"]+)"/g), (m) => m[1]!),
  ])
    if (!ids.has(id)) bad(`行に無い ${id} を指している`);
  if (spec.view && !html.includes(`data-id="${menu.row!.id}"`)) bad("選んでいる行が絵に無い");
  const said = [
    spec.title,
    spec.top,
    spec.body,
    menu.word,
    html,
    ...spec.rows.flatMap((r) => [r.label, r.sub, r.head, r.off, r.value?.()]),
    (menu.row!.panel ?? spec.panel)?.()?.html,
  ];
  for (const t of said) if (/undefined|NaN|\[object|Infinity/.test(t ?? "")) bad(t!);
}

describe("全ての画面", () => {
  it("でたらめに3万回操作しても、行き止まり、壊れた表示、読み直すと変わる保存が無い", async () => {
    let n = 7;
    const random = (): number =>
      ((n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0) / 2 ** 32;
    const s = new Stage(shows, random);
    new Player(s.network, "someone", { opensRoom: true, loadingMs: 0 });
    const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!;
    const went: Intent[] = [
      "down",
      "down",
      "down",
      "up",
      "left",
      "right",
      "right",
      "ok",
      "ok",
      "ok",
      "back",
      "start",
      "more",
    ];
    const pages = new Set<string>();
    const rows = new Set<string>();
    for (let i = 0; i < 30000; i++) {
      if (s.party) await Promise.resolve();
      const { menu } = s;
      const spec = menu.spec!;
      const dice = random();
      if (s.devices.waiting) {
        if (dice < 0.5)
          s.key(pick(["KeyJ", "KeyM", "Digit7", "Escape", "KeyW", "ShiftLeft", "Enter"]));
        s.tick([]);
      } else if (dice < 0.75) s.tick([{ go: pick(went), again: random() < 0.1 }]);
      else if (dice < 0.77) {
        if (s.pads.length) s.pads.length = 0;
        else
          s.pads.push({
            ...PAD,
            buttons: PAD.buttons.map((b, k) => (k === 3 ? { pressed: true, value: 1 } : b)),
          });
        s.tick([]);
      } else if (dice < 0.78) {
        const r = pick(outcomes).ended.replay;
        s.picked = pick([
          "",
          "{",
          "null",
          '{"a":1}',
          JSON.stringify(r),
          JSON.stringify({ ...r, at: i }),
          JSON.stringify({ ...r, rev: 0 }),
          JSON.stringify({ ...r, words: "??" }),
        ]);
      } else if (spec.rows.length) {
        const at = Math.floor(random() * spec.rows.length);
        const r = spec.rows[at]!;
        if (dice < 0.84) menu.hover(at);
        else if (r.pick && dice < 0.9) menu.pick(at, Math.floor(random() * r.pick.of));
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
      expect(saveOf(JSON.parse(JSON.stringify(s.save)))).toEqual(
        JSON.parse(JSON.stringify(s.save)),
      );
    }
    expect([...pages].sort()).toEqual([
      "bench",
      "binds",
      "courses",
      "dossier",
      "drilled",
      "drills",
      "film",
      "grounds",
      "guide",
      "home",
      "online",
      "pause",
      "replays",
      "result",
      "review",
      "room",
      "settings",
      "setup",
      "title",
    ]);
    expect(new Set(s.played)).toEqual(
      new Set([
        ...s.played,
        "tag",
        "solo",
        "pair",
        "training",
        "watch",
        "endless",
        "replay",
        "clip",
        "live",
      ]),
    );
    expect(s.visited.has("wipe")).toBe(true);
    expect(rows.size).toBeGreaterThan(120);
  }, 60000);
});

const turnTo = (s: Stage, id: string, n: number): void =>
  s.menu.pick(
    s.menu.spec!.rows.findIndex((r) => r.id === id),
    n,
  );

describe("背景のステージ", () => {
  it("選んだステージと、コースで選んだ戦いのステージになる", () => {
    const s = new Stage(shows, () => 0.5);
    s.form.stage = 2;
    s.menu.open(setup(s, "tag"));
    expect(s.stood).toBe(2);
    turnTo(s, "stage", 1);
    expect([s.stood, s.form.stage, s.save.last.stage]).toEqual([1, 1, 1]);
    s.menu.open(setup(s, "course"));
    expect(s.stood).toBe(COURSES[0]!.legs[0]!.stage);
    s.save.course[COURSES[0]!.id] = 3;
    s.menu.refresh();
    turnTo(s, "leg", 2);
    expect(s.stood).toBe(COURSES[0]!.legs[2]!.stage);
  });
});

describe("変形と形態の案内", () => {
  it("ポーズの右の一覧に、どの機体の技も1つ残らず1度だけ載り、変形する機体にだけ変形が載る", () => {
    for (const [i, m] of MACHINES.entries()) {
      const html = commandsHtml(i, (a) => a);
      const listed = [
        ...html
          .replace(/<small>.*?<\/small>/g, "")
          .matchAll(/<b class="(?:fig )?flat">([^<]+)<\/b>/g),
      ].map(([, name]) => name!);
      const labels = [...CARDS.values()].filter((c) => c.machine === i).map((c) => c.def.label);
      const shown = (name: string): number => listed.filter((x) => x === name).length;
      const due = (name: string): number => labels.filter((x) => x === name).length;
      for (const name of labels)
        expect([m.name, name, shown(name)]).toEqual([m.name, name, due(name)]);
      expect([m.name, listed.includes("jump")]).toEqual([m.name, !!m.morph]);
      expect(html, m.name).not.toMatch(/undefined|NaN/);
    }
  });
});

describe("遊び方", () => {
  it("操作のページは、いま割り当ててあるキーで見せ、キーを替えるページへ続く", () => {
    const s = new Stage(fight, () => 0.5);
    s.save.bindings.keysA.jump = "KeyG";
    s.menu.put([home(s), guide(s)]);
    const { view, rows } = s.menu.spec!;
    expect(rows.map((r) => r.id)).toEqual(["tab:keys", "tab:screen", "change"]);
    expect(view!.html()).toContain("<kbd>G</kbd>");
    expect(view!.html()).not.toContain("<kbd>スペース</kbd>");
    press(s, "down", "ok");
    expect([s.menu.page, s.menu.spec!.title]).toEqual(["binds", s.devices.called("keysA")]);
  });

  it("画面のページは、背景で4機の試合を動かし、その表示に名前を付ける。戻って開き直しても同じ試合が続く", () => {
    const s = new Stage(fight, () => 0.5);
    Object.assign(s.form, { me: ANY, foeB: ANY, stage: ANY });
    s.menu.put([home(s), guide(s)]);
    expect([s.performed, !!s.menu.spec!.view!.hud]).toEqual([null, false]);
    press(s, "right");
    const { world } = s.performed!;
    expect([s.menu.row!.id, s.menu.spec!.view!.hud]).toEqual(["tab:screen", true]);
    expect(world.fighters.map((f) => ROSTER.includes(f.machine))).toEqual([true, true, true, true]);
    expect(s.stood).toBe(world.setup.stage);
    const at = world.frame;
    s.performed!.tick();
    expect(world.frame).toBe(at + 1);
    press(s, "left", "right");
    expect(s.performed!.world).toBe(world);
  });

  it("試合を止めて開いたときは、背景に別の試合を出さず、止めた試合の表示に名前を付ける", () => {
    const s = new Stage(fight, () => 0.5);
    const cfg = sortie("tag", { ...s.form, lots: false }, { seed: 3 });
    const paused = { cfg, training: null, speed: 1, resetTraining: () => undefined };
    s.menu.put([pause(s, paused), guide(s)]);
    press(s, "right");
    expect([s.menu.spec!.view!.hud, s.performed]).toEqual([true, null]);
  });
});

describe("どこで撃たれたか", () => {
  it.each([
    ["land", ST.land, {}],
    ["dry", ST.fall, { boost: 0 }],
    ["act", ST.act, {}],
    ["melee", ST.act, { meleeKey: "n" }],
    ["fly", ST.morph, {}],
    ["move", ST.dash, {}],
    ["still", ST.ground, {}],
  ] as const)("%s", (cause, st, more) => {
    const w = createWorld({
      stage: 0,
      seed: 1,
      slots: [{ machine: 0, burst: 0 }, null, { machine: 1, burst: 0 }, null],
    });
    Object.assign(w.fighters[0]!, { state: st }, more);
    const ledger = new Ledger();
    ledger.before(w);
    w.events.push({ t: "hit", a: 0, b: 2, x: 0, y: 0, z: 0, v: 50, s: "cutwater.main" });
    ledger.after(w);
    expect(ledger.wounds.map((o) => [o.cause, o.damage])).toEqual([[cause, 50]]);
  });
});

describe("描画の細かさ", () => {
  it("初めは自動。下げて描いているときは割合も見せ、左右で決まった割合に替わる", () => {
    const s = new Stage(shows, () => 0.5);
    s.menu.put([settings(s)]);
    s.menu.to("settings", "scale");
    const chosen = (): string => {
      const { faces, at } = s.menu.row!.pick!;
      return faces![at()]!.replace(/<[^>]*>/g, "");
    };
    expect(chosen()).toBe("自動");
    s.scale = 0.7;
    s.menu.refresh();
    expect(chosen()).toBe("自動 70");
    press(s, "left");
    expect([chosen(), s.save.settings.scale]).toEqual(["100", 1]);
    press(s, "left", "left", "left");
    expect(chosen()).toBe("50");
  });
});

describe("次に直すこと", () => {
  it("落ちる順の助言は、相方がいるときだけ出る", () => {
    const seat: Slot = { machine: 0, burst: 0 };
    const told = (slots: (Slot | null)[]): boolean => {
      const w = createWorld({ stage: 0, seed: 1, slots });
      w.fighters[0]!.deaths = 2;
      w.gauge[0] = 0;
      return lessonOf(new Ledger(), w, 0).advice.some((s) => s.includes("相方"));
    };
    expect([told([seat, seat, seat, seat]), told([seat, null, seat, null])]).toEqual([true, false]);
  });
});

describe("戦力の移り変わりの図", () => {
  it("近い時刻の撃墜も、絵が重ならないように離して図の中に収める", () => {
    for (const at of [[], [5], [40, 41, 42], [97, 99, 100], [0, 0.1, 0.2], [5, 50, 90]]) {
      const x = spread(at, 6, 94);
      expect(x.length).toBe(at.length);
      for (const [i, v] of x.entries()) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(94);
        if (i) expect(v - x[i - 1]!).toBeGreaterThanOrEqual(6 - 1e-9);
      }
    }
    expect(spread([5, 50, 90], 6, 94)).toEqual([5, 50, 90]);
  });

  it("同じ戦力が続く間は1つの面にまとめる", () => {
    expect(stretches([6000, 6000, 4000, 4000, 4000, 0])).toEqual([
      { from: 0, to: 2, force: 6000 },
      { from: 2, to: 5, force: 4000 },
      { from: 5, to: 6, force: 0 },
    ]);
  });
});

describe("試合の結果", () => {
  const over = (): Stage => {
    const s = new Stage(shows, () => 0.5);
    s.menu.put([result(s, outcomes[0]!)]);
    return s;
  };

  it("4機の成績を並べ、列ごとの一番と自分の行を目立たせる。被撃墜の多さは目立たせない", () => {
    const rows = [
      ...over()
        .menu.spec!.view!.html()
        .matchAll(/<li class="(?:own|foe).*?<\/li>/g),
    ];
    const cells = (k: string) =>
      rows.map(([r]) => {
        const [, best, n] = r.match(new RegExp(`${k}( best)?">(\\d+)<`))!;
        return { best: !!best, n: Number(n) };
      });
    for (const k of ["dealt", "combo", "kills"]) {
      const all = cells(k);
      const most = Math.max(1, ...all.map((c) => c.n));
      expect(all.map((c) => c.best)).toEqual(all.map((c) => c.n === most));
    }
    expect(cells("deaths").some((c) => c.best)).toBe(false);
    expect(cells("dealt").map((c) => c.n)).toEqual(outcomes[0]!.ended.fighters.map((f) => f.dealt));
    expect(rows.map(([r]) => r.includes(" mine"))).toEqual([true, false, false, false]);
  });

  it("振り返りで場面を選ぶと、当たる前から自分の側で見せ、終わると振り返りへ戻る", () => {
    const s = over();
    const { ledger, world } = outcomes[0]!;
    const [worst] = lessonOf(ledger, world, 0).scenes;
    s.menu.to("result", "review");
    press(s, "ok");
    expect(s.menu.row!.label).toBe(techOf(CARDS.get(worst!.source)!.def));
    press(s, "ok");
    const { from, until, slot } = s.bouts.at(-1)!.clip!;
    expect(from).toBeLessThan(worst!.frame);
    expect(until).toBeGreaterThan(worst!.last);
    expect([slot, s.menu.page]).toEqual([0, "review"]);
    press(s, "back");
    expect([s.menu.page, s.menu.row!.id]).toEqual(["result", "review"]);
  });
});

const press = (s: Stage, ...list: Intent[]): void =>
  list.forEach((go) => {
    for (let i = 0; i < 3; i++) s.tick([]);
    s.tick([{ go, again: false }]);
  });

describe("機体の紹介", () => {
  const rig = (): Stage => {
    const s = new Stage(shows, () => 0.5);
    s.menu.put([home(s)]);
    s.menu.open(setup(s, "tag"));
    return s;
  };

  it("機体の絵から開き、左右で見比べる。決めるとその機体に替わり、戻ると元の機体のまま", () => {
    const s = rig();
    const was = s.form.me;
    press(s, "more", "right");
    const next = s.shown;
    expect([s.menu.page, s.menu.spec!.title, s.form.me]).toEqual([
      "dossier",
      MACHINES[next]!.name,
      was,
    ]);
    expect(next).not.toBe(was);
    press(s, "back");
    expect([s.menu.page, s.menu.row!.id, s.form.me, s.shown]).toEqual([
      "setup",
      `machine:${was}`,
      was,
      was,
    ]);
    press(s, "more", "right", "ok");
    expect([s.menu.page, s.menu.row!.id, s.form.me, s.shown]).toEqual([
      "setup",
      `machine:${next}`,
      next,
      next,
    ]);
  });

  it("ランダムからは開かない", () => {
    const s = rig();
    s.menu.refresh(`machine:${ANY}`);
    press(s, "more");
    expect(s.menu.page).toBe("setup");
  });

  it("ポーズからは、自分の機体から順に、試合に出ている機体だけを見る", () => {
    const s = rig();
    const { cfg } = outcomes[0]!;
    const crew = cfg.setup.slots.map((x) => MACHINES[x!.machine]!.name);
    s.menu.put([pause(s, { cfg, training: null, speed: 1, resetTraining: () => undefined })]);
    press(s, "more");
    const seen = crew.map(() => {
      const { title } = s.menu.spec!;
      press(s, "right");
      return title;
    });
    expect([seen, s.menu.spec!.title]).toEqual([crew, crew[0]]);
    expect(s.menu.hints().map((h) => h.on)).toEqual(["all", "back"]);
    press(s, "back");
    expect(s.menu.page).toBe("pause");
  });

  it("もう一度押すと図が替わり、機体を送っても替えた図のまま。もう一度押すと元の図に戻る", () => {
    const s = rig();
    const view = (): string[] => [s.menu.more!.now!, s.menu.row!.panel!()!.kind!];
    press(s, "more");
    expect(view()).toEqual(["キャンセル", "dossier cancel"]);
    press(s, "more", "right");
    expect([s.menu.page, ...view()]).toEqual(["dossier", "コンボ", "dossier combo"]);
    press(s, "more");
    expect(view()).toEqual(["キャンセル", "dossier cancel"]);
  });
});

const opened = (kind: Kind, form: Partial<Form> = {}): Stage => {
  const s = new Stage(shows, () => 0.5);
  Object.assign(s.form, form);
  s.menu.put([home(s)]);
  s.menu.open(setup(s, kind));
  return s;
};
const crew = (cfg: MatchConfig): number[] => cfg.setup.slots.flatMap((x) => (x ? [x.machine] : []));

describe("レッスンの一覧", () => {
  it("合わせたレッスンを背景で実演し、キーの絵を実演に合わせて光らせる", () => {
    const s = new Stage(shows, () => 0.5);
    s.menu.put([drills(s)]);
    const first = s.performed!;
    s.menu.refresh();
    expect(s.performed).toBe(first);
    s.menu.refresh("shoot");
    expect(s.performed).not.toBe(first);
    const lit = (): number =>
      s.menu.spec!.view!.html().split("<ol")[1]!.split('class="on"').length - 1;
    expect(lit()).toBe(0);
    const still = s.menu.spec!.live!();
    for (let i = 0; i < 60 && s.menu.spec!.live!() === still; i++) s.performed!.tick();
    expect(s.menu.spec!.live!()).not.toBe(still);
    expect(lit()).toBe(1);
  });
  it("試合から戻ると、選んでいたレッスンの実演を初めから出し直す", () => {
    const s = new Stage(shows, () => 0.5);
    const list = { page: drills(s), at: "shoot" };
    s.menu.put([list]);
    const first = s.performed!;
    s.menu.put([list]);
    expect(s.menu.row!.id).toBe("shoot");
    expect(s.performed).not.toBe(first);
  });
});

describe("戦力の帯", () => {
  it("2機が交互に落ちたとき、何回目で戦力が尽きるかと、最後に足りない分を出す", () => {
    const told = (...costs: number[]) => fallsOf(costs).map((f) => (f.whole ? f.paid : -f.paid));
    expect(told(3000, 2500)).toEqual([3000, 2500, -500]);
    expect(told(1500, 3000)).toEqual([1500, 3000, 1500]);
    expect(told(2000)).toEqual([2000, 2000, 2000]);
  });
});

describe("編成を選ぶ画面", () => {
  const four = { me: 0, mate: 1, foeA: 2, foeB: 3 };

  it("機体を決めると覚醒へ、覚醒を決めると出撃へ移る", () => {
    const s = opened("tag", four);
    expect(s.menu.row!.id).toBe("machine:0");
    press(s, "right", "ok");
    expect([s.form.me, s.menu.row!.id]).toEqual([ROSTER[1], `burst:me:${s.form.meBurst}`]);
    press(s, "right", "ok");
    expect([s.form.meBurst, s.menu.row!.id]).toEqual([1, "go"]);
    press(s, "ok");
    expect(crew(s.bouts[0]!)).toEqual([ROSTER[1], 1, 2, 3]);
    expect(s.bouts[0]!.setup.slots[0]!.burst).toBe(1);
  });

  it("CPUの席を選ぶと、同じ並びからその席の機体、覚醒、強さを決めて、その席へ戻る", () => {
    const s = opened("tag", { ...four, foeBLevel: 2 });
    s.menu.refresh("go");
    press(s, "left");
    expect(s.menu.row!.id).toBe("slot:foeB");
    press(s, "ok");
    expect(s.menu.row!.id).toBe("machine:3");
    press(s, "left", "ok", "ok");
    expect(s.menu.row!.id).toBe("level:foeB");
    press(s, "right", "right", "ok");
    expect(s.menu.row!.id).toBe("slot:foeB");
    expect([s.form.foeB, s.form.foeBLevel, s.form.foeALevel]).toEqual([
      ROSTER[ROSTER.indexOf(3) - 1],
      4,
      2,
    ]);
    press(s, "start");
    expect(s.bouts[0]!.levels[3]).toBe(4);
  });

  it("上下に動いても元の列へ戻り、席から上へ行くと、その席の機体に乗る", () => {
    const s = opened("tag", four);
    s.menu.refresh(`machine:${ROSTER[5]}`);
    press(s, "down");
    expect(s.menu.row!.id).toBe(`machine:${ROSTER[14]}`);
    press(s, "up");
    expect(s.menu.row!.id).toBe(`machine:${ROSTER[5]}`);
    s.menu.refresh("slot:mate");
    press(s, "up");
    expect(s.menu.row!.id).toBe("machine:1");
  });

  it("戻るは、覚醒なら機体へ、ほかの席の機体ならその席へ、席や出撃なら自分の機体へ、自分の機体なら前の画面へ", () => {
    const s = opened("tag", four);
    press(s, "ok", "back");
    expect(s.menu.row!.id).toBe("machine:0");
    s.menu.refresh("slot:foeA");
    press(s, "ok", "back");
    expect(s.menu.row!.id).toBe("slot:foeA");
    press(s, "back");
    expect([s.menu.page, s.menu.row!.id]).toEqual(["setup", "machine:0"]);
    s.menu.refresh("go");
    press(s, "back");
    expect([s.menu.page, s.menu.row!.id]).toEqual(["setup", "machine:0"]);
    press(s, "back");
    expect(s.menu.page).toBe("home");
  });

  it("開始ボタンは、いま見えている機体と覚醒を決めてから始める", () => {
    const s = opened("tag", four);
    press(s, "right", "start");
    expect(crew(s.bouts[0]!)).toEqual([ROSTER[1], 1, 2, 3]);
    s.leave("setup");
    press(s, "ok", "right", "right", "start");
    expect(s.bouts[1]!.setup.slots[0]).toEqual({ machine: ROSTER[1], burst: 2 });
  });

  it("ほかの席の機体を選んでいるときに始めても、戻ると自分の機体から選び直せて、編成は変わらない", () => {
    const s = opened("tag", four);
    s.menu.refresh("slot:foeA");
    press(s, "ok", "start");
    s.leave("setup");
    expect(s.menu.row!.id).toBe("machine:0");
    press(s, "start");
    expect(s.bouts.map(crew)).toEqual([
      [0, 1, 2, 3],
      [0, 1, 2, 3],
    ]);
  });

  it("CPUの席で詳しく見るボタンを押すと、強さが1つずつ上がり、いちばん上の次は、いちばん下に戻る", () => {
    const s = opened("tag", { ...four, foeALevel: 4 });
    s.menu.refresh("slot:foeA");
    press(s, "more");
    expect(s.form.foeALevel).toBe(5);
    press(s, "more");
    expect([s.form.foeALevel, s.menu.row!.id]).toEqual([0, "slot:foeA"]);
  });

  it("二人なら、1Pの機体、覚醒、操作の次に、2Pが同じ順で決める", () => {
    const s = opened("pair", four);
    press(s, "ok", "ok");
    expect(s.menu.row!.id).toBe("hand:me");
    press(s, "ok");
    expect(s.menu.row!.id).toBe("machine:1");
    press(s, "ok", "ok");
    expect(s.menu.row!.id).toBe("hand:mate");
    press(s, "ok");
    expect(s.menu.row!.id).toBe("go");
  });

  it("二人がそれぞれのパッドで選ぶとき、ひとりが決めているあいだ、もうひとりの操作は効かない。始めるのはどちらでもできる", () => {
    const s = opened("pair", { ...four, devA: 2, devB: 3 });
    const touch = (index: number): void =>
      [true, false].forEach((pressed) => {
        s.pads[index] = {
          ...PAD,
          index,
          buttons: PAD.buttons.map((b, k) => (k === 5 && pressed ? { pressed, value: 1 } : b)),
        };
        s.tick([]);
      });
    touch(0);
    touch(1);
    press(s, "right", "ok");
    expect(s.menu.row!.id).toBe("machine:0");
    touch(0);
    press(s, "right", "ok", "ok", "ok");
    expect([s.form.me, s.menu.row!.id]).toEqual([ROSTER[1], "machine:1"]);
    press(s, "right", "ok");
    expect([s.form.mate, s.menu.row!.id]).toEqual([1, "machine:1"]);
    touch(1);
    press(s, "ok", "ok");
    expect(s.menu.row!.id).toBe("hand:mate");
    touch(0);
    press(s, "start");
    expect(crew(s.bouts[0]!)).toEqual([ROSTER[1], 1, 2, 3]);
  });

  it("対戦では、1Pと2Pが別の組に分かれる", () => {
    const s = opened("pair", { ...four, devA: 0, devB: 1 });
    turnTo(s, "two", 1);
    press(s, "start");
    expect(crew(s.bouts[0]!)).toEqual([0, 2, 1, 3]);
    expect(s.bouts[0]!.humans.map((h) => h.slot)).toEqual([0, 2]);
  });

  it("絵で選んだステージに替わって戻る", () => {
    const s = opened("tag", { stage: 0 });
    s.menu.refresh("stage");
    press(s, "ok", "right", "ok");
    expect([s.menu.page, s.menu.row!.id, s.form.stage, s.stood]).toEqual(["setup", "stage", 1, 1]);
  });
});

describe("ランダムの席", () => {
  const any = { me: ANY, mate: ANY, foeA: ANY, foeB: ANY };
  const anew = (was: number[], is: number[]): boolean =>
    is.length > 0 && is.every((m, i) => m !== was[i] && is.indexOf(m) === i);
  const until = (s: Stage, winner: number): void => {
    while (s.seed() % 3 !== (winner + 2) % 3);
  };

  it("? のまま出撃する。引き直すと4機とも替わり、もう一度なら同じ4機で短く始まる", () => {
    const s = opened("tag", any);
    expect(s.menu.spec!.view!.html().match(/class="any/g)).toHaveLength(5);
    press(s, "start");
    const first = crew(s.bouts[0]!);
    expect(new Set(first).size).toBe(4);
    expect(s.menu.spec!.rows.slice(0, 2).map((r) => r.id)).toEqual(["anew", "again"]);
    press(s, "ok");
    expect([s.menu.page, s.menu.row!.id]).toEqual(["setup", "go"]);
    press(s, "ok");
    const next = crew(s.bouts[1]!);
    expect(anew(first, next)).toBe(true);
    press(s, "down", "ok");
    expect(crew(s.bouts[2]!)).toEqual(next);
    expect([s.bouts[1]!.brief, s.bouts[2]!.brief]).toEqual([undefined, true]);
  });

  it("コースで勝つと次の戦いの編成へ進み、負けると引き直すか、同じ機体で挑める", () => {
    const s = opened("course", any);
    until(s, 0);
    press(s, "start");
    const first = crew(s.bouts[0]!).slice(0, 2);
    expect([new Set(first).size, s.bouts[0]!.course!.leg]).toEqual([2, 0]);
    expect(s.menu.row!.id).toBe("next");
    press(s, "ok");
    expect([s.menu.page, s.menu.row!.id, s.stood]).toEqual([
      "setup",
      "go",
      COURSES[0]!.legs[1]!.stage,
    ]);
    until(s, 1);
    press(s, "ok");
    const second = crew(s.bouts[1]!).slice(0, 2);
    expect(anew(first, second)).toBe(true);
    expect(s.bouts[1]!.course!.leg).toBe(1);
    expect(s.menu.spec!.rows.slice(0, 2).map((r) => r.id)).toEqual(["anew", "retry"]);
    until(s, 1);
    press(s, "down", "ok");
    expect([crew(s.bouts[2]!).slice(0, 2), s.bouts[2]!.course!.leg, s.bouts[2]!.brief]).toEqual([
      second,
      1,
      true,
    ]);
    press(s, "ok");
    expect([s.menu.page, s.menu.row!.id]).toEqual(["setup", "go"]);
    press(s, "ok");
    const third = crew(s.bouts[3]!).slice(0, 2);
    expect(anew(second, third)).toBe(true);
    expect(s.bouts[3]!.course!.leg).toBe(1);
  });

  it("観戦は CPU だけで戦い、次の試合は、ランダムなら4機とも替えて機体の紹介から、決めた機体なら短く始める", () => {
    const s = opened("watch", { oneALevel: 5, oneBLevel: 5, twoALevel: 1, twoBLevel: 1 });
    press(s, "start");
    expect(s.bouts[0]).toMatchObject({
      kind: "watch",
      mode: "battle",
      humans: [],
      levels: [5, 5, 1, 1],
    });
    const first = crew(s.bouts[0]!);
    expect(s.menu.row!.id).toBe("next");
    press(s, "ok");
    expect(anew(first, crew(s.bouts[1]!))).toBe(true);
    expect(s.bouts[1]!.brief).toBeUndefined();
    s.leave("setup");
    Object.assign(s.form, { oneA: 0, oneB: 1, twoA: 2, twoB: 3 });
    press(s, "start", "ok");
    expect(s.bouts.slice(2).map((b) => [crew(b), b.brief])).toEqual([
      [[0, 1, 2, 3], undefined],
      [[0, 1, 2, 3], true],
    ]);
    expect(s.bouts[3]!.setup.seed).not.toBe(s.bouts[2]!.setup.seed);
  });

  it("観戦の結果とポーズに、自分や敵が出てこない。やめるときに確かめない", () => {
    const s = opened("watch");
    press(s, "start");
    const { spec } = s.menu;
    expect(spec!.title).toMatch(/^(WIN|DRAW)$/);
    expect(spec!.view!.html()).not.toMatch(/1P| mine|自分|相方|敵/);
    const rows = pause(s, {
      cfg: s.bouts[0]!,
      training: null,
      speed: 1,
      resetTraining: () => undefined,
    }).make().rows;
    expect(rows.map((r) => r.id)).toEqual([
      "resume",
      "speed",
      "guide",
      "settings",
      "again",
      "setup",
      "quit",
    ]);
    expect(rows.some((r) => r.sure)).toBe(false);
  });

  it("連戦は、引いた機体を見せずに始まり、ポーズに試合数と勝率と記録の数を出し、やめると編成へ戻って止まる", () => {
    const s = opened("endless", { oneB: 3 });
    expect(s.menu.spec!.view!.html().match(/class="any/g)).toHaveLength(4);
    press(s, "start");
    const { rows, view } = s.menu.spec!;
    expect(s.played).toEqual(["endless"]);
    expect(rows.map((r) => r.id)).toEqual([
      "resume",
      "speed",
      "log",
      "guide",
      "settings",
      "setup",
      "quit",
    ]);
    expect(rows.some((r) => r.sure)).toBe(false);
    expect(view!.html()).toContain(`${s.endless!.score.bouts}試合`);
    s.logbook.blocked = true;
    s.tick([]);
    expect(s.menu.spec!.view!.html()).toContain("記録できない");
    s.leave("setup");
    expect([s.menu.page, s.endless]).toEqual(["setup", null]);
    expect(s.menu.spec!.rows.at(-1)!.off).toContain("記録できない");
  });
});

describe("トレーニングのポーズ", () => {
  it("CPUの強さと耐久の残りを左右で選び、選んだ相手と値を次も使う", () => {
    const s = opened("training");
    const training = new Training(0, 2);
    s.menu.put([
      pause(s, {
        cfg: sortie("training", s.lots.cast("training", s.form), { seed: 1 }),
        training,
        speed: 1,
        resetTraining: () => undefined,
      }),
    ]);
    const lit = (id: string): string[] =>
      s.menu.spec!.rows.find((r) => r.id === id)!.pick!.faces!.filter((_, i) => i === at(id));
    const at = (id: string): number => s.menu.spec!.rows.find((r) => r.id === id)!.pick!.at();
    press(s, "right");
    expect(s.menu.row!.id).toBe("dummy:stand");
    expect(lit("dummy:cpu")).toEqual([]);
    s.menu.refresh("dummy:cpu");
    press(s, "ok");
    expect([training.options.dummy, at("dummy:cpu")]).toEqual(["cpu", 2]);
    press(s, "right", "right", "right", "right");
    expect([training.options.level, s.menu.row!.id]).toEqual([0, "dummy:cpu"]);
    press(s, "down", "left");
    expect([s.menu.row!.id, training.options.hull]).toEqual(["hull", 0.2]);
    expect(lit("hull")[0]).toContain("20%");
    press(s, "down");
    expect(s.menu.row!.id).toBe("heal");
    expect(s.save.training).toMatchObject({ dummy: "cpu", level: 0, hull: 0.2 });
  });
});

describe("部屋で待つ時間", () => {
  it("ひとりなら出撃と出し、準備をしない人がいると残りの秒を両方に出し、0になるとそのまま始まる", async () => {
    const s = new Stage(shows, () => 0.9);
    s.menu.put([home(s)]);
    s.enterRoom("ABCDEF", true);
    const go = async (n: number): Promise<string> => {
      for (let i = 0; i < n; i++) {
        await Promise.resolve();
        s.tick([]);
      }
      const { rows, view } = s.menu.spec!;
      const left = view!.html().match(/(?<=versus fig" data-now=")\d+/) ?? [];
      return [rows.find((r) => r.go)?.label, ...left].join(" ");
    };
    expect(await go(20)).toBe("出撃");
    const z = new Player(s.network, "z", { getsReady: false });
    s.network.connect("me", "z");
    expect(await go(30)).toBe("準備");
    z.request({ do: "ready", ready: true });
    expect(await go(100)).toMatch(/^準備 5[45]$/);
    z.request({ do: "ready", ready: false });
    await go(5);
    s.party!.request({ do: "ready", ready: true });
    expect(await go(100)).toMatch(/^取り消す 5[45]$/);
    expect(s.played).toEqual([]);
    await go(920);
    expect(s.played).toEqual(["live"]);
    expect(s.bouts[0]!.setup.slots.length).toBe(4);
  });
});

describe("部屋が見つかるまで", () => {
  it("部屋を出ずに閉じた人には、その部屋へ戻る行を出す。招待で来た人には、招待された部屋へ入る行を出す", () => {
    const s = new Stage(shows, () => 0.5);
    s.lastRoom = "ABCDEF";
    const seen = (): string[] => {
      const code = s.menu.spec!.rows.find((r) => r.id === "code")!;
      return [s.menu.row!.label, code.entry!.at()];
    };
    s.menu.put([home(s), online(s, "GHJKMN")]);
    expect(seen()).toEqual(["入る", "GHJKMN"]);
    s.menu.put([home(s), online(s)]);
    expect(seen()).toEqual(["戻る", "ABCDEF"]);
    press(s, "ok");
    expect(s.party!.code).toBe("ABCDEF");
  });

  it("開くのを待っていた人が部屋に入ると、自分の機体を選んでいる", async () => {
    const s = new Stage(shows, () => 0.9);
    s.menu.put([home(s)]);
    s.enterRoom("ABCDEF", false);
    const wait = async (n: number): Promise<string[]> => {
      for (let i = 0; i < n; i++) {
        await Promise.resolve();
        s.tick([]);
      }
      return s.menu.spec!.rows.map((r) => (r === s.menu.row ? `[${r.label}]` : r.label));
    };
    expect(await wait(3)).toEqual(["[やめる]"]);
    expect(await wait(220)).toEqual(["この番号で部屋を作る", "[やめる]"]);
    const z = new Player(s.network, "z", { opensRoom: true, getsReady: false });
    s.network.connect("me", z.id);
    await wait(30);
    expect(s.menu.row!.id).toBe(`machine:${s.form.me}`);
  });
});

describe("部屋の席", () => {
  const sail = async (s: Stage): Promise<void> => {
    for (let i = 0; i < 25; i++) {
      await Promise.resolve();
      s.tick([]);
    }
  };
  const press = (s: Stage, id: string): void => s.menu.spec!.rows.find((r) => r.id === id)!.act!();
  const join = (s: Stage, ...ids: string[]): Player[] =>
    ids.map((id) => {
      const player = new Player(s.network, id, { getsReady: false });
      s.network.connect("me", id);
      return player;
    });

  it("観戦から戻るときは、空席があれば座り、なければ空くのを待つ", async () => {
    const s = new Stage(shows, () => 0.9);
    s.menu.put([home(s)]);
    s.enterRoom("ABCDEF", true);
    const seen = async (): Promise<string[]> => {
      await sail(s);
      const { label, off } = s.menu.spec!.rows.find((r) => r.go)!;
      const watches = s.party!.room!.me!.hands[0]!.watches;
      return [
        off ? `(${label})` : label,
        s.party!.seatOf(0) >= 0 ? "席" : watches ? "観戦" : "席待ち",
      ];
    };
    await sail(s);
    press(s, "watch");
    expect(await seen()).toEqual(["参加", "観戦"]);
    s.party!.request({ do: "rule", rule: { duel: true } });
    const [z] = join(s, "z", "y");
    expect(await seen()).toEqual(["参加", "観戦"]);
    press(s, "go");
    expect(await seen()).toEqual(["(参加)", "席待ち"]);
    press(s, "watch");
    expect(await seen()).toEqual(["参加", "観戦"]);
    press(s, "watch");
    expect(await seen()).toEqual(["(参加)", "席待ち"]);
    z!.request({ do: "watch", hand: 0 });
    expect(await seen()).toEqual(["準備", "席"]);
  });

  it("部屋から遊び方の画面を見て戻ると、部屋のステージに戻る", async () => {
    const s = new Stage(shows, () => 0.9);
    s.menu.put([home(s)]);
    s.enterRoom("ABCDEF", true);
    await sail(s);
    const { stage } = s.party!.room!.table!.rule;
    s.form.stage = (stage + 1) % STAGES.length;
    press(s, "guide");
    press(s, "tab:screen");
    expect([s.stood === stage, !!s.performed]).toEqual([false, true]);
    s.menu.back();
    expect([s.menu.page, s.stood]).toEqual(["room", stage]);
  });

  it("相手の席を押すと敵の組へ移り、CPUの席は主催だけが機体を選べる。機体や席を変えると準備は取り消される", async () => {
    const s = new Stage(shows, () => 0.9);
    s.menu.put([home(s)]);
    s.enterRoom("ABCDEF", true);
    await sail(s);
    join(s, "z");
    await sail(s);
    const { party } = s;
    const seats = () => party!.room!.table!.seats;
    party!.request({ do: "ready", ready: true });
    await sail(s);
    expect(party!.isReady).toBe(true);
    const vacant = [0, 1, 2, 3].filter((n) => seats()[n]!.no === null);
    const across = vacant.find((n) => n >> 1 !== party!.seatOf(0) >> 1)!;
    press(s, `seat:${across}`);
    await sail(s);
    expect([party!.seatOf(0), party!.isReady]).toEqual([across, false]);
    const cpu = [0, 1, 2, 3].find((n) => seats()[n]!.no === null)!;
    s.menu.to("room", `seat:${cpu}`);
    s.tick([{ go: "more", again: false }]);
    s.menu.refresh("machine:5");
    s.tick([{ go: "ok", again: false }]);
    await sail(s);
    expect(party!.room!.table!.rule.cpuMachines[cpu]).toBe(5);
    expect(s.menu.row!.id).toBe(`seat:${cpu}`);
    expect(seats()[across]!.no).toBe(party!.room!.no);
  });
});

describe("部屋でのランダム", () => {
  const enter = async (hands: 1 | 2 = 1): Promise<Stage> => {
    let n = 3;
    const s = new Stage(
      shows,
      () =>
        0.4 + 0.6 * (((n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0) / 2 ** 32),
    );
    s.menu.put([home(s)]);
    s.save.online.hands = hands;
    s.enterRoom("ABCDEF", true);
    for (let i = 0; i < 3; i++) {
      await Promise.resolve();
      s.tick([]);
    }
    return s;
  };
  const row = (s: Stage, id: string): Row => s.menu.spec!.rows.find((r) => r.id === id)!;
  const seated = (s: Stage): string[] =>
    s.party!.room!.table!.members[0]!.hands.map((h) => MACHINES[h.machine]!.kana);
  const wait = (s: Stage): void => {
    for (let i = 0; i < 12; i++) s.tick([]);
  };
  const end = (s: Stage): void => {
    s.party!.request({ do: "stop", bout: s.party!.plan!.id, on: true });
    s.tick([]);
  };

  it("部屋にいたまま遊び方と設定を開けて、開いているあいだに準備がそろえば試合が始まる", async () => {
    const s = await enter();
    for (const id of ["guide", "settings"]) {
      s.menu.to("room", id);
      press(s, "ok");
      expect(s.menu.page).toBe(id);
      press(s, "back");
      expect([s.menu.page, s.party!.stage]).toEqual(["room", "in"]);
    }
    s.menu.to("room", "settings");
    press(s, "ok");
    s.party!.request({ do: "ready", ready: true });
    wait(s);
    expect(s.played).toEqual(["live"]);
  });

  it("どの行にいても、START で準備ができる", async () => {
    const s = await enter();
    s.menu.to("room", "stage");
    press(s, "start");
    wait(s);
    expect(s.played).toEqual(["live"]);
  });

  it("ランダムに決めると、引いた機体が席に着いて出る。もう一度決めると別の機体になる", async () => {
    const s = await enter();
    const drawn: string[] = [];
    for (let i = 0; i < 3; i++) {
      s.menu.refresh(`machine:${ANY}`);
      press(s, "ok");
      s.tick([]);
      expect(s.form.me).toBe(ANY);
      drawn.push(...seated(s));
      const { id } = MACHINES.find((m) => m.kana === drawn.at(-1))!;
      expect(s.menu.spec!.view!.html()).toContain(`faces/${id}.webp`);
    }
    expect(new Set(drawn).size).toBe(3);
    press(s, "ok", "ok");
    wait(s);
    expect(s.played).toEqual(["live"]);
    expect(MACHINES[s.bouts[0]!.setup.slots[0]!.machine]!.kana).toBe(drawn.at(-1));
  });

  it("試合が終わるたびに二人ぶん引き直し、次に乗る機体をもう一度戦う行に出す", async () => {
    const s = await enter(2);
    Object.assign(s.form, { me: ANY, mate: ANY });
    wait(s);
    const crews: string[][] = [];
    for (let i = 0; i < 6; i++) {
      crews.push(seated(s));
      s.party!.request({ do: "ready", ready: true });
      wait(s);
      expect(
        s.bouts
          .at(-1)!
          .setup.slots.slice(0, 2)
          .map((x) => MACHINES[x!.machine]!.kana),
      ).toEqual(crews.at(-1));
      end(s);
      wait(s);
    }
    expect(new Set(crews.map(([me]) => me)).size).toBe(6);
    for (const [me, mate] of crews) expect(me).not.toBe(mate);
    s.menu.put([result(s, { ...outcomes[0]!, cfg: s.bouts.at(-1)! })]);
    expect(row(s, "again").value!()).toBe(`ランダム: ${seated(s).join(" / ")}`);
  });

  it("ほかの人の決着を待つあいだは、結果でも部屋でも、次の試合の行を選んだまま、理由を出して待つ", async () => {
    const s = await enter();
    s.party!.request({ do: "ready", ready: true });
    wait(s);
    s.menu.put([result(s, { ...outcomes[0]!, cfg: s.bouts.at(-1)! })]);
    const off = "ほかの人の決着を待っている";
    expect(s.menu.row).toMatchObject({ id: "again", label: "再戦", off });
    s.menu.put([{ page: room(s), at: "go" }]);
    expect(s.menu.row).toMatchObject({ id: "go", label: "準備", off: "対戦中" });
    s.party!.room!.reportLoaded(s.party!.plan!.id);
    wait(s);
    Object.defineProperty(s.party!.room!.bout, "over", { value: true });
    s.menu.refresh();
    expect(s.menu.row).toMatchObject({ id: "go", label: "準備", off });
  });

  it("機体を見比べているあいだは、部屋の人の画面の機体を替えない", async () => {
    const s = await enter();
    const was = seated(s);
    press(s, "down", "right");
    expect(s.menu.row!.id).not.toBe(`machine:${s.form.me}`);
    expect(seated(s)).toEqual(was);
    press(s, "ok");
    s.tick([]);
    expect(seated(s)).toEqual([MACHINES[s.form.me]!.kana]);
    expect(seated(s)).not.toEqual(was);
  });
});

describe("リプレイ", () => {
  const rack = (count: number, change: (i: number) => Partial<SavedReplay> = () => ({})): Stage => {
    const s = new Stage(shows, () => 0.5);
    s.save.replays = Array.from({ length: count }, (_, i) => ({
      ...outcomes[0]!.ended.replay,
      at: count - i,
      ...change(i),
    }));
    s.menu.put([home(s)]);
    s.menu.open(replays(s));
    return s;
  };
  const idOf = (s: Stage, i: number): string => replayId(s.save.replays[i]!);
  const go = (s: Stage, id: string): void =>
    s.menu.hover(s.menu.spec!.rows.findIndex((r) => r.id === id));
  const click = (s: Stage, id: string): void =>
    s.menu.press(
      s.menu.spec!.rows.findIndex((r) => r.id === id),
      "row",
    );
  const chosen = (s: Stage): string =>
    /class="tile on[^"]*" data-id="([^"]+)"/.exec(s.menu.spec!.view!.html())![1]!;

  it("選んでいる試合は決定で再生し、別の試合はクリックで選んでから再生する", () => {
    const s = rack(3);
    click(s, idOf(s, 2));
    expect([chosen(s), s.bouts.length]).toEqual([idOf(s, 2), 0]);
    click(s, idOf(s, 2));
    expect(s.bouts.map((b) => b.replay)).toEqual([s.save.replays[2]]);
  });

  it("矢印で動くと、選ぶ試合も一緒に動く", () => {
    const s = rack(3);
    press(s, "right");
    expect([s.menu.row!.id, chosen(s)]).toEqual([idOf(s, 1), idOf(s, 1)]);
    press(s, "start");
    expect(s.bouts.map((b) => b.replay)).toEqual([s.save.replays[1]]);
  });

  it("消すと隣の試合へ移り、最後の1件を消してもどこかを選んでいる", () => {
    const s = rack(2);
    const [first, last] = [idOf(s, 0), idOf(s, 1)];
    click(s, last);
    go(s, "drop");
    press(s, "ok");
    expect(s.save.replays.length).toBe(2);
    press(s, "ok");
    expect([s.save.replays.map(replayId), s.menu.row!.id]).toEqual([[first], first]);
    go(s, "drop");
    press(s, "ok", "ok");
    expect([s.save.replays.length, s.menu.row!.id]).toEqual([0, "file"]);
  });

  it("残す試合が50件あると、51件目は残せない", () => {
    const s = rack(51, (i) => ({ kept: i > 0 }));
    press(s, "more");
    expect([s.save.replays[0]!.kept, s.menu.word]).toEqual([false, "残せるのは50件まで"]);
    click(s, idOf(s, 1));
    press(s, "more");
    click(s, idOf(s, 0));
    press(s, "more");
    expect(s.save.replays.slice(0, 2).map((r) => r.kept)).toEqual([true, false]);
  });

  it("前のバージョンの試合は、再生も動画の保存もできず、消すことはできる", () => {
    const s = rack(1, () => ({ rev: 0 }));
    press(s, "ok", "start");
    for (const id of ["see", "film"]) click(s, id);
    expect([s.bouts.length, s.menu.page]).toEqual([0, "replays"]);
    go(s, "drop");
    press(s, "ok", "ok");
    expect(s.save.replays).toEqual([]);
  });

  it("動画は、押した機体の視点で録り、おまかせなら試合ごとに視点を選ぶ", () => {
    const s = rack(1);
    const seats: (number | null)[] = [];
    s.studio.start = ({ seat }) => {
      seats.push(seat);
      return Promise.resolve(null);
    };
    click(s, "film");
    expect(s.menu.page).toBe("film");
    for (const id of ["view:0", "view:1", "view:2", "view:3", "view:auto"]) click(s, id);
    expect(seats).toEqual([0, 1, 2, 3, null]);
  });
});

describe("止めない試合", () => {
  const rig = () => {
    const s = new Stage(shows, () => 0.5);
    const did: string[] = [];
    const row =
      (id: string, more: Partial<Row> = {}) =>
      (): Row => ({ id, label: id, act: () => void did.push(id), ...more });
    const playback = null as unknown as Live["playback"];
    const cfg: MatchConfig = {
      ...outcomes[0]!.cfg,
      live: {
        playback,
        clock: (t) => t,
        drawn: () => undefined,
        state: () => "",
        leave: row("leave", { sure: "途中で出る" }),
        rows: () => [row("rematch")()],
        exits: () => [row("stop")()],
      },
    };
    return { s, did, cfg };
  };
  it("メニューにやり直しと編成が無く、抜けるには2回押す", () => {
    const { s, did, cfg } = rig();
    s.menu.put([pause(s, { cfg, training: null, speed: 1, resetTraining: () => undefined })]);
    expect(s.menu.spec!.rows.map((r) => r.id)).toEqual([
      "resume",
      "moves",
      "guide",
      "settings",
      "stop",
      "leave",
    ]);
    press(s, "up", "ok");
    expect(did).toEqual([]);
    press(s, "ok");
    expect(did).toEqual(["leave"]);
    sound(s);
  });

  it("結果には部屋が渡した行と抜ける行が並び、戻るは部屋へ戻る", () => {
    const { s, did, cfg } = rig();
    s.menu.put([result(s, { ...outcomes[0]!, cfg })]);
    const ids = s.menu.spec!.rows.map((r) => r.id);
    expect(ids[0]).toBe("rematch");
    expect(ids.at(-1)).toBe("leave");
    expect(ids).not.toContain("setup");
    press(s, "ok");
    expect(did).toEqual(["rematch"]);
    const to: string[] = [];
    s.leave = (page) => void to.push(page);
    press(s, "back");
    expect(to).toEqual(["room"]);
  });

  it("リプレイの一覧と見終えた結果に、どの機体がだれかを出す", () => {
    const s = new Stage(shows, () => 0.5);
    const o = outcomes[0]!;
    const r: SavedReplay = {
      ...o.ended.replay,
      names: { 0: "ミナミ", 1: "CPU", 2: "<カワセミ>", 3: "モズ 2P" },
    };
    const said = ["ミナミ", "CPU", "&lt;カワセミ&gt;", "モズ 2P"];
    s.save.replays = [r];
    s.menu.put([replays(s)]);
    s.menu.to("replays", replayId(r));
    for (const name of said) expect(s.menu.spec!.view!.html()).toContain(name);
    s.menu.put([result(s, { ...o, cfg: toReplay(r) })]);
    for (const name of said) expect(s.menu.spec!.view!.html()).toContain(name);
  });
});

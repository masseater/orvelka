import type { WebGPURenderer } from "three/webgpu";
import type { Mood } from "../audio/music.ts";
import { Sound } from "../audio/sound.ts";
import { STAGES } from "../sim/stage.ts";
import { fatal } from "../ui/fatal.ts";
import { Sheet } from "../ui/sheet.ts";
import { quarry } from "../view/quarry.ts";
import { Bench } from "./bench.ts";
import { desk } from "./desk.ts";
import { DEVICE_NAME, Devices } from "./devices.ts";
import { ANY, type Form, type Kind, formOf, sortie } from "./form.ts";
import { Foundry, crew } from "./foundry.ts";
import { Lots } from "./lots.ts";
import { Match, type MatchConfig, type Mode } from "./match.ts";
import { type Frame, Menu, type Page, type Tone } from "./menu.ts";
import { type SaveData, load, store, trim, watch, wipe } from "./save.ts";
import type { App, Desk, Pose } from "./screens/app.ts";
import { keyOf } from "./screens/app.ts";
import { measured } from "./screens/bench.ts";
import { drilled } from "./screens/drills.ts";
import { firstRow, home, title } from "./screens/home.ts";
import { SPEEDS, pause } from "./screens/pause.ts";
import { result } from "./screens/result.ts";
import { setup } from "./screens/setup.ts";
import { Showroom } from "./showroom.ts";

const POSE: Record<Pose, { shift: number; near: number; rise: number }> = {
  title: { shift: 0.31, near: 66, rise: 0 }, home: { shift: 0.21, near: 62, rise: 0 }, setup: { shift: 0.04, near: 68, rise: 0.085 },
};
const REST = 400;
const SETTLE = 220;
const LATE = 300;
const DIM = 130;
const GUARD = 600;
const BASE = "base";
const HELD = "held";

function dice(seed: string | null): () => number {
  if (seed === null) return Math.random;
  let s = Number(seed) | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    const t = Math.imul(s ^ (s >>> 15), 1 | s);
    const u = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((u ^ (u >>> 14)) >>> 0) / 2 ** 32;
  };
}

export class Shell implements App {
  readonly save: SaveData = load();
  readonly form: Form;
  readonly lots: Lots;
  readonly devices: Devices;
  readonly sound = new Sound();
  readonly menu: Menu;
  readonly desk: Desk = desk;
  readonly sheet: Sheet;
  match: Match | null = null;
  blocked = false;
  silent = false;
  private room: Showroom | null = null;
  private probe: Bench | null = null;
  private loading = false;
  private lobby: Frame[] = [];
  private report: Frame[] | null = null;
  private foundry = new Foundry();
  private veil = document.createElement("div");
  private note = document.createElement("p");
  private now = 0;
  private dirty = 0;
  private hush = 0;
  private stay = false;
  private begun = false;
  private quick = false;
  private warming = false;
  private scene = 0;
  private moving = 0;
  private calling = 0;
  private wanted = ANY;

  constructor(private renderer: WebGPURenderer, private stage: HTMLElement, ui: HTMLElement, private q: URLSearchParams) {
    this.form = formOf({ ...this.save.last, ...Object.fromEntries([...q].map(([k, v]) => [k, Number(v)])) });
    this.lots = new Lots(() => this.save.lots, dice(q.get("seed")));
    this.devices = new Devices(this.save.bindings);
    this.devices.touch = () => this.sound.start();
    this.devices.paste = (text) => this.menu.paste(text);
    this.menu = new Menu((k) => this.blip(k));
    const page = document.createElement("div");
    this.veil.className = "load";
    this.note.className = "note";
    ui.replaceChildren(page);
    ui.append(this.note);
    this.sheet = new Sheet(page, this.menu, () => this.devices.prompt());
    ui.after(this.veil);
    this.veil.remove();
    this.note.hidden = true;
    this.quick = q.has("short");
    this.scene = Math.max(0, this.form.stage);
    this.volume();
    this.listen();
    this.flush();
  }

  private listen(): void {
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) return;
      this.probe?.skip();
      this.flush();
      if (this.playing && !this.match?.cfg.live) this.halt();
    });
    addEventListener("blur", () => this.playing && !this.match?.cfg.live && this.halt("別の窓に移ったので止めた"));
    addEventListener("pagehide", () => this.flush());
    addEventListener("beforeunload", (e) => {
      const m = this.match;
      if (m && !m.ended && (m.cfg.mode === "battle" || m.cfg.mode === "course") && !this.stay) e.preventDefault();
    });
    document.addEventListener("fullscreenchange", () => {
      if (!this.desk.full && this.playing && !this.match?.cfg.live) this.halt("全画面を抜けたので止めた");
    });
    let spent = false;
    addEventListener("pointerdown", () => {
      spent = this.devices.waiting !== null;
      this.devices.refuse("cancel");
    }, true);
    for (const type of ["click", "contextmenu"]) addEventListener(type, (e) => {
      if (!spent) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
    if (history.state !== HELD) history.replaceState(BASE, "");
    addEventListener("popstate", ({ state }) => {
      if (state === HELD) return;
      if (state !== BASE) return history.replaceState(BASE, "");
      if (!this.begun || this.menu.page === "title") return history.back();
      history.pushState(HELD, "");
      if (this.devices.waiting) this.devices.refuse("cancel");
      else if (this.menu.spec) this.menu.back();
      else if (this.probe) this.abandon();
      else this.halt();
    });
    watch(this.save, () => {
      this.devices.bindings = this.save.bindings;
      this.volume();
      this.menu.refresh();
    });
  }

  private get playing(): boolean {
    return !!this.match && !this.menu.spec && !this.probe && this.match.cfg.humans.length > 0;
  }

  get mode(): Mode | "menu" {
    return this.match?.cfg.mode ?? "menu";
  }

  blip(tone: Tone): void {
    this.sound.blip(tone);
  }

  volume(): void {
    const s = this.save.settings;
    this.sound.volume = { sfx: s.sfx, music: s.music };
    this.sound.apply();
    for (const v of this.match?.view.viewers ?? []) v.follow.shake = s.shake;
  }

  regrade(): void {
    this.room?.grade(this.save.settings.quality);
    this.match?.view.grade(this.save.settings.quality);
  }

  keep(): void {
    this.save.last = { ...this.form };
    this.dirty = this.now || 1;
  }

  private flush(): void {
    this.dirty = 0;
    if (!this.stay) this.blocked = store(this.save) === "blocked";
  }

  wipe(): void {
    this.stay = true;
    wipe();
    location.reload();
  }

  seed(): number {
    return this.q.has("seed") ? Number(this.q.get("seed")) : (Math.random() * 1e9) | 0;
  }

  pose(at: Pose): void {
    if (this.room) Object.assign(this.room, POSE[at]);
  }

  private get own(): number {
    return this.form.me === ANY ? this.lots.of("me") : this.form.me;
  }

  show(machine: number): void {
    this.wanted = machine;
    if (!this.room) return;
    clearTimeout(this.calling);
    if (machine === ANY) return this.room.show(null);
    if (this.foundry.has(machine)) return this.room.show(machine);
    this.calling = window.setTimeout(() => {
      const show = (who: number | null) => (): void => {
        if (this.wanted === machine) this.room?.show(who);
      };
      const late = setTimeout(show(null), LATE);
      void this.foundry.make(machine).then(show(machine), (e: unknown) => {
        console.warn(e);
        this.menu.say("機体の形が届かない。もう一度選ぶと読み直す");
      }).finally(() => clearTimeout(late));
    }, SETTLE);
  }

  stand(stage: number): void {
    if (stage < 0 || !this.room) return;
    this.scene = stage;
    clearTimeout(this.moving);
    if (stage === this.room.stage) return this.stage.classList.remove("dim");
    this.moving = window.setTimeout(() => void this.move(stage), SETTLE);
  }

  private async move(stage: number): Promise<void> {
    await quarry(STAGES[stage]!);
    const still = (): boolean => !!this.room && this.scene === stage && this.room.stage !== stage;
    if (!still()) return;
    this.stage.classList.add("dim");
    await new Promise((r) => setTimeout(r, DIM));
    if (still()) this.room!.stand(stage);
    this.stage.classList.remove("dim");
  }

  private async forge(list: readonly number[], label: string, stage: number, fine = false): Promise<void> {
    const ground = quarry(STAGES[stage]!);
    this.veil.innerHTML = `<b class="draft">${label}</b><i></i>`;
    this.stage.after(this.veil);
    const bar = this.veil.querySelector("i")!;
    let done = 0;
    const step = (): void => bar.style.setProperty("--v", `${((done++ + 0.4) / (list.length * (fine ? 2 : 1) + 1.4)) * 100}%`);
    step();
    for (const i of list) {
      await this.foundry.make(i);
      step();
    }
    await ground;
    step();
    if (fine) await Promise.all(list.map((i) => this.foundry.sharpen(i).then(step)));
    await new Promise((r) => setTimeout(r, 20));
  }

  async open(): Promise<void> {
    this.loading = true;
    await this.forge([this.own], "ORVELKA", this.scene);
    this.enter();
    this.loading = false;
    const kind = this.q.get("auto") as Kind | null;
    if (kind) {
      this.menu.put([home(this), setup(this, kind)]);
      this.play(sortie(kind, this.lots.cast(kind, this.form), { seed: this.seed(), cpu: this.q.has("cpu"), ...(kind === "course" ? { course: { id: "shoal", leg: 0 } } : {}) }));
    } else this.menu.put([title(this)]);
  }

  private enter(): void {
    if (this.match) this.scene = this.match.cfg.setup.stage;
    this.match?.dispose();
    this.match = null;
    this.stage.replaceChildren(this.renderer.domElement);
    this.stage.classList.remove("dim");
    this.room ??= new Showroom(this.renderer, this.save.settings.quality, this.scene);
    this.show(this.own);
    this.veil.remove();
    this.sound.music.play("menu");
  }

  private start(): void {
    this.begun = true;
    if (history.state !== HELD) history.pushState(HELD, "");
    this.sound.blip("go");
    this.menu.put([home(this)]);
    this.menu.to("home", firstRow(this));
    this.devices.hush();
    this.warm();
  }

  private warm(): void {
    if (this.warming) return;
    this.warming = true;
    const soon = (): number[] => [...this.lots.drawn, this.form.me, this.form.mate, this.form.foeA, this.form.foeB].filter((i) => i !== ANY);
    setTimeout(() => this.watchOver(this.foundry.warm(() => !this.match && !this.loading, soon)), 900);
  }

  private watchOver(work: Promise<void>): void {
    work.catch((e: unknown) => {
      console.error(e);
      fatal("トマッタ", ["試合の用意に失敗した。設定とリプレイは残っている。"], e instanceof Error ? (e.stack ?? e.message) : String(e));
    });
  }

  play(cfg: MatchConfig): void {
    if (this.loading) return;
    const frames = this.menu.take();
    if (cfg.clip) this.report ??= frames;
    else {
      this.report = null;
      if (this.room) this.lobby = frames;
    }
    this.watchOver(this.begin(cfg));
  }

  private async begin(cfg: MatchConfig): Promise<void> {
    this.loading = true;
    this.flush();
    const list = crew(cfg.setup.slots.flatMap((s) => (s ? [s.machine] : [])));
    await this.forge(list, cfg.clip ? "リプレイ" : "シュツゲキ", cfg.setup.stage, true);
    this.room?.dispose();
    this.room = null;
    this.match?.dispose();
    const m = new Match(this.renderer, cfg, this.devices, this.sound, this.save, this.stage);
    this.match = m;
    this.sound.music.play(cfg.mode === "training" ? "menu" : (`battle${cfg.setup.stage}` as Mood));
    this.sound.blip("go");
    if (cfg.clip) m.speed = 0.5;
    this.veil.remove();
    this.devices.hush();
    this.loading = false;
    if (this.playing && !cfg.live && !document.hasFocus()) this.halt("別の窓に移ったので止めた");
  }

  again(): void {
    if (this.match) this.play({ ...this.match.cfg, brief: true });
  }

  resume(): void {
    if (!this.match) return;
    this.match.paused = false;
    this.menu.take();
    this.devices.hush();
  }

  leave(page: string, at = ""): void {
    if (this.loading) return;
    const k = this.lobby.findIndex((f) => f.page.id === page);
    const frames: Frame[] = k >= 0 ? this.lobby.slice(0, k + 1) : [{ page: home(this), at: page }];
    if (at) frames.at(-1)!.at = at;
    this.report = null;
    this.probe = null;
    this.note.hidden = true;
    this.enter();
    this.menu.put(frames);
    this.devices.hush();
  }

  measure(): void {
    if (this.loading) return;
    const frames = this.menu.take();
    if (this.room) this.lobby = frames;
    this.watchOver(this.gauge());
  }

  private async gauge(): Promise<void> {
    this.loading = true;
    await this.forge([0, 1, 2, 3], "ケイソク", 0, true);
    this.room?.dispose();
    this.room = null;
    this.match?.dispose();
    this.match = new Match(this.renderer, { setup: { stage: 0, seed: 7, slots: [{ machine: 0, burst: 0 }, { machine: 1, burst: 1 }, { machine: 2, burst: 1 }, { machine: 3, burst: 2 }] }, humans: [{ slot: 0, devices: [] }], levels: [3, 3, 3, 3], mode: "bench" }, this.devices, this.sound, this.save, this.stage);
    this.probe = new Bench(this.renderer, this.quick ? 6 : 2400);
    this.veil.remove();
    this.note.hidden = false;
    this.devices.hush();
    this.loading = false;
  }

  halt(why = ""): void {
    const m = this.match;
    if (!m || m.ended || this.menu.spec || this.loading || this.probe) return;
    m.paused = !m.cfg.live;
    if (m.paused) this.sound.quiet();
    this.devices.hush();
    if (m.cfg.clip) return this.recall();
    this.menu.put([pause(this, m, why)]);
  }

  private recall(): void {
    this.sound.quiet();
    this.menu.put(this.report ?? [home(this)]);
    this.report = null;
    this.menu.mute(this.now + GUARD);
    this.devices.hush();
  }

  private finish(m: Match): void {
    const { cfg } = m;
    const r = m.ended!;
    if (cfg.clip) return this.recall();
    let page: Page;
    if (cfg.drill) {
      this.save.lessons[cfg.drill] = 1;
      page = drilled(this, cfg.drill);
    } else {
      if (cfg.mode === "battle" || cfg.mode === "course") this.save.replays = trim([r.replay, ...this.save.replays]);
      page = result(this, { cfg, ended: r, seats: m.huds.map((h) => h.slot), ledger: m.ledger, world: m.world });
    }
    this.keep();
    this.sound.quiet();
    this.devices.refuse("cancel");
    this.menu.put([page]);
    this.menu.mute(this.now + GUARD);
    this.devices.hush();
  }

  tick(now: number, mute = false): void {
    const { devices, menu, sound } = this;
    if (this.dirty && now - this.dirty > REST) this.flush();
    this.now = now;
    devices.poll(now);
    if (sound.state !== "suspended") this.hush = now;
    this.silent = now - this.hush > 1200;
    if (devices.cues.length) this.sheet.byKeys();
    devices.away = !!menu.spec;
    devices.sink = menu.typing ? (letter) => menu.type(letter) : null;
    if (this.loading) return devices.settle();
    if (this.probe) this.measuring(this.probe, now);
    else if (menu.spec) this.browse(now, mute);
    else if (this.match) this.fight(this.match, now, mute);
    const m = this.match;
    document.documentElement.classList.toggle("playing", !menu.spec && !!m);
    this.stage.classList.toggle("bare", !!menu.spec && !!m && !(m.cfg.live && !m.ended) && !menu.row?.hud);
    this.sheet.render();
  }

  private browse(now: number, mute: boolean): void {
    const { devices, menu } = this;
    const beat = this.lots.tick(now);
    if (beat) this.blip(beat === "land" ? "ok" : "move");
    if (menu.page !== "title") menu.feed(devices.cues, now);
    else if (devices.struck) this.start();
    devices.settle();
    if (this.loading) return;
    const m = this.match;
    if (m?.cfg.live && !m.ended) {
      m.frame(now, mute);
      if (m.ended) this.finish(m);
    } else if (m) m.idle(now, mute);
    else if (!mute) this.room?.frame(now, this.save.settings.scale);
  }

  private abandon(): void {
    this.sound.blip("back");
    this.leave("home", "bench");
  }

  private measuring(b: Bench, now: number): void {
    if (this.devices.cues.some((c) => c.go === "back")) return this.abandon();
    const done = b.tick(this.match!, now);
    const text = `1440p で測っている ${Math.floor(b.progress * 100)}%　${this.devices.prompt().back} でやめる`;
    if (this.note.textContent !== text) this.note.innerHTML = `<span>${text}</span>`;
    if (!done) return;
    const r = b.report();
    (window as unknown as { orvelkaBench: unknown }).orvelkaBench = r;
    this.probe = null;
    this.note.hidden = true;
    this.menu.put([measured(this, r)]);
  }

  private fight(m: Match, now: number, mute: boolean): void {
    const { devices } = this;
    const lost = devices.lost.find((id) => m.cfg.humans.some((h) => h.devices.includes(id) && (h.devices.length === 1 || devices.lastKind === "pad")));
    if (lost) return this.halt(`${DEVICE_NAME[lost]}の接続が切れた${m.cfg.live ? "" : "ので止めた"}`);
    if (devices.hit("pause")) return this.halt();
    if (m.cfg.mode === "replay") this.watching(m);
    else if (m.cfg.mode === "training") this.training(m);
    const warp = Number(this.q.get("warp") ?? 0);
    for (let i = 0; i < warp && !m.ended; i++) m.step(false);
    m.frame(now, mute);
    if (m.ended) this.finish(m);
  }

  private training(m: Match): void {
    const { devices } = this;
    const key = keyOf(this);
    if (devices.hit("order") || devices.tapped("KeyT")) m.resetTraining();
    if (m.training && devices.tapped("KeyR")) m.training.toggleRecord();
    m.huds[0]!.hint = m.drill ? `${key("order")} 位置を戻す   ${key("pause")} メニュー` : `${key("pause")} 相手の行動と表示を選ぶ   ${key("order")} 位置を戻す${devices.lastKind === "keys" ? "   R 記録の開始と終了" : ""}`;
  }

  private watching(m: Match): void {
    const { devices } = this;
    const key = keyOf(this);
    const p = devices.prompt();
    for (const { go, again } of devices.cues) {
      if (again) continue;
      const d = go === "right" ? 1 : go === "left" ? -1 : 0;
      if (d && m.paused) {
        if (d > 0) m.step(true);
      } else if (d) m.speed = SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, SPEEDS.indexOf(m.speed) + d))]!;
      if (go === "ok") m.paused = !m.paused;
      if (go === "up" || go === "down") m.look(go === "down" ? 1 : -1);
    }
    if (devices.hit("search")) m.look(1);
    m.huds[0]!.hint = `${m.paused ? `止めている   ${p.side} 1コマ進める   ${p.ok} 再開` : `速さ ×${m.speed}   ${p.side} 速さ   ${p.ok} 止める`}   ${p.move} 視点   ${key("pause")} ${m.cfg.clip ? "結果へ戻る" : "メニュー"}`;
  }
}

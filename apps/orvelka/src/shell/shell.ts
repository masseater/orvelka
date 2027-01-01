import type { CanvasTarget, WebGPURenderer } from "three/webgpu";
import { Sound, type Mood } from "#/audio/index.ts";
import { Devices, keysAtHand } from "#/controls/index.ts";
import { PICTURES } from "#/faces/index.ts";
import { fatal } from "#/fatal.ts";
import { Fit, Stopwatch } from "#/frames/index.ts";
import { dress, type Icon } from "#/lettering/index.ts";
import { Bench, Endless, Match } from "#/match/index.ts";
import { crew, type Foundry } from "#/mech/index.ts";
import { Menu, Sheet, type Frame, type Page, type Tone } from "#/menu/index.ts";
import { nameOf } from "#/names.ts";
import {
  ANY,
  Mesh,
  codeFromHash,
  discardTicket,
  inviteLink,
  rememberBeingAlone,
  ticketOfLastTab,
  ticketOfThisTab,
  type BoutPlan,
  type Ticket,
} from "#/net/index.ts";
import { Autopilot, Party, Signals, isOutdated, openVersion, type News } from "#/online/index.ts";
import { Logbook } from "#/records/index.ts";
import { dye } from "#/render/index.ts";
import { ROOM_REV, trim } from "#/replay/index.ts";
import { store, watch, wipe, type SaveData } from "#/save/index.ts";
import {
  Filming,
  LOGO,
  SPEEDS,
  clearing,
  drilled,
  firstRow,
  handsOf,
  home,
  keyOf,
  many,
  matchHands,
  measured,
  online,
  onlineMatch,
  pause,
  result,
  room,
  setup,
  title,
  versus,
  type App,
  type Desk,
  type Pose,
  type Showing,
} from "#/screens/index.ts";
import {
  sortie,
  type Form,
  type Kind,
  type Lots,
  type MatchConfig,
  type Mode,
} from "#/sortie/index.ts";
import { isEmulated, quarry } from "#/stage/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import { Booth, type Lever } from "./booth.ts";
import { desk } from "./desk.ts";
import type { Opening } from "./opening.ts";
import { Showroom, type Vantage } from "./showroom.ts";
import { ScreenWakeLock } from "./wakelock.ts";

const POSE: Record<Pose, Vantage> = {
  title: { shift: 0.26, near: 42, rise: -0.06 },
  home: { shift: 0.21, near: 62, rise: 0 },
  setup: { shift: 0.04, near: 68, rise: 0.085 },
  dossier: { shift: 0.21, near: 62, rise: 0, far: 88 },
};
const SIGN: Record<News["what"], Icon> = {
  join: "invite",
  back: "link",
  lost: "cut",
  left: "exit",
};
const SAYS = words(
  {
    flown: "CPU が操縦中",
    marked: "印を付けた",
    menu: "メニュー",
    reset: "位置を戻す",
    record: "記録",
    stop: "記録を終える",
    unready: "試合を用意できなかった",
    absent: "機体を読み込めなかった",
    occupied: "いまの部屋を出ると、招待された部屋に入れる",
    relinked: "つながり直した",
    over: "切れているあいだに、試合が終わった",
    calledOff: "試合を切り上げた",
    vacated: "操作がなかったので、席を空けた",
    severed: "回線が切れている。つなぎ直している",
    awaiting: (names: string) => `${names} を待っている`,
    unplugged: (device: string) => `${device}の接続が切れた`,
    news: {
      join: (name: string) => `${name} が部屋に入った`,
      back: (name: string) => `${name} が戻った`,
      lost: (name: string) => `${name} の接続が切れた`,
      left: (name: string) => `${name} が部屋を出た`,
    },
    bouts: (n: string) => `${n}試合`,
    view: "視点",
    auto: "自動",
    speed: "速さ",
    frame: "1コマ",
    hold: "止める",
    go: "再開",
    result: "結果へ戻る",
    quit: "やめる",
  },
  {
    flown: "CPU in control",
    marked: "Marked",
    menu: "Menu",
    reset: "Reset",
    record: "Record",
    stop: "Stop",
    unready: "Couldn't set up the match",
    absent: "Couldn't load the machine",
    occupied: "Leave this room to join the one you were invited to",
    relinked: "Reconnected",
    over: "The match ended while you were disconnected",
    calledOff: "The match was called off",
    vacated: "No input, so your seat was opened",
    severed: "Connection lost. Reconnecting",
    awaiting: (names) => `Waiting for ${names}`,
    unplugged: (device) => `${device} disconnected`,
    news: {
      join: (name) => `${name} joined`,
      back: (name) => `${name} is back`,
      lost: (name) => `${name} lost connection`,
      left: (name) => `${name} left`,
    },
    bouts: (n) => `${n} matches`,
    view: "View",
    auto: "AUTO",
    speed: "Speed",
    frame: "1 frame",
    hold: "Pause",
    go: "Resume",
    result: "Back to result",
    quit: "Quit",
  },
);
const REST = 400;
const SETTLE = 220;
const LATE = 300;
const GUARD = 600;
const BASE = "base";
const HELD = "held";
const HASTE = 10;
const JOT = 10000;
const SHOWN = 900;
const NEXT = 12000;
const LIFTED = 240;

export class Shell implements App {
  private renderer: WebGPURenderer;
  private stage: HTMLElement;
  private readonly opening: Opening;
  readonly save: SaveData;
  readonly logbook: Logbook;
  readonly form: Form;
  readonly lots: Lots;
  readonly devices: Devices;
  readonly sound = new Sound(true, keysAtHand());
  readonly menu: Menu;
  readonly desk: Desk = desk;
  readonly studio: Filming;
  readonly sheet: Sheet;
  private readonly fits: Record<"battle" | "room", Fit>;
  private fit: Fit | null = null;
  private readonly stopwatch: Stopwatch;
  private drawn = 0;
  match: Match | null = null;
  blocked = false;
  silent = false;
  readonly emulated: boolean;
  party: Party | null = null;
  endless: Endless | null = null;
  private autopilot: Autopilot | null = null;
  signals: Signals;
  private readonly booth: Booth;
  room: Showroom | null = null;
  private probe: Bench | null = null;
  loading = false;
  private lobby: Frame[] = [];
  private report: Frame[] | null = null;
  readonly foundry: Foundry;
  wakeLock = new ScreenWakeLock();
  private veil = document.createElement("div");
  private now = 0;
  private dirty = 0;
  private hush = 0;
  private jotted = 0;
  private marked = 0;
  private due = 0;
  stay = false;
  private hasty = false;
  private begun = false;
  private quick = false;
  private warming = false;
  private scene: number;
  private moving = 0;
  private calling = 0;
  wanted = ANY;
  private staged: Showing | null = null;
  private canvas: CanvasTarget;
  private readonly q: URLSearchParams;

  constructor(renderer: WebGPURenderer, stage: HTMLElement, ui: HTMLElement, opening: Opening) {
    this.renderer = renderer;
    this.stage = stage;
    this.opening = opening;
    const { save } = opening;
    this.q = opening.q;
    this.save = save;
    this.form = opening.form;
    this.lots = opening.lots;
    this.foundry = opening.foundry;
    this.scene = opening.scene;
    this.logbook = new Logbook(save.replays);
    this.fits = { battle: new Fit(save.fits.battle), room: new Fit(save.fits.room) };
    this.canvas = renderer.getCanvasTarget();
    this.emulated = isEmulated(renderer);
    this.stopwatch = new Stopwatch(renderer);
    this.studio = new Filming(stage, this.q);
    for (const f of Object.values(this.fits)) f.blind = !this.stopwatch.able;
    this.devices = new Devices(save.bindings);
    this.devices.touch = () => {
      this.sound.start();
      this.wakeLock.touch(this.now);
    };
    this.devices.paste = (text) => this.menu.paste(text);
    this.menu = new Menu((k) => this.blip(k));
    const page = document.createElement("div");
    ui.replaceChildren(page);
    this.sheet = new Sheet(page, this.menu, () => this.devices.prompt());
    ui.after(this.veil);
    this.signals = new Signals(ui);
    this.booth = new Booth(ui);
    this.veil.remove();
    this.quick = this.q.has("short");
    this.suit();
    this.listen();
    this.flush();
  }

  private listen(): void {
    document.addEventListener("visibilitychange", () => {
      if (this.endless) this.sound.rest(document.hidden);
      if (!document.hidden) return this.wakeLock.touch(performance.now());
      this.probe?.skip();
      this.match?.skip();
      this.flush();
      this.jot();
      this.distract();
    });
    addEventListener("blur", () => this.distract());
    addEventListener("pagehide", () => {
      this.flush();
      if (this.party?.isAlone) rememberBeingAlone();
    });
    addEventListener("beforeunload", (e) => {
      const m = this.match;
      if (!this.stay) this.jot();
      if (this.studio.busy) e.preventDefault();
      if (
        !m ||
        m.ended ||
        m.aside ||
        (m.cfg.mode !== "battle" && m.cfg.mode !== "course") ||
        this.stay
      )
        return;
      e.preventDefault();
      if (m.cfg.live) e.stopImmediatePropagation();
    });
    addEventListener("hashchange", () => this.invited());
    document.addEventListener("fullscreenchange", () => {
      if (!this.desk.full) this.distract();
    });
    let spent = false;
    addEventListener(
      "pointerdown",
      () => {
        spent = this.devices.waiting !== null;
        this.devices.refuse("cancel");
      },
      true,
    );
    for (const type of ["click", "contextmenu"])
      addEventListener(
        type,
        (e) => {
          if (!spent) return;
          e.preventDefault();
          e.stopImmediatePropagation();
        },
        true,
      );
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
      this.suit();
      this.menu.refresh();
    });
  }

  private get playing(): boolean {
    return !!this.match && !this.menu.spec && !this.probe && !this.match.aside;
  }

  private distract(): void {
    if (this.playing && !this.match?.cfg.live && !this.endless) this.halt();
  }

  get mode(): Mode | "menu" {
    return this.match?.cfg.mode ?? "menu";
  }

  blip(tone: Tone): void {
    this.sound.blip(tone);
  }

  suit(): void {
    const s = this.save.settings;
    this.sound.volume = { sfx: s.sfx, music: s.music };
    this.sound.apply();
    this.sound.music.choice = s.tune;
    this.devices.force = s.rumble;
    dress(s);
    dye(s.sides);
    this.match?.suit(s);
  }

  sample(): void {
    this.sound.music.sample();
  }

  regrade(): void {
    for (const fit of Object.values(this.fits)) fit.forget();
    this.room?.grade();
    void this.match?.view.grade(this.save.settings.quality);
  }

  get encore(): number {
    return this.due ? Math.max(1, Math.ceil((this.due - this.now) / 1000)) : 0;
  }

  keep(): void {
    this.save.last = { ...this.form };
    this.dirty = this.now || 1;
  }

  private flush(): void {
    this.dirty = 0;
    this.save.fits = { battle: this.fits.battle.kept, room: this.fits.room.kept };
    if (!this.stay) this.blocked = store(this.save) === "blocked";
  }

  wipe(): void {
    this.stay = true;
    wipe();
    void this.logbook.burn().finally(() => location.reload());
  }

  private jot(last = false): void {
    const { match, endless } = this;
    this.jotted = this.now;
    if (!match || (match.ended && !last)) return;
    if (endless) return endless.write(match);
    const { entry } = match;
    if (entry) void this.logbook.write(entry);
  }

  seed(): number {
    return this.q.has("seed") ? Number(this.q.get("seed")) : (Math.random() * 1e9) | 0;
  }

  pose(at: Pose): void {
    this.sound.music.settle();
    if (this.room) this.room.vantage = POSE[at];
  }

  private get own(): number {
    return this.opening.own;
  }

  perform(show: Showing): void {
    this.wanted = ANY;
    this.staged = show;
    if (!this.room) return;
    clearTimeout(this.calling);
    const raise = (): void => {
      if (this.staged === show) this.room?.perform(show);
    };
    const absent = crew(show.world.fighters.map((f) => f.machine)).filter(
      (m) => !this.foundry.has(m),
    );
    if (!absent.length) return raise();
    this.calling = window.setTimeout(
      () =>
        void Promise.all(absent.map((m) => this.foundry.make(m))).then(raise, (e: unknown) => {
          console.warn(e);
          this.menu.say(SAYS.absent);
        }),
      SETTLE,
    );
  }

  show(machine: number): void {
    this.wanted = machine;
    this.staged = null;
    if (!this.room) return;
    clearTimeout(this.calling);
    if (machine === ANY) return this.room.show(null);
    if (this.foundry.has(machine)) return this.room.show(machine);
    this.calling = window.setTimeout(() => {
      const show = (who: number | null) => (): void => {
        if (this.wanted === machine) this.room?.show(who);
      };
      const late = setTimeout(show(null), LATE);
      void this.foundry
        .make(machine)
        .then(show(machine), (e: unknown) => {
          console.warn(e);
          this.menu.say(SAYS.absent);
        })
        .finally(() => clearTimeout(late));
    }, SETTLE);
  }

  stand(stage: number): void {
    if (stage < 0 || !this.room) return;
    this.scene = stage;
    clearTimeout(this.moving);
    if (stage === this.room.stage) return this.room.stand(stage);
    this.moving = window.setTimeout(() => void this.move(stage), SETTLE);
  }

  private async move(stage: number): Promise<void> {
    await quarry(STAGES[stage]!);
    if (this.scene === stage) this.room?.stand(stage);
  }

  private async forge<T>(
    list: readonly number[],
    cover: string,
    stage: number,
    fine: boolean,
    last: () => Promise<T>,
  ): Promise<T> {
    this.loading = true;
    const ground = quarry(STAGES[stage]!);
    this.veil.className = "screen veil load";
    this.veil.innerHTML = cover;
    this.stage.after(this.veil);
    const bar = this.veil.querySelector<HTMLElement>(".bar")!;
    let done = 0;
    const step = (): void =>
      bar.style.setProperty(
        "--v",
        `${((done++ + 0.4) / (list.length * (fine ? 2 : 1) + 2.4)) * 100}%`,
      );
    step();
    await Promise.all([ground.then(step), ...list.map((i) => this.foundry.make(i).then(step))]);
    if (fine) await Promise.all(list.map((i) => this.foundry.sharpen(i).then(step)));
    const paint = (): Promise<void> => new Promise((r) => setTimeout(r, 20));
    await paint();
    const made = await last();
    step();
    await paint();
    return made;
  }

  private unveil(): void {
    this.veil.classList.replace("load", "lifted");
    this.loading = false;
    setTimeout(() => this.loading || this.veil.remove(), LIFTED);
  }

  async open(): Promise<void> {
    const kind = this.q.get("auto") as Kind | null;
    const lastTicket = kind ? null : ticketOfThisTab();
    const ticket = lastTicket?.code === codeFromHash(location.hash) ? lastTicket : null;
    if (ticket) this.reconnect(ticket);
    await this.forge([this.own], LOGO, this.scene, false, () => this.enter().ready);
    this.unveil();
    if (kind) {
      this.menu.put([home(this), setup(this, kind)]);
      if (kind === "endless") this.playEndlessly();
      else
        this.play(
          sortie(kind, this.lots.cast(kind, this.form), {
            seed: this.seed(),
            cpu: this.q.has("cpu"),
            ...(kind === "course" ? { course: { id: "shoal", leg: 0 } } : {}),
          }),
        );
    } else if (ticket) {
      this.begun = true;
      if (!history.state) history.pushState(HELD, "");
      this.menu.put([home(this), online(this, ticket.code), room(this)]);
      this.warm();
    } else this.menu.put([title(this)]);
  }

  get lastRoom(): string {
    return ticketOfLastTab()?.code ?? "";
  }

  returnRoom(): void {
    this.reconnect(ticketOfLastTab()!);
    this.menu.open(room(this));
  }

  private invited(): void {
    const code = codeFromHash(location.hash);
    if (this.party) {
      if (code === this.party.code) return;
      this.mark(this.party.code);
      this.menu.say(SAYS.occupied);
    } else if (code && this.begun && !this.match && !this.loading && !this.probe)
      this.menu.put([home(this), online(this, code)]);
  }

  private mark(code: string): void {
    const page = location.href.split("#")[0]!;
    history.replaceState(history.state, "", code ? inviteLink(code, page) : page);
  }

  enterRoom(code: string, founder: boolean): void {
    this.connect(code, founder, founder ? 0 : Number.POSITIVE_INFINITY);
    this.menu.open(room(this));
  }

  private reconnect({ code, founder, wasAlone }: Ticket): void {
    this.connect(code, founder, wasAlone ? 0 : founder ? 4000 : 8000);
  }

  private connect(code: string, founder: boolean, openAfterMs: number): void {
    const { name, hands, delay } = this.save.online;
    this.party?.close();
    const party: Party = new Party({
      code,
      founder,
      openAfterMs,
      name,
      inputDelay: delay,
      rev: ROOM_REV,
      hands: handsOf(this, hands),
      connect: async (at, first) => {
        const [connection, old] = await Promise.all([
          Mesh.enter(at, first),
          openAfterMs ? false : isOutdated(),
        ]);
        if (!old || this.party !== party) return connection;
        this.desk.reload();
        return new Promise(() => undefined);
      },
      moveToVersion: (rev) => openVersion(rev, code),
      now: () => performance.now(),
      wallClock: () => Date.now(),
      random: Math.random,
    });
    this.party = party;
    this.mark(code);
  }

  leaveRoom(): void {
    this.party?.close();
    this.party = null;
    discardTicket();
    this.mark("");
    if (this.match) this.leave("online");
    else this.menu.to("online");
  }

  private board(p: Party, plan: BoutPlan): void {
    const { devices } = this;
    const autopilot = new Autopilot(plan.cpuLevels, {
      now: () => performance.now(),
      hidden: () => document.hidden,
      focused: () => document.hasFocus(),
      inMenu: () => devices.away,
    });
    this.autopilot = autopilot;
    devices.refuse("cancel");
    this.signals.clear();
    this.blip("ready");
    this.play(onlineMatch(this, p, plan, (slot, own) => autopilot.read(slot, devices.read(own))));
  }

  private crew(p: Party, now: number): void {
    for (const n of p.tick()) this.hail(n, now);
    if (this.loading) return;
    if (p.boutToEnter) {
      const { resultOverturned } = p;
      this.board(p, p.boutToEnter);
      if (resultOverturned) this.signals.tell("link", SAYS.relinked, now);
      return;
    }
    matchHands(this);
    const hasty =
      !p.isReady && p.secondsUntilReady <= HASTE && p.hands.some((_, hand) => p.seatOf(hand) >= 0);
    if (hasty && !this.hasty) this.blip("ready");
    this.hasty = hasty;
    const m = this.match;
    const live = m?.cfg.live && !m.ended ? m : null;
    const { calledOff } = p;
    if (live && calledOff) {
      this.leave("room");
      return this.menu.say(
        calledOff === "missed" ? SAYS.over : SAYS.calledOff,
        calledOff === "stopped",
      );
    }
    const late = live?.cfg.live!.playback.bout ? [] : p.stillLoading;
    if (live) for (const h of live.huds) h.names = p.names(live.cfg.live!.playback.plan, true);
    if (live && !this.menu.spec)
      this.signals.render(
        live.view.staging.hud ? p.signals() : [],
        now,
        late.length
          ? ["clock", SAYS.awaiting(late.join(" / "))]
          : p.isCutOff
            ? ["cut", SAYS.severed]
            : null,
      );
    else this.signals.clear();
  }

  private hail({ what, name }: News, now: number): void {
    this.blip(what === "join" || what === "back" ? "join" : "lost");
    this.signals.tell(SIGN[what], SAYS.news[what](name), now);
  }

  private clear(): void {
    this.sound.quiet();
    this.renderer.setCanvasTarget(this.canvas);
    this.stage.replaceChildren(this.renderer.domElement);
  }

  private enter(): Showroom {
    const { match } = this;
    this.jot();
    if (match) this.scene = match.cfg.setup.stage;
    this.match = null;
    this.clear();
    const room = (this.room ??= new Showroom(
      this.renderer,
      this.save,
      this.fits.room,
      this.scene,
      this.stage,
    ));
    room.caps = (a) => this.devices.cap(this.devices.last() ?? "keysA", a);
    void room.ready.finally(() => match?.dispose());
    setTimeout(() => this.sound.prepare());
    this.show(this.own);
    this.sound.music.play("menu");
    return room;
  }

  private start(): void {
    this.begun = true;
    if (history.state !== HELD) history.pushState(HELD, "");
    this.sound.blip("go");
    const code = codeFromHash(location.hash);
    this.menu.put(code ? [home(this), online(this, code)] : [home(this)]);
    if (!code) this.menu.to("home", firstRow(this));
    this.devices.hush();
    this.warm();
  }

  private warm(): void {
    if (this.warming) return;
    this.warming = true;
    for (const src of PICTURES) new Image().src = src;
    const soon = (): number[] =>
      crew(
        [...this.lots.drawn, this.form.me, this.form.mate, this.form.foeA, this.form.foeB].filter(
          (i) => i !== ANY,
        ),
      );
    setTimeout(
      () => this.watchOver(this.foundry.warm(() => !this.match && !this.loading, soon)),
      900,
    );
  }

  private watchOver(work: Promise<void>): void {
    work.catch((e: unknown) => {
      console.error(e);
      fatal(SAYS.unready, e);
    });
  }

  playEndlessly(): void {
    this.endless = new Endless({ ...this.form }, this.seed(), this.logbook);
    this.play(this.endless.next);
  }

  play(cfg: MatchConfig, chosen = !this.due || this.now < this.due): void {
    if (this.loading) return;
    if (chosen) this.booth.wake();
    this.due = 0;
    const frames = this.menu.take();
    if (cfg.clip) this.report ??= frames;
    else {
      this.report = null;
      if (this.room) this.lobby = frames;
    }
    this.watchOver(this.begin(cfg));
  }

  private async launch(cfg: MatchConfig): Promise<Match> {
    const { room, match } = this;
    this.jot();
    const next = await this.forge(
      crew(cfg.setup.slots.flatMap((s) => (s ? [s.machine] : []))),
      versus(cfg),
      cfg.setup.stage,
      true,
      async () => {
        await room?.close();
        this.clear();
        const made = new Match(
          this.renderer,
          cfg,
          this.devices,
          this.sound,
          this.save,
          this.fits.battle,
          this.stage,
        );
        await made.rehearse();
        return made;
      },
    );
    this.room = null;
    this.match = next;
    room?.dispose();
    match?.dispose();
    this.unveil();
    this.devices.hush();
    return next;
  }

  private async begin(cfg: MatchConfig): Promise<void> {
    this.flush();
    const { endless, match } = this;
    const mood = cfg.mode === "training" ? "menu" : (`battle${cfg.setup.stage % 3}` as Mood);
    void this.sound.music.prepare(mood);
    const m = await this.launch(cfg);
    this.sound.music.play(mood);
    this.sound.blip("go");
    if (cfg.clip) m.speed = 0.5;
    else if (endless && match) m.speed = match.speed;
    if (!document.hasFocus()) this.distract();
  }

  again(): void {
    if (this.match) this.play({ ...this.match.cfg, brief: true });
  }

  resume(): void {
    if (!this.match) return;
    this.sound.music.settle();
    this.match.paused = false;
    this.menu.take();
    this.devices.hush();
  }

  leave(page: string, at = ""): void {
    if (this.loading) return;
    this.due = 0;
    const k = this.lobby.findIndex((f) => f.page.id === page);
    const frames: Frame[] = k >= 0 ? this.lobby.slice(0, k + 1) : [{ page: home(this), at: page }];
    if (at) frames.at(-1)!.at = at;
    this.party?.leaveBout();
    this.report = null;
    this.probe = null;
    this.enter();
    this.endless = null;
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
    await this.launch({
      setup: {
        stage: 0,
        seed: 7,
        slots: [
          { machine: 0, burst: 0 },
          { machine: 1, burst: 1 },
          { machine: 2, burst: 1 },
          { machine: 3, burst: 2 },
        ],
      },
      humans: [{ slot: 0, devices: [] }],
      levels: [3, 3, 3, 3],
      mode: "bench",
    });
    this.probe = new Bench(this.renderer, this.stopwatch, this.quick ? 6 : 2400);
  }

  halt(why = ""): void {
    const m = this.match;
    if (!m || m.ended || this.menu.spec || this.loading || this.probe) return;
    m.paused = !m.cfg.live;
    if (m.paused) this.sound.quiet();
    this.jot();
    this.devices.hush();
    if (m.cfg.clip) return this.recall();
    this.menu.put([{ page: pause(this, m, why), at: m.training?.recording ? "record" : "" }]);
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
    this.jot(true);
    if (this.endless) return this.play(this.endless.next, false);
    if (cfg.clip) return this.recall();
    let page: Page;
    if (cfg.drill) {
      this.save.lessons[cfg.drill] = 1;
      page = drilled(this, cfg.drill);
    } else {
      if (!m.aside) this.save.replays = trim([r.replay, ...this.save.replays]);
      m.view.staging.vacant = clearing;
      page = result(this, { ...m.account, cfg, ended: r });
    }
    this.keep();
    this.sound.quiet();
    this.devices.refuse("cancel");
    if (cfg.kind === "watch" && !this.wakeLock.nobodyIsThere(this.now)) this.due = this.now + NEXT;
    this.menu.put([page]);
    if (cfg.live && this.autopilot?.wasNeverSteered) {
      this.party?.sitOutAfterBout();
      this.menu.say(SAYS.vacated);
    }
    this.menu.mute(this.now + GUARD);
    this.devices.hush();
  }

  get scale(): number {
    return this.save.settings.scale || (this.match ? this.fits.battle : this.fits.room).at;
  }

  private pace(gap: number, work: number, mute: boolean): void {
    const { match, menu, room, fits } = this;
    const fit =
      mute || this.loading || this.probe || this.studio.busy || this.save.settings.scale
        ? null
        : !match
          ? room?.stocked && !menu.spec?.view?.solid
            ? fits.room
            : null
          : menu.spec
            ? null
            : fits.battle;
    if (fit !== this.fit) {
      this.fit = fit;
      fit?.rest();
    } else if (fit?.feed(gap, work)) this.keep();
  }

  tick(now: number, mute = false): void {
    const from = performance.now();
    const { fit, stopwatch } = this;
    const frames = mute ? null : this.match?.frames;
    const turn = (): void => this.turn(now, mute);
    const paced =
      fit?.timed && !mute
        ? (): void => stopwatch.time(turn, ({ delta }) => fit.paint(delta))
        : turn;
    if (frames) frames.time(paced, stopwatch);
    else paced();
    this.pace(now - this.drawn, performance.now() - from, mute);
    this.drawn = now;
    if (this.party) this.crew(this.party, now);
    this.wakeLock.hold(
      !!this.party ||
        !!this.endless ||
        this.studio.busy ||
        this.due > 0 ||
        (!!this.match && !this.menu.spec),
      now,
      !!this.endless || this.studio.busy,
    );
    this.entitle();
  }

  private get tally(): string {
    return this.endless ? SAYS.bouts(many(this.endless.score.bouts)) : "";
  }

  private get strain(): string {
    const { gpu, cpu } = this.endless?.load.recent ?? {};
    const read = (name: string, ms = 0): string => (ms ? `  ${name} ${ms.toFixed(1)}ms` : "");
    return `${this.tally}${read("GPU", gpu)}${read("CPU", cpu)}`;
  }

  private entitle(): void {
    const title =
      `${this.party?.tabTitle ?? (this.studio.busy ? `${Math.floor(this.studio.part * 100)}%` : this.tally)} ORVELKA`.trim();
    if (document.title !== title) document.title = title;
  }

  private turn(now: number, mute: boolean): void {
    const { devices, menu, sound } = this;
    if (this.dirty && now - this.dirty > REST) this.flush();
    this.now = now;
    devices.poll(now);
    if (sound.state !== "suspended") this.hush = now;
    this.silent = now - this.hush > 1200;
    if (devices.cues.length) this.sheet.byKeys();
    devices.away = !!menu.spec;
    if (this.studio.busy && menu.page !== "film") this.studio.stop();
    if (this.loading) return devices.settle();
    if (this.probe) this.measuring(this.probe, now);
    else if (menu.spec) this.browse(now, mute);
    else if (this.match) this.fight(this.match, now, mute);
    const m = this.match;
    if (menu.spec || this.loading || !(m?.aside || this.probe)) this.booth.close();
    document.documentElement.classList.toggle("playing", !menu.spec && !!m && !this.booth.open);
    const named = !!menu.spec?.view?.hud;
    for (const h of m?.huds ?? []) h.named = named;
    if (this.room) this.room.named = named && !m;
    this.stage.classList.toggle("bare", !!menu.spec && !named && !!m && !(m.cfg.live && !m.ended));
    devices.writing = !!menu.typing && !!menu.row?.entry?.free;
    devices.sink = menu.typing && !devices.writing ? (letter) => menu.type(letter) : null;
    this.sheet.render();
  }

  private browse(now: number, mute: boolean): void {
    const { devices, menu } = this;
    if (this.due && (devices.cues.length || devices.struck || menu.at)) this.due = 0;
    else if (this.due && now >= this.due) return menu.row!.act!();
    if (menu.page !== "title") menu.feed(devices.cues, now);
    else if (devices.struck) this.start();
    devices.settle();
    if (this.loading || this.studio.busy) return;
    const solid = !!menu.spec?.view?.solid;
    const m = this.match;
    if (m?.cfg.live && !m.ended) {
      m.frame(now, mute);
      if (m.ended) this.finish(m);
    } else if (m) m.idle(now, mute || solid);
    else if (this.room && !mute && !solid) {
      this.room.clear = this.sheet.room;
      this.room.frame(now);
    }
  }

  private abandon(): void {
    this.sound.blip("back");
    this.leave("settings", "bench");
  }

  private measuring(b: Bench, now: number): void {
    if (this.devices.cues.some((c) => c.go === "back")) return this.abandon();
    const done = b.tick(this.match!, now);
    const { back } = this.devices.prompt();
    const quit: Lever = { id: "quit", key: back, text: SAYS.quit, act: () => this.abandon() };
    this.booth.show([quit], now, true, `1440p  ${Math.floor(b.progress * 100)}%`);
    if (!done) return;
    const r = b.report();
    window.orvelkaBench = r;
    this.probe = null;
    this.menu.put([measured(this, r)]);
  }

  private fight(m: Match, now: number, mute: boolean): void {
    const { devices } = this;
    const lost = devices.lost.find((id) =>
      m.cfg.humans.some(
        (h) => h.devices.includes(id) && (h.devices.length === 1 || devices.lastKind === "pad"),
      ),
    );
    if (lost) return this.halt(SAYS.unplugged(devices.called(lost)));
    if (devices.hit("pause")) return this.halt();
    for (const h of m.huds)
      h.hints = m.cfg.live && !m.aside && this.autopilot?.isFlying ? [{ text: SAYS.flown }] : [];
    if (m.aside) this.attend(m, now);
    else {
      if (m.cfg.mode === "training") this.training(m);
      this.marking(m, now);
    }
    if (now - this.jotted > JOT) this.jot();
    const warp = m.cfg.live ? 0 : Number(this.q.get("warp") ?? 0);
    for (let i = 0; i < warp && !m.ended; i++) m.step(false);
    m.frame(now, mute);
    if (m.ended) this.finish(m);
  }

  private marking(m: Match, now: number): void {
    if (this.devices.marked) {
      m.mark();
      this.sound.blip("count");
      this.marked = now + SHOWN;
    }
    if (now < this.marked) for (const h of m.huds) h.hints = [{ text: SAYS.marked }];
  }

  private training(m: Match): void {
    const { devices } = this;
    const key = keyOf(this);
    if (devices.hit("order") || devices.tapped("KeyT")) m.resetTraining();
    if (m.training && devices.tapped("KeyR")) m.training.toggleRecord();
    const keys = devices.lastKind === "keys";
    m.huds[0]!.lift = m.training?.lift ?? 0;
    m.huds[0]!.hints = m.training?.recording
      ? [{ key: keys ? "R" : key("pause"), text: SAYS.stop }]
      : [
          { key: key("order"), text: SAYS.reset },
          ...(m.training && keys ? [{ key: "R", text: SAYS.record }] : []),
          { key: key("pause"), text: SAYS.menu },
        ];
  }

  private attend(m: Match, now: number): void {
    const { devices } = this;
    const { live, clip } = m.cfg;
    const p = devices.prompt();
    const hold = (): void => void (m.paused = !m.paused);
    const pace = (d: 1 | -1, round = false): void => {
      const n = SPEEDS.length;
      const to = SPEEDS.indexOf(m.speed) + d;
      m.speed = SPEEDS[round ? (to + n) % n : Math.max(0, Math.min(n - 1, to))]!;
    };
    for (const { go, again } of devices.cues) {
      const d = go === "right" || go === "down" ? 1 : -1;
      const across = go === "left" || go === "right";
      if (across && m.paused && d > 0) m.step(true);
      else if (again) continue;
      else if (go === "up" || go === "down" || (live && across)) m.look(d);
      else if (across && !m.paused) pace(d);
      else if (go === "ok" && !live) hold();
    }
    if (devices.hit("search")) m.look(1);
    const view: Lever = {
      id: "view",
      key: p.move,
      text: SAYS.view,
      value: m.auto
        ? SAYS.auto
        : nameOf(m.world.fighters.find((f) => f.slot === m.huds[0]!.slot)!.machine),
      act: () => m.look(1),
    };
    const menu: Lever = {
      id: "menu",
      key: keyOf(this)("pause"),
      text: clip ? SAYS.result : SAYS.menu,
      act: () => this.halt(),
    };
    const tempo: Lever = m.paused
      ? { id: "step", key: "→", text: SAYS.frame, act: () => m.step(true) }
      : {
          id: "speed",
          key: p.side,
          text: SAYS.speed,
          value: `×${m.speed}`,
          act: () => pace(1, true),
        };
    this.booth.show(
      live
        ? [view, menu]
        : [
            view,
            tempo,
            { id: "hold", key: p.ok, text: m.paused ? SAYS.go : SAYS.hold, act: hold },
            menu,
          ],
      now,
      devices.cues.length > 0 || devices.struck || m.paused,
      this.strain,
    );
  }
}

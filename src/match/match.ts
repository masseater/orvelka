import { CanvasTarget, type WebGPURenderer } from "three/webgpu";
import { Cpu } from "#/ai/index.ts";
import type { Ear, Sound } from "#/audio/index.ts";
import { BattleView } from "#/battle/index.ts";
import { Rumble, type Action, type DeviceId, type Devices } from "#/controls/index.ts";
import { FrameLog, type Fit, type Part } from "#/frames/index.ts";
import { Hud } from "#/hud/index.ts";
import { CPU_PLAYS, SEATS, framesDue, type Bout, type Timeline } from "#/net/index.ts";
import { Ledger, Recount, restart, type LogEntry, type Turn } from "#/records/index.ts";
import { pane } from "#/pane.ts";
import { HitBoxes } from "#/render/index.ts";
import { placeOf } from "#/names.ts";
import { REV, packWords, unpackWords, type SavedReplay } from "#/replay/index.ts";
import type { SaveData, Settings } from "#/save/index.ts";
import {
  NEUTRAL,
  bySlot,
  cloneWorld,
  createWorld,
  hashWorld,
  stepWorld,
  type World,
} from "#/sim/index.ts";
import { SQUADS, type MatchConfig } from "#/sortie/index.ts";
import { DRILLS, Drill, Training } from "#/training/index.ts";
import { words } from "#/words.ts";
import { Director } from "./director.ts";

const SAYS = words(
  { live: "通信 ", solo: "1対1", tag: "2対2" },
  { live: "Online ", solo: "1v1", tag: "2v2" },
);
export interface Result {
  winner: number;
  frames: number;
  fighters: {
    slot: number;
    machine: number;
    dealt: number;
    kills: number;
    deaths: number;
    team: number;
  }[];
  hash: number;
  replay: SavedReplay;
}

const STEP = 1000 / 60;
const AFTER = 150;
const RECOUNT = 60;
const RUSH = 600;
const CATCH = 4;
const WARMED = 6;
const HITCH = 25;
const DRY = 45;

const tape = (t: Timeline, frames: number): number[][] =>
  SEATS.map((n) => Array.from({ length: frames }, (_, f) => t.settledWords[n]!.at(f)));

export class Match {
  readonly renderer: WebGPURenderer;
  readonly cfg: MatchConfig;
  private devices: Devices;
  private sound: Sound;
  private save: SaveData;
  private fit: Fit;
  readonly world: World;
  readonly view: BattleView;
  readonly huds: Hud[] = [];
  readonly training: Training | null;
  readonly ledger = new Ledger();
  readonly drill: Drill | null;
  readonly frames: FrameLog | null;
  private director: Director | null = null;
  auto = false;
  private rumbles: Rumble[];
  private minds: Cpu[];
  private readonly born = Date.now();
  tracks: number[][] = [[], [], [], []];
  private marks: number[] = [];
  private turns: Turn[] = [];
  private told: string | undefined;
  private late = 0;
  private bout: Bout | null = null;
  private play: number[][] | null;
  private boxes: HitBoxes;
  private last = 0;
  private bank = 0;
  private flow = 0;
  private part = 1;
  private beats = 0;
  private struck = false;
  private sealed: Result | null = null;
  private recount: Recount | null = null;
  private drawn = 0;
  private gaps: number[] = [];
  private refresh = STEP;
  private extra: CanvasTarget | null = null;
  private size = "";
  speed = 1;
  paused = false;
  ended: Result | null = null;
  steps = 0;

  constructor(
    renderer: WebGPURenderer,
    cfg: MatchConfig,
    devices: Devices,
    sound: Sound,
    save: SaveData,
    fit: Fit,
    host: HTMLElement,
  ) {
    this.renderer = renderer;
    this.cfg = cfg;
    this.devices = devices;
    this.sound = sound;
    this.save = save;
    this.fit = fit;
    this.world = cfg.live?.playback.world ?? createWorld(cfg.setup);
    this.play = cfg.replay ? unpackWords(cfg.replay.words) : this.watched ? [[], [], [], []] : null;
    this.drill = cfg.drill
      ? new Drill(
          DRILLS.find((d) => d.id === cfg.drill)!,
          (a) => this.keyName(0, a),
        )
      : null;
    this.drill?.place(this.world);
    if (cfg.clip && this.play)
      while (this.world.frame < cfg.clip.from) stepWorld(this.world, this.words());
    const views = cfg.humans.length
      ? cfg.humans.map((h) => h.slot)
      : [cfg.clip?.slot ?? cfg.replay?.seat ?? 0];
    this.minds =
      cfg.drill || cfg.live
        ? []
        : this.world.fighters
            .filter((f) => !cfg.humans.some((h) => h.slot === f.slot) || cfg.mode === "bench")
            .map((f) => new Cpu(f.slot, cfg.levels[f.slot] ?? 2, cfg.setup.seed));
    this.rumbles = cfg.mode === "bench" ? [] : cfg.humans.map((h) => new Rumble(h.slot));
    this.training = cfg.mode === "training" && !cfg.drill ? new Training(views[0]!, 2) : null;
    if (this.training) this.training.options = { ...save.training };
    const targets = [renderer.getCanvasTarget()];
    if (views.length > 1)
      targets.push((this.extra = new CanvasTarget(document.createElement("canvas"))));
    host.replaceChildren(...targets.map((t) => t.domElement as HTMLCanvasElement));
    views.forEach((slot, i) => {
      const c = document.createElement("canvas");
      c.className = "hud";
      host.append(c);
      this.huds.push(new Hud(c, slot, i));
    });
    const staged = !cfg.clip && !cfg.drill && cfg.mode !== "training" && cfg.mode !== "bench";
    this.view = new BattleView(
      renderer,
      this.world,
      views.map((slot, i) => ({ slot, target: targets[i]! })),
      cfg.mode === "bench" ? "high" : save.settings.quality,
      {
        opening: staged
          ? (cfg.opening ?? (cfg.brief || cfg.mode === "replay" ? "brief" : "full"))
          : null,
        ends: staged,
        fixed: !!cfg.live,
      },
    );
    const names =
      cfg.names ??
      cfg.replay?.names ??
      (views.length > 1 ? Object.fromEntries(views.map((slot, i) => [slot, `${i + 1}P`])) : null);
    if (names) for (const h of this.huds) h.names = names;
    this.huds.forEach((h, i) => {
      const { caps } = h;
      h.caps = (a) => this.capOf(i, a) || caps(a);
    });
    if (cfg.kind === "watch") for (const h of this.huds) h.squads = SQUADS;
    if (cfg.title)
      for (const h of this.huds) h.heading = { leg: (cfg.course?.leg ?? 0) + 1, title: cfg.title };
    this.suit(save.settings);
    if (this.aside) this.view.home = bySlot(this.world, views[0]!)!.team;
    this.boxes = new HitBoxes(this.view.arena.scene);
    if (this.drill) this.drill.moved = () => this.snap();
    if (this.watched) this.guide();
    this.lay();
    this.frames = cfg.load ? new FrameLog(renderer, cfg.load) : null;
  }

  suit(settings: Settings): void {
    for (const { follow } of this.view.viewers) follow.adopt(settings);
    this.view.flash = this.view.arena.lamps.force = settings.flash;
    this.view.recolor();
  }

  private spend<T>(part: Part, run: () => T): T {
    return this.frames ? this.frames.spend(part, run) : run();
  }

  async rehearse(): Promise<void> {
    const { view } = this;
    const w = cloneWorld(this.world);
    const minds = w.fighters.map(
      (f) => new Cpu(f.slot, this.cfg.levels[f.slot] ?? 2, this.cfg.setup.seed),
    );
    for (let i = 0; i < DRY; i++) {
      const words = [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL];
      for (const m of minds) words[m.slot] = m.think(w);
      stepWorld(w, words);
    }
    const doubles = this.huds.map((h) => h.double());
    view.staging.rehearse(() => {
      for (const h of doubles) {
        h.tick(w);
        h.draw(w, view);
      }
    });
    await view.rehearse();
  }

  get aside(): boolean {
    return !this.cfg.humans.length;
  }

  private get watched(): boolean {
    return this.cfg.kind === "watch";
  }

  private guide(): void {
    const play = this.play!;
    this.auto = true;
    this.director ??= new Director(this.huds[0]!.slot, this.world, (w) => {
      if (this.watched)
        play.forEach((t, i) => t.push(this.minds.find((m) => m.slot === i)?.think(w) ?? NEUTRAL));
      return play.map((t) => t[w.frame] ?? NEUTRAL);
    });
  }

  private get solo(): number {
    if (this.huds.length < 2) return 0;
    const { ended } = this;
    if (ended)
      return Math.max(
        0,
        this.huds.findIndex((h) => bySlot(this.world, h.slot)!.team === ended.winner),
      );
    return this.view.staging.whole ? 0 : -1;
  }

  private wide(i: number): number {
    const [wide] = pane();
    const half = Math.floor(wide / 2) - 2;
    return this.solo === i ? wide : i ? wide - half - 4 : half;
  }

  private lay(): void {
    const [W, H] = pane();
    const bench = this.cfg.mode === "bench";
    const { solo } = this;
    const most = Math.min(devicePixelRatio, Math.max(1, 1440 / H));
    const wide = this.huds.reduce((n, _, i) => n + (solo < 0 || solo === i ? this.wide(i) : 0), 0);
    const scale = bench ? 1 : this.save.settings.scale || this.fit.scale(wide * H * most * most);
    const key = `${W}x${H}x${most * scale}x${solo}`;
    if (key === this.size) return;
    this.size = key;
    this.view.viewers.forEach((v, i) => {
      const w = this.wide(i);
      if (v.target) this.renderer.setCanvasTarget(v.target);
      if (bench) {
        this.renderer.setPixelRatio(1);
        this.renderer.setSize(2560, 1440, false);
      } else {
        this.renderer.setPixelRatio(most * scale);
        this.renderer.setSize(w, H, false);
      }
      v.pipe.scale = scale;
      const c = v.target!.domElement as HTMLCanvasElement;
      c.className = "world";
      const css = `left:${solo < 0 ? i * (W - w) : 0}px;width:${w}px;height:${H}px${solo < 0 || solo === i ? "" : ";display:none"}`;
      c.style.cssText = css;
      const hud = this.huds[i]!.canvas;
      const r = Math.min(devicePixelRatio, 2);
      hud.width = Math.round(w * r);
      hud.height = Math.round(H * r);
      hud.style.cssText = css;
    });
  }

  private deviceOf(i: number): DeviceId | undefined {
    const own = this.cfg.mode === "bench" ? undefined : this.cfg.humans[i]?.devices;
    const last = this.devices.last();
    return last && own?.includes(last) ? last : own?.[0];
  }

  private keyName(i: number, a: Action): string {
    const from = this.deviceOf(i);
    return from ? this.devices.label(from, a) : "";
  }

  private capOf(i: number, a: Action): string {
    const from = this.deviceOf(i);
    return from ? this.devices.cap(from, a) : "";
  }

  private words(): number[] {
    if (this.recount) return [];
    if (this.play) return this.play.map((t) => t[this.world.frame] ?? NEUTRAL);
    const out = [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL];
    for (const m of this.minds) out[m.slot] = m.think(this.world);
    if (this.cfg.mode !== "bench")
      for (const h of this.cfg.humans) out[h.slot] = this.devices.read(h.devices);
    this.drill?.words(this.world, out);
    if (this.training) {
      const [a, b] = this.training.pads(this.world, out[this.cfg.humans[0]!.slot]!);
      out[0] = a;
      out[2] = b;
    }
    return out;
  }

  step(show: boolean): void {
    if (show) return this.beat();
    this.view.staging.close();
    this.advance(false);
  }

  private beat(last = true): void {
    const s = this.view.staging;
    this.beats++;
    s.beat(this.struck);
    this.struck = false;
    if (s.holds) this.pose();
    else if ((this.flow += s.pace) > 0.999) {
      this.flow = Math.max(0, this.flow - 1);
      this.advance(true, last || s.pace < 1);
    }
    this.spend("sound", () => this.sound.stage(s.cues, s.world, this.ears()));
    this.recount?.run(s.done ? RUSH : RECOUNT);
    if (s.done && !this.ended && this.recount?.done !== false) this.finish();
  }

  private pose(): void {
    this.spend("look", () => this.view.tick());
    this.hear({ ...this.view.staging.world, events: [] });
  }

  get account(): { ledger: Ledger; world: World } {
    return this.recount ?? this;
  }

  private sail(now: number, gap: number): void {
    const { playback, clock } = this.cfg.live!;
    const s = this.view.staging;
    const at = clock(now);
    const phase = playback.frameAt(at);
    const waits = s.t + 1 - s.span;
    this.bout = playback.bout ?? this.bout;
    if (!playback.bout || (s.t < 0 && phase < waits))
      return this.run(gap, 1, () => {
        this.beats++;
        this.pose();
      });
    this.bank = 0;
    const { steps, alpha } =
      phase < 0 ? framesDue(waits, phase, this.refresh) : playback.due(at, this.refresh);
    this.part = alpha;
    if (phase < 0) return this.enter(steps);
    s.close();
    const until = this.world.frame + steps;
    playback.advance(steps, () => {
      this.beats++;
      this.steps++;
      this.present(this.world.frame === until);
      this.sound.stage(s.cues, s.world, this.ears());
      s.beat();
    });
    if (!this.world.over) return;
    const { timeline } = playback.bout!;
    this.recount = new Recount(this.cfg.setup, tape(timeline, timeline.end!.frame));
  }

  private enter(steps: number): void {
    const s = this.view.staging;
    for (let left = steps; left > 0; left--) {
      s.beat();
      if (left > CATCH) continue;
      this.beats++;
      this.pose();
      this.sound.stage(s.cues, s.world, this.ears());
    }
  }

  private advance(show: boolean, last = true): void {
    const { world, view } = this;
    const words = this.spend("mind", () => this.words());
    const told = JSON.stringify(this.training?.options);
    if (told !== this.told) this.note({ options: JSON.parse((this.told = told)!) });
    if (!world.over) words.forEach((v, i) => this.tracks[i]!.push(v));
    this.spend("step", () => {
      this.ledger.before(world);
      this.drill?.before(world);
      stepWorld(world, words);
      this.ledger.after(world);
    });
    this.spend("mind", () => this.director?.scout(world));
    if (this.drill) this.practice(this.drill);
    this.steps++;
    this.training?.after(world);
    if (world.over === 1) this.sealed = this.seal(world, this.tracks);
    if (
      !this.ended &&
      (this.cfg.clip
        ? world.over === AFTER || world.frame >= this.cfg.clip.until
        : world.over >= AFTER && !(show && view.staging.ends))
    )
      this.finish();
    if (show) this.present(last);
  }

  private present(last: boolean): void {
    const { world, view } = this;
    this.spend("mind", () => {
      if (this.director && (this.auto || (this.watched && world.over)))
        this.sit(this.director.follow(world));
    });
    this.spend("look", () => {
      view.staging.watch(world);
      view.tick(last);
    });
    this.spend("hud", () => {
      for (const h of this.huds) h.tick(world);
    });
    this.hear(view.staging.world);
  }

  private ears(): Ear[] {
    const apart = this.solo < 0;
    return this.huds.map((h, i) => ({
      slot: h.slot,
      heading: this.view.viewers[i]!.follow.heading,
      bias: apart ? (i ? 0.55 : -0.55) : 0,
    }));
  }

  hear(w: World): void {
    this.spend("sound", () =>
      this.sound.battle(
        w,
        this.ears(),
        this.huds.map((h) =>
          this.save.settings.alerts &&
          !this.watched &&
          !this.view.staging.holds &&
          !this.view.cutin.on
            ? h.threats
            : [],
        ),
        this.view.bodies(),
      ),
    );
    this.rumbles.forEach((r, i) => {
      const k = r.feel(w, performance.now());
      if (k) this.devices.shake(this.cfg.humans[i]!.devices, k);
    });
  }

  private practice(d: Drill): void {
    const r = d.after(this.world);
    if (r === "count") this.sound.blip("count");
    if (r === "done") this.sound.blip("done");
    if (d.done > 100 && !this.ended) this.finish();
  }

  private seal(w: World, words: readonly number[][]): Result {
    const names = w.fighters.length;
    const hash = hashWorld(w);
    return {
      winner: w.winner,
      frames: w.frame,
      hash,
      replay: this.cfg.replay ?? {
        name: `${this.cfg.live ? SAYS.live : ""}${names === 2 ? SAYS.solo : SAYS.tag} ${placeOf(w.setup.stage)}`,
        at: Date.now(),
        setup: this.cfg.setup,
        words: packWords(words),
        frames: words[0]!.length,
        hash,
        winner: w.winner,
        seat:
          this.cfg.humans[0]?.slot ??
          (w.fighters.find((f) => f.team === w.winner) ?? w.fighters[0]!).slot,
        rev: REV,
        kept: false,
        ...(this.cfg.names ? { names: this.cfg.names } : {}),
      },
      fighters: w.fighters.map((f) => ({
        slot: f.slot,
        machine: f.machine,
        dealt: f.dealt,
        kills: f.kills,
        deaths: f.deaths,
        team: f.team,
      })),
    };
  }

  private note(turn: Omit<Turn, "at">): void {
    this.turns.push({ at: this.tracks[0]!.length, ...turn });
  }

  mark(): void {
    this.marks.push(this.cfg.live ? this.world.frame : this.tracks[0]!.length);
  }

  get entry(): LogEntry | null {
    const { cfg, world, tracks, marks, turns, late, refresh, devices, bout } = this;
    const { live, levels, drill, course, humans } = cfg;
    if (!humans.length || cfg.mode === "bench") return null;
    const { replay } =
      this.ended ??
      this.sealed ??
      (bout
        ? this.seal(bout.timeline.settledWorld, tape(bout.timeline, bout.timeline.settledFrame))
        : this.seal(world, tracks));
    return replay.frames
      ? {
          ...replay,
          at: this.born,
          mode: live ? "online" : drill ? "drill" : (cfg.kind ?? cfg.mode),
          over: world.over > 0,
          own: humans.map((h) => h.slot),
          levels,
          pad: devices.lastKind === "pad",
          refresh,
          late,
          marks,
          turns,
          drill,
          course,
          online:
            live && bout
              ? {
                  people: live.playback.plan.seats.map((no) => no !== null),
                  delay: bout.inputDelay,
                  auto: bout.decided.map(
                    (t) =>
                      Array.from({ length: replay.frames }, (_, f) => t.at(f)).filter(
                        (k) => k >= CPU_PLAYS,
                      ).length,
                  ),
                }
              : null,
        }
      : null;
  }

  private finish(): void {
    const { recount, world, tracks } = this;
    this.ended = recount
      ? this.seal(recount.world, recount.words)
      : (this.sealed ?? this.seal(world, tracks));
  }

  private lap(now: number): number {
    const gap = this.last ? now - this.last : STEP;
    this.last = now;
    if (gap > HITCH) this.late++;
    if (gap < 60) {
      this.gaps.push(gap);
      if (this.gaps.length > 50) this.gaps.shift();
      if (this.gaps.length > 20)
        this.refresh = this.gaps.slice().sort((a, b) => a - b)[Math.floor(this.gaps.length / 2)]!;
    }
    return gap;
  }

  private run(gap: number, speed: number, beat: (last: boolean) => void): void {
    if (Math.abs(this.refresh - STEP) < 0.9 && gap < STEP * 1.5 && speed === 1) {
      beat(true);
      this.bank = 0;
      this.part = 1;
      return;
    }
    this.bank = Math.min(this.bank + gap * speed, STEP * 5);
    while (this.bank >= STEP) {
      this.bank -= STEP;
      beat(this.bank < STEP);
    }
    this.part = speed >= 1 && this.refresh > STEP + 0.9 ? 1 : this.bank / STEP;
  }

  skip(): void {
    this.last = 0;
    this.frames?.skip();
  }

  frame(now: number, mute = false): void {
    const { over, winner } = this.world;
    const before = this.beats;
    if (this.paused) this.skip();
    else if (this.cfg.live && !this.recount) this.sail(now, this.lap(now));
    else {
      this.struck = this.devices.struck && !this.devices.away;
      const drag = !this.view.staging.ends && over > 0 && over < 40 && winner !== 2;
      this.run(this.lap(now), this.speed * (drag ? 0.3 : 1), (last) => this.beat(last));
    }
    if (this.beats !== before) this.devices.settle();
    if (!mute) this.draw(this.part);
    if (!mute && !this.paused)
      this.frames?.show({
        now,
        frame: this.world.frame,
        seat: this.huds[0]!.slot,
        scale: this.view.viewers[0]!.pipe.scale,
        quality: this.save.settings.quality,
      });
    if (++this.drawn === WARMED) this.cfg.live?.drawn();
  }

  idle(now: number, mute = false): void {
    const { staging } = this.view;
    if (this.ended && staging.holds)
      this.run(this.lap(now), 1, () => {
        staging.beat();
        this.view.tick();
      });
    else this.skip();
    if (!mute) this.draw(this.part);
  }

  draw(part: number): void {
    this.lay();
    const s = this.view.staging;
    const { solo } = this;
    this.spend("look", () => {
      this.boxes.update(this.world, this.training?.options.boxes ?? false);
      this.view.frame(
        s.holds ? part : Math.min(1, this.flow + s.pace * part),
        (i) => (this.cfg.mode === "bench" ? 16 / 9 : this.wide(i) / pane()[1]),
        part,
        (i) => solo < 0 || solo === i,
      );
    });
    this.spend("hud", () =>
      this.huds.forEach((h, i) => {
        if (solo >= 0 && solo !== i) return;
        h.draw(this.world, this.view);
        if (i || h.named) return;
        if (!this.ended)
          this.drill?.draw(h.canvas.getContext("2d")!, h.canvas.width, h.canvas.height);
        this.training?.draw(
          h.canvas.getContext("2d")!,
          this.world,
          h.canvas.width,
          h.canvas.height,
        );
      }),
    );
  }

  look(d: 1 | -1): void {
    const slots = this.world.fighters.map((f) => f.slot);
    const views = this.play ? [null, ...slots] : slots;
    const to = views.at((views.indexOf(this.auto ? null : this.huds[0]!.slot) + d) % views.length);
    this.auto = false;
    if (typeof to === "number") this.sit(to);
    else this.guide();
  }

  private sit(slot: number): void {
    const [h, v] = [this.huds[0]!, this.view.viewers[0]!];
    if (h.slot === slot) return;
    const f = bySlot(this.world, slot)!;
    this.director?.sit(slot);
    h.sit(slot);
    v.slot = slot;
    v.hurt = 0;
    v.follow.reset();
    v.follow.tick(this.world.stage, f, bySlot(this.world, f.target), []);
    this.view.staging.sit(0, slot);
  }

  resetTraining(): void {
    restart(this.world);
    this.note({ reset: true });
    this.training?.rewind();
    if (this.drill) this.drill.place(this.world);
    else this.snap();
  }

  private snap(): void {
    this.view.effects.clear();
    for (const a of this.view.actors) a.snap(bySlot(this.world, a.slot)!);
  }

  dispose(): void {
    this.frames?.dispose();
    this.view.dispose();
    this.extra?.dispose();
  }
}

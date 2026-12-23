import { CanvasTarget, type WebGPURenderer } from "three/webgpu";
import { Cpu } from "../ai/cpu.ts";
import type { Ear, Sound } from "../audio/sound.ts";
import { NEUTRAL } from "../sim/input.ts";
import { type MatchSetup, type World, bySlot, createWorld } from "../sim/state.ts";
import { hashWorld, stepWorld } from "../sim/world.ts";
import { Hud } from "../ui/hud.ts";
import { BattleView } from "../view/battle.ts";
import { HitBoxes } from "../view/debug.ts";
import type { Action, DeviceId, Devices } from "./devices.ts";
import { DRILLS, Drill } from "./drill.ts";
import type { Kind } from "./form.ts";
import { Ledger } from "./ledger.ts";
import type { Row } from "./menu.ts";
import { REV } from "./rev.ts";
import { type SaveData, type SavedReplay, packWords, unpackWords } from "./save.ts";
import { Training } from "./training.ts";

export type Mode = "battle" | "course" | "training" | "replay" | "bench";

export interface Live {
  state: () => string;
  sure: string;
  leave: () => void;
  rows: () => Row[];
}

export interface MatchConfig {
  setup: MatchSetup;
  humans: { slot: number; devices: DeviceId[] }[];
  levels: number[];
  mode: Mode;
  replay?: SavedReplay;
  title?: string;
  clip?: { from: number; until: number; slot: number };
  drill?: string;
  kind?: Kind;
  course?: { id: string; leg: number };
  live?: Live;
}

export interface Result {
  winner: number;
  frames: number;
  fighters: { slot: number; machine: number; dealt: number; kills: number; deaths: number; team: number }[];
  hash: number;
  replay: SavedReplay;
}

const STEP = 1000 / 60;

export class Match {
  readonly world: World;
  readonly view: BattleView;
  readonly huds: Hud[] = [];
  readonly training: Training | null;
  readonly ledger = new Ledger();
  readonly drill: Drill | null;
  private minds: Cpu[];
  private tracks: number[][] = [[], [], [], []];
  private play: number[][] | null;
  private boxes: HitBoxes;
  private last = 0;
  private bank = 0;
  private gaps: number[] = [];
  private refresh = STEP;
  private extra: HTMLCanvasElement | null = null;
  private stage: HTMLElement;
  private size = "";
  speed = 1;
  paused = false;
  ended: Result | null = null;
  steps = 0;

  constructor(readonly renderer: WebGPURenderer, readonly cfg: MatchConfig, private devices: Devices, private sound: Sound, private save: SaveData, host: HTMLElement) {
    this.stage = host;
    this.world = createWorld(cfg.setup);
    this.play = cfg.replay ? unpackWords(cfg.replay.words) : null;
    this.drill = cfg.drill ? new Drill(DRILLS.find((d) => d.id === cfg.drill)!, (a) => this.keyName(0, a)) : null;
    this.drill?.place(this.world);
    if (cfg.clip && this.play) while (this.world.frame < cfg.clip.from) stepWorld(this.world, this.words());
    const views = cfg.humans.length ? cfg.humans.map((h) => h.slot) : [cfg.clip?.slot ?? cfg.replay?.seat ?? 0];
    this.minds = cfg.drill ? [] : this.world.fighters.filter((f) => !cfg.humans.some((h) => h.slot === f.slot) || cfg.mode === "bench").map((f) => new Cpu(f.slot, cfg.levels[f.slot] ?? 2, cfg.setup.seed));
    this.training = cfg.mode === "training" && !cfg.drill ? new Training(views[0]!, 2) : null;
    if (this.training) this.training.options = { ...save.training };
    const main = renderer.getCanvasTarget();
    const targets: (CanvasTarget | null)[] = [main];
    if (views.length > 1) {
      this.extra = document.createElement("canvas");
      targets.push(new CanvasTarget(this.extra));
    }
    host.replaceChildren(renderer.domElement, ...(this.extra ? [this.extra] : []));
    views.forEach((slot, i) => {
      const c = document.createElement("canvas");
      c.className = "hud";
      host.append(c);
      this.huds.push(new Hud(c, slot, i));
    });
    this.view = new BattleView(renderer, this.world, views.map((slot, i) => ({ slot, target: targets[i]! })), cfg.mode === "bench" ? "high" : save.settings.quality);
    for (const v of this.view.viewers) v.follow.shake = save.settings.shake;
    this.boxes = new HitBoxes(this.view.arena.scene);
    this.resize();
  }

  resize(): void {
    const n = this.huds.length;
    const W = innerWidth;
    const H = innerHeight;
    const s = this.save.settings.scale;
    const bench = this.cfg.mode === "bench";
    const key = `${W}x${H}x${s}`;
    if (key === this.size) return;
    this.size = key;
    const side = n > 1;
    const w = side ? Math.floor(W / 2) - 2 : W;
    this.view.viewers.forEach((v, i) => {
      if (v.target) this.renderer.setCanvasTarget(v.target);
      if (bench) {
        this.renderer.setPixelRatio(1);
        this.renderer.setSize(2560, 1440, false);
      } else {
        const ratio = Math.min(devicePixelRatio, 1440 / H < 1 ? 1 : 1440 / H) * s;
        this.renderer.setPixelRatio(ratio);
        this.renderer.setSize(w, H, false);
      }
      const c = v.target!.domElement as HTMLCanvasElement;
      c.className = "world";
      const css = `left:${i * (w + 4)}px;width:${w}px;height:${H}px`;
      c.style.cssText = css;
      const hud = this.huds[i]!.canvas;
      const r = Math.min(devicePixelRatio, 2);
      hud.width = Math.round(w * r);
      hud.height = Math.round(H * r);
      hud.style.cssText = css;
    });
  }

  private keyName(i: number, a: Action): string {
    const own = this.cfg.mode === "bench" ? undefined : this.cfg.humans[i]?.devices;
    const last = this.devices.last();
    const from = last && own?.includes(last) ? last : own?.[0];
    return from ? this.devices.label(from, a) : "";
  }

  private words(): number[] {
    if (this.play) return this.play.map((t) => t[this.world.frame] ?? NEUTRAL);
    const out = [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL];
    for (const m of this.minds) out[m.slot] = m.think(this.world);
    if (this.cfg.mode !== "bench") for (const h of this.cfg.humans) out[h.slot] = this.devices.read(h.devices);
    this.drill?.words(this.world, out);
    if (this.training) {
      const [a, b] = this.training.pads(this.world, out[this.cfg.humans[0]!.slot]!);
      out[0] = a;
      out[2] = b;
    }
    return out;
  }

  step(show: boolean): void {
    const words = this.words();
    if (!this.world.over) words.forEach((v, i) => this.tracks[i]!.push(v));
    this.ledger.before(this.world);
    this.drill?.before(this.world);
    stepWorld(this.world, words);
    this.ledger.after(this.world);
    if (this.drill) this.practice(this.drill);
    this.steps++;
    this.training?.after(this.world);
    if (!this.ended && (this.world.over === 150 || (this.cfg.clip && this.world.frame >= this.cfg.clip.until))) this.finish();
    if (!show) return;
    this.view.tick();
    this.huds.forEach((h, i) => {
      h.lineKey = this.keyName(i, "line").replace("テンキー ", "");
      h.tick(this.world);
    });
    const many = this.huds.length > 1;
    const ears: Ear[] = this.huds.map((h, i) => ({ slot: h.slot, heading: this.view.viewers[i]!.follow.heading, bias: many ? (i ? 0.55 : -0.55) : 0 }));
    this.sound.battle(this.world, ears, this.huds.map((h) => (this.save.settings.alerts ? h.threats : [])), this.view.actors.map((a) => ({ slot: a.slot, heat: a.motion.cur.heat, plant: a.motion.marks.some((m) => m.hard <= 0.35), x: a.to.x, y: a.to.y, z: a.to.z })));
  }

  private practice(d: Drill): void {
    const r = d.after(this.world);
    if (r === "count") this.sound.blip("count");
    if (r === "done") {
      this.sound.blip("done");
      this.huds[0]?.notice("デキタ", d.spec.why, "#6fc3a6", 110);
    }
    if (d.done > 100 && !this.ended) this.finish();
  }

  private finish(): void {
    const w = this.world;
    const names = w.fighters.length;
    const replay: SavedReplay = this.cfg.replay ?? {
      name: `${names === 2 ? "1対1" : "2対2"} ${w.stage.kana}`, at: Date.now(), setup: this.cfg.setup, words: packWords(this.tracks), frames: w.frame, hash: hashWorld(w), winner: w.winner, seat: this.cfg.humans[0]?.slot ?? w.fighters[0]!.slot, rev: REV, kept: false,
    };
    this.ended = {
      winner: w.winner, frames: w.frame, hash: hashWorld(w), replay,
      fighters: w.fighters.map((f) => ({ slot: f.slot, machine: f.machine, dealt: f.dealt, kills: f.kills, deaths: f.deaths, team: f.team })),
    };
  }

  frame(now: number, mute = false): void {
    this.resize();
    const gap = this.last ? now - this.last : STEP;
    this.last = now;
    if (gap < 60) {
      this.gaps.push(gap);
      if (this.gaps.length > 50) this.gaps.shift();
      if (this.gaps.length > 20) this.refresh = this.gaps.slice().sort((a, b) => a - b)[Math.floor(this.gaps.length / 2)]!;
    }
    let alpha = 1;
    const before = this.steps;
    if (!this.paused) {
      const over = this.world.over;
      const speed = this.speed * (over > 0 && over < 40 && this.world.winner !== 2 ? 0.3 : 1);
      const locked = Math.abs(this.refresh - STEP) < 0.9 && gap < STEP * 1.5 && speed === 1;
      if (locked) {
        this.step(true);
        this.bank = 0;
      } else {
        this.bank = Math.min(this.bank + gap * speed, STEP * 5);
        while (this.bank >= STEP) {
          this.step(true);
          this.bank -= STEP;
        }
        alpha = speed >= 1 && this.refresh > STEP + 0.9 ? 1 : this.bank / STEP;
      }
    }
    if (this.steps !== before) this.devices.settle();
    if (!mute) this.draw(alpha);
  }

  idle(_now: number, mute = false): void {
    this.resize();
    if (!mute) this.draw(1);
  }

  draw(alpha: number): void {
    this.boxes.update(this.world, this.training?.options.boxes ?? false);
    const n = this.huds.length;
    this.view.frame(alpha, () => (this.cfg.mode === "bench" ? 16 / 9 : (innerWidth / n) / innerHeight));
    this.huds.forEach((h, i) => {
      h.draw(this.world, this.view);
      if (i === 0 && !this.ended) this.drill?.draw(h.canvas.getContext("2d")!, h.canvas.width, h.canvas.height);
      if (i === 0) this.training?.draw(h.canvas.getContext("2d")!, this.world, h.canvas.width, h.canvas.height);
    });
  }

  look(d: 1 | -1): void {
    const s = this.world.fighters;
    const h = this.huds[0]!;
    const i = s.findIndex((f) => f.slot === h.slot);
    h.slot = s[(i + d + s.length) % s.length]!.slot;
    this.view.viewers[0]!.slot = h.slot;
  }

  resetTraining(): void {
    const w = createWorld(this.cfg.setup);
    const into = this.world as unknown as Record<string, unknown>;
    for (const [k, v] of Object.entries(w)) if (k !== "stage" && k !== "fighters") into[k] = v;
    for (const f of w.fighters) Object.assign(bySlot(this.world, f.slot)!, f);
    this.drill?.place(this.world);
    this.view.effects.clear();
    for (const a of this.view.actors) a.snap(bySlot(this.world, a.slot)!);
    this.training?.rewind();
  }

  dispose(): void {
    this.sound.quiet();
    this.renderer.setCanvasTarget(this.view.viewers[0]!.target!);
    this.view.dispose();
    this.stage.replaceChildren();
  }
}

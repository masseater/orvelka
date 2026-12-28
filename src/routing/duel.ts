import { BattleView } from "#/battle/index.ts";
import { beside } from "#/camera/index.ts";
import { Foundry, crew } from "#/mech/index.ts";
import { restart } from "#/records/index.ts";
import { bySlot } from "#/sim/index.ts";
import { createRenderer, quarry } from "#/stage/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { CanvasTarget, type WebGPURenderer } from "three/webgpu";
import type { Film } from "./film.ts";
import { Take, openWorld, under } from "./play.ts";

export type Eye = "side" | "hand" | "game";
const LIFT = 7;
const WIDE = 58;
const NARROW = 34;
const STEP = 1000 / 60;
const LATE = 26;
const REST = 45;
const SETTLED = 30;
const low = (): boolean => matchMedia("(max-width: 820px)").matches;

class Side {
  readonly target: CanvasTarget;
  readonly view: BattleView;
  private readonly world: Take["world"];
  private take: Take | null = null;
  private film: Film | null = null;
  private swing: (() => void) | null = null;

  constructor(renderer: WebGPURenderer, target: CanvasTarget, machine: number) {
    this.target = target;
    this.world = openWorld(machine);
    this.view = new BattleView(renderer, this.world, [{ slot: 0, target }], low() ? "low" : "mid");
  }

  get aspect(): number {
    const { clientWidth: w, clientHeight: h } = this.target.domElement as HTMLCanvasElement;
    return w / Math.max(1, h);
  }

  put(film: Film): void {
    this.film = film;
    restart(this.world);
    this.take = under(film.scene.machine, film.rule, () => {
      return new Take(this.world, film.scene, film.words);
    });
    this.view.effects.clear();
    for (const a of this.view.actors) a.snap(bySlot(this.world, a.slot)!);
    this.settle();
    this.watch();
  }

  look(eye: Eye): void {
    const { follow } = this.view.viewers[0]!;
    Reflect.deleteProperty(follow, "frame");
    const [me, , foe] = [0, 1, 2].map((n) => bySlot(this.world, n)!);
    this.swing =
      eye === "game"
        ? null
        : beside(follow, [me!, eye === "side" ? foe! : me!], LIFT, eye === "side" ? WIDE : NARROW);
    this.settle();
  }

  private settle(): void {
    for (let i = 0; i < SETTLED; i++) this.swing?.();
  }

  tick(): void {
    const { film, take } = this;
    if (!film || !take) return;
    under(film.scene.machine, film.rule, () => take.tick());
    this.watch();
  }

  frame(alpha: number): void {
    this.view.frame(alpha, () => this.aspect);
  }

  private watch(): void {
    this.swing?.();
    this.view.staging.watch(this.world);
    this.view.tick();
  }
}

export class Duel {
  pace = 1;
  still = false;
  at = 0;
  eye: Eye = "side";
  moved: (at: number) => void = () => {};
  private long = 1;
  private sides: Side[] = [];
  private films: readonly Film[] = [];
  private machine = -1;
  private turn = 0;
  private ready = false;
  private last = 0;
  private bank = 0;
  private rest = 0;
  private slow = 0;
  private ratio = 0;
  private readonly foundry = new Foundry();
  private readonly targets: CanvasTarget[];
  private readonly renderer: WebGPURenderer;

  private constructor(renderer: WebGPURenderer, holders: readonly HTMLElement[]) {
    this.renderer = renderer;
    this.targets = holders.map((holder, i) => {
      const t = i
        ? new CanvasTarget(document.createElement("canvas"))
        : (renderer.getCanvasTarget() as CanvasTarget);
      holder.prepend(t.domElement as HTMLCanvasElement);
      return t;
    });
    new ResizeObserver(() => {
      this.ratio = 0;
      this.fit();
    }).observe(holders[0]!);
    requestAnimationFrame((now) => this.beat(now));
  }

  static raise = async (holders: readonly HTMLElement[]): Promise<Duel> =>
    new Duel(await createRenderer(), holders);

  async show(
    films: readonly [Film, Film],
    long: number,
    told: (part: number) => void,
  ): Promise<void> {
    const mine = ++this.turn;
    const { machine } = films[0].scene;
    this.films = films;
    this.long = long;
    this.still = false;
    if (machine !== this.machine) {
      this.ready = false;
      const parts = [
        () => quarry(STAGES[0]!),
        ...crew([machine, 0]).map((i) => () => this.foundry.make(i)),
      ];
      for (const [k, fetched] of parts.entries()) {
        told(k / (parts.length + 1));
        await fetched();
      }
      if (mine !== this.turn) return;
      this.sides.forEach((s) => s.view.dispose());
      this.sides = [];
      this.fit();
      const sides = this.targets.map((t) => new Side(this.renderer, t, machine));
      for (const [i, s] of sides.entries()) {
        s.put(films[i]!);
        await s.view.rehearse();
      }
      if (mine !== this.turn) return sides.forEach((s) => s.view.dispose());
      this.sides = sides;
      this.machine = machine;
      told(1);
    }
    this.look(this.eye);
    this.ready = true;
    this.seek(0);
  }

  swap(films: readonly [Film, Film], long: number): void {
    this.films = films;
    this.long = long;
    this.seek(Math.min(this.at, long));
  }

  look(eye: Eye): void {
    this.eye = eye;
    for (const s of this.sides) s.look(eye);
  }

  seek(to: number): void {
    if (!this.ready) return;
    const goal = Math.max(0, Math.min(this.long, Math.round(to)));
    if (goal < this.at || !goal) {
      this.sides.forEach((s, i) => s.put(this.films[i]!));
      this.at = 0;
    }
    while (this.at < goal) this.step();
    this.rest = 0;
    this.moved(this.at);
  }

  private step(): void {
    this.at++;
    for (const s of this.sides) s.tick();
  }

  private tick(): void {
    if (this.at < this.long) {
      this.step();
      this.moved(this.at);
    } else if (++this.rest > REST) this.seek(0);
  }

  private fit(): void {
    for (const t of this.targets) {
      const { clientWidth: w, clientHeight: h } = (t.domElement as HTMLCanvasElement)
        .parentElement!;
      if (!w || !h) continue;
      this.ratio ||= Math.min(devicePixelRatio, Math.max(1, 720 / h), 2);
      this.renderer.setCanvasTarget(t);
      this.renderer.setPixelRatio(this.ratio);
      this.renderer.setSize(w, h, false);
    }
  }

  private beat(now: number): void {
    requestAnimationFrame((next) => this.beat(next));
    const gap = Math.min(80, now - this.last || STEP);
    this.last = now;
    const { offsetParent } = this.targets[0]!.domElement as HTMLCanvasElement;
    if (!this.ready || !offsetParent) return;
    const even = this.still || (this.pace === 1 && Math.abs(gap - STEP) < 2.5);
    if (even) {
      if (!this.still) this.tick();
      this.bank = 0;
    } else {
      this.bank += gap * this.pace;
      for (; this.bank >= STEP; this.bank -= STEP) this.tick();
    }
    this.slow = gap > LATE ? this.slow + 1 : Math.max(0, this.slow - 0.25);
    if (this.slow > 40 && this.ratio > 0.6) {
      this.ratio *= 0.8;
      this.slow = 0;
      this.fit();
    }
    for (const s of this.sides) s.frame(even ? 1 : this.bank / STEP);
  }
}

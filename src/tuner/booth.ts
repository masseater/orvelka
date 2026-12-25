import { BattleView } from "#/battle/index.ts";
import { Devices, defaultBindings } from "#/controls/index.ts";
import { Foundry, crew } from "#/mech/index.ts";
import { bySlot, type World } from "#/sim/index.ts";
import { createRenderer, quarry } from "#/stage/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { unpack } from "./host.ts";
import { Theatre } from "./theatre.ts";

interface Bill {
  world: () => World;
  dress?: (view: BattleView) => void;
  place: () => void;
}

export class Booth {
  readonly theatre: Theatre;
  held: { go: string; age: number }[] = [];
  private view: BattleView | null = null;
  private turn = 0;
  private readonly devices = new Devices(defaultBindings());
  private readonly foundry = new Foundry();
  private readonly boot: HTMLElement;

  private constructor(theatre: Theatre) {
    this.theatre = theatre;
    this.boot = theatre.holder.querySelector<HTMLElement>("#boot")!;
    for (const b of theatre.holder.querySelectorAll<HTMLElement>("[data-go]")) this.wire(b);
  }

  static async raise(holder: HTMLElement): Promise<Booth> {
    unpack();
    return new Booth(new Theatre(await createRenderer(), holder));
  }

  private wire(b: HTMLElement): void {
    const go = b.dataset["go"]!;
    const drop = (): void => void (this.held = this.held.filter((q) => q.go !== go));
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      drop();
      this.held.push({ go, age: 0 });
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = drop;
  }

  read(): number {
    return this.devices.read(["keysA", "pad0"]);
  }

  async enter(machines: readonly number[], { world, dress, place }: Bill): Promise<void> {
    const mine = ++this.turn;
    const load = this.boot.querySelector("#load")!;
    this.boot.hidden = false;
    const parts = [
      () => quarry(STAGES[0]!),
      ...crew(machines).map((i) => () => this.foundry.make(i)),
    ];
    for (const [k, fetched] of parts.entries()) {
      load.textContent = `${Math.round((k / (parts.length + 1)) * 100)}%`;
      await fetched();
    }
    if (mine !== this.turn) return;
    this.view?.dispose();
    this.view = null;
    this.theatre.fit();
    const { renderer } = this.theatre;
    const next = new BattleView(
      renderer,
      world(),
      [{ slot: 0, target: renderer.getCanvasTarget() }],
      matchMedia("(max-width: 820px)").matches ? "low" : "mid",
    );
    dress?.(next);
    place();
    next.tick();
    await next.rehearse();
    if (mine !== this.turn) return next.dispose();
    this.view = next;
    place();
    this.boot.hidden = true;
  }

  start(opened: Promise<void>, tick: () => void): void {
    opened.then(
      () =>
        this.theatre.run({
          poll: (now) => this.devices.poll(now),
          tick: () => {
            if (this.view) tick();
          },
          show: (alpha) => {
            this.devices.settle();
            this.view?.frame(alpha, () => this.theatre.aspect);
          },
        }),
      (e: unknown) =>
        (this.boot.textContent = `読み込めなかった: ${e instanceof Error ? e.message : String(e)}`),
    );
  }

  snap(w: World): void {
    if (!this.view) return;
    this.view.effects.clear();
    for (const a of this.view.actors) a.snap(bySlot(w, a.slot)!);
  }

  watch(w: World): void {
    this.view?.staging.watch(w);
    this.view?.tick();
  }
}

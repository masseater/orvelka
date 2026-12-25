import type { Sound } from "#/audio/index.ts";
import { BattleView } from "#/battle/index.ts";
import { beside } from "#/camera/index.ts";
import { Devices, defaultBindings } from "#/controls/index.ts";
import { Foundry, crew } from "#/mech/index.ts";
import { bySlot, packPad, unpackPad, type Pad } from "#/sim/index.ts";
import { createRenderer, quarry } from "#/stage/index.ts";
import { parse } from "#/trials/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { unpack } from "./host.ts";
import type { Player } from "./player.ts";
import { Theatre } from "./theatre.ts";

const DASH = ["8C", "8"] as const;
const way = (v: number): Pad["x"] => Math.sign(v) as Pad["x"];
const LEVEL = 7;
const WIDE = 58;

export class Booth {
  readonly theatre: Theatre;
  beside = false;
  player: Player | null = null;
  private view: BattleView | null = null;
  private swing: (() => void) | null = null;
  private held: { go: string; age: number }[] = [];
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

  private read(): number {
    if (!this.held.length) return this.devices.read(["keysA", "pad0"]);
    const pads = this.held.map((q) =>
      unpackPad(parse(q.go === "dash" ? DASH[q.age++ === 1 ? 1 : 0]! : q.go)[0]!),
    );
    const led = pads.filter((_, i) => this.held[i]!.go !== "dash");
    const lever = led.some((p) => p.x || p.y) ? led : pads;
    return packPad({
      x: way(lever.reduce((n, p) => n + p.x, 0)),
      y: way(lever.reduce((n, p) => n + p.y, 0)),
      btn: pads.reduce((n, p) => n | p.btn, 0),
    });
  }

  async show(player: Player, begin: () => void): Promise<void> {
    const mine = ++this.turn;
    const load = this.boot.querySelector("#load")!;
    this.boot.hidden = false;
    const parts = [
      () => quarry(STAGES[0]!),
      ...crew(player.world.fighters.map((f) => f.machine)).map((i) => () => this.foundry.make(i)),
    ];
    for (const [k, fetched] of parts.entries()) {
      load.textContent = `${Math.round((k / (parts.length + 1)) * 100)}%`;
      await fetched();
    }
    if (mine !== this.turn) return;
    this.view?.dispose();
    this.view = null;
    this.player = player;
    this.theatre.fit();
    const { renderer } = this.theatre;
    const next = new BattleView(
      renderer,
      player.world,
      [{ slot: 0, target: renderer.getCanvasTarget() }],
      matchMedia("(max-width: 820px)").matches ? "low" : "mid",
    );
    player.dress(next);
    begin();
    next.tick();
    await next.rehearse();
    if (mine !== this.turn) return next.dispose();
    this.view = next;
    this.look(this.beside);
    begin();
    this.boot.hidden = true;
  }

  start(opened: Promise<void>, tick: (player: Player, own: number) => void): void {
    opened.then(
      () =>
        this.theatre.run({
          poll: (now) => this.devices.poll(now),
          tick: () => {
            if (this.view && this.player) tick(this.player, this.read());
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

  look(aside: boolean): void {
    this.beside = aside;
    const follow = this.view?.viewers[0]?.follow;
    if (!follow || !this.player) return;
    Reflect.deleteProperty(follow, "frame");
    const { me, foe } = this.player;
    this.swing = aside ? beside(follow, [me, foe], LEVEL, WIDE) : null;
  }

  snap(): void {
    if (!this.view || !this.player) return;
    this.view.effects.clear();
    for (const a of this.view.actors) a.snap(bySlot(this.player.world, a.slot)!);
  }

  watch(): void {
    if (!this.view || !this.player) return;
    this.swing?.();
    this.view.staging.watch(this.player.world);
    this.view.tick();
  }

  sing(sound: Sound): void {
    if (!this.view || !this.player) return;
    const { heading } = this.view.viewers[0]!.follow;
    sound.battle(this.player.world, [{ slot: 0, heading, bias: 0 }], [[]], this.view.bodies());
  }
}

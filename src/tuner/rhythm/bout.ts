import type { WebGPURenderer } from "three/webgpu";
import { BattleView } from "#/battle/index.ts";
import { beside } from "#/camera/index.ts";
import { Foundry, crew } from "#/mech/index.ts";
import { restart } from "#/records/index.ts";
import {
  NEUTRAL,
  ST,
  bySlot,
  createWorld,
  groundAt,
  isReacting,
  spec,
  stepWorld,
  type Fighter,
} from "#/sim/index.ts";
import { quarry } from "#/stage/index.ts";
import { enter, parse } from "#/trials/index.ts";
import { CARDS, STAGES } from "#/tuning/index.ts";

const HERE = [120, 204] as const;
const APART = 36;
const BEFORE = 16;
const AFTER = 56;
const LONGEST = 900;
const MASH = "5B 5*8";
const DUMMY = 0;
const SPARE = 6;

export class Bout {
  world = this.fresh(0);
  view: BattleView | null = null;
  at = -1;
  broken = -1;
  key = "";
  side = false;
  hand = false;
  onString: (id: string) => void = () => undefined;
  onHand: () => void = () => undefined;
  private readonly renderer: WebGPURenderer;
  private readonly foundry = new Foundry();
  private machine = 0;
  private card = "";
  private script: number[] = [];
  private clock = 0;
  private rest = 0;
  private turn = 0;
  private swing: (() => void) | null = null;

  constructor(renderer: WebGPURenderer) {
    this.renderer = renderer;
  }

  get me(): Fighter {
    return bySlot(this.world, 0)!;
  }
  get foe(): Fighter {
    return bySlot(this.world, 2)!;
  }

  private fresh(machine: number) {
    const foe = machine === DUMMY ? SPARE : DUMMY;
    return createWorld({
      stage: 0,
      seed: 7,
      training: true,
      slots: [{ machine, burst: 0 }, null, { machine: foe, burst: 0 }, null],
    });
  }

  async open(machine: number, fit: () => void, told: (part: number) => void): Promise<boolean> {
    const mine = ++this.turn;
    const world = this.fresh(machine);
    const list = crew(world.fighters.map((f) => f.machine));
    let n = 0;
    const step = (): void => told(++n / (list.length + 2));
    await quarry(STAGES[0]!);
    step();
    for (const i of list) {
      await this.foundry.make(i);
      step();
    }
    if (mine !== this.turn) return false;
    this.view?.dispose();
    this.view = null;
    Object.assign(this, { machine, world });
    fit();
    const next = new BattleView(
      this.renderer,
      world,
      [{ slot: 0, target: this.renderer.getCanvasTarget() }],
      matchMedia("(max-width: 820px)").matches ? "low" : "mid",
    );
    this.place();
    next.tick();
    await next.rehearse();
    if (mine !== this.turn) {
      next.dispose();
      return false;
    }
    this.view = next;
    this.look(this.side);
    this.replay();
    return true;
  }

  look(side: boolean): void {
    this.side = side;
    const follow = this.view?.viewers[0]?.follow;
    if (!follow) return;
    Reflect.deleteProperty(follow, "frame");
    this.swing = side ? beside(follow, [this.me, this.foe], 7, 58) : null;
  }

  play(id: string): void {
    this.card = id;
    this.hand = false;
    this.replay();
    this.onHand();
  }

  take(): void {
    if (this.hand) return;
    this.hand = true;
    this.onHand();
  }

  replay(): void {
    this.place();
    const card = CARDS.get(this.card);
    if (!card || card.machine !== this.machine) return;
    const mash = "auto" in card.def ? "" : ` 5*7${` ${MASH}`.repeat(60)}`;
    this.script = parse(`5*${BEFORE} ${enter(this.me, card)}${mash}`);
  }

  private place(): void {
    restart(this.world);
    const { me, foe } = this;
    const [x, z] = HERE;
    const [near, far] = [z, z - APART].map((q) => ({
      x,
      z: q,
      y: groundAt(this.world.stage, x, q, 0),
    }));
    Object.assign(me, near, { yaw: Math.PI });
    Object.assign(foe, far, { yaw: 0 });
    Object.assign(this, { clock: 0, rest: 0, at: -1, broken: -1, key: "" });
    if (!this.view) return;
    this.view.effects.clear();
    for (const a of this.view.actors) a.snap(bySlot(this.world, a.slot)!);
  }

  tick(word: number): void {
    const { me } = this;
    if (word !== NEUTRAL) this.take();
    if (!this.hand && (this.rest > AFTER || this.clock > LONGEST)) this.replay();
    stepWorld(this.world, [
      this.hand ? word : (this.script[this.clock] ?? NEUTRAL),
      NEUTRAL,
      NEUTRAL,
      NEUTRAL,
    ]);
    this.clock++;
    for (const f of this.world.fighters) f.hp = f.hpMax;
    this.watch(me);
    this.swing?.();
    this.view?.staging.watch(this.world);
    this.view?.tick();
  }

  private watch(me: Fighter): void {
    const { foe } = this;
    const key = me.meleeKey && me.meleePhase === 1 ? `${spec(me).id}.${me.meleeKey}` : "";
    if (key && (key !== this.key || (!me.meleeStage && me.moveFrame === 1 && this.at > 1))) {
      Object.assign(this, { key, at: -1, broken: -1 });
      if (this.hand) this.onString(key);
    }
    if (key) {
      this.at++;
      this.rest = 0;
      const free = !isReacting(foe) && foe.state !== ST.down && !foe.yellowLock;
      if (this.broken < 0 && me.meleeStage && !me.hitsLanded && free) this.broken = me.meleeStage;
    } else if (this.key) {
      this.rest++;
      if (this.rest > 1) this.at = -1;
    }
  }
}

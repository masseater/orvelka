import type { BattleView } from "#/battle/index.ts";
import { restart } from "#/records/index.ts";
import {
  NEUTRAL,
  bySlot,
  createWorld,
  groundAt,
  stepWorld,
  type Fighter,
  type World,
} from "#/sim/index.ts";

export const HAND = "hand";
export type Said = readonly (readonly [value: string, unit: string, what: string])[];
export type Place = readonly [x: number, z: number];

export abstract class Player {
  readonly world: World;
  readonly broken: number = -1;
  protected byHand = false;
  protected clock = 0;
  protected scene = "";
  protected tab = "";

  constructor(machine: number, foe = 0) {
    this.world = createWorld({
      stage: 0,
      seed: 7,
      training: true,
      slots: [{ machine, burst: 0 }, null, { machine: foe, burst: 0 }, null],
    });
  }

  protected abstract get over(): boolean;
  protected abstract place(): void;
  protected abstract words(own: number): readonly [mine: number, theirs: number];
  protected watch(): void {}
  protected take(): void {}

  get me(): Fighter {
    return bySlot(this.world, 0)!;
  }

  get foe(): Fighter {
    return bySlot(this.world, 2)!;
  }

  get at(): number {
    return this.byHand ? -1 : this.clock;
  }

  get noticed(): number | undefined {
    return undefined;
  }

  meter(): Said {
    return [];
  }

  dress(_view: BattleView): void {}

  suits(_target: number): boolean {
    return false;
  }

  play(scene: string, tab: string): void {
    this.tab = tab;
    this.byHand = scene === HAND;
    if (this.byHand) return this.take();
    this.scene = scene;
    this.again();
  }

  tick(own: number): boolean {
    const again = !this.byHand && this.over;
    if (again) this.again();
    const [mine, theirs] = this.words(own);
    this.clock++;
    stepWorld(this.world, [mine, NEUTRAL, theirs, NEUTRAL]);
    for (const f of this.world.fighters) {
      f.hp = f.hpMax;
      f.ammo = f.ammo.map((n) => Math.max(1, n));
    }
    this.watch();
    return again;
  }

  private again(): void {
    this.clock = 0;
    this.place();
  }

  protected put([x, z]: Place, [tx, tz]: Place): void {
    restart(this.world);
    const { stage } = this.world;
    const yaw = Math.atan2(tx - x, tz - z);
    Object.assign(this.me, { x, z, y: groundAt(stage, x, z, 0), yaw });
    Object.assign(this.foe, { x: tx, z: tz, y: groundAt(stage, tx, tz, 0), yaw: yaw + Math.PI });
  }
}

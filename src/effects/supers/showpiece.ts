import type { Group, Vector3 } from "three/webgpu";
import type { Kit } from "#/effects/kit.ts";
import type { Course } from "#/effects/shots/index.ts";
import type { Volleys } from "#/effects/volleys.ts";
import type { MechModel } from "#/mech/index.ts";
import type { Actor } from "#/motion/index.ts";
import type { Mirror } from "#/render/index.ts";
import type { Fighter, Shot, SimEvent, World } from "#/sim/index.ts";

export interface Scene {
  readonly w: World;
  readonly f: Fighter;
  readonly actor: Actor;
  readonly foe: Fighter | undefined;
  readonly mark: Actor | undefined;
}

export interface Round {
  readonly n: number;
  readonly last: boolean;
  readonly look: string;
  readonly from: Vector3;
  readonly flight: Course;
}

export interface Backstage {
  readonly group: Group;
  readonly kit: Kit;
  readonly volleys: Volleys;
  readonly mirror: Mirror;
  readonly model: MechModel;
}

export abstract class Showpiece {
  protected readonly kit: Kit;
  protected readonly volleys: Volleys;
  readonly tag: string;
  rounds: Round[] = [];

  constructor({ kit, volleys }: Backstage, tag: string) {
    this.kit = kit;
    this.volleys = volleys;
    this.tag = tag;
  }

  since({ f }: Scene): number {
    return f.action?.id === this.tag ? f.moveFrame : -1;
  }

  takes(_shot: Shot): boolean {
    return true;
  }

  open(_s: Scene): void {}

  fired(_s: Scene, _r: Round): void {}

  struck(_s: Scene, _e: SimEvent, _r: Round | undefined): void {}

  grounded(_s: Scene, _e: SimEvent, _r: Round): boolean {
    return false;
  }

  spent(_s: Scene, _r: Round): void {}

  tick(_s: Scene): void {}

  draw(_s: Scene, _alpha: number, _eye: Vector3): void {}

  solid(_x: number, _y: number, _z: number): boolean {
    return false;
  }

  clear(): void {}
}

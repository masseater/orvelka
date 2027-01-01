import type { Group } from "three/webgpu";
import type { Actor } from "#/motion/index.ts";
import type { Sides, V } from "#/render/index.ts";
import type { Fighter, World } from "#/sim/index.ts";
import { Afterimage } from "./mirage.ts";

export class Echoes {
  private readonly list: ReadonlyMap<number, { actor: Actor; image: Afterimage }>;

  constructor(group: Group, sides: Sides, actors: readonly Actor[]) {
    this.list = new Map(
      actors.map((actor) => [actor.slot, { actor, image: new Afterimage(actor.rig, sides) }]),
    );
    for (const { image } of this.list.values()) group.add(image.mesh);
  }

  cast(w: World, f: Fighter, hue: V | null, force?: number): void {
    const echo = this.list.get(f.slot);
    if (!echo) return;
    echo.actor.place(w, f, 0);
    echo.image.cast(hue, force);
  }

  tick(): void {
    for (const { image } of this.list.values()) image.tick();
  }

  clear(): void {
    for (const { image } of this.list.values()) image.clear();
  }
}

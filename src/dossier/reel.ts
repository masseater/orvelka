import { NEUTRAL, cloneWorld, stepWorld, type World } from "#/sim/index.ts";
import type { Take } from "./takes.ts";

export interface Clip {
  id: string;
  take: () => Take | null;
}

const LEAD = 24;

export class Reel {
  readonly world: World;
  readonly zoom = 1.3;
  private readonly clips: readonly Clip[];
  private take!: Take;
  private at = -1;
  private frame = 0;
  private moved = true;

  constructor(clips: readonly Clip[]) {
    this.clips = clips;
    this.world = this.next();
  }

  get now(): string {
    return this.clips[this.at]!.id;
  }

  get lit(): number {
    return this.take.strokes.filter((s) => s.at < this.frame).length;
  }

  private next(): World {
    const { clips } = this;
    let take: Take | null = null;
    for (let i = 0; i < clips.length && !take; i++) {
      this.at = (this.at + 1) % clips.length;
      take = clips[this.at]!.take();
    }
    this.take = take!;
    this.frame = 0;
    this.moved = true;
    const world = cloneWorld(this.take.bout.start);
    const from = Math.max(0, this.take.strokes[0]!.at - LEAD);
    while (this.frame < from) this.step(world);
    return world;
  }

  private step(world: World): void {
    stepWorld(
      world,
      this.take.bout.words.map((track) => track[this.frame] ?? NEUTRAL),
    );
    this.frame++;
  }

  tick(): boolean {
    if (this.frame >= this.take.bout.words[0]!.length) Object.assign(this.world, this.next());
    this.step(this.world);
    const { moved } = this;
    this.moved = false;
    return moved;
  }
}

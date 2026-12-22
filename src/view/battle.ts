import { type CanvasTarget, Vector3, type WebGPURenderer } from "three/webgpu";
import { type World, bySlot } from "../sim/state.ts";
import { Actor } from "./actor.ts";
import { type Arena, createArena } from "./arena.ts";
import { Follow } from "./camera.ts";
import { Effects } from "./effects.ts";
import { type Quality, type ViewPipeline, createPipeline } from "./pipeline.ts";
import { LOOKS, linear } from "./stagebuild.ts";

export interface Viewer {
  slot: number;
  target: CanvasTarget | null;
  follow: Follow;
  pipe: ViewPipeline;
  hurt: number;
}

export class BattleView {
  readonly arena: Arena;
  readonly actors: Actor[];
  readonly effects: Effects;
  readonly viewers: Viewer[];
  private p = new Vector3();

  constructor(readonly renderer: WebGPURenderer, readonly world: World, slots: { slot: number; target: CanvasTarget | null }[], quality: Quality) {
    this.arena = createArena(renderer, world.stage, quality === "low" ? 2048 : 4096);
    this.actors = world.fighters.map((f) => new Actor(f.slot, f));
    for (const a of this.actors) this.arena.scene.add(a.rig.mesh);
    this.effects = new Effects(this.arena.scene, linear(LOOKS[world.stage.id]!.dust));
    this.viewers = slots.map(({ slot, target }) => {
      const follow = new Follow();
      return { slot, target, follow, pipe: createPipeline(renderer, this.arena.scene, follow.camera, quality), hurt: 0 };
    });
  }

  tick(): void {
    const w = this.world;
    for (const f of w.fighters) this.actors.find((a) => a.slot === f.slot)!.tick(w, f);
    this.effects.tick(w, this.actors);
    for (const v of this.viewers) {
      const f = bySlot(w, v.slot)!;
      v.follow.tick(w.stage, f, bySlot(w, f.target), this.effects.shakes);
      for (const e of w.events) if (e.t === "hit" && e.a === v.slot) v.hurt = Math.min(1, v.hurt + 0.3 + e.v / 220);
      v.hurt *= 0.9;
    }
  }

  frame(alpha: number, aspect: (i: number) => number): void {
    const w = this.world;
    for (const a of this.actors) a.place(w, bySlot(w, a.slot)!, alpha);
    this.viewers.forEach((v, i) => {
      const a = this.actors.find((q) => q.slot === v.slot)!;
      v.follow.frame(alpha, a.at, w.stage, aspect(i));
      if (i === 0) this.effects.frame(w, this.actors, alpha, v.follow.camera.position);
      else this.effects.eye(alpha, v.follow.camera.position);
      this.arena.focus(a.at);
      this.arena.refreshShadow(i === 0);
      v.pipe.hurt.value = v.hurt;
      if (v.target) this.renderer.setCanvasTarget(v.target);
      v.pipe.render();
    });
  }

  project(i: number, x: number, y: number, z: number): { x: number; y: number; front: boolean } {
    const cam = this.viewers[i]!.follow.camera;
    this.p.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
    const front = this.p.z < -0.5;
    this.p.applyMatrix4(cam.projectionMatrix);
    return { x: this.p.x, y: this.p.y, front };
  }

  dispose(): void {
    for (const v of this.viewers) v.pipe.dispose();
    this.arena.dispose();
  }
}

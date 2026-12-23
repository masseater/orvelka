import { PerspectiveCamera, Vector3, type WebGPURenderer } from "three/webgpu";
import { NEUTRAL, packPad, BTN } from "../sim/input.ts";
import { STAGES, groundAt, surfaceAt } from "../sim/stage.ts";
import { type World, createWorld } from "../sim/state.ts";
import { stepWorld } from "../sim/world.ts";
import { Actor } from "../view/actor.ts";
import { type Arena, createArena } from "../view/arena.ts";
import { Effects } from "../view/effects.ts";
import { type Quality, type ViewPipeline, createPipeline } from "../view/pipeline.ts";
import { release } from "../view/release.ts";
import { LOOKS } from "../view/stagebuild.ts";

interface Spot {
  x: number;
  z: number;
  yaw: number;
}
const SPOTS: Record<string, Spot> = {
  saltpan: { x: 24, z: 48, yaw: 0.5 },
  drydock: { x: -20, z: -90, yaw: 1.77 },
  whalefall: { x: 20, z: 100, yaw: -0.92 },
};
const SIDE = 0.62;
const SLIM = 0.3;
const LEFT_ARMED: ReadonlySet<number> = new Set([1]);

interface Place {
  index: number;
  home: Vector3;
  spot: Spot;
  arena: Arena;
  effects: Effects;
  pipe: ViewPipeline;
}

export class Showroom {
  private camera = new PerspectiveCamera(24, 1, 1, 5000);
  private place: Place;
  private world!: World;
  private actor: Actor | null = null;
  private machine: number | null = null;
  private clock = 0;
  private bank = 0;
  private last = 0;
  private turn = 0.5;
  private key = "";
  shift = 0.21;
  rise = 0;
  near = 62;
  edge = 0;

  constructor(private renderer: WebGPURenderer, private quality: Quality, stage: number) {
    this.place = this.raise(stage);
  }

  get stage(): number {
    return this.place.index;
  }

  private raise(index: number): Place {
    const stage = STAGES[index]!;
    const spot = SPOTS[stage.id]!;
    const arena = createArena(this.renderer, stage, 2048);
    arena.tighten(spot.x, spot.z, 34);
    return { index, home: new Vector3(spot.x, groundAt(stage, spot.x, spot.z, 200), spot.z), spot, arena, effects: new Effects(arena.scene, LOOKS[stage.id]!), pipe: createPipeline(this.renderer, arena.scene, this.camera, this.quality) };
  }

  grade(quality: Quality): void {
    this.quality = quality;
    this.place.pipe.dispose();
    this.place.pipe = createPipeline(this.renderer, this.place.arena.scene, this.camera, quality);
  }

  private clear(): void {
    if (!this.actor) return;
    this.place.arena.scene.remove(this.actor.rig.mesh);
    release(this.actor.rig.mesh, () => true);
    this.actor = null;
  }

  stand(stage: number): void {
    if (stage === this.place.index) return;
    this.clear();
    this.dispose();
    this.place = this.raise(stage);
    this.put();
  }

  show(machine: number | null): void {
    if (machine === this.machine) return;
    this.clear();
    this.machine = machine;
    this.put();
  }

  private put(): void {
    const { machine } = this;
    this.place.effects.clear();
    if (machine === null) return;
    const { x, z, yaw: front } = this.place.spot;
    const yaw = front + (LEFT_ARMED.has(machine) ? SIDE + 0.5 : 0);
    this.world = createWorld({ stage: this.place.index, seed: 1, slots: [{ machine, burst: 0 }, null, { machine: machine === 0 ? 1 : 0, burst: 0 }], training: true });
    const [f, g] = this.world.fighters as [World["fighters"][0], World["fighters"][0]];
    Object.assign(f, { x, z, yaw, y: groundAt(this.world.stage, x, z, 200), grounded: 1, st: 0 });
    Object.assign(g, { x: x + 160 * Math.sin(yaw), z: z + 160 * Math.cos(yaw) });
    this.actor = new Actor(0, f);
    for (let i = 0; i < 40; i++) this.actor.motion.tick(this.world, f);
    this.place.arena.scene.add(this.actor.rig.mesh);
    this.clock = 0;
  }

  private framing(w: number, h: number): { shift: number; rise: number; near: number } {
    if (!this.edge) return this;
    const room = (w - this.edge) / h;
    return room < SLIM ? { shift: 0.1, rise: 0, near: 62 } : { shift: this.edge / w / 2, rise: -0.05, near: Math.min(130, Math.max(62, 46 / room)) };
  }

  private fill(w: number, h: number, scale: number): void {
    const c = this.renderer.domElement;
    const ratio = Math.min(devicePixelRatio, 2) * scale;
    if (c.width === Math.floor(w * ratio) && c.height === Math.floor(h * ratio)) return;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    c.style.cssText = `left:0;width:${w}px;height:${h}px`;
  }

  frame(now: number, scale: number): void {
    const w = innerWidth;
    const h = innerHeight;
    this.fill(w, h, scale);
    const { shift, rise, near } = this.framing(w, h);
    const key = `${w}x${h}x${shift}x${rise}`;
    if (key !== this.key) {
      this.key = key;
      this.camera.aspect = w / h;
      this.camera.setViewOffset(w, h, -w * shift, h * rise, w, h);
      this.camera.updateProjectionMatrix();
    }
    const { actor } = this;
    const gap = Math.min(80, this.last ? now - this.last : 16);
    this.last = now;
    this.bank += gap;
    const f = actor && this.world.fighters[0]!;
    while (this.bank >= 1000 / 60) {
      this.bank -= 1000 / 60;
      this.turn += 0.0011;
      if (!f) continue;
      this.clock++;
      const beat = this.clock % 420;
      const pad = beat === 170 ? packPad({ x: 0, y: 0, btn: BTN.shot }) : NEUTRAL;
      stepWorld(this.world, [pad, NEUTRAL, NEUTRAL, NEUTRAL]);
      actor.tick(this.world, f);
      this.place.effects.tick(this.world, [actor]);
    }
    actor?.place(this.world, f!, this.bank / (1000 / 60));
    const { index, home, spot, effects, pipe } = this.place;
    const { x, y, z } = f ?? home;
    const a = spot.yaw + SIDE + Math.sin(this.turn) * 0.42;
    const at = new Vector3(x + Math.sin(a) * near, 0, z + Math.cos(a) * near);
    at.y = Math.max(y + 7.2, surfaceAt(STAGES[index]!, at.x, at.z) + 3);
    this.camera.position.copy(at);
    this.camera.lookAt(new Vector3(x, y + 9.4, z));
    this.camera.updateMatrixWorld(true);
    if (actor) effects.frame(this.world, [actor], this.bank / (1000 / 60), this.camera.position);
    pipe.hurt.value = 0;
    pipe.render();
  }

  dispose(): void {
    this.place.pipe.dispose();
    this.place.arena.dispose();
  }
}

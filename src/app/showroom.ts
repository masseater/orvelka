import { PerspectiveCamera, Vector3, type WebGPURenderer } from "three/webgpu";
import { NEUTRAL, packPad, BTN } from "../sim/input.ts";
import { STAGES, groundAt } from "../sim/stage.ts";
import { type World, createWorld } from "../sim/state.ts";
import { stepWorld } from "../sim/world.ts";
import { Actor } from "../view/actor.ts";
import { type Arena, createArena } from "../view/arena.ts";
import { Effects } from "../view/effects.ts";
import { type Quality, type ViewPipeline, createPipeline } from "../view/pipeline.ts";
import { release } from "../view/release.ts";

export class Showroom {
  private arena: Arena;
  private pipe: ViewPipeline;
  private camera = new PerspectiveCamera(24, 1, 1, 5000);
  private world!: World;
  private actor: Actor | null = null;
  private effects: Effects;
  private machine = -1;
  private clock = 0;
  private bank = 0;
  private last = 0;
  private turn = 0.5;
  private key = "";
  shift = 0.21;
  rise = 0;
  near = 62;

  constructor(private renderer: WebGPURenderer, quality: Quality, readonly stageIndex = 0) {
    const stage = { ...STAGES[stageIndex]!, solids: STAGES[stageIndex]!.solids };
    this.arena = createArena(renderer, stage, 2048);
    this.arena.tighten(24, 48, 95);
    this.effects = new Effects(this.arena.scene, [0.8, 0.72, 0.6]);
    this.pipe = createPipeline(renderer, this.arena.scene, this.camera, quality);
  }

  grade(quality: Quality): void {
    this.pipe.dispose();
    this.pipe = createPipeline(this.renderer, this.arena.scene, this.camera, quality);
  }

  show(machine: number): void {
    if (machine === this.machine) return;
    this.machine = machine;
    if (this.actor) {
      this.arena.scene.remove(this.actor.rig.mesh);
      release(this.actor.rig.mesh, () => true);
    }
    this.world = createWorld({ stage: this.stageIndex, seed: 1, slots: [{ machine, burst: 0 }, null, { machine: machine === 0 ? 1 : 0, burst: 0 }], training: true });
    const f = this.world.fighters[0]!;
    const g = this.world.fighters[1]!;
    f.x = 24; f.z = 48; f.yaw = 0.5;
    f.y = groundAt(this.world.stage, 24, 48, 20);
    f.grounded = 1;
    f.st = 0;
    g.x = 24 + 160 * Math.sin(0.5); g.z = 48 + 160 * Math.cos(0.5);
    this.actor = new Actor(0, f);
    for (let i = 0; i < 40; i++) this.actor.motion.tick(this.world, f);
    this.arena.scene.add(this.actor.rig.mesh);
    this.effects.clear();
    this.clock = 0;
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
    const key = `${w}x${h}x${this.shift}x${this.rise}`;
    if (key !== this.key) {
      this.key = key;
      this.camera.aspect = w / h;
      this.camera.setViewOffset(w, h, -w * this.shift, h * this.rise, w, h);
      this.camera.updateProjectionMatrix();
    }
    if (!this.actor) return;
    const gap = Math.min(80, this.last ? now - this.last : 16);
    this.last = now;
    this.bank += gap;
    const f = this.world.fighters[0]!;
    while (this.bank >= 1000 / 60) {
      this.bank -= 1000 / 60;
      this.clock++;
      const beat = this.clock % 420;
      const pad = beat === 170 ? packPad({ x: 0, y: 0, btn: BTN.shot }) : NEUTRAL;
      stepWorld(this.world, [pad, NEUTRAL, NEUTRAL, NEUTRAL]);
      this.actor.tick(this.world, f);
      this.effects.tick(this.world, [this.actor]);
      this.turn += 0.0011;
    }
    this.actor.place(this.world, f, this.bank / (1000 / 60));
    const a = 0.5 + (this.machine === 1 ? -0.5 : 0.62) + Math.sin(this.turn) * 0.42;
    const look = new Vector3(f.x, 9.4, f.z);
    this.camera.position.set(f.x + Math.sin(a) * this.near, 7.2, f.z + Math.cos(a) * this.near);
    this.camera.lookAt(look);
    this.camera.updateMatrixWorld(true);
    this.effects.frame(this.world, [this.actor], this.bank / (1000 / 60), this.camera.position);
    this.pipe.hurt.value = 0;
    this.pipe.render();
  }

  dispose(): void {
    this.pipe.dispose();
    this.arena.dispose();
  }
}

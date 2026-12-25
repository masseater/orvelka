import { PerspectiveCamera, Vector3, type WebGPURenderer } from "three/webgpu";
import { prepare, reveal, stock } from "#/battle/index.ts";
import { Effects, plumes } from "#/effects/index.ts";
import type { Fit } from "#/frames/index.ts";
import { Actor } from "#/motion/index.ts";
import { createPipeline, type Quality, type ViewPipeline } from "#/render/index.ts";
import type { SaveData } from "#/save/index.ts";
import {
  BTN,
  NEUTRAL,
  createWorld,
  groundAt,
  packPad,
  stepWorld,
  surfaceAt,
  type World,
} from "#/sim/index.ts";
import { LOOKS, createArena, release, type Arena } from "#/stage/index.ts";
import type { Clear } from "#/menu/index.ts";
import { STAGES } from "#/tuning/index.ts";

interface Spot {
  x: number;
  z: number;
  yaw: number;
}
const SPOTS: Record<string, Spot> = {
  saltpan: { x: 198, z: 188, yaw: -1.7 },
  drydock: { x: -20, z: -90, yaw: 1.77 },
  whalefall: { x: 20, z: 100, yaw: -0.92 },
};
const SIDE = 0.62;
const FACING = SIDE + 0.5;
const SLIM = 0.3;

interface Place {
  index: number;
  home: Vector3;
  spot: Spot;
  arena: Arena;
  effects: Effects;
  quality: Quality;
  pipe: ViewPipeline;
  stocked: boolean;
}

interface Model {
  machine: number;
  world: World;
  actor: Actor;
}

interface Want {
  stage: number;
  machine: number | null;
}

export interface Vantage {
  shift: number;
  rise: number;
  near: number;
  far?: number;
}

const FADE = 130;
const rest = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const discard = (m: Model | null): void => (m ? release(m.actor.rig.mesh, () => true) : undefined);

export class Showroom {
  private renderer: WebGPURenderer;
  private save: SaveData;
  private fit: Fit;
  private host: HTMLElement;
  readonly ready: Promise<void>;
  private camera = new PerspectiveCamera(24, 1, 1, 5000);
  private place: Place | null = null;
  private model: Model | null = null;
  private rehearsed: Model | null = null;
  private want: Want;
  work: Promise<void> | null = null;
  lit = false;
  private closed = false;
  private clock = 0;
  private bank = 0;
  private last = 0;
  private turn = 0.5;
  private key = "";
  vantage: Vantage = { shift: 0.21, rise: 0, near: 62 };
  clear: Clear | null = null;

  constructor(
    renderer: WebGPURenderer,
    save: SaveData,
    fit: Fit,
    stage: number,
    host: HTMLElement,
  ) {
    this.renderer = renderer;
    this.save = save;
    this.fit = fit;
    this.host = host;
    this.want = { stage, machine: null };
    host.classList.add("dim");
    this.ready = rest(0).then(() => this.move());
    this.work = this.settle();
  }

  get stage(): number {
    return this.place?.index ?? -1;
  }

  get machine(): number | null {
    return this.model?.machine ?? null;
  }

  get stocked(): boolean {
    return !!this.place?.stocked;
  }

  stand(stage: number): void {
    this.ask({ stage });
  }

  show(machine: number | null): void {
    this.ask({ machine });
  }

  grade(): void {
    this.ask({});
  }

  private ask(want: Partial<Want>): void {
    Object.assign(this.want, want);
    this.work ??= this.settle();
  }

  private async settle(): Promise<void> {
    try {
      await this.ready;
      while (!this.closed) {
        const { stage, machine } = this.want;
        if (stage !== this.stage) await this.move();
        else if (machine !== this.machine) await this.swap();
        else if (this.save.settings.quality !== this.place!.quality) await this.tune();
        else break;
      }
    } finally {
      this.work = null;
    }
  }

  private light(on: boolean): void {
    this.lit = on;
    this.host.classList.toggle("dim", !on);
  }

  private raise(index: number): Place {
    const { quality } = this.save.settings;
    const stage = STAGES[index]!;
    const spot = SPOTS[stage.id]!;
    const arena = createArena(this.renderer, stage, 2048);
    arena.tighten(spot.x, spot.z, 34);
    return {
      index,
      home: new Vector3(spot.x, groundAt(stage, spot.x, spot.z, 200), spot.z),
      spot,
      arena,
      effects: new Effects(arena, LOOKS[stage.id]!),
      quality,
      pipe: createPipeline(this.renderer, arena, this.camera, quality),
      stocked: false,
    };
  }

  private async move(): Promise<void> {
    if (this.place) {
      this.light(false);
      await rest(FADE);
    }
    const { stage, machine } = this.want;
    if (stage !== this.stage && !this.closed) {
      this.raze();
      const place = (this.place = this.raise(stage));
      this.put(machine === null ? null : this.pose(machine));
      this.fill(innerWidth, innerHeight);
      await reveal(this.renderer, place.arena.scene, place.pipe);
      this.drop();
      void plumes(this.renderer);
      this.stock(place);
    }
    this.light(true);
  }

  private stock(place: Place): void {
    const { arena, pipe } = place;
    stock(
      this.renderer,
      arena.scene,
      pipe,
      () => !this.closed && this.place === place && place.pipe === pipe,
    ).then(
      (full) => (place.stocked ||= full),
      (e: unknown) => console.warn(e),
    );
  }

  private async swap(): Promise<void> {
    const { machine } = this.want;
    const {
      arena: { scene },
      pipe,
    } = this.place!;
    const next = machine === null ? null : this.pose(machine);
    if (next) {
      const { mesh } = next.actor.rig;
      scene.add(mesh);
      const work = prepare(mesh, [pipe]);
      scene.remove(mesh);
      await work;
    }
    if (this.want.machine === machine) this.put(next);
    else discard(next);
  }

  private async tune(): Promise<void> {
    const place = this.place!;
    const { quality } = this.save.settings;
    const pipe = createPipeline(this.renderer, place.arena, this.camera, quality);
    await prepare(place.arena.scene, [pipe]);
    place.pipe.dispose();
    Object.assign(place, { quality, pipe });
    if (!place.stocked) this.stock(place);
  }

  private pose(machine: number): Model {
    const {
      index,
      spot: { x, z, yaw: front },
    } = this.place!;
    const yaw = front + FACING;
    const world = createWorld({
      stage: index,
      seed: 1,
      slots: [{ machine, burst: 0 }, null, { machine: machine === 0 ? 1 : 0, burst: 0 }],
      training: true,
    });
    const [f, g] = world.fighters as [World["fighters"][0], World["fighters"][0]];
    Object.assign(f, { x, z, yaw, y: groundAt(world.stage, x, z, 200), grounded: 1, state: 0 });
    Object.assign(g, { x: x + 160 * Math.sin(yaw), z: z + 160 * Math.cos(yaw) });
    const actor = new Actor(0, f);
    for (let i = 0; i < 40; i++) actor.motion.tick(world, f);
    return { machine, world, actor };
  }

  private put(next: Model | null): void {
    const {
      arena: { scene },
      effects,
    } = this.place!;
    if (this.model) {
      scene.remove(this.model.actor.rig.mesh);
      if (this.rehearsed) discard(this.model);
      else this.rehearsed = this.model;
    }
    if (next) scene.add(next.actor.rig.mesh);
    this.model = next;
    this.clock = 0;
    effects.clear();
  }

  private drop(): void {
    discard(this.rehearsed);
    this.rehearsed = null;
  }

  private raze(): void {
    if (!this.place) return;
    this.put(null);
    this.place.pipe.dispose();
    this.place.arena.dispose();
    this.place = null;
  }

  async close(): Promise<void> {
    this.closed = true;
    await Promise.allSettled([this.work]);
  }

  dispose(): void {
    this.raze();
    this.drop();
    this.host.classList.remove("dim");
  }

  private framing(w: number, h: number): Vantage {
    if (!this.clear) return this.vantage;
    const { left, bottom } = this.clear;
    const [wide, tall] = [(w - left) / h, bottom / h];
    return wide < SLIM
      ? { shift: 0.1, rise: 0, near: 62 }
      : {
          shift: left / w / 2,
          rise: (1 - tall) / 2 - 0.05 * tall,
          near: Math.min(this.vantage.far ?? 130, Math.max(44, 32 / wide, 36 / tall)),
        };
  }

  private fill(w: number, h: number): void {
    const c = this.renderer.domElement;
    const most = Math.min(devicePixelRatio, 2);
    const scale = this.save.settings.scale || this.fit.scale(w * h * most * most);
    const ratio = most * scale;
    this.place!.pipe.scale = scale;
    if (c.width === Math.floor(w * ratio) && c.height === Math.floor(h * ratio)) return;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    c.style.cssText = `left:0;width:${w}px;height:${h}px`;
  }

  frame(now: number): void {
    if (!this.lit || !this.place) return;
    const w = innerWidth;
    const h = innerHeight;
    this.fill(w, h);
    const { shift, rise, near } = this.framing(w, h);
    const key = `${w}x${h}x${shift}x${rise}`;
    if (key !== this.key) {
      this.key = key;
      this.camera.aspect = w / h;
      this.camera.setViewOffset(w, h, -w * shift, h * rise, w, h);
      this.camera.updateProjectionMatrix();
    }
    const { index, home, spot, effects, pipe, stocked } = this.place;
    const { model } = this;
    const gap = Math.min(80, this.last ? now - this.last : 16);
    this.last = now;
    this.place.arena.drift(now / 1000);
    this.bank += gap;
    while (this.bank >= 1000 / 60) {
      this.bank -= 1000 / 60;
      this.turn += 0.0011;
      if (!model) continue;
      const { world, actor } = model;
      this.clock++;
      const beat = this.clock % 420;
      const pad = beat === 170 && stocked ? packPad({ x: 0, y: 0, btn: BTN.shot }) : NEUTRAL;
      stepWorld(world, [pad, NEUTRAL, NEUTRAL, NEUTRAL]);
      actor.tick(world, world.fighters[0]!);
      if (stocked) effects.tick(world, [actor]);
    }
    const alpha = this.bank / (1000 / 60);
    const f = model?.world.fighters[0];
    if (f) model!.actor.place(model!.world, f, alpha);
    const { x, y, z } = f ?? home;
    const a = spot.yaw + SIDE + Math.sin(this.turn) * 0.42;
    const at = new Vector3(x + Math.sin(a) * near, 0, z + Math.cos(a) * near);
    at.y = Math.max(y + 7.2, surfaceAt(STAGES[index]!, at.x, at.z) + 3);
    this.camera.position.copy(at);
    this.camera.lookAt(new Vector3(x, y + 9.4, z));
    this.camera.updateMatrixWorld(true);
    if (model && stocked) effects.frame(model.world, [model.actor], alpha, this.camera.position);
    pipe.hurt.value = 0;
    pipe.render();
  }
}

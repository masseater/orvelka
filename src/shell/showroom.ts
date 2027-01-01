import {
  Group,
  MathUtils,
  PerspectiveCamera,
  Vector3,
  type Object3D,
  type WebGPURenderer,
} from "three/webgpu";
import { dress, prepare, reveal, stock } from "#/battle/index.ts";
import { Follow, Staging, crestOf, deckOf } from "#/camera/index.ts";
import { Effects, plumes } from "#/effects/index.ts";
import type { Fit } from "#/frames/index.ts";
import { Hud } from "#/hud/index.ts";
import { Actor, Helpers } from "#/motion/index.ts";
import { pane } from "#/pane.ts";
import { createPipeline, type Quality, type ViewPipeline } from "#/render/index.ts";
import type { SaveData } from "#/save/index.ts";
import {
  BTN,
  NEUTRAL,
  bySlot,
  createWorld,
  groundAt,
  packPad,
  stepWorld,
  surfaceAt,
  type World,
} from "#/sim/index.ts";
import { LOOKS, createArena, release, type Arena } from "#/stage/index.ts";
import type { Clear } from "#/menu/index.ts";
import type { Showing } from "#/screens/index.ts";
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
  grid: { x: 0, z: 120, yaw: Math.PI },
};
const SIDE = 0.62;
const FACING = SIDE + 0.5;
const SLIM = 0.3;
const LENS = 24;
const CLOSE = 34;
const SHOWN = 110;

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

interface Cast {
  show: Showing;
  helpers: Helpers;
  hud: Hud;
  staging: Staging;
}

interface Model {
  machine: number | null;
  world: World;
  actors: readonly Actor[];
  cast: Cast | null;
}

interface Want {
  stage: number;
  machine: number | null;
  show: Showing | null;
}

export interface Vantage {
  shift: number;
  rise: number;
  near: number;
  far?: number;
}

const FADE = 130;
const rest = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const meshes = ({ actors, cast }: Model): Object3D[] =>
  [...actors, ...(cast?.helpers.all ?? [])].map((a) => a.rig.mesh);
const discard = (m: Model | null): void =>
  m ? meshes(m).forEach((mesh) => release(mesh, () => true)) : undefined;
const rosterOf = (w: World): string => w.fighters.map((f) => `${f.slot}:${f.machine}`).join();

export class Showroom {
  private renderer: WebGPURenderer;
  private save: SaveData;
  private fit: Fit;
  private host: HTMLElement;
  readonly ready: Promise<void>;
  private camera = new PerspectiveCamera(LENS, 1, 1, 5000);
  private readonly follow = new Follow();
  private readonly glass = document.createElement("canvas");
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
  caps: Hud["caps"] = () => "";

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
    this.want = { stage, machine: null, show: null };
    host.classList.add("dim");
    this.glass.className = "hud";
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

  set named(on: boolean) {
    if (on === this.glass.isConnected) return;
    if (on) this.host.append(this.glass);
    else this.glass.remove();
  }

  stand(stage: number): void {
    this.ask({ stage });
  }

  show(machine: number | null): void {
    this.ask({ machine, show: null });
  }

  perform(show: Showing): void {
    this.ask({ machine: null, show });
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
        const { stage } = this.want;
        if (stage !== this.stage) await this.move();
        else if (!this.stands) await this.swap();
        else if (this.save.settings.quality !== this.place!.quality) await this.tune();
        else break;
      }
    } finally {
      this.work = null;
    }
  }

  private get stands(): boolean {
    const { machine, show } = this.want;
    return machine === this.machine && show === (this.model?.cast?.show ?? null);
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
    const { stage } = this.want;
    if (stage !== this.stage && !this.closed) {
      this.raze();
      const place = (this.place = this.raise(stage));
      this.put(this.make());
      this.fill(...pane());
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

  private make(): Model | null {
    const { machine, show } = this.want;
    return show ? this.cast(show) : machine === null ? null : this.pose(machine);
  }

  private async swap(): Promise<void> {
    const { machine, show } = this.want;
    const {
      arena: { scene },
      pipe,
    } = this.place!;
    const { model } = this;
    if (show && model?.cast && rosterOf(model.world) === rosterOf(show.world)) {
      model.cast.show = show;
      model.world = show.world;
      return;
    }
    const next = this.make();
    for (const mesh of next ? meshes(next) : []) {
      scene.add(mesh);
      const work = prepare(mesh, [pipe]);
      scene.remove(mesh);
      await work;
    }
    if (this.want.machine === machine && this.want.show === show) this.put(next);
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

  private shade(): void {
    const { arena, spot } = this.place!;
    arena.tighten(spot.x, spot.z, CLOSE);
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
    return { machine, world, actors: [actor], cast: null };
  }

  private cast(show: Showing): Model {
    const { world } = show;
    const actors = world.fighters.map((f) => new Actor(f.slot, f));
    const helpers = new Helpers(new Group(), world);
    const [{ slot }] = world.fighters as [World["fighters"][0]];
    const hud = new Hud(this.glass, slot, 0);
    hud.named = true;
    hud.caps = (a) => this.caps(a);
    hud.tick(world);
    const staging = new Staging(this.place!.arena, world, [slot], { opening: null, ends: false });
    for (const a of actors) dress(a, bySlot(world, a.slot)!.team === 0, world.stage.id);
    helpers.each((a, team) => dress(a, team === 0, world.stage.id));
    return { machine: null, world, actors, cast: { show, helpers, hud, staging } };
  }

  private put(next: Model | null): void {
    const {
      arena: { scene },
      effects,
    } = this.place!;
    if (this.model) {
      scene.remove(...meshes(this.model));
      if (this.rehearsed) discard(this.model);
      else this.rehearsed = this.model;
    }
    if (next) scene.add(...meshes(next));
    this.model = next;
    this.clock = 0;
    this.key = "";
    effects.clear();
    if (next?.cast) effects.face(0);
    else this.shade();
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
    this.named = false;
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
    const { glass } = this;
    [glass.width, glass.height] = [Math.round(w * most), Math.round(h * most)];
    glass.style.cssText = c.style.cssText;
  }

  private act({ world, actors }: Model, { show, helpers, hud }: Cast): void {
    const { effects, stocked } = this.place!;
    const { follow } = this;
    if (show.tick()) {
      for (const a of actors) a.snap(bySlot(world, a.slot)!);
      helpers.clear();
      effects.clear();
      follow.reset();
      hud.sit(hud.slot);
    }
    hud.tick(world);
    const all = helpers.follow(world);
    const other = (slot: number): Actor["motion"] | undefined =>
      actors.find((q) => q.slot === slot)?.motion;
    for (const a of actors) a.tick(all, bySlot(world, a.slot)!, other);
    helpers.tick(all, other, () => "whole");
    if (stocked) effects.tick(all, [...actors, ...helpers.out]);
    const [own] = actors as readonly [Actor];
    const me = bySlot(world, own.slot)!;
    follow.crest = crestOf(own.rig.model);
    follow.deck = deckOf(own.rig.model);
    follow.lay = own.motion.p.sink;
    follow.tick(
      world.stage,
      me,
      bySlot(world, me.target),
      effects.shakes,
      undefined,
      bySlot(world, me.grippedBy),
      own.at,
    );
  }

  private film(
    { world, actors }: Model,
    { show, helpers, hud, staging }: Cast,
    w: number,
    h: number,
  ): void {
    const { arena, effects, stocked } = this.place!;
    const { camera, follow, bank } = this;
    const alpha = bank / (1000 / 60);
    const { left, bottom } = this.clear ?? { left: 0, bottom: h };
    const [own] = actors as readonly [Actor];
    const mark = actors.find((a) => a.slot === bySlot(world, own.slot)!.target) ?? own;
    for (const a of actors) a.place(world, bySlot(world, a.slot)!, alpha);
    helpers.frame(world, alpha);
    follow.frame(alpha, own.at, world.stage, (w - left) / bottom);
    camera.position.copy(follow.camera.position);
    camera.quaternion.copy(follow.camera.quaternion);
    const half =
      (Math.tan(MathUtils.degToRad(follow.camera.fov / 2)) * (h / bottom)) / (show.zoom ?? 1);
    camera.fov = MathUtils.radToDeg(Math.atan(half)) * 2;
    camera.aspect = w / h;
    camera.setViewOffset(w, h, -left / 2, (h - bottom) / 2, w, h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    const mid = own.at.clone().add(mark.at).multiplyScalar(0.5);
    arena.aim(mid.x, mid.y, mid.z, SHOWN);
    if (stocked)
      effects.frame(helpers.join(world), [...actors, ...helpers.out], alpha, camera.position);
    if (!this.glass.isConnected) return;
    const project = (_: number, x: number, y: number, z: number) => {
      const p = new Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse);
      const front = p.z < -0.5;
      p.applyMatrix4(camera.projectionMatrix);
      return { x: p.x, y: p.y, front };
    };
    hud.draw(world, { staging, cutin: { now: null }, viewers: [{ follow }], actors, project });
  }

  frame(now: number): void {
    if (!this.lit || !this.place) return;
    const [w, h] = pane();
    this.fill(w, h);
    const { shift, rise, near } = this.framing(w, h);
    const key = `${w}x${h}x${shift}x${rise}`;
    if (key !== this.key) {
      this.key = key;
      this.camera.fov = LENS;
      this.camera.aspect = w / h;
      this.camera.setViewOffset(w, h, -w * shift, h * rise, w, h);
      this.camera.updateProjectionMatrix();
    }
    const { effects, pipe, stocked } = this.place;
    const { model } = this;
    const gap = Math.min(80, this.last ? now - this.last : 16);
    this.last = now;
    this.place.arena.drift(now / 1000);
    this.bank += gap;
    while (this.bank >= 1000 / 60) {
      this.bank -= 1000 / 60;
      this.turn += 0.0011;
      if (!model) continue;
      if (model.cast) {
        this.act(model, model.cast);
        continue;
      }
      const { world, actors } = model;
      this.clock++;
      const beat = this.clock % 420;
      const pad = beat === 170 && stocked ? packPad({ x: 0, y: 0, btn: BTN.shot }) : NEUTRAL;
      stepWorld(world, [pad, NEUTRAL, NEUTRAL, NEUTRAL]);
      actors[0]!.tick(world, world.fighters[0]!);
      if (stocked) effects.tick(world, actors);
    }
    if (model?.cast) this.film(model, model.cast, w, h);
    else this.pan(near);
    pipe.hurt.value = 0;
    pipe.render();
  }

  private pan(near: number): void {
    const { index, home, spot, effects, stocked } = this.place!;
    const { camera, model } = this;
    const alpha = this.bank / (1000 / 60);
    const f = model?.world.fighters[0];
    if (f) model!.actors[0]!.place(model!.world, f, alpha);
    const { x, y, z } = f ?? home;
    const a = spot.yaw + SIDE + Math.sin(this.turn) * 0.42;
    const at = new Vector3(x + Math.sin(a) * near, 0, z + Math.cos(a) * near);
    at.y = Math.max(y + 7.2, surfaceAt(STAGES[index]!, at.x, at.z) + 3);
    camera.position.copy(at);
    camera.lookAt(new Vector3(x, y + 9.4, z));
    camera.updateMatrixWorld(true);
    if (model && stocked) effects.frame(model.world, model.actors, alpha, camera.position);
  }
}

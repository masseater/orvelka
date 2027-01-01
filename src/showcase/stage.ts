import {
  Color,
  Mesh,
  MeshBasicNodeMaterial,
  Vector3,
  type BufferGeometry,
  type MeshStandardNodeMaterial,
  type Texture,
  type WebGPURenderer,
} from "three/webgpu";
import { type EffectEntry, type ShotEntry } from "#/bench/index.catalog.ts";
import {
  cameraForEffect,
  cameraForShot,
  createDarkArena,
  makeShot,
  resetEffectScene,
  stepEffectScene,
  stepShot,
} from "#/bench/index.studio.ts";
import { Follow, Setpiece, crestOf, deckOf } from "#/camera/index.ts";
import { Effects, plumes } from "#/effects/index.ts";
import { crew, isStock, load, munition, refine, stock } from "#/mech/index.ts";
import { Actor, Helpers, mechMaterial } from "#/motion/index.ts";
import { openMp4 } from "#/mp4.ts";
import { createPipeline, type Quality, type ViewPipeline } from "#/render/index.ts";
import { BTN, bySlot, createWorld, type Shot, type World } from "#/sim/index.ts";
import {
  LOOKS,
  STUDIO,
  createArena,
  createRenderer,
  environment,
  isEmulated,
  quarry,
  release,
  type Arena,
  type StudioArena,
} from "#/stage/index.ts";
import { MACHINES, STAGES, isMelee, type Stage } from "#/tuning/index.ts";
import { openWorld, phasesOf, stepClip, takePlaces, type Setting } from "./bout.ts";
import { STATE_LABELS, stateNameOf, type ClipItem } from "./clips.ts";
import { Glass } from "./glass.ts";
import { LENS, OrbitRig, type CameraPreset } from "./orbit.ts";

export interface Telemetry {
  frame: number;
  total: number;
  stats: readonly (readonly [label: string, value: string])[];
  now?: { state: string; at: number; jump: boolean };
}

type MotionSession = {
  mode: "motion";
  arena: Arena | StudioArena;
  baseAsides: number;
  pipe: ViewPipeline;
  world: World;
  actors: Actor[];
  helpers: Helpers;
  effects: Effects;
  follow: Follow;
  setpiece: Setpiece;
  words: number[];
  phases?: ReturnType<typeof phasesOf> | undefined;
  clip: ClipItem;
  air: boolean;
  machine: number;
  stageIndex: number;
  frame: number;
  total: number;
};

type EffectSession = {
  mode: "effect";
  arena: StudioArena;
  pipe: ViewPipeline;
  world: World;
  actors: Actor[];
  effects: Effects;
  entry: EffectEntry;
  frame: number;
  total: number;
};

type ShotSession = {
  mode: "shot";
  arena: StudioArena;
  pipe: ViewPipeline;
  world: World;
  actors: Actor[];
  effects: Effects;
  entry: ShotEntry;
  shot: Shot;
  frame: number;
  total: number;
};

type MunitionSession = {
  mode: "munition";
  arena: StudioArena;
  pipe: ViewPipeline;
  floor: Mesh;
  mesh: Mesh;
  name: string;
  verts: number;
  tris: number;
  frame: number;
  total: number;
};

export interface Filming {
  signal: AbortSignal;
  told: (done: number) => void;
}

type ActiveSession = MotionSession | EffectSession | ShotSession | MunitionSession;

const FPS = 60;
const FRAME_MS = 1000 / FPS;
const PICTURE = [1920, 1080] as const;
const ROUND = Math.PI * 2;
const EFFECT_LOOP = 90;
const SHOT_LOOP = 75;
const MUNITION_LOOP = 240;
const SHADE = new MeshBasicNodeMaterial({ color: 0x0c0d12 });
const DUMMY_A = MACHINES.findIndex((m) => m.id === "halyard");
const DUMMY_B = MACHINES.findIndex((m) => m.id === "fresnel");
const foeFor = (machine: number): number => (machine === DUMMY_A ? DUMMY_B : DUMMY_A);
const keepGeom = (g: BufferGeometry): boolean => isStock(g) || g.hasAttribute("skinIndex");

const breathe = (): Promise<void> =>
  new Promise((done) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      done();
    };
    port2.postMessage(0);
  });

export class StudioStage {
  readonly orbit: OrbitRig;
  private renderer: WebGPURenderer | null = null;
  private session: ActiveSession | null = null;
  private studioEnv: { texture: Texture; dispose(): void } | null = null;
  private readonly holder: HTMLElement;
  private readonly onLoading: (text: string | null) => void;
  private readonly onTelemetry: (t: Telemetry) => void;
  private readonly onEnded: () => void;
  private emulated = false;
  private readonly paper: { wall: number; floor: number } | null;
  private eye: "orbit" | "game" = "orbit";
  private alone = false;
  private shaded = false;
  private spin = 0;
  private playing = true;
  private loop = true;
  private speed = 1;
  private active = true;
  private ended = false;
  private turn = 0;
  private last = 0;
  private bank = 0;
  private dirty = true;
  private disposed = false;
  private filming = false;
  private metered = false;
  private glass: Glass | null = null;

  constructor(
    holder: HTMLElement,
    onLoading: (text: string | null) => void,
    onTelemetry: (t: Telemetry) => void,
    onEnded: () => void = () => {},
    paper: { wall: number; floor: number } | null = null,
  ) {
    this.paper = paper;
    this.holder = holder;
    this.onLoading = onLoading;
    this.onTelemetry = onTelemetry;
    this.onEnded = onEnded;
    this.orbit = new OrbitRig(holder, () => {
      this.dirty = true;
    });
    new ResizeObserver(() => this.fit()).observe(holder);
    document.fonts.addEventListener("loadingdone", () => {
      this.dirty = true;
    });
  }

  private preloadMotion(machine: number): void {
    const ids = crew([machine, foeFor(machine)]);
    void Promise.all([stock(), ...ids.map((i) => load(MACHINES[i]!.id))]).catch(() => {});
  }

  async init(preloadMachine?: number): Promise<boolean> {
    if (preloadMachine !== undefined) this.preloadMotion(preloadMachine);
    const forceGl = new URLSearchParams(location.search).has("gl");
    for (const gl of forceGl ? [true] : [false, true]) {
      try {
        this.renderer = await createRenderer(false, gl);
        this.emulated = isEmulated(this.renderer);
        this.holder.prepend(this.renderer.domElement);
        this.fit();
        this.scheduleNext();
        return true;
      } catch {
        this.renderer = null;
      }
    }
    return false;
  }

  private quality(): Quality {
    return this.emulated || matchMedia("(max-width: 820px)").matches ? "low" : "mid";
  }

  private scheduleNext(): void {
    if (this.disposed) return;
    if (this.emulated) {
      setTimeout(() => requestAnimationFrame((t) => this.beat(t)), 30);
    } else {
      requestAnimationFrame((t) => this.beat(t));
    }
  }

  private fit(): void {
    const w = this.holder.clientWidth;
    const h = this.holder.clientHeight;
    if (!w || !h || this.filming) return;
    this.orbit.resize(w, h);
    if (!this.renderer) return;
    this.renderer.setPixelRatio(this.emulated ? 1 : Math.min(devicePixelRatio || 1, 1.5));
    this.renderer.setSize(w, h, false);
    this.dirty = true;
  }

  setActive(active: boolean): void {
    this.active = active;
    if (active) {
      this.fit();
      this.last = 0;
      this.bank = 0;
      this.dirty = true;
    }
  }

  setPlaying(playing: boolean): void {
    this.playing = playing;
    if (playing) {
      this.last = 0;
      this.ended = false;
    }
    this.bank = 0;
    this.dirty = true;
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  setLoop(loop: boolean): void {
    this.loop = loop;
  }

  setSpeed(speed: number): void {
    this.speed = speed;
    this.bank = 0;
  }

  look(o: {
    eye?: "orbit" | "game";
    alone?: boolean;
    shaded?: boolean;
    metered?: boolean;
    spin?: number;
  }): void {
    this.eye = o.eye ?? this.eye;
    this.alone = o.alone ?? this.alone;
    this.shaded = o.shaded ?? this.shaded;
    this.metered = o.metered ?? this.metered;
    this.spin = o.spin ?? this.spin;
    this.dirty = true;
  }

  setCameraPreset(name: CameraPreset): void {
    this.orbit.preset(name);
    this.dirty = true;
  }

  private release(): void {
    if (!this.session) return;
    this.session.pipe.dispose();
    this.session.arena.dispose();
    this.session = null;
  }

  dispose(): void {
    this.disposed = true;
    this.release();
    this.studioEnv?.dispose();
    this.studioEnv = null;
    void this.renderer?.dispose();
    this.renderer = null;
  }

  private shadowSize(): number {
    return this.quality() === "low" ? 1024 : 2048;
  }

  private darkArena(base: Stage): { arena: StudioArena; flat: Stage; floor: Mesh } {
    this.studioEnv ??= environment(this.renderer!, STUDIO);
    const made = createDarkArena(this.renderer!, base, this.shadowSize(), this.studioEnv.texture);
    if (this.paper) {
      made.arena.scene.background = new Color(this.paper.wall);
      (made.floor.material as MeshStandardNodeMaterial).color.set(this.paper.floor);
    }
    return made;
  }

  private async ensureResources(
    stageIndex: number,
    machines: readonly number[],
    needPlumes: boolean,
  ): Promise<void> {
    const ids = crew(machines);
    const tasks: Promise<unknown>[] = [stock(), ...ids.map((i) => load(MACHINES[i]!.id))];
    if (stageIndex >= 0) tasks.push(quarry(STAGES[stageIndex]!));
    if (needPlumes) {
      tasks.push(plumes(this.renderer!));
    }
    await Promise.all(tasks);
    if (!needPlumes) {
      setTimeout(() => {
        if (!this.disposed && this.renderer) {
          void plumes(this.renderer).then(() => {
            this.dirty = true;
          });
        }
      }, 150);
    }
    void refine(MACHINES[machines[0]!]!.id)
      .then(() => {
        this.dirty = true;
      })
      .catch(() => {});
  }

  private detachMotionActors(s: MotionSession): void {
    s.arena.scene.remove(s.effects.group);
    release(s.effects.group, keepGeom);
    for (const a of [...s.actors, ...s.helpers.all]) {
      s.arena.scene.remove(a.rig.mesh);
      release(a.rig.mesh, keepGeom);
    }
    s.arena.mirror.asides.length = s.baseAsides;
  }

  private buildMotionActors(
    arena: Arena | StudioArena,
    stageData: Stage,
    stageIndex: number,
    machine: number,
    foeMachine: number,
  ): { world: World; actors: Actor[]; helpers: Helpers; effects: Effects } {
    const world = openWorld({
      machine,
      foe: foeMachine,
      stage: Math.max(0, stageIndex),
      field: stageData,
    });
    const actors = world.fighters.map((f) => new Actor(f.slot, f));
    const helpers = new Helpers(arena.scene, world);
    for (const a of actors) arena.scene.add(a.rig.mesh);
    const effects = new Effects(arena, LOOKS[stageData.id]!, actors);
    effects.face(0);
    return { world, actors, helpers, effects };
  }

  private applyMotionClip(s: MotionSession, clip: ClipItem, air: boolean): void {
    this.ended = false;
    this.bank = 0;
    s.clip = clip;
    s.air = air;
    s.total = clip.total;
    s.phases = undefined;
    this.resetMotion(s);
    const melee = clip.card ? isMelee(clip.card.def) : false;
    const dist = clip.kind === "show" ? 32 : melee ? 46 : 42;
    this.orbit.adopt(new Vector3(dist * 0.56, 16, dist * 0.84), [0, 9, 0]);
    this.onLoading(null);
    this.emitTelemetry();
  }

  async loadMotion(
    machine: number,
    clip: ClipItem,
    stageIndex: number,
    air: boolean,
  ): Promise<void> {
    if (!this.renderer) return;
    const mine = ++this.turn;
    if (
      this.session?.mode === "motion" &&
      this.session.machine === machine &&
      this.session.stageIndex === stageIndex
    ) {
      this.applyMotionClip(this.session, clip, air);
      return;
    }
    const foeMachine = foeFor(machine);
    this.onLoading(`LOADING ${MACHINES[machine]!.name}`);
    await this.ensureResources(stageIndex, [machine, foeMachine], false);
    if (mine !== this.turn || !this.renderer) return;
    if (this.session?.mode === "motion" && this.session.stageIndex === stageIndex) {
      this.detachMotionActors(this.session);
      const built = this.buildMotionActors(
        this.session.arena,
        this.session.world.stage,
        stageIndex,
        machine,
        foeMachine,
      );
      this.session.world = built.world;
      this.session.actors = built.actors;
      this.session.helpers = built.helpers;
      this.session.effects = built.effects;
      this.session.machine = machine;
      this.applyMotionClip(this.session, clip, air);
      return;
    }
    this.release();
    const base = STAGES[stageIndex >= 0 ? stageIndex : 0]!;
    const dark = stageIndex < 0 ? this.darkArena(base) : null;
    const arena = dark ? dark.arena : createArena(this.renderer, base, this.shadowSize());
    const stageData = dark ? dark.flat : base;
    const baseAsides = arena.mirror.asides.length;
    const built = this.buildMotionActors(arena, stageData, stageIndex, machine, foeMachine);
    const pipe = createPipeline(this.renderer, arena, this.orbit.camera, this.quality());
    const session: MotionSession = {
      mode: "motion",
      arena,
      baseAsides,
      pipe,
      ...built,
      follow: new Follow(),
      setpiece: new Setpiece(),
      words: [],
      clip,
      air,
      machine,
      stageIndex,
      frame: 0,
      total: clip.total,
    };
    this.session = session;
    this.applyMotionClip(session, clip, air);
  }

  private setting({ machine, stageIndex, world }: MotionSession): Setting {
    return {
      machine,
      foe: foeFor(machine),
      stage: Math.max(0, stageIndex),
      field: world.stage,
    };
  }

  private resetMotion(s: MotionSession): void {
    Object.assign(s.world, openWorld(this.setting(s)));
    s.helpers.clear();
    s.effects.clear();
    const me = s.world.fighters[0]!;
    s.words = takePlaces(s.world, s.clip, s.air);
    for (const a of s.actors) {
      const f = bySlot(s.world, a.slot)!;
      a.motion.show = null;
      a.snap(f);
      a.tick(s.world, f);
      a.rig.mesh.visible = s.clip.kind === "show" ? a.slot === 0 : true;
    }
    s.follow.reset();
    s.setpiece.reset();
    this.chase(s);
    s.frame = 0;
    if (s.clip.kind === "show" && s.clip.show) {
      s.actors[0]!.motion.show = { name: s.clip.show, t: 0 };
      s.actors[0]!.motion.tick(s.world, me);
    }
  }

  private chase({ world, actors, effects, follow, setpiece }: MotionSession): void {
    const me = world.fighters[0]!;
    const { rig, motion, at } = actors[0]!;
    follow.crest = crestOf(rig.model);
    follow.deck = deckOf(rig.model);
    follow.lay = motion.p.sink;
    if (follow.superCam) setpiece.tick(world, me, bySlot(world, me.moveTarget));
    else setpiece.reset();
    follow.tick(
      world.stage,
      me,
      bySlot(world, me.target),
      effects.shakes,
      setpiece.cue,
      bySlot(world, me.grippedBy),
      setpiece.subject(at),
    );
  }

  private aim(s: MotionSession): void {
    const { camera } = this.orbit;
    const game = this.eye === "game" && s.clip.kind !== "show";
    if (!game) {
      const me = s.world.fighters[0]!;
      if (camera.fov !== LENS) {
        camera.fov = LENS;
        camera.updateProjectionMatrix();
      }
      if (s.clip.kind === "show") this.orbit.apply();
      else this.orbit.follow(me.x, me.y + 9, me.z);
      return;
    }
    const { at } = s.actors[0]!;
    const { stage } = s.world;
    s.follow.frame(1, at, stage, camera.aspect, s.setpiece.take(1, at, stage, camera.aspect));
    const seen = s.follow.camera;
    camera.position.copy(seen.position);
    camera.quaternion.copy(seen.quaternion);
    camera.fov = seen.fov;
    camera.updateProjectionMatrix();
    if ("glass" in s.arena) {
      const subject = s.setpiece.subject(at);
      s.arena.glass.tick(0, camera.position, subject);
      s.arena.focus(0, camera.position, subject);
    }
  }

  private advanceMotion(s: MotionSession): void {
    const me = s.world.fighters[0]!;
    if (s.clip.kind === "show" && s.clip.show) {
      s.world.frame++;
      s.actors[0]!.motion.show = { name: s.clip.show, t: s.frame };
      s.actors[0]!.motion.tick(s.world, me);
      s.effects.tick(s.world, [s.actors[0]!]);
    } else {
      stepClip(s.world, s.clip, s.words, s.frame, s.air);
      const all = s.helpers.follow(s.world);
      const other = (slot: number) => s.actors.find((q) => q.slot === slot)?.motion;
      for (const a of s.actors) a.tick(all, bySlot(s.world, a.slot)!, other);
      s.helpers.tick(all, other, () => "whole");
      s.effects.tick(all, [...s.actors, ...s.helpers.out]);
      this.chase(s);
    }
    s.frame++;
  }

  private async openDarkScene(
    label: string,
    seed: number,
    foe: number,
    showActors: boolean,
  ): Promise<{
    arena: StudioArena;
    pipe: ViewPipeline;
    world: World;
    actors: Actor[];
    effects: Effects;
  } | null> {
    if (!this.renderer) return null;
    const mine = ++this.turn;
    this.onLoading(`LOADING ${label}`);
    await Promise.all([
      stock(),
      plumes(this.renderer),
      load(MACHINES[0]!.id),
      load(MACHINES[foe]!.id),
    ]);
    if (mine !== this.turn || !this.renderer) return null;
    this.release();
    const { arena, flat } = this.darkArena(STAGES[0]!);
    const world = createWorld({
      stage: 0,
      seed,
      slots: [{ machine: 0, burst: 0 }, null, { machine: foe, burst: 0 }, null],
    });
    world.stage = flat;
    const actors = world.fighters.map((f) => new Actor(f.slot, f));
    for (const a of actors) {
      if (showActors) arena.scene.add(a.rig.mesh);
      else a.rig.mesh.visible = false;
    }
    const effects = new Effects(arena, LOOKS[flat.id]!, actors);
    effects.face(0);
    const pipe = createPipeline(this.renderer, arena, this.orbit.camera, this.quality());
    return { arena, pipe, world, actors, effects };
  }

  private applyEffect(s: EffectSession, entry: EffectEntry): void {
    this.ended = false;
    this.bank = 0;
    s.entry = entry;
    resetEffectScene(entry, s.world, s.actors, s.effects);
    stepEffectScene(entry, 0, s.world, s.actors, s.effects);
    s.frame = 1;
    const target = cameraForEffect(this.orbit.camera, entry);
    this.orbit.adopt(this.orbit.camera.position.clone(), target);
    this.onLoading(null);
    this.emitTelemetry();
  }

  async loadEffect(entry: EffectEntry): Promise<void> {
    if (this.session?.mode === "effect") {
      this.turn++;
      this.applyEffect(this.session, entry);
      return;
    }
    const scene = await this.openDarkScene(entry.label, 2, 2, true);
    if (!scene) return;
    const session: EffectSession = {
      mode: "effect",
      ...scene,
      entry,
      frame: 0,
      total: EFFECT_LOOP,
    };
    this.session = session;
    this.applyEffect(session, entry);
  }

  private applyShot(s: ShotSession, entry: ShotEntry): void {
    this.ended = false;
    this.bank = 0;
    s.entry = entry;
    s.effects.clear();
    s.world.events = [];
    const shot = makeShot(entry.spec, entry.cardId, 0, 0, 100);
    s.shot = shot;
    s.world.shots = [shot];
    stepShot(shot, entry, s.world, s.actors, s.effects, 0);
    s.frame = 1;
    const snapShot = makeShot(entry.spec, entry.cardId, 0, 0, 100);
    const target = cameraForShot(this.orbit.camera, entry, snapShot);
    this.orbit.adopt(this.orbit.camera.position.clone(), target);
    this.onLoading(null);
    this.emitTelemetry();
  }

  async loadShot(entry: ShotEntry): Promise<void> {
    if (this.session?.mode === "shot") {
      this.turn++;
      this.applyShot(this.session, entry);
      return;
    }
    const scene = await this.openDarkScene(entry.look.toUpperCase(), 1, 1, false);
    if (!scene) return;
    const session: ShotSession = {
      mode: "shot",
      ...scene,
      entry,
      shot: makeShot(entry.spec, entry.cardId, 0, 0, 100),
      frame: 0,
      total: SHOT_LOOP,
    };
    this.session = session;
    this.applyShot(session, entry);
  }

  private buildMunitionMesh(name: string): {
    mesh: Mesh;
    verts: number;
    tris: number;
    radius: number;
  } {
    const geo = munition(name);
    geo.computeBoundingSphere();
    const radius = Math.max(0.8, geo.boundingSphere?.radius ?? 2);
    const { material, uniforms } = mechMaterial(null, 1, true);
    uniforms.dust.value = 0;
    uniforms.heat.value = 1;
    const mesh = new Mesh(geo, material);
    mesh.castShadow = true;
    const pos = geo.getAttribute("position");
    const verts = pos ? pos.count : 0;
    const tris = geo.index ? Math.floor(geo.index.count / 3) : Math.floor(verts / 3);
    return { mesh, verts, tris, radius };
  }

  private applyMunition(s: MunitionSession, name: string): void {
    this.ended = false;
    this.bank = 0;
    const built = this.buildMunitionMesh(name);
    s.arena.scene.remove(s.mesh);
    s.arena.scene.add(built.mesh);
    s.floor.position.y = -Math.max(5, built.radius * 1.6);
    s.mesh = built.mesh;
    s.name = name;
    s.verts = built.verts;
    s.tris = built.tris;
    s.frame = 0;
    const dist = Math.max(6, built.radius * 3.4);
    this.orbit.adopt(new Vector3(dist * 0.62, dist * 0.36, dist * 0.78), [0, 0, 0]);
    this.onLoading(null);
    this.emitTelemetry();
  }

  async loadMunition(name: string): Promise<void> {
    if (!this.renderer) return;
    if (this.session?.mode === "munition") {
      this.turn++;
      this.applyMunition(this.session, name);
      return;
    }
    const mine = ++this.turn;
    this.onLoading(`LOADING ${name.toUpperCase()}`);
    await stock();
    if (mine !== this.turn || !this.renderer) return;
    this.release();
    const { arena, floor } = this.darkArena(STAGES[0]!);
    const pipe = createPipeline(this.renderer, arena, this.orbit.camera, this.quality());
    const placeholder = new Mesh();
    const session: MunitionSession = {
      mode: "munition",
      arena,
      pipe,
      floor,
      mesh: placeholder,
      name,
      verts: 0,
      tris: 0,
      frame: 0,
      total: MUNITION_LOOP,
    };
    this.session = session;
    this.applyMunition(session, name);
  }

  private resetSession(): void {
    const s = this.session;
    if (!s) return;
    if (s.mode === "motion") {
      this.resetMotion(s);
    } else if (s.mode === "effect") {
      resetEffectScene(s.entry, s.world, s.actors, s.effects);
      s.frame = 0;
    } else if (s.mode === "shot") {
      s.effects.clear();
      s.world.events = [];
      s.shot = makeShot(s.entry.spec, s.entry.cardId, 0, 0, 100);
      s.world.shots = [s.shot];
      s.frame = 0;
    } else {
      s.frame = 0;
      s.mesh.rotation.y = 0;
    }
  }

  private advanceSession(s: ActiveSession): void {
    if (s.mode === "motion") {
      this.advanceMotion(s);
    } else if (s.mode === "effect") {
      stepEffectScene(s.entry, s.frame, s.world, s.actors, s.effects);
      s.frame++;
    } else if (s.mode === "shot") {
      stepShot(s.shot, s.entry, s.world, s.actors, s.effects, s.frame);
      s.frame++;
    } else {
      s.frame++;
      s.mesh.rotation.y = (s.frame / s.total) * Math.PI * 2;
    }
  }

  private stepOne(): void {
    const s = this.session;
    if (!s) return;
    if (s.frame >= s.total) {
      if (!this.loop) {
        this.playing = false;
        this.ended = true;
        this.bank = 0;
        return;
      }
      this.resetSession();
    }
    this.advanceSession(s);
  }

  seek(targetFrame: number): void {
    const s = this.session;
    if (!s) return;
    this.ended = false;
    this.bank = 0;
    const clamped = Math.max(0, Math.min(s.total, Math.round(targetFrame)));
    this.resetSession();
    for (let t = 0; t < clamped; t++) this.advanceSession(s);
    this.emitTelemetry();
  }

  replay(): void {
    this.ended = false;
    this.last = 0;
    this.bank = 0;
    this.seek(0);
    this.playing = true;
  }

  nudge(delta: number): void {
    if (!this.session) return;
    this.playing = false;
    this.seek(this.session.frame + delta);
  }

  async film({ signal, told }: Filming): Promise<Blob> {
    const { session: s, renderer, orbit, turn, playing } = this;
    if (!s || !renderer) throw new DOMException("映す物が無い", "InvalidStateError");
    const { frame } = s;
    const { yaw } = orbit;
    const canvas = renderer.domElement;
    const spin = this.eye === "orbit" ? this.spin : 0;
    const once = s.total / this.speed;
    const times = spin ? Math.max(1, Math.round(((ROUND / spin) * FPS) / once)) : 1;
    const whole = times * once;
    this.filming = true;
    try {
      await Promise.all([
        plumes(renderer),
        s.mode === "motion" && refine(MACHINES[s.machine]!.id).catch(() => {}),
      ]);
      this.holder.dataset["filming"] = "";
      renderer.setPixelRatio(1);
      renderer.setSize(...PICTURE, false);
      orbit.resize(...PICTURE);
      renderer.frameAutoUpdate = false;
      const sheet = document.createElement("canvas");
      [sheet.width, sheet.height] = PICTURE;
      const g = sheet.getContext("2d", { alpha: false })!;
      const mp4 = await openMp4(sheet, FPS, { mute: true });
      try {
        for (let i = 0; i < whole; i++) {
          signal.throwIfAborted();
          if (turn !== this.turn) throw new DOMException("映す物が変わった", "AbortError");
          const t = i * this.speed;
          if (t % s.total === 0) this.resetSession();
          if (Number.isInteger(t)) this.advanceSession(s);
          if (spin) orbit.yaw = yaw + (ROUND * i) / whole;
          renderer.updateFrame(1 / FPS);
          this.renderCurrent();
          g.drawImage(canvas, 0, 0);
          if (this.glass) g.drawImage(this.glass.canvas, 0, 0);
          await mp4.add(i);
          told((i + 1) / whole);
          await breathe();
        }
        return await mp4.finish();
      } catch (e) {
        await mp4.cancel();
        throw e;
      }
    } finally {
      this.filming = false;
      renderer.frameAutoUpdate = true;
      delete this.holder.dataset["filming"];
      orbit.yaw = yaw;
      this.fit();
      if (turn === this.turn) this.seek(frame);
      this.setPlaying(playing);
    }
  }

  private renderCurrent(): void {
    const s = this.session;
    if (!s || !this.renderer) return;
    if (s.mode === "motion") {
      for (const a of s.actors) {
        a.rig.mesh.visible = a.slot === 0 || !(this.alone || s.clip.kind === "show");
        if (!a.rig.mesh.visible) continue;
        a.place(s.world, bySlot(s.world, a.slot)!, 1);
      }
      this.shade(s.actors[0]!);
      this.aim(s);
      s.helpers.frame(s.world, 1);
      const shown = s.clip.kind === "show" ? [s.actors[0]!] : [...s.actors, ...s.helpers.out];
      s.effects.frame(s.helpers.join(s.world), shown, 1, this.orbit.camera.position);
    } else if (s.mode === "effect") {
      for (const a of s.actors) {
        if (!a.rig.mesh.visible) continue;
        a.place(s.world, bySlot(s.world, a.slot)!, 1);
      }
      s.effects.frame(s.world, s.actors, 1, this.orbit.camera.position);
    } else if (s.mode === "shot") {
      s.effects.frame(s.world, s.actors, 1, this.orbit.camera.position);
    }
    s.pipe.render();
    this.measure(s);
  }

  private measure(s: ActiveSession): void {
    const { renderer, holder } = this;
    if (!renderer || !(this.metered || this.glass)) return;
    this.glass ??= new Glass(renderer.domElement);
    const rows =
      this.metered && s.mode === "motion"
        ? (s.phases ??= phasesOf(this.setting(s), s.clip, s.air)).slice(0, this.alone ? 1 : 2)
        : [];
    const foot = this.glass.draw(renderer.domElement, renderer.getPixelRatio(), rows, s.frame - 1);
    if (!this.filming) holder.style.setProperty("--foot", `${foot}px`);
  }

  private shade({ rig: { mesh } }: Actor): void {
    const own = (mesh.userData["own"] ??= mesh.material) as typeof mesh.material;
    mesh.material = this.shaded ? SHADE : own;
  }

  private emitTelemetry(): void {
    const s = this.session;
    if (!s) return;
    if (s.mode === "motion") {
      const me = s.world.fighters[0]!;
      const st = STATE_LABELS.get(me.state) ?? String(me.state);
      const act = me.action ? me.action.id : me.meleeKey ? `${me.meleeKey}#${me.meleeStage}` : "-";
      this.onTelemetry({
        frame: s.frame,
        total: s.total,
        stats: [
          ["STATE", st],
          ["MOVE", act],
          ["POS", `${me.x.toFixed(0)}, ${me.y.toFixed(0)}, ${me.z.toFixed(0)}`],
          ["BOOST", `${Math.round(me.boost)}`],
        ],
        now: { state: stateNameOf(me), at: me.stateFrame, jump: (me.input.btn & BTN.jump) !== 0 },
      });
    } else if (s.mode === "effect") {
      this.onTelemetry({
        frame: s.frame,
        total: s.total,
        stats: [
          ["EFFECT", s.entry.id.toUpperCase()],
          ["KIND", s.entry.kind.toUpperCase()],
        ],
      });
    } else if (s.mode === "shot") {
      const sp = s.entry.spec;
      this.onTelemetry({
        frame: s.frame,
        total: s.total,
        stats: [
          ["LOOK", sp.look.toUpperCase()],
          ["BODY", (s.entry.body ?? "-").toUpperCase()],
          ["SPEED", sp.speed.toFixed(2)],
          ["RADIUS", sp.radius.toFixed(1)],
          ["DMG", String(sp.dmg)],
          ["DOWN", sp.down.toFixed(2)],
          ["CARD", s.entry.cardId],
        ],
      });
    } else {
      this.onTelemetry({
        frame: s.frame,
        total: s.total,
        stats: [
          ["MODEL", s.name.toUpperCase()],
          ["VERTS", String(s.verts)],
          ["TRIS", String(s.tris)],
        ],
      });
    }
    this.dirty = true;
  }

  private beat(now: number): void {
    if (this.disposed) return;
    if (this.active && this.session && !this.filming) {
      const gap = Math.min(80, now - this.last || FRAME_MS);
      this.last = now;
      if (this.playing) {
        this.bank += gap * this.speed;
        while (this.bank >= FRAME_MS) {
          this.bank -= FRAME_MS;
          this.stepOne();
          if (!this.playing) break;
        }
        this.emitTelemetry();
      }
      if (this.spin && !this.orbit.held) {
        this.orbit.yaw += (this.spin * gap) / 1000;
        this.dirty = true;
      }
      if (this.dirty) {
        this.renderCurrent();
        this.dirty = false;
      }
      if (this.ended) {
        this.ended = false;
        this.onEnded();
      }
    }
    this.scheduleNext();
  }
}

import { float, length, smoothstep, uniform, uv } from "three/tsl";
import {
  CircleGeometry,
  Matrix4,
  Mesh,
  MeshBasicNodeMaterial,
  Vector3,
  type CanvasTarget,
  type Light,
  type WebGPURenderer,
} from "three/webgpu";
import {
  Cutin,
  Follow,
  STUDIO,
  Setpiece,
  Staging,
  crestOf,
  deckOf,
  veilOf,
  type Figure,
  type Opening,
} from "#/camera/index.ts";
import { Effects, plumes } from "#/effects/index.ts";
import { clamp } from "#/math.ts";
import { Actor, Helpers, isClose, isSeen, type Heed } from "#/motion/index.ts";
import {
  GUEST,
  HIDDEN,
  Insert,
  Marks,
  TEAM,
  createPipeline,
  hidden,
  type Pen,
  type Quality,
  type ViewPipeline,
} from "#/render/index.ts";
import { ST, armored, bySlot, groundAt, isStray, type World } from "#/sim/index.ts";
import { LOOKS, Verge, createArena, type Arena } from "#/stage/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { prepare, rehearse } from "./rehearse.ts";

export interface Viewer {
  slot: number;
  target: CanvasTarget | null;
  follow: Follow;
  setpiece: Setpiece;
  marks: Marks;
  pipe: ViewPipeline;
  hurt: number;
  insert: Insert;
  held: number;
  into: Matrix4;
  onto: Matrix4;
}

const RIVAL: Record<
  string,
  { keep: number; wash: [number, number, number]; alt: [number, number, number] }
> = {
  halyard: { keep: 1, wash: [1, 1, 1], alt: [0.085, 0.1, 0.12] },
  cutwater: { keep: 0, wash: [0.25, 0.85, 1.2], alt: [1.1, 0.92, 0.6] },
  bollard: { keep: 0, wash: [0.75, 0.2, 0.13], alt: [1.3, 1.2, 1] },
  kedge: { keep: 0, wash: [2.1, 1.7, 1.05], alt: [0.3, 0.12, 0.08] },
  fresnel: { keep: 0, wash: [0.7, 2.6, 1.6], alt: [1, 0.9, 0.68] },
  fid: { keep: 0, wash: [0.42, 0.36, 0.4], alt: [0.8, 0.5, 0.12] },
  sextant: { keep: 0, wash: [0.5, 0.8, 1.1], alt: [0.5, 0.42, 0.3] },
  harpoon: { keep: 0, wash: [0.7, 2.4, 2.2], alt: [0.14, 0.17, 0.22] },
  fender: { keep: 0, wash: [0.25, 0.7, 2.6], alt: [0.75, 0.7, 0.6] },
  foghorn: { keep: 0, wash: [2.4, 1.3, 0.55], alt: [1.3, 0.9, 0.5] },
  limpet: { keep: 0, wash: [1.5, 0.9, 1.7], alt: [0.2, 0.16, 0.2] },
  semaphore: { keep: 0, wash: [0.35, 0.75, 0.9], alt: [0.85, 0.75, 0.5] },
  ballast: { keep: 0, wash: [1.7, 0.75, 0.2], alt: [0.28, 0.26, 0.32] },
  skipjack: { keep: 0, wash: [1.5, 0.7, 0.5], alt: [0.14, 0.2, 0.3] },
  outrigger: { keep: 0, wash: [0.6, 0.8, 1.2], alt: [0.7, 0.62, 0.5] },
  capstan: { keep: 0, wash: [0.3, 0.95, 0.4], alt: [6, 5.6, 4.6] },
  davit: { keep: 0, wash: [2.3, 0.95, 0.25], alt: [0.55, 0.5, 0.42] },
};

type Stroke = Omit<Pen, "color">;
const NEAR_PEN: readonly [own: Stroke, foe: Stroke] = [
  { width: 1.3, alpha: 0.85, dark: 0 },
  { width: 1.4, alpha: 0.9, dark: 0.25 },
];
const MARK_PEN: Stroke = { width: 2, alpha: 1, dark: 0.5 };
const VEIL_PEN: Stroke = { width: 1.1, alpha: 0.75, dark: 0 };
const SELF: Pen = { color: 0xd6f7ff, width: 1.4, alpha: 0.9, dark: 0.35 };
const BULK = 15;
const [CROWDED, APART] = [45, 75];
const CLINCH = 46;

const lined = (near: number): Pen => ({
  ...SELF,
  alpha: SELF.alpha * near,
  dark: SELF.dark * near,
});
const figureOf = ({ at, rig }: Actor): Figure => ({ at, tall: crestOf(rig.model) });

const SHADOW: Record<Quality, number> = { low: 2048, mid: 4096, high: 4096 };

const CLOSE = 130;
const NEAR = 160;
const PORTRAIT = 26;

export interface Stagecraft {
  opening: Opening | null;
  ends: boolean;
  fixed?: boolean;
}

export class BattleView {
  readonly renderer: WebGPURenderer;
  readonly world: World;
  readonly arena: Arena;
  readonly staging: Staging;
  readonly actors: Actor[];
  readonly effects: Effects;
  readonly helpers: Helpers;
  readonly cutin: Cutin;
  private readonly verge: Verge;
  readonly viewers: Viewer[];
  private p = new Vector3();
  private facing = -1;
  home: number | null = null;
  flash = 1;
  private graded = 0;
  private spots: { slot: number; mesh: Mesh; k: { value: number } }[];

  shine(k: number): void {
    this.flash = this.arena.lamps.force = this.effects.kit.force = k;
  }

  constructor(
    renderer: WebGPURenderer,
    world: World,
    slots: { slot: number; target: CanvasTarget | null }[],
    quality: Quality,
    craft: Stagecraft = { opening: null, ends: false },
  ) {
    this.renderer = renderer;
    this.world = world;
    this.arena = createArena(renderer, STAGES[world.setup.stage]!, SHADOW[quality]);
    this.staging = new Staging(
      this.arena,
      world,
      slots.map((s) => s.slot),
      craft,
    );
    this.actors = world.fighters.map((f) => new Actor(f.slot, f));
    this.helpers = new Helpers(this.arena.scene, world);
    for (const a of this.actors) {
      a.rig.code.value = Marks.code(a.slot);
      this.arena.scene.add(a.rig.mesh);
    }
    this.spots = [...this.actors, ...this.helpers.all].map(({ slot }) => {
      const k = uniform(0.5);
      const m = new MeshBasicNodeMaterial({
        color: 0x0b0708,
        transparent: true,
        depthWrite: false,
      });
      m.opacityNode = smoothstep(1, 0.15, length(uv().sub(0.5).mul(2)))
        .mul(k)
        .mul(float(1));
      const mesh = new Mesh(new CircleGeometry(1, 40).rotateX(-Math.PI / 2), m);
      mesh.renderOrder = 1;
      this.arena.scene.add(mesh);
      return { slot, mesh, k };
    });
    this.effects = new Effects(this.arena, LOOKS[world.stage.id]!, this.actors);
    this.staging.piled = (x, y, z) => this.effects.solid(x, y, z);
    const { asides } = this.arena.mirror;
    asides.push(...this.spots.map((s) => hidden(s.mesh)));
    for (const { rig } of this.actors) asides.push(() => rig.whole());
    this.helpers.each(({ rig }) => asides.push(() => rig.whole()));
    this.verge = new Verge(world.stage, this.effects.kit.air);
    asides.push(hidden(this.verge.margin));
    this.arena.scene.add(this.verge.group);
    this.viewers = slots.map(({ slot, target }) => {
      const follow = new Follow();
      const marks = new Marks();
      const insert = new Insert();
      return {
        slot,
        target,
        follow,
        setpiece: new Setpiece(),
        marks,
        insert,
        pipe: createPipeline(renderer, this.arena, follow.camera, quality, marks, insert),
        hurt: 0,
        held: 0,
        into: new Matrix4(),
        onto: new Matrix4(),
      };
    });
    this.cutin = new Cutin(this.actors, world, LOOKS[world.stage.id]!.sky.sunDir);
    this.arena.scene.traverse((o) => {
      if ((o as Light).isLight) o.layers.enable(STUDIO);
    });
  }

  async rehearse(): Promise<void> {
    await Promise.all([
      plumes(this.renderer),
      rehearse(this.renderer, this.arena.scene, this.viewers),
    ]);
  }

  recolor(): void {
    this.facing = -1;
  }

  private face(team: number): void {
    if (team === this.facing) return;
    this.facing = team;
    const { fighters, stage } = this.world;
    const teamOf = (slot: number): number => fighters.find((f) => f.slot === slot)!.team;
    const ours = new Set(
      this.actors.filter((a) => teamOf(a.slot) === team).map((a) => a.rig.model.id),
    );
    const dress = (a: Actor, side: number): void => {
      const own = side === team;
      const { uniforms, model } = a.rig;
      uniforms.side.value.set(TEAM[own ? 0 : 1].trim);
      uniforms.ink.value = own ? 0 : stage.id === "saltpan" ? 0.4 : 0.22;
      const rival = !own && ours.has(model.id) ? RIVAL[model.id]! : null;
      uniforms.swap.value = rival ? 1 : 0;
      if (!rival) return;
      uniforms.keep.value = rival.keep;
      uniforms.wash.value.set(...rival.wash);
      uniforms.alt.value.set(...rival.alt);
    };
    for (const a of this.actors) dress(a, teamOf(a.slot));
    this.helpers.each((a, side) => {
      dress(a, side);
      a.rig.code.value = Marks.code(GUEST + (side === team ? 0 : 1));
    });
    this.effects.face(team);
  }

  bodies() {
    return this.actors.map(({ slot, motion, to }) => ({
      slot,
      heat: motion.cur.heat,
      plant: motion.marks.some((m) => m.hard <= 0.35),
      shove: this.verge.grazes.find((g) => g.slot === slot)?.speed ?? 0,
      dock: motion.davits?.docked.length
        ? ("arm" as const)
        : motion.floats?.docked.length
          ? ("barrel" as const)
          : null,
      x: to.x,
      y: to.y,
      z: to.z,
    }));
  }

  private beside(w: World, me: Actor): number {
    const others = this.actors.filter((q) => q !== me && bySlot(w, q.slot)!.state !== ST.dead);
    const gap = Math.min(...others.map((q) => q.at.distanceTo(me.at)));
    return clamp((APART - gap) / (APART - CROWDED), 0, 1);
  }

  private heed({ slot, at }: Actor): Heed {
    if (this.viewers.some((v) => v.slot === slot)) return "whole";
    const seen = this.viewers.filter((v) => isSeen(v.follow.camera, at));
    if (!seen.length) return this.staging.phase === "play" ? "none" : "half";
    return seen.some((v) => isClose(v.follow.camera, at)) ? "whole" : "half";
  }

  tick(last = true): void {
    const { staging, cutin } = this;
    const w = staging.world;
    if (cutin.tick(w)) return;
    const all = this.helpers.follow(w);
    const heed = (a: Actor): Heed => (last ? this.heed(a) : "none");
    const other = (slot: number): Actor["motion"] | undefined =>
      this.actors.find((q) => q.slot === slot)?.motion;
    for (const f of w.fighters) {
      const a = this.actors.find((q) => q.slot === f.slot)!;
      a.motion.show = staging.show(f.slot);
      a.motion.heed = heed(a);
      a.tick(all, f, other);
    }
    this.helpers.tick(all, other, heed);
    if (staging.wipe) {
      this.effects.clear();
      this.verge.clear();
      this.helpers.clear();
    }
    const told = cutin.told(all);
    const { ruins } = this.arena;
    ruins.tick(told);
    this.effects.tick(told, [...this.actors, ...this.helpers.out], ruins.thuds);
    this.verge.tick(w, new Set(this.viewers.map((v) => v.slot)));
    for (const g of this.verge.grazes) this.effects.graze(g.at, g.way, g.speed);
    for (const t of staging.thuds) this.effects.thud(w, t);
    const enters = staging.enters;
    this.viewers.forEach((v, i) => {
      const f = bySlot(w, v.slot)!;
      const {
        rig: { model },
        motion,
        at: own,
      } = this.actors.find((q) => q.slot === v.slot)!;
      v.follow.crest = crestOf(model);
      v.follow.deck = deckOf(model);
      v.follow.lay = motion.p.sink;
      if (enters) v.follow.reset();
      const at = staging.focus(i);
      if (at || !v.follow.superCam) v.setpiece.reset();
      else v.setpiece.tick(w, f, bySlot(w, f.moveTarget));
      const subject = v.setpiece.subject(own);
      if (at) v.follow.rattle(this.effects.shakes, at, -9);
      else
        v.follow.tick(
          w.stage,
          f,
          bySlot(w, f.target),
          this.effects.shakes,
          staging.cue === undefined ? v.setpiece.cue : staging.cue,
          bySlot(w, f.grippedBy),
          subject,
        );
      this.arena.glass.tick(i, v.follow.camera.position, at ? null : subject);
      for (const e of w.events)
        if (e.t === "hit" && e.a === v.slot)
          v.hurt = Math.min(1, v.hurt + (isStray(w, e) ? 0.06 : 0.3) + e.v / 220);
      v.hurt *= 0.9;
    });
    if (enters) staging.settle();
  }

  frame(
    alpha: number,
    aspect: (i: number) => number,
    real = alpha,
    open: (i: number) => boolean = () => true,
  ): void {
    const { staging, cutin } = this;
    const w = staging.world;
    cutin.at(alpha);
    if (cutin.on) {
      if (this.viewers.every((v, i) => !open(i) || v.held === cutin.round))
        return this.insert(w, alpha, aspect, open);
      alpha = 1;
    }
    for (const a of this.actors) a.place(w, bySlot(w, a.slot)!, alpha);
    this.helpers.frame(w, alpha);
    const all = this.helpers.join(w);
    const crew = [...this.actors, ...this.helpers.out];
    this.arena.ruins.frame(alpha);
    this.arena.drift((w.frame + alpha) / 60);
    this.verge.frame(alpha);
    this.verge.cordon.visible = staging.phase !== "blow";
    for (const { slot, mesh, k } of this.spots) {
      const a = crew.find((q) => q.slot === slot);
      mesh.visible = !!a && bySlot(all, slot)!.state !== ST.dead;
      if (!a) continue;
      const g = groundAt(w.stage, a.at.x, a.at.z, a.at.y + 2);
      const up = Math.max(0, a.at.y - g);
      mesh.position.set(a.at.x, g + 0.22, a.at.z);
      const e = 1.5;
      this.p
        .set(
          groundAt(w.stage, a.at.x - e, a.at.z, g + 2) -
            groundAt(w.stage, a.at.x + e, a.at.z, g + 2),
          e * 2,
          groundAt(w.stage, a.at.x, a.at.z - e, g + 2) -
            groundAt(w.stage, a.at.x, a.at.z + e, g + 2),
        )
        .normalize();
      mesh.quaternion.setFromUnitVectors(mesh.up, this.p);
      mesh.scale.setScalar(5.6 + Math.min(5, up * 0.05));
      k.value = 0.62 * Math.max(0.35, 1 - up / 90) * (1 - this.helpers.faded(slot));
    }
    const first = this.viewers.findIndex((_, i) => open(i));
    this.effects.dim(staging.dim);
    this.viewers.forEach((v, i) => {
      if (!open(i)) return;
      const a = this.actors.find((q) => q.slot === v.slot)!;
      const shot = staging.take(i, real, aspect(i));
      const take = shot ?? v.setpiece.take(real, a.at, w.stage, aspect(i));
      v.follow.frame(real, a.at, w.stage, aspect(i), take);
      const own = this.home ?? bySlot(w, v.slot)!.team;
      this.face(own);
      if (i === first) this.effects.frame(all, crew, alpha, v.follow.camera.position);
      else this.effects.eye(alpha, v.follow.camera.position);
      const staged = !!take || staging.holds;
      const mark = bySlot(w, bySlot(w, v.slot)!.target);
      const seen =
        mark && mark.state !== ST.dead ? this.actors.find((q) => q.slot === mark.slot)!.at : null;
      const { camera } = v.follow;
      camera.layers.set(0);
      v.into.copy(camera.matrixWorldInverse);
      v.onto.copy(camera.projectionMatrix);
      v.marks.begin(v.slot);
      const veil = (q: Actor): number => {
        const k = staged || q === a ? 0 : veilOf(camera, figureOf(a), figureOf(q));
        const thin = Math.max(k, this.helpers.faded(q.slot));
        q.rig.veil(thin);
        return thin;
      };
      const self = lined(this.beside(w, a));
      for (const q of this.actors) {
        const f = bySlot(w, q.slot)!;
        const target = q.slot === mark?.slot && !!seen && !staged;
        q.rig.mesh.renderOrder = target ? 4 : 2;
        q.rig.ghost.visible = target;
        q.rig.ghost.renderOrder = q.at.distanceTo(a.at) > CLINCH ? 3 : 1;
        const k = veil(q);
        this.effects.veil(q.slot, k);
        if (staged || f.state === ST.dead) continue;
        this.p.copy(q.at);
        this.p.y += 9;
        const side = f.team === own ? 0 : 1;
        const { edge, veil: faint } = TEAM[side];
        const line = q === a ? self : { ...(target ? MARK_PEN : NEAR_PEN[side]), color: edge };
        const gilt = armored(f) ? 1 : 0;
        if (line.alpha || gilt) v.marks.put(q.slot + 1, line, this.p, BULK, camera, k, gilt);
        if (target) v.marks.put(HIDDEN, { ...VEIL_PEN, color: faint }, this.p, BULK, camera);
      }
      const fallen = this.actors.find((q) => q.slot === staging.bared);
      const mid = staged ? (fallen?.at ?? null) : seen;
      this.effects.peek(v.setpiece.victim ?? mid, staged ? null : a.at, staged);
      const guest = (at: Vector3, r: number, side: number, k = 0): void =>
        v.marks.put(
          GUEST + 1 + (side === own ? 0 : 1),
          { ...NEAR_PEN[side === own ? 0 : 1], color: TEAM[side === own ? 0 : 1].edge },
          at,
          r,
          camera,
          k,
        );
      this.helpers.present((q, side) => {
        const k = veil(q);
        this.effects.veil(q.slot, k);
        if (staged) return;
        this.p.copy(q.at);
        this.p.y += 9;
        guest(this.p, BULK, side, k);
      });
      if (!staged) this.effects.present(guest);
      this.arena.focus(i, camera.position, shot || staging.holds ? null : v.setpiece.subject(a.at));
      if (staged)
        this.arena.tighten(
          Math.round((take?.look ?? a.at).x),
          Math.round((take?.look ?? a.at).z),
          staging.wide ? 330 : CLOSE,
        );
      else {
        this.p
          .copy(seen ?? a.at)
          .sub(a.at)
          .multiplyScalar(0.5)
          .clampLength(0, NEAR - 40)
          .add(a.at);
        this.arena.aim(this.p.x, this.p.y, this.p.z, NEAR);
      }
      v.pipe.hurt.value = staged ? 0 : v.hurt;
      v.pipe.flare.value = this.flash;
      if (v.target) this.renderer.setCanvasTarget(v.target);
      if (!cutin.on) return v.pipe.render();
      v.pipe.hold();
      v.held = cutin.round;
    });
  }

  private insert(
    w: World,
    alpha: number,
    aspect: (i: number) => number,
    open: (i: number) => boolean,
  ): void {
    const by = bySlot(w, this.cutin.now!.slot)!;
    this.viewers.forEach((v, i) => {
      if (!open(i)) return;
      const own = this.home ?? bySlot(w, v.slot)!.team;
      this.face(own);
      const { camera } = v.follow;
      camera.layers.set(STUDIO);
      const { x, y, z } = this.cutin.shoot(
        camera,
        v.insert,
        by.burstType,
        by.team === own,
        aspect(i),
        alpha,
      );
      this.arena.aim(x, y, z, PORTRAIT);
      if (v.target) this.renderer.setCanvasTarget(v.target);
      v.pipe.insert();
    });
  }

  async grade(quality: Quality): Promise<void> {
    const turn = ++this.graded;
    const fresh = this.viewers.map((v) =>
      Object.assign(
        createPipeline(this.renderer, this.arena, v.follow.camera, quality, v.marks, v.insert),
        { scale: v.pipe.scale },
      ),
    );
    await prepare(this.arena.scene, fresh);
    if (turn !== this.graded) return fresh.forEach((p) => p.dispose());
    this.arena.shade(SHADOW[quality]);
    this.viewers.forEach((v, i) => {
      v.pipe.dispose();
      v.pipe = fresh[i]!;
      v.held = 0;
    });
  }

  project(i: number, x: number, y: number, z: number): { x: number; y: number; front: boolean } {
    const { into, onto } = this.viewers[i]!;
    this.p.set(x, y, z).applyMatrix4(into);
    const front = this.p.z < -0.5;
    this.p.applyMatrix4(onto);
    return { x: this.p.x, y: this.p.y, front };
  }

  dispose(): void {
    this.graded++;
    for (const v of this.viewers) v.pipe.dispose();
    this.staging.dispose();
    this.arena.dispose();
  }
}

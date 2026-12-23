import { CircleGeometry, type CanvasTarget, Mesh, MeshBasicNodeMaterial, Vector3, type WebGPURenderer } from "three/webgpu";
import { float, length, smoothstep, uniform, uv } from "three/tsl";
import { groundAt } from "../sim/stage.ts";
import { ST, type World, bySlot } from "../sim/state.ts";
import { Actor } from "./actor.ts";
import { type Arena, createArena } from "./arena.ts";
import { Follow } from "./camera.ts";
import { Effects } from "./effects.ts";
import { Helpers } from "./helpers.ts";
import { type Quality, type ViewPipeline, createPipeline } from "./pipeline.ts";
import { LOOKS, linear } from "./stagebuild.ts";
import { Staging } from "./staging.ts";

export interface Viewer {
  slot: number;
  target: CanvasTarget | null;
  follow: Follow;
  pipe: ViewPipeline;
  hurt: number;
}

const RIVAL: Record<string, { keep: number; wash: [number, number, number]; alt: [number, number, number] }> = {
  halyard: { keep: 1, wash: [1, 1, 1], alt: [0.085, 0.1, 0.12] },
  cutwater: { keep: 0, wash: [1.5, 1.62, 1.7], alt: [0.5, 0.2, 0.12] },
  bollard: { keep: 0, wash: [0.75, 0.2, 0.13], alt: [1.3, 1.2, 1] },
  kedge: { keep: 0, wash: [2.1, 1.7, 1.05], alt: [0.3, 0.12, 0.08] },
  fresnel: { keep: 0, wash: [2.6, 1.5, 1.1], alt: [0.12, 0.13, 0.15] },
  fid: { keep: 0, wash: [0.42, 0.36, 0.4], alt: [0.8, 0.5, 0.12] },
  sextant: { keep: 0, wash: [0.5, 0.8, 1.1], alt: [0.5, 0.42, 0.3] },
  harpoon: { keep: 0, wash: [0.7, 2.4, 2.2], alt: [0.6, 0.55, 0.45] },
  fender: { keep: 0, wash: [0.25, 0.7, 2.6], alt: [0.75, 0.7, 0.6] },
  foghorn: { keep: 0, wash: [0.75, 0.5, 0.45], alt: [0.7, 0.62, 0.45] },
  limpet: { keep: 0, wash: [1.5, 0.9, 1.7], alt: [0.2, 0.16, 0.2] },
  semaphore: { keep: 0, wash: [0.35, 0.75, 0.9], alt: [0.85, 0.75, 0.5] },
};

const SHADOW: Record<Quality, number> = { low: 2048, mid: 4096, high: 4096 };

const CLOSE = 130;

export interface Stagecraft {
  opening: "full" | "brief" | null;
  ends: boolean;
  fixed?: boolean;
}

export class BattleView {
  readonly arena: Arena;
  readonly staging: Staging;
  readonly actors: Actor[];
  readonly effects: Effects;
  readonly helpers: Helpers;
  readonly viewers: Viewer[];
  private p = new Vector3();
  private spots: { mesh: Mesh; k: { value: number } }[];

  constructor(readonly renderer: WebGPURenderer, readonly world: World, slots: { slot: number; target: CanvasTarget | null }[], quality: Quality, craft: Stagecraft = { opening: null, ends: false }) {
    this.arena = createArena(renderer, world.stage, SHADOW[quality]);
    this.staging = new Staging(this.arena, world, slots.map((s) => s.slot), craft);
    this.actors = world.fighters.map((f) => new Actor(f.slot, f));
    const mine = world.fighters.find((f) => f.slot === slots[0]?.slot)?.team ?? 0;
    const dress = (a: Actor, team: number): void => {
      const own = team === mine;
      a.rig.uniforms.side.value.set(own ? 0x8f8f80 : 0x7c2c42);
      if (!own) a.rig.uniforms.trace.value.set(0xc21f49);
      a.rig.uniforms.ink.value = own ? 0 : world.stage.id === "saltpan" ? 0.4 : 0.22;
    };
    this.helpers = new Helpers(this.arena.scene, world, dress);
    for (const a of this.actors) {
      this.arena.scene.add(a.rig.mesh);
      const own = world.fighters.find((f) => f.slot === a.slot)!.team === mine;
      dress(a, own ? mine : 1 - mine);
      const id = a.rig.model.id;
      if (!own && this.actors.some((q) => q.rig.model.id === id && world.fighters.find((f) => f.slot === q.slot)!.team === mine)) {
        const r = RIVAL[id]!;
        a.rig.uniforms.swap.value = 1;
        a.rig.uniforms.keep.value = r.keep;
        a.rig.uniforms.wash.value.set(...r.wash);
        a.rig.uniforms.alt.value.set(...r.alt);
      }
    }
    this.spots = this.actors.map(() => {
      const k = uniform(0.5);
      const m = new MeshBasicNodeMaterial({ color: 0x0b0708, transparent: true, depthWrite: false });
      m.opacityNode = smoothstep(1, 0.15, length(uv().sub(0.5).mul(2))).mul(k).mul(float(1));
      const mesh = new Mesh(new CircleGeometry(1, 40).rotateX(-Math.PI / 2), m);
      mesh.renderOrder = 1;
      this.arena.scene.add(mesh);
      return { mesh, k };
    });
    this.effects = new Effects(this.arena.scene, linear(LOOKS[world.stage.id]!.dust));
    this.viewers = slots.map(({ slot, target }) => {
      const follow = new Follow();
      return { slot, target, follow, pipe: createPipeline(renderer, this.arena.scene, follow.camera, quality), hurt: 0 };
    });
  }

  tick(): void {
    const { staging } = this;
    const w = staging.world;
    for (const f of w.fighters) {
      const a = this.actors.find((q) => q.slot === f.slot)!;
      a.motion.show = staging.show(f.slot);
      a.tick(w, f);
    }
    this.helpers.tick(w);
    if (staging.wipe) this.effects.clear();
    this.effects.tick(w, this.actors);
    for (const t of staging.thuds) this.effects.thud(t);
    const enters = staging.enters;
    this.viewers.forEach((v, i) => {
      const f = bySlot(w, v.slot)!;
      if (enters) v.follow.reset();
      const at = staging.focus(i);
      if (at) v.follow.rattle(this.effects.shakes, at, -9);
      else v.follow.tick(w.stage, f, bySlot(w, f.target), this.effects.shakes, staging.cue);
      for (const e of w.events) if (e.t === "hit" && e.a === v.slot) v.hurt = Math.min(1, v.hurt + 0.3 + e.v / 220);
      v.hurt *= 0.9;
    });
    if (enters) staging.settle();
  }

  frame(alpha: number, aspect: (i: number) => number, real = alpha): void {
    const { staging } = this;
    const w = staging.world;
    for (const a of this.actors) a.place(w, bySlot(w, a.slot)!, alpha);
    this.helpers.frame(w, alpha);
    this.actors.forEach((a, i) => {
      const f = bySlot(w, a.slot)!;
      const { mesh, k } = this.spots[i]!;
      const g = groundAt(w.stage, a.at.x, a.at.z, a.at.y + 2);
      const up = Math.max(0, a.at.y - g);
      mesh.visible = f.st !== ST.dead;
      mesh.position.set(a.at.x, g + 0.22, a.at.z);
      const e = 1.5;
      this.p.set(groundAt(w.stage, a.at.x - e, a.at.z, g + 2) - groundAt(w.stage, a.at.x + e, a.at.z, g + 2), e * 2, groundAt(w.stage, a.at.x, a.at.z - e, g + 2) - groundAt(w.stage, a.at.x, a.at.z + e, g + 2)).normalize();
      mesh.quaternion.setFromUnitVectors(mesh.up, this.p);
      mesh.scale.setScalar(5.6 + Math.min(5, up * 0.05));
      k.value = 0.62 * Math.max(0.35, 1 - up / 90);
    });
    this.viewers.forEach((v, i) => {
      const a = this.actors.find((q) => q.slot === v.slot)!;
      const take = staging.take(i, real, aspect(i));
      v.follow.frame(real, a.at, w.stage, aspect(i), take);
      if (i === 0) this.effects.frame(w, this.actors, alpha, v.follow.camera.position);
      else this.effects.eye(alpha, v.follow.camera.position);
      const staged = !!take || staging.holds;
      const mark = bySlot(w, bySlot(w, v.slot)!.target);
      const seen = mark && mark.st !== ST.dead ? this.actors.find((q) => q.slot === mark.slot)!.at : null;
      for (const q of this.actors) {
        const target = q.slot === mark?.slot;
        q.rig.edge.visible = target && !!seen && !staged;
        q.rig.ghost.visible = target && !!seen && !staged;
      }
      this.arena.focus(staged ? null : a.at);
      if (staged) this.arena.tighten(Math.round((take?.look ?? a.at).x), Math.round((take?.look ?? a.at).z), staging.wide ? 330 : CLOSE);
      else this.arena.loosen();
      this.arena.refreshShadow(i === 0 || staged);
      v.pipe.hurt.value = staged ? 0 : v.hurt;
      if (v.target) this.renderer.setCanvasTarget(v.target);
      v.pipe.render();
    });
  }

  grade(quality: Quality): void {
    this.arena.shade(SHADOW[quality]);
    for (const v of this.viewers) {
      v.pipe.dispose();
      v.pipe = createPipeline(this.renderer, this.arena.scene, v.follow.camera, quality);
    }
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
    this.staging.dispose();
    this.arena.dispose();
  }
}

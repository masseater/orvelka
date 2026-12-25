import { Vector3, type BufferAttribute, type PerspectiveCamera } from "three/webgpu";
import { BURST_TINT } from "#/effects/index.ts";
import { BURST, CUT, SIDE, SLANT } from "#/lettering/index.ts";
import { clamp } from "#/math.ts";
import { Motion, ease, type Actor, type MechRig } from "#/motion/index.ts";
import type { Insert } from "#/render/index.ts";
import { ST, bySlot, type Fighter, type SimEvent, type World } from "#/sim/index.ts";
import { SYSTEM, type Stage } from "#/tuning/index.ts";

export const STUDIO = 3;
const LOFT = 300;
const DECK = 60;
const TURN = 0.62;
const LENS = 24;
const TALL = 16;
const BROW = 1.6;

const out = (x: number): number => 1 - (1 - clamp(x, 0, 1)) ** 3;
const shut = (t: number): number => 1 - ease((t - CUT.shut) / (CUT.clear - CUT.shut));

const lofty = (stage: Stage): Stage => ({
  ...stage,
  solids: [{ t: "box", tag: "loft", x: 0, z: 0, hx: DECK, hz: DECK, yaw: 0, y0: 0, y1: LOFT }],
});

function eyeOf({ model }: MechRig): Vector3 {
  const far = model.levels.at(-1)!;
  const [at, bone, surf] = ["position", "skinIndex", "aSurf"].map(
    (n) => far.getAttribute(n) as BufferAttribute,
  ) as [BufferAttribute, BufferAttribute, BufferAttribute];
  const head = model.bones.findIndex((b) => b.name === "head");
  const sum = new Vector3();
  let n = 0;
  for (let i = 0; i < at.count; i++) {
    if (bone.getX(i) !== head || surf.getZ(i) <= 0) continue;
    sum.add(new Vector3().fromBufferAttribute(at, i));
    n++;
  }
  if (!n) return new Vector3(0, 0, 1);
  sum.divideScalar(n);
  const down = (name: string | null): Vector3 => {
    const b = model.bones.find((q) => q.name === name);
    return b ? down(b.parent).add(new Vector3(...b.at)) : new Vector3();
  };
  return sum.sub(down("head"));
}

class Studio {
  readonly actor: Actor;
  readonly yaw: number;
  private readonly motion: Motion;
  private readonly eye: Vector3;
  private readonly w: World;
  private readonly f: Fighter;
  readonly aim = new Vector3();

  constructor(actor: Actor, w: World, yaw: number) {
    this.actor = actor;
    this.yaw = yaw;
    this.motion = new Motion(actor.rig, actor.slot);
    this.eye = eyeOf(actor.rig);
    this.f = { ...bySlot(w, actor.slot)! };
    this.w = {
      ...w,
      stage: lofty(w.stage),
      events: [],
      shots: [],
      assists: [],
      fighters: [this.f],
    };
    this.start(w, this.f);
    for (let t = 1; t <= CUT.click + 10; t++) this.tick(t);
    this.pose(1);
    this.gaze(this.aim);
    this.aim.multiply(new Vector3(0.5, 1, 0.5)).y -= BROW;
  }

  start(w: World, f: Fighter): void {
    Object.assign(this.f, f, {
      x: 0,
      y: LOFT,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: this.yaw,
      target: -1,
      moveTarget: -1,
      grounded: 1,
      state: ST.ground,
      stateFrame: 0,
      stateLength: 0,
      action: null,
      meleeKey: "",
      hitstop: 0,
      fold: 0,
      grip: null,
      grippedBy: -1,
      burstLeft: 1,
    });
    this.w.frame = w.frame;
    this.motion.reset();
  }

  tick(t: number): void {
    const { motion, w, f } = this;
    motion.show = { name: "burst", t };
    f.stateFrame++;
    w.frame++;
    motion.tick(w, f);
  }

  pose(alpha: number): void {
    const { mesh, uniforms } = this.actor.rig;
    const b = this.motion.base(alpha);
    mesh.position.set(b.x, b.y, b.z);
    mesh.rotation.y = b.yaw;
    mesh.visible = true;
    this.motion.apply(alpha);
    uniforms.flash.value = 0;
    uniforms.burst.value = 1;
    uniforms.tint.value.setRGB(...BURST_TINT[this.f.burstType]!);
    mesh.freeze();
  }

  gaze(to: Vector3): Vector3 {
    return this.actor.rig.bones["head"]!.localToWorld(to.copy(this.eye));
  }
}

export interface Shown {
  t: number;
  slot: number;
  open: number;
}

export class Cutin {
  on = false;
  round = 0;
  now: Shown | null = null;
  private left = 0;
  private by = -1;
  private kept: SimEvent[] = [];
  private readonly studios: Studio[];
  private readonly v = new Vector3();

  constructor(actors: readonly Actor[], w: World, sun: readonly [number, number, number]) {
    this.studios = actors.map((a) => new Studio(a, w, Math.atan2(sun[0], sun[2])));
  }

  tick(w: World): boolean {
    const isTakenOver = this.left > 0 && w.halt > 0 && w.haltBy !== this.by;
    if (isTakenOver) this.kept = [];
    this.on = this.left > 0 && w.halt < this.left && !isTakenOver;
    this.left = w.halt;
    if (this.on) this.studio.tick(SYSTEM.ex.halt - w.halt);
    else if (w.halt > 0) this.begin(w);
    return this.on;
  }

  private begin(w: World): void {
    this.round++;
    this.by = w.haltBy;
    this.studio.start(w, bySlot(w, this.by)!);
    for (const {
      actor: { rig, slot },
    } of this.studios)
      for (const { layers } of [rig.mesh, rig.sight]) {
        if (slot === this.by) layers.enable(STUDIO);
        else layers.disable(STUDIO);
      }
  }

  told(w: World): World {
    const later = w.halt > 0 ? w.events.filter((e) => e.t === "burst") : [];
    if (!later.length && !this.kept.length) return w;
    const events = [...this.kept, ...w.events.filter((e) => !later.includes(e))];
    this.kept = later;
    return { ...w, events };
  }

  private get studio(): Studio {
    return this.studios.find((s) => s.actor.slot === this.by)!;
  }

  at(alpha: number): Shown | null {
    const t = SYSTEM.ex.halt - this.left + alpha - 1;
    return (this.now = this.on
      ? { t, slot: this.by, open: Math.min(out((t - CUT.open) / 5), shut(t)) }
      : null);
  }

  shoot(
    cam: PerspectiveCamera,
    cut: Insert,
    kind: number,
    own: boolean,
    aspect: number,
    alpha: number,
  ): Vector3 {
    const { studio, v } = this;
    const { t, open } = this.now!;
    const side = own ? 1 : -1;
    const click = t - CUT.click;
    studio.pose(alpha);
    const tall = TALL * (click < 0 ? 0.88 : 1.05 - 0.08 * out(click / 6) - 0.0012 * click);
    const far = tall / 2 / Math.tan((LENS * Math.PI) / 360);
    const from = studio.yaw - TURN * side;
    v.copy(studio.aim);
    cam.up.set(0, 1, 0);
    cam.position.set(v.x + Math.sin(from) * far, v.y - far * 0.1, v.z + Math.cos(from) * far);
    cam.lookAt(v);
    cam.fov = LENS;
    cam.aspect = aspect;
    cam.updateProjectionMatrix();
    const spot = -Math.min(0.36, aspect * 0.23);
    cam.projectionMatrix.elements[8] = (-2 * spot * side) / aspect;
    cam.projectionMatrix.elements[9] = -2 * (SLANT.lift + SLANT.tilt * spot);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld(true);
    studio.gaze(v).project(cam);
    cut.eye.value.set((v.x / 2) * aspect * side, v.y / 2);
    cut.dye(BURST[kind]!, SIDE[own ? 0 : 1]);
    const set = {
      side,
      kind,
      foe: own ? 0 : 1,
      time: t,
      spot,
      line: -aspect / 2 + aspect * ease(t / 3.4),
      open,
      mute: Math.min(clamp(t / 3, 0, 1), shut(t)),
      bare: ease((click - 0.4) / 1.2),
      leap: Math.min(ease((click + 1) / 2), 1 - ease((t - CUT.shut + 2) / 3)),
      grow: out(click / 9),
      flash: click < -1 ? 0 : 1 - ease((click - 0.4) / 1.6),
      glint: click < 0 ? ease((click + 3) / 3) : Math.max(0.12, 1 - click / 11),
    } as const;
    for (const k of Object.keys(set) as (keyof typeof set)[]) cut[k].value = set[k];
    return studio.aim;
  }
}

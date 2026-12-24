import { Quaternion, Vector3 } from "three/webgpu";
import { type SimEvent, type World, bySlot, heartOf } from "../sim/state.ts";
import type { Actor } from "./actor.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";

interface Clam {
  on: number;
  by: number;
  at: Vector3;
  q: Quaternion;
  age: number;
  left: number;
}

export type Prop = (name: string, team: number, at: Vector3, q: Quaternion, size: number) => void;

const CLAMPED = "limpet.rush";
const HOST = "chest";
const DEEP = 2.5;
const LOOSE = 12;
const UP = new Vector3(0, 1, 0);

export class Clams {
  private list: Clam[] = [];

  constructor(private readonly kit: Kit) {}

  clear(): void {
    this.list = [];
  }

  tick(w: World, actors: readonly Actor[]): void {
    for (const c of this.list) {
      c.age++;
      if (bySlot(w, c.by)?.mk !== "rush") c.left--;
    }
    this.list = this.list.filter((c) => c.left > 0);
    for (const e of w.events) if (e.t === "hit" && e.s === CLAMPED) this.struck(w, e, actors);
  }

  private struck(w: World, e: SimEvent, actors: readonly Actor[]): void {
    const [by, f, a] = [bySlot(w, e.b), bySlot(w, e.a), actors.find((o) => o.slot === e.a)];
    if (!by || !f || !a) return;
    a.place(w, f, 1);
    if (by.mPhase === 1 && by.mStage === 4) return this.burst(w, e.a, actors);
    const out = new Vector3(by.x - f.x, 0, by.z - f.z).normalize();
    const at = new Vector3(f.x, f.y + heartOf(f) + 0.9 * (this.list.length - 1.5), f.z).addScaledVector(out, DEEP);
    const bone = a.rig.bones[HOST]!;
    const turn = bone.getWorldQuaternion(new Quaternion()).invert();
    this.list.push({ on: e.a, by: e.b, at: bone.worldToLocal(at), q: turn.multiply(new Quaternion().setFromUnitVectors(UP, out)), age: 0, left: LOOSE });
  }

  private burst(w: World, on: number, actors: readonly Actor[]): void {
    const { kit } = this;
    const host = actors.find((o) => o.slot === on)!.rig.bones[HOST]!;
    const mine = this.list.filter((c) => c.on === on);
    this.list = this.list.filter((c) => c.on !== on);
    mine.forEach((c, i) => {
      kit.after(1 + i * 2, () => {
        const at = host.localToWorld(c.at.clone().multiplyScalar(1.7));
        kit.boom([at.x, at.y, at.z], 3.6, { stage: w.stage, force: 0.4, scar: false });
      });
    });
  }

  draw(w: World, actors: readonly Actor[], prop: Prop, fresh: boolean): void {
    for (const c of this.list) {
      const a = actors.find((o) => o.slot === c.on);
      const by = bySlot(w, c.by);
      if (!a || !by) continue;
      const bone = a.rig.bones[HOST]!;
      const at = bone.localToWorld(c.at.clone());
      prop("barnacle", by.team, at, bone.getWorldQuaternion(new Quaternion()).multiply(c.q), 1.15 * Math.min(1, 0.4 + c.age / 5) * (c.left / LOOSE));
      const urgent = by.mPhase === 1 && by.mStage === 4;
      if (fresh && c.age % (urgent ? 5 : 11) < 2) this.kit.glows.add(GLOW.orb, { at: [at.x, at.y, at.z], size: urgent ? 3 : 2, color: this.kit.sides.tone(by.team, 4, 0.4), life: 2, front: 2 });
    }
  }
}

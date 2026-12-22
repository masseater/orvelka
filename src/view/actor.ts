import { Vector3 } from "three/webgpu";
import { mechOf } from "../mech/index.ts";
import { ST, type Fighter, type World, spec } from "../sim/state.ts";
import { Motion } from "./motion.ts";
import { ACTS, ARCS, type Arc, MOVES } from "./pose.ts";
import { type MechRig, createRig } from "./rig.ts";

const wrap = (a: number): number => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

export interface BladeRow {
  a: [number, number, number];
  b: [number, number, number];
  age: number;
}

export class Actor {
  readonly rig: MechRig;
  readonly motion: Motion;
  readonly from = new Vector3();
  readonly to = new Vector3();
  readonly at = new Vector3();
  yawFrom = 0;
  yawTo = 0;
  yaw = 0;
  flash = 0;
  blade: BladeRow[] = [];
  private v = new Vector3();
  private jolt = new Vector3();

  constructor(readonly slot: number, f: Fighter) {
    this.rig = createRig(mechOf(spec(f).id));
    this.motion = new Motion(this.rig, slot);
    this.snap(f);
  }

  snap(f: Fighter): void {
    this.from.set(f.x, f.y, f.z);
    this.to.copy(this.from);
    this.yawFrom = f.yaw;
    this.yawTo = f.yaw;
  }

  hit(x: number, z: number, k: number): void {
    this.jolt.set(x, 0, z).multiplyScalar(k);
    this.flash = 1;
  }

  tick(w: World, f: Fighter): void {
    this.from.copy(this.to);
    this.yawFrom = this.yawTo;
    this.to.set(f.x, f.y, f.z);
    if (this.from.distanceTo(this.to) > 30) this.from.copy(this.to);
    this.yawTo = this.yawFrom + wrap(f.yaw - this.yawFrom);
    this.motion.tick(w, f);
    this.jolt.multiplyScalar(-0.62);
    this.flash *= f.stop > 0 ? 0.55 : 0.4;
    const u = this.rig.uniforms;
    u.damage.value += ((1 - f.hp / f.hpMax) * 0.9 - u.damage.value) * 0.08;
    u.burst.value += ((f.burstLeft > 0 ? 1 : 0) - u.burst.value) * 0.14;
    if (f.stop <= 0) for (const r of this.blade) r.age++;
    this.blade = this.blade.filter((r) => r.age < 10);
    if (this.striking(f)) {
      const arc = this.arc(f);
      if (arc) this.sweep(...arc);
      else for (const a of [0.5, 1]) {
        this.place(w, f, a);
        const m = this.rig.model.muzzles;
        const tip = m["blade"] ? this.point("blade", this.rig.model.id === "halyard" ? [0, 0, 11] : [0, 0, 0]) : this.point(this.limb(f), [0, 0, 0.6]);
        const root = m["bladeRoot"] ? this.point("bladeRoot") : m["blade"] ? this.point("blade", [0, 0, 1.6]) : this.point(this.limb(f), [0, 0, -1.4]);
        this.blade.push({ a: [root.x, root.y, root.z], b: [tip.x, tip.y, tip.z], age: a === 1 ? 0 : 0.5 });
      }
    }
  }

  private arc(f: Fighter): [Arc, number, number] | null {
    const id = this.rig.model.id;
    if (id !== "halyard" && id !== "cutwater") return null;
    if (f.mk) {
      const list = MOVES[`${id}.${f.mk}`]!;
      const s = spec(f).melee[f.mk].stages[f.mStage]!;
      const arc = ARCS[list[Math.min(f.mStage, list.length - 1)]!];
      const span = s.active + 5;
      return arc ? [arc, (f.af - 1 - s.start + 3) / span, (f.af - s.start + 3) / span] : null;
    }
    const a = f.act;
    if (!a) return null;
    if (a.id === "cutwater.super" && f.af < a.start + 60) {
      const n = Math.floor((f.af - a.start) / 5);
      const q = (f.af - a.start) - n * 5;
      return [ARCS[n % 2 ? "slashLR" : "slashRL"]!, q / 5, (q + 1) / 5];
    }
    const at = a.id === "cutwater.super" ? a.start + 74 : a.start;
    const arc = ARCS[ACTS[a.id]?.swing ?? ""];
    return arc ? [arc, (f.af - at + 3) / 12, (f.af - at + 4) / 12] : null;
  }

  private sweep(arc: Arc, t0: number, t1: number): void {
    if (t1 <= 0 || t0 >= 1) return;
    const big = this.rig.model.id === "cutwater";
    const outer = big ? 14.5 : 12.5;
    const inner = big ? 7 : 5.4;
    const ease = (t: number): number => {
      const u = Math.min(1, Math.max(0, t));
      return u * u * (3 - 2 * u);
    };
    const steps = 6;
    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      const g = arc.from + (arc.to - arc.from) * ease(t0 + (t1 - t0) * k);
      this.at.lerpVectors(this.from, this.to, k);
      const s = Math.sin(this.yawTo);
      const c = Math.cos(this.yawTo);
      const row = (r: number): [number, number, number] => {
        const fwd = Math.cos(g) * r + 1.5;
        const side = Math.sin(g) * r;
        const lx = side * Math.cos(arc.tilt);
        const ly = -side * Math.sin(arc.tilt);
        return [this.at.x + s * fwd + c * lx, this.at.y + 9.5 + ly, this.at.z + c * fwd - s * lx];
      };
      this.blade.push({ a: row(inner), b: row(outer), age: 1 - k });
    }
  }

  private limb(f: Fighter): string {
    const kick = this.rig.model.id === "kedge" && ((f.mk === "n" && f.mStage === 1) || f.mk === "b" || f.mk === "d");
    const stomp = this.rig.model.id === "bollard" && f.mk === "b";
    return kick || stomp ? "@toeR" : this.rig.model.id === "bollard" && f.mk === "n" && f.mStage === 1 ? "@wristL" : "@wristR";
  }

  private striking(f: Fighter): boolean {
    if (f.st !== ST.act || f.stop > 0) return false;
    if (f.mk && f.mPhase === 1) {
      const s = spec(f).melee[f.mk].stages[f.mStage]!;
      return f.af >= s.start - 3 && f.af <= s.start + s.active + 4;
    }
    const a = f.act;
    if (!a || a.weapon !== "melee") return false;
    return f.af >= a.start - 4 && f.af <= a.start + (a.id.endsWith("super") ? 64 : 9);
  }

  place(w: World, f: Fighter, alpha: number): void {
    this.at.lerpVectors(this.from, this.to, alpha);
    this.yaw = this.yawFrom + (this.yawTo - this.yawFrom) * alpha;
    const m = this.rig.mesh;
    m.position.copy(this.at).add(this.jolt);
    if (f.stop > 0 && f.st !== ST.act) m.position.x += Math.sin(f.stop * 9) * 0.35;
    m.rotation.y = this.yaw;
    m.visible = f.st !== ST.dead;
    this.motion.apply(alpha, f, w);
    this.rig.uniforms.flash.value = this.flash;
    m.updateMatrixWorld(true);
  }

  point(name: string, off: [number, number, number] = [0, 0, 0]): Vector3 {
    if (name[0] === "@") return this.rig.bones[name.slice(1)]!.localToWorld(this.v.set(...off)).clone();
    const m = this.rig.model.muzzles[name]!;
    return this.rig.bones[m.bone]!.localToWorld(this.v.set(m.at[0] + off[0], m.at[1] + off[1], m.at[2] + off[2])).clone();
  }
}

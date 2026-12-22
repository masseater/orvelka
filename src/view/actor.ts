import { Vector3 } from "three/webgpu";
import { mechOf } from "../mech/index.ts";
import { ST, type Fighter, type World, spec } from "../sim/state.ts";
import { Motion } from "./motion.ts";
import { ACTS, MOVES } from "./pose.ts";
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

  hit(x: number, z: number, k: number, at: readonly [number, number, number]): void {
    this.rig.uniforms.wound.value.set(...at);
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
    this.flash *= 0.3;
    const u = this.rig.uniforms;
    u.damage.value += ((1 - f.hp / f.hpMax) * 0.9 - u.damage.value) * 0.08;
    u.burst.value += ((f.burstLeft > 0 ? 1 : 0) - u.burst.value) * 0.14;
    if (f.stop <= 0) for (const r of this.blade) r.age++;
    this.blade = this.blade.filter((r) => r.age < 7);
    if (this.striking(f)) {
      for (let i = 1; i <= 6; i++) {
        const k = i / 6;
        this.place(w, f, k);
        const m = this.rig.model.muzzles;
        const halyard = this.rig.model.id === "halyard";
        const armed = m["blade"] && this.motion.cur.blade > 0.5;
        const tip = armed ? this.point("blade", halyard ? [0, 0, 11] : [0, 0, 0]) : this.point(this.limb(f), [0, 0, 0.6]);
        const root = armed && m["bladeRoot"] ? this.point("bladeRoot", [0, 0, 4]) : armed ? this.point("blade", [0, 0, 4.4]) : this.point(this.limb(f), [0, 0, -1.4]);
        this.blade.push({ a: [root.x, root.y, root.z], b: [tip.x, tip.y, tip.z], age: 1 - k });
      }
    }
  }

  private limb(f: Fighter): string {
    const list = MOVES[`${this.rig.model.id}.${f.mk}`];
    const name = f.mk && list ? list[Math.min(f.mStage, list.length - 1)]! : (f.act && ACTS[f.act.id]?.swing) || "punch";
    return name === "kick" || name === "stomp" ? "@toeR" : name === "hook" ? "@wristL" : name === "butt" ? "@head" : "@wristR";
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

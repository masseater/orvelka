import { Vector3 } from "three/webgpu";
import { mechOf } from "../mech/index.ts";
import { ST, type Fighter, type World, spec } from "../sim/state.ts";
import { Motion } from "./motion.ts";
import { type MechRig, createRig } from "./rig.ts";
import type { Tool } from "./strike.ts";
import { Wreck } from "./wreck.ts";

export interface BladeRow {
  a: [number, number, number];
  b: [number, number, number];
  age: number;
}

const LIMB: Record<Exclude<Tool, "blade" | "pole">, string> = { fistR: "@wristR", fistL: "@wristL", legR: "@toeR", legL: "@toeL", head: "@head", body: "@elbowL" };
const ROWS = 6;

export class Actor {
  readonly rig: MechRig;
  readonly motion: Motion;
  readonly wreck: Wreck;
  readonly from = new Vector3();
  readonly to = new Vector3();
  readonly at = new Vector3();
  yaw = 0;
  flash = 0;
  blade: BladeRow[] = [];
  private v = new Vector3();
  private jolt = new Vector3();

  constructor(readonly slot: number, f: Fighter) {
    this.rig = createRig(mechOf(spec(f).id));
    this.motion = new Motion(this.rig, slot);
    this.wreck = new Wreck(this.rig);
    this.snap(f);
  }

  snap(f: Fighter): void {
    this.from.set(f.x, f.y, f.z);
    this.to.copy(this.from);
    this.yaw = f.yaw;
    this.motion.reset();
    this.wreck.clear();
  }

  perish(w: World, f: Fighter, seed: number): void {
    this.place(w, f, 1);
    this.blade = [];
    this.flash = 0;
    this.wreck.start(this.v.subVectors(this.to, this.from), seed);
  }

  hit(x: number, z: number, k: number, at: readonly [number, number, number]): void {
    this.rig.uniforms.wound.value.set(...at);
    this.jolt.set(x, 0, z).multiplyScalar(k);
    this.flash = 1;
  }

  tick(w: World, f: Fighter): void {
    if (f.st === ST.dead) {
      if (this.wreck.on) this.wreck.tick(w.stage);
      return;
    }
    if (this.wreck.on) this.wreck.clear();
    this.motion.tick(w, f);
    const { was, now } = this.motion;
    this.from.set(was.x, was.y, was.z);
    this.to.set(now.x, now.y, now.z);
    this.jolt.multiplyScalar(-0.62);
    this.flash *= 0.3;
    const u = this.rig.uniforms;
    u.damage.value += ((1 - f.hp / f.hpMax) * 0.9 - u.damage.value) * 0.08;
    u.burst.value += ((f.burstLeft > 0 ? 1 : 0) - u.burst.value) * 0.14;
    if (f.stop <= 0) for (const r of this.blade) r.age++;
    this.blade = this.blade.filter((r) => r.age < 7);
    const tool = this.motion.deed?.trail;
    if (!tool || f.stop > 0 || f.st !== ST.act) return;
    for (let i = 1; i <= ROWS; i++) {
      const k = i / ROWS;
      this.place(w, f, k);
      const [root, tip] = this.edge(tool);
      this.blade.push({ a: [root.x, root.y, root.z], b: [tip.x, tip.y, tip.z], age: 1 - k });
    }
  }

  private edge(tool: Tool): [Vector3, Vector3] {
    const m = this.rig.model.muzzles;
    if (tool === "pole" && m["gunL"]) return [this.point("gunL", [0, 0, -5]), this.point("gunL")];
    if (tool === "blade" && m["blade"]) {
      const long = this.rig.model.id === "halyard" ? 11 : 0;
      return [m["bladeRoot"] ? this.point("bladeRoot", [0, 0, 4]) : this.point("blade", [0, 0, 4.4]), this.point("blade", [0, 0, long])];
    }
    const limb = LIMB[tool as keyof typeof LIMB] ?? "@wristR";
    return [this.point(limb, [0, 0, -1.4]), this.point(limb, [0, 0, 0.6])];
  }

  place(_w: World, f: Fighter, alpha: number): void {
    if (this.wreck.on) {
      this.wreck.place(alpha);
      this.rig.uniforms.damage.value = 1;
      this.rig.uniforms.flash.value = 0;
      this.rig.mesh.updateMatrixWorld(true);
      return;
    }
    const b = this.motion.base(alpha);
    this.at.set(b.x, b.y, b.z);
    this.yaw = b.yaw;
    const m = this.rig.mesh;
    m.position.copy(this.at).add(this.jolt);
    if (f.stop > 0 && f.st !== ST.act) m.position.x += Math.sin(f.stop * 9) * 0.35;
    m.rotation.y = this.yaw;
    m.visible = f.st !== ST.dead;
    this.motion.apply(alpha);
    this.rig.uniforms.flash.value = this.flash;
    m.updateMatrixWorld(true);
  }

  point(name: string, off: [number, number, number] = [0, 0, 0]): Vector3 {
    if (name[0] === "@") return this.rig.bones[name.slice(1)]!.localToWorld(this.v.set(...off)).clone();
    const m = this.rig.model.muzzles[name]!;
    return this.rig.bones[m.bone]!.localToWorld(this.v.set(m.at[0] + off[0], m.at[1] + off[1], m.at[2] + off[2])).clone();
  }
}

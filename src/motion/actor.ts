import { Vector3 } from "three/webgpu";
import { mechOf } from "#/mech/index.ts";
import { ST, spec, type Fighter, type World } from "#/sim/index.ts";
import { auraOf, burning } from "./aura.ts";
import type { Barrel, Tool } from "./melee-kit.ts";
import { Motion } from "./motion.ts";
import { createRig, type MechRig } from "./rig.ts";
import { Wreck } from "./wreck.ts";

export interface BladeRow {
  a: [number, number, number];
  b: [number, number, number];
  age: number;
  life: number;
  girth: number;
  stroke: number;
}

const LIMB: Record<Exclude<Tool, Barrel | "blade" | "pole" | "barL" | "barR">, string> = {
  fistR: "@wristR",
  fistL: "@wristL",
  legR: "@toeR",
  legL: "@toeL",
  head: "@head",
  body: "@elbowL",
};
const GIRTH: Record<keyof typeof LIMB, number> = {
  fistR: 1.7,
  fistL: 1.7,
  legR: 2,
  legL: 2,
  head: 2.4,
  body: 3,
};
const ROWS = 6;
const GLEAM = 9;
const KINK = 1.3;
const BEAM = 11;
const SHUDDER = { least: 0.25, gain: 0.06, most: 1.1, striker: -0.25, along: 0.35, lift: 0.6 };
const HILT: Partial<Record<string, number>> = { harpoon: -2.6 };

export class Actor {
  readonly slot: number;
  readonly rig: MechRig;
  readonly motion: Motion;
  readonly wreck: Wreck;
  readonly from = new Vector3();
  readonly to = new Vector3();
  readonly at = new Vector3();
  yaw = 0;
  flash = 0;
  blade: BladeRow[] = [];
  pair: BladeRow[] = [];
  private stroke = "";
  private strokes = 0;
  private readonly way = new Vector3();
  private v = new Vector3();
  private jolt = new Vector3();
  private readonly blow = new Vector3(0, 0, 1);
  private readonly shudder = new Vector3();
  private stop = 0;
  private left = 0;

  constructor(slot: number, f: Fighter, rig: MechRig = createRig(mechOf(spec(f).id))) {
    this.slot = slot;
    this.rig = rig;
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
    this.pair = [];
    this.flash = 0;
    this.wreck.start(this.v.subVectors(this.to, this.from), seed);
  }

  hit(x: number, z: number, k: number, at: readonly [number, number, number]): void {
    this.rig.uniforms.wound.value.set(...at);
    this.jolt.set(x, 0, z).multiplyScalar(k);
    this.blow.set(x, 0, z);
    this.flash = 1;
  }

  private quiver(f: Fighter): void {
    const left = f.hitstop;
    if (left > this.left) this.stop = left;
    this.left = left;
    if (!left) return void this.shudder.set(0, 0, 0);
    const { least, gain, most, striker, along, lift } = SHUDDER;
    const flip = left & 2 ? 1 : -1;
    const k =
      Math.min(most, least + gain * this.stop) *
      (left / this.stop) *
      flip *
      (f.state === ST.act ? striker : 1);
    const { x, z } = this.blow;
    this.shudder
      .set(z + x * along, f.grounded ? 0 : lift * (left & 1 ? 1 : -1), -x + z * along)
      .multiplyScalar(k);
  }

  tick(w: World, f: Fighter, other?: (slot: number) => Motion | undefined): void {
    if (f.state === ST.dead) {
      if (this.wreck.on) this.wreck.tick(w.stage);
      return;
    }
    if (this.wreck.on) this.wreck.clear();
    this.motion.tick(w, f, other);
    const { was, now } = this.motion;
    this.from.set(was.x, was.y, was.z);
    this.to.set(now.x, now.y, now.z);
    this.jolt.multiplyScalar(-0.62);
    this.quiver(f);
    this.flash *= 0.3;
    const u = this.rig.uniforms;
    u.damage.value +=
      (Math.min(1, (1 - f.hp / f.hpMax) * 0.9 + 0.7 * burning(f)) - u.damage.value) * 0.08;
    const aura = auraOf(f);
    if (aura) u.tint.value.setRGB(...aura.tone);
    u.burst.value += ((aura?.k ?? 0) - u.burst.value) * (f.state === ST.stun ? 0.5 : 0.14);
    if (f.hitstop <= 0) for (const r of [...this.blade, ...this.pair]) r.age++;
    this.blade = this.blade.filter((r) => r.age < r.life);
    this.pair = this.pair.filter((r) => r.age < r.life);
    const tool = this.motion.deed?.trail;
    const stroke = tool && f.state === ST.act ? `${f.meleeKey}${f.meleeStage}${tool}` : "";
    if (stroke !== this.stroke) this.strokes++;
    this.stroke = stroke;
    if (!tool || f.state !== ST.act) return;
    const rows = f.hitstop > 0 ? 1 : ROWS;
    if (rows > 1 && this.kinked(w, f, tool)) this.strokes++;
    const also = this.motion.deed?.pair;
    for (let i = 1; i <= rows; i++) {
      const k = i / rows;
      this.place(w, f, k);
      this.blade.push(this.row(tool, 1 - k));
      if (also) this.pair.push(this.row(also, 1 - k));
    }
  }

  private kinked(w: World, f: Fighter, tool: Tool): boolean {
    this.place(w, f, 0);
    const from = this.edge(tool)[1];
    this.place(w, f, 1);
    const way = this.edge(tool)[1].sub(from);
    const bent = way.lengthSq() > 1 && this.way.lengthSq() > 1 && way.angleTo(this.way) > KINK;
    this.way.copy(way);
    return bent;
  }

  private row(tool: Tool, age: number): BladeRow {
    const [a, b, girth = 0] = this.edge(tool);
    return {
      a: [a.x, a.y, a.z],
      b: [b.x, b.y, b.z],
      age,
      life: this.motion.deed?.wake ?? GLEAM,
      girth,
      stroke: this.strokes,
    };
  }

  touch(p: readonly [number, number, number]): [number, number, number] | null {
    const row = this.blade.at(-1);
    if (!row || row.age > 1) return null;
    const { a, b } = row;
    const way = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const long = way[0] ** 2 + way[1] ** 2 + way[2] ** 2 || 1;
    const k = Math.min(
      0.92,
      Math.max(
        0.3,
        ((p[0] - a[0]) * way[0] + (p[1] - a[1]) * way[1] + (p[2] - a[2]) * way[2]) / long,
      ),
    );
    const at = [a[0] + way[0] * k, a[1] + way[1] * k, a[2] + way[2] * k] as [
      number,
      number,
      number,
    ];
    const far = Math.hypot(at[0] - p[0], at[1] - p[1], at[2] - p[2]);
    const pull = Math.max(0.15, 1 - 4 / Math.max(4, far));
    return [
      at[0] + (p[0] - at[0]) * pull,
      at[1] + (p[1] - at[1]) * pull,
      at[2] + (p[2] - at[2]) * pull,
    ];
  }

  private edge(tool: Tool): [root: Vector3, tip: Vector3, girth?: number] {
    const m = this.rig.model.muzzles;
    if (tool === "pole" && m["gunL"]) return [this.point("gunL", [0, 0, -5]), this.point("gunL")];
    if (tool === "blade" && m["blade"]) {
      const { id } = this.rig.model;
      if (id === "halyard")
        return [this.point("blade", [0, 0, 4.4]), this.point("blade", [0, 0, BEAM])];
      return [
        m["bladeRoot"]
          ? this.point("bladeRoot", [0, 0, HILT[id] ?? 4])
          : this.point("blade", [0, 0, -5]),
        this.point("blade"),
      ];
    }
    if (tool === "cannonL" || tool === "cannonR")
      return [this.point(tool, [0, 0, -4.6]), this.point(tool)];
    const rim =
      tool === "fistR" || tool === "fistL"
        ? this.motion.grown?.edge(tool === "fistR" ? "R" : "L")
        : tool === "barL" || tool === "barR"
          ? this.motion.winch?.edge(tool === "barL" ? "barFL" : "barBR")
          : null;
    if (rim) return [this.point(rim.bone, rim.root), this.point(rim.bone, rim.tip)];
    const limb = (tool in LIMB ? tool : "fistR") as keyof typeof LIMB;
    return [this.point(LIMB[limb], [0, 0, -1.4]), this.point(LIMB[limb], [0, 0, 0.6]), GIRTH[limb]];
  }

  place(_w: World, f: Fighter, alpha: number): void {
    if (this.wreck.on) {
      this.wreck.place(alpha);
      this.rig.uniforms.damage.value = 1;
      this.rig.uniforms.flash.value = 0;
      this.rig.mesh.freeze();
      return;
    }
    const b = this.motion.base(alpha);
    this.at.set(b.x, b.y, b.z);
    this.yaw = b.yaw;
    const m = this.rig.mesh;
    m.position.copy(this.at).add(this.jolt).add(this.shudder);
    m.rotation.y = this.yaw;
    m.visible = f.state !== ST.dead;
    this.motion.apply(alpha);
    this.rig.uniforms.flash.value = this.flash;
    m.freeze();
  }

  point(name: string, off: [number, number, number] = [0, 0, 0]): Vector3 {
    if (name[0] === "@")
      return this.rig.bones[name.slice(1)]!.localToWorld(this.v.set(...off)).clone();
    const m = this.rig.model.muzzles[name]!;
    return this.rig.bones[m.bone]!.localToWorld(
      this.v.set(m.at[0] + off[0], m.at[1] + off[1], m.at[2] + off[2]),
    ).clone();
  }
}

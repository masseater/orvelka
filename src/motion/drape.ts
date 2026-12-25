import { Quaternion, Vector3, type Bone } from "three/webgpu";
import type { MechModel } from "#/mech/index.ts";

const UP = new Vector3(0, 1, 0);
const AIR = 0.12;
const BIAS = 0.5;
const PUSH = 0.6;
const EASE = 0.22;
const NONE = new Quaternion();
const VIEWS = 48;

const FLAPS: readonly (readonly [name: string, limit: number, carry?: readonly string[]])[] = [
  ["skirtB", 1.1],
  ["rack", 0.7],
  ["keel", 0.7],
  ["floatL", 1.7],
  ["floatR", 1.7],
  ["tailL", 1.6, ["screwL"]],
  ["tailR", 1.6, ["screwR"]],
  ["boomL", 1.5],
  ["boomR", 1.5],
  ["sailL", 1.4, ["motorL", "jibL"]],
  ["sailR", 1.4, ["motorR", "jibR"]],
  ["motorL", 1.2],
  ["motorR", 1.2],
  ["tailA", 1.6],
  ["tailB", 1.6],
  ["tailC", 1.6],
  ["hoistA", 2.2],
  ["hoistB", 2.2],
  ["hoistC", 2.2],
  ["crestA", 0.6],
  ["crestB", 0.6],
  ["crestC", 0.6],
  ["crestD", 0.6],
  ["bugle", 1.0],
  ["piper", 0.65],
  ["scuteAL", 1.4],
  ["scuteAR", 1.4],
  ["scuteBL", 1.4],
  ["scuteBR", 1.4],
  ["scuteCL", 1.2],
  ["scuteCR", 1.2],
];

interface Cloth {
  bone: Bone;
  husk: Vector3[];
}
interface Flap extends Cloth {
  limit: number;
  carry: Cloth[];
  turn: Quaternion;
  shown: Quaternion;
}

export function huskOf(model: MechModel, name: string): Vector3[] {
  const at = new Vector3();
  for (
    let q = model.bones.find((b) => b.name === name);
    q;
    q = model.bones.find((n) => n.name === q!.parent)
  )
    at.add(new Vector3(...q.at));
  const pos = model.solid.getAttribute("position");
  const ways = Array.from({ length: VIEWS }, (_, i) => {
    const y = 1 - (2 * i + 1) / VIEWS;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  });
  const best = ways.map(() => ({ d: -Infinity, k: -1 }));
  const v = new Vector3();
  for (const p of model.parts)
    if (p.bone === name)
      for (let k = p.from; k < p.to; k++) {
        v.fromBufferAttribute(pos as never, k);
        ways.forEach((w, i) => {
          const d = v.dot(w);
          if (d > best[i]!.d) best[i] = { d, k };
        });
      }
  return [...new Set(best.map((b) => b.k))]
    .filter((k) => k >= 0)
    .map((k) => new Vector3().fromBufferAttribute(pos as never, k).sub(at));
}

export class Drape {
  private readonly flaps: Flap[] = [];
  private readonly at = new Vector3();
  private readonly low = new Vector3();
  private readonly pivot = new Vector3();
  private readonly axis = new Vector3();
  private readonly q = new Quaternion();
  private readonly world = new Quaternion();
  private readonly rest = new Quaternion();

  constructor(model: MechModel, bones: Record<string, Bone>) {
    const cloth = (name: string): Cloth[] =>
      (bones[name] ? [{ bone: bones[name], husk: huskOf(model, name) }] : []).filter(
        (c) => c.husk.length,
      );
    for (const [name, limit, carry = []] of FLAPS)
      for (const own of cloth(name))
        this.flaps.push({
          ...own,
          limit,
          carry: carry.flatMap(cloth),
          turn: new Quaternion(),
          shown: new Quaternion(),
        });
  }

  private lowest(x: Cloth, deep: number, floor: number): number {
    if (x.bone.getWorldScale(this.at).x < 0.5) return deep;
    for (const p of x.husk) {
      const d = floor + AIR - this.at.copy(p).applyMatrix4(x.bone.matrixWorld).y;
      if (d <= deep) continue;
      deep = d;
      this.low.copy(this.at);
    }
    return deep;
  }

  private push(x: Flap, floor: number, along: Vector3): void {
    let spent = 0;
    for (let n = 0; n < 4 && spent < x.limit; n++) {
      let deep = this.lowest(x, 0.02, floor);
      for (const c of x.carry) deep = this.lowest(c, deep, floor);
      if (deep <= 0.02) return;
      this.pivot.setFromMatrixPosition(x.bone.matrixWorld);
      const arm = this.low.sub(this.pivot);
      const long = arm.length();
      if (long < 0.4) return;
      const from = Math.asin(Math.max(-1, Math.min(1, arm.y / long)));
      const to = Math.asin(Math.max(-1, Math.min(1, (arm.y + deep) / long)));
      const step = Math.min(to - from, x.limit - spent);
      if (step < 0.002) return;
      const flat = Math.hypot(arm.x, arm.z);
      if (flat < BIAS) arm.addScaledVector(along, BIAS - flat);
      this.axis.crossVectors(arm, UP).normalize();
      this.q.setFromAxisAngle(this.axis, step);
      x.bone.parent!.getWorldQuaternion(this.world);
      const local = this.q.multiply(this.world).premultiply(this.world.invert());
      x.turn.premultiply(local);
      x.bone.quaternion.premultiply(local);
      x.bone.updateMatrixWorld(true);
      spent += step;
    }
  }

  lay(floor: number, along: Vector3, lying: boolean): void {
    for (const x of this.flaps) {
      if (!lying && x.shown.angleTo(NONE) < 0.004) {
        x.shown.identity();
        continue;
      }
      this.rest.copy(x.bone.quaternion);
      x.turn.identity();
      if (lying) this.push(x, floor, along);
      x.shown.slerp(x.turn, x.turn.angleTo(NONE) > x.shown.angleTo(NONE) ? PUSH : EASE);
      x.bone.quaternion.copy(this.rest).premultiply(x.shown);
      x.bone.updateMatrixWorld(true);
    }
  }
}

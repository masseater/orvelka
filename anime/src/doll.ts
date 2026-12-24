import * as THREE from "three";

export type V3 = [number, number, number];
const D = Math.PI / 180;

export interface Reach {
  at?: V3;
  hint?: V3;
  turn?: V3;
  palm?: V3;
  face?: V3;
  toward?: V3;
  on?: string;
  a?: V3;
  b?: V3;
}
export interface Step {
  at?: V3;
  yaw?: number;
  pitch?: number;
  hint?: V3;
}
export interface DollPose {
  at?: V3;
  yaw?: number;
  lean?: V3;
  size?: number;
  hips?: V3;
  hipsTurn?: V3;
  spine?: V3;
  chest?: V3;
  neck?: V3;
  head?: V3;
  handL?: Reach;
  handR?: Reach;
  footL?: Step;
  footR?: Step;
  extra?: Record<string, V3>;
}

const frame = (dir: THREE.Vector3, hint: THREE.Vector3): THREE.Quaternion => {
  const y = dir.clone().normalize().negate();
  const x = new THREE.Vector3().crossVectors(y, hint);
  if (x.lengthSq() < 1e-8) x.crossVectors(y, new THREE.Vector3(1, 0, 0.01));
  x.normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
};

const basis = (f: THREE.Vector3, p: THREE.Vector3): THREE.Matrix4 => new THREE.Matrix4().makeBasis(f, p, new THREE.Vector3().crossVectors(f, p));
export function grasp(side: number, touch: THREE.Vector3, face: THREE.Vector3, fingers: THREE.Vector3): { wrist: THREE.Vector3; turn: THREE.Quaternion } {
  const f = fingers.clone().normalize(), p = face.clone().addScaledVector(f, -face.dot(f)).normalize();
  const rest = basis(new THREE.Vector3(side * 0.24, -0.97, 0).normalize(), new THREE.Vector3(side * -0.97, -0.24, 0).normalize()).transpose();
  const turn = new THREE.Quaternion().setFromRotationMatrix(basis(f, p).multiply(rest));
  return { turn, wrist: touch.clone().addScaledVector(p, -0.021).sub(new THREE.Vector3(side * 0.035, -0.058, 0.008).applyQuaternion(turn)) };
}

export class Doll {
  readonly root = new THREE.Group();
  readonly bones: Record<string, THREE.Bone> = {};
  readonly rest: Record<string, THREE.Vector3> = {};
  readonly spot0: Record<string, THREE.Vector3> = {};
  readonly parent: Record<string, string | null> = {};
  readonly skeleton: THREE.Skeleton;
  readonly names: string[];
  private readonly holder = new THREE.Group();

  constructor(spec: [string, string | null, V3][]) {
    this.names = spec.map((s) => s[0]);
    const list = spec.map(([name, parent, at]) => {
      const b = new THREE.Bone();
      b.name = name;
      this.spot0[name] = new THREE.Vector3(...at);
      this.parent[name] = parent;
      const p = parent ? this.spot0[parent]! : new THREE.Vector3();
      b.position.copy(this.spot0[name]!).sub(p);
      this.rest[name] = b.position.clone();
      this.bones[name] = b;
      return b;
    });
    spec.forEach(([, parent], i) => {
      if (parent) this.bones[parent]!.add(list[i]!);
      else this.holder.add(list[i]!);
    });
    this.root.add(this.holder);
    this.holder.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(list);
  }

  private lifted(lift: number): THREE.Skeleton {
    return new THREE.Skeleton(this.skeleton.bones, this.names.map((n) => {
      const home = new THREE.Matrix4().makeTranslation(this.spot0[n]!), s = /^(?:arm|fore|hand)([LR])$/.exec(n)?.[1];
      if (!s) return home.invert();
      const j = this.spot0[`arm${s}`]!;
      return new THREE.Matrix4().makeTranslation(j).multiply(new THREE.Matrix4().makeRotationZ(s === "L" ? lift : -lift)).multiply(new THREE.Matrix4().makeTranslation(j.clone().negate())).multiply(home).invert();
    }));
  }

  skin(g: THREE.BufferGeometry, m: THREE.Material, lift = 0): THREE.SkinnedMesh {
    const o = new THREE.SkinnedMesh(g, m);
    this.root.add(o);
    this.root.updateMatrixWorld(true);
    o.bind(lift ? this.lifted(lift) : this.skeleton, new THREE.Matrix4());
    o.frustumCulled = false;
    o.layers.enable(1);
    return o;
  }

  spot(name: string, at: V3 = [0, 0, 0]): THREE.Vector3 {
    this.root.updateMatrixWorld(true);
    return new THREE.Vector3(...at).applyMatrix4(this.bones[name]!.matrixWorld);
  }

  private turn(name: string, r?: V3): void {
    const b = this.bones[name];
    if (b) b.rotation.set((r?.[0] ?? 0) * D, (r?.[1] ?? 0) * D, (r?.[2] ?? 0) * D, "YXZ");
  }

  private world(name: string): THREE.Matrix4 {
    const chain: string[] = [];
    for (let n: string | null = name; n; n = this.parent[n]!) chain.unshift(n);
    const m = new THREE.Matrix4();
    for (const n of chain) {
      const b = this.bones[n]!;
      m.multiply(new THREE.Matrix4().compose(b.position, b.quaternion, b.scale));
    }
    return m;
  }

  held(r: Reach): Reach {
    const m = this.world(r.on!), dir = (v: V3): V3 => new THREE.Vector3(...v).transformDirection(m).toArray();
    return { palm: new THREE.Vector3(...r.palm!).applyMatrix4(m).toArray(), face: dir(r.face!), toward: dir(r.toward!), hint: dir(r.hint!) };
  }

  private limb(a: string, b: string, c: string, goal: THREE.Vector3, hint: THREE.Vector3, end: THREE.Quaternion | null): void {
    const P = this.world(this.parent[a]!);
    const pq = new THREE.Quaternion().setFromRotationMatrix(P);
    const H = this.bones[a]!.position.clone().applyMatrix4(P);
    const u = this.rest[b]!, v = this.rest[c]!;
    const l1 = u.length(), l2 = v.length();
    const to = goal.clone().sub(H);
    const d = Math.max(Math.abs(l1 - l2) * 1.05, Math.min(to.length(), (l1 + l2) * 0.9995));
    const dir = to.normalize();
    const side = hint.clone().addScaledVector(dir, -hint.dot(dir));
    if (side.lengthSq() < 1e-8) side.set(0, 0, 1).addScaledVector(dir, -dir.z);
    side.normalize();
    const ang = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const K = H.clone().addScaledVector(dir, Math.cos(ang) * l1).addScaledVector(side, Math.sin(ang) * l1);
    const A = H.clone().addScaledVector(dir, d);
    const r = new THREE.Vector3(0, 0, 1);
    const q1 = frame(K.clone().sub(H), side).multiply(frame(u, r).invert());
    const q2 = frame(A.clone().sub(K), side).multiply(frame(v, r).invert());
    this.bones[a]!.quaternion.copy(pq.clone().invert().multiply(q1));
    this.bones[b]!.quaternion.copy(q1.clone().invert().multiply(q2));
    if (end) this.bones[c]!.quaternion.copy(q2.clone().invert().multiply(end));
  }

  private arm(s: "L" | "R", r: Reach | undefined): void {
    const k = s === "L" ? 1 : -1;
    if (r?.at || r?.palm) {
      const hint = new THREE.Vector3(...(r.hint ?? [k * 0.7, -0.5, -0.5])), on = r.on ? this.world(r.on) : new THREE.Matrix4();
      hint.transformDirection(on);
      if (r.palm) {
        const g = grasp(k, new THREE.Vector3(...r.palm).applyMatrix4(on), new THREE.Vector3(...r.face!).transformDirection(on), new THREE.Vector3(...r.toward!).transformDirection(on));
        this.limb(`arm${s}`, `fore${s}`, `hand${s}`, g.wrist, hint, g.turn);
        return;
      }
      this.limb(`arm${s}`, `fore${s}`, `hand${s}`, new THREE.Vector3(...r.at!).applyMatrix4(on), hint, null);
      this.turn(`hand${s}`, r.turn);
      return;
    }
    const m = (v?: V3): V3 | undefined => (v ? (k > 0 ? v : [v[0], -v[1], -v[2]]) : undefined);
    this.turn(`arm${s}`, m(r?.a));
    this.turn(`fore${s}`, m(r?.b));
    this.turn(`hand${s}`, m(r?.turn));
  }

  private leg(s: "L" | "R", f: Step): void {
    const k = s === "L" ? 1 : -1;
    const home = this.spot0[`foot${s}`]!;
    const at = f.at ?? [0, 0, 0];
    const yaw = (f.yaw ?? k * 6) * D;
    const hint = f.hint ? new THREE.Vector3(...f.hint) : new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    this.limb(`leg${s}`, `shin${s}`, `foot${s}`, new THREE.Vector3(home.x + at[0], home.y + at[1], home.z + at[2]), hint, new THREE.Quaternion().setFromEuler(new THREE.Euler((f.pitch ?? 0) * D, yaw, 0, "YXZ")));
  }

  pose(p: DollPose): void {
    for (const n of this.names) {
      this.bones[n]!.position.copy(this.rest[n]!);
      this.bones[n]!.rotation.set(0, 0, 0);
      this.bones[n]!.scale.setScalar(1);
    }
    this.root.position.set(...(p.at ?? [0, 0, 0]));
    this.root.rotation.set((p.lean?.[0] ?? 0) * D, ((p.yaw ?? 0) + (p.lean?.[1] ?? 0)) * D, (p.lean?.[2] ?? 0) * D, "YXZ");
    this.root.scale.setScalar(p.size ?? 1);
    this.bones.hips!.position.add(new THREE.Vector3(...(p.hips ?? [0, 0, 0])));
    this.turn("hips", p.hipsTurn);
    this.turn("spine", p.spine);
    this.turn("chest", p.chest);
    this.turn("neck", p.neck);
    this.turn("head", p.head);
    this.leg("L", p.footL ?? {});
    this.leg("R", p.footR ?? {});
    this.arm("L", p.handL);
    this.arm("R", p.handR);
    for (const [n, r] of Object.entries(p.extra ?? {})) this.turn(n, r);
  }
}

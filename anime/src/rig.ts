import * as THREE from "three";
import { plane } from "./geom.ts";
import { type Head, open } from "./pack.ts";
import { type Ink, dress, material } from "./shade.ts";

export type V3 = [number, number, number];
const D = Math.PI / 180;
const Y = new THREE.Vector3(0, 1, 0);

export interface Limb {
  a?: V3;
  b?: V3;
  c?: V3;
  grip?: number;
}
export interface Foot {
  at?: V3;
  yaw?: number;
  pitch?: number;
  toe?: number;
  roll?: number;
}
export interface Face {
  lid?: number;
  low?: number;
  tilt?: number;
  look?: [number, number];
  size?: number;
  wipeL?: number;
  wipeR?: number;
  mouth?: number;
  heat?: number;
  bright?: number;
  smile?: number;
}
export interface Pose {
  at?: V3;
  yaw?: number;
  lean?: V3;
  hips?: V3;
  hipsTurn?: V3;
  chest?: V3;
  head?: V3;
  L?: Limb;
  R?: Limb;
  footL?: Foot;
  footR?: Foot;
  knees?: number;
  face?: Face;
  hatch?: number;
  gun?: V3;
}

export function blend<T>(a: T, b: T, t: number): T {
  if (typeof a === "number" || typeof b === "number") return (((a as number) ?? 0) + (((b as number) ?? 0) - ((a as number) ?? 0)) * t) as T;
  if (Array.isArray(a) || Array.isArray(b)) {
    const p = (a ?? []) as unknown[], q = (b ?? []) as unknown[];
    return Array.from({ length: Math.max(p.length, q.length) }, (_, i) => blend((p[i] ?? 0) as number, (q[i] ?? 0) as number, t)) as T;
  }
  if (typeof a === "object" || typeof b === "object") {
    const p = (a ?? {}) as Record<string, unknown>, q = (b ?? {}) as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const k of new Set([...Object.keys(p), ...Object.keys(q)])) out[k] = blend(p[k] as number, q[k] as number, t);
    return out as T;
  }
  return (t < 0.5 ? a : b) ?? (b as T);
}

export function over<T>(a: T, b: Partial<T> | undefined): T {
  if (!b) return a;
  const out = { ...a } as Record<string, unknown>;
  for (const [k, v] of Object.entries(b)) out[k] = v && typeof v === "object" && !Array.isArray(v) ? over((out[k] ?? {}) as object, v as object) : v;
  return out as T;
}

const basis = (dir: THREE.Vector3, hint: THREE.Vector3): THREE.Quaternion => {
  const y = dir.clone().normalize().negate();
  const x = new THREE.Vector3().crossVectors(y, hint).normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
};

export class Rig {
  readonly root = new THREE.Group();
  readonly bones: Record<string, THREE.Bone> = {};
  readonly rest: Record<string, THREE.Vector3> = {};
  readonly mesh: THREE.SkinnedMesh;
  readonly mat: THREE.ShaderMaterial;
  readonly size: number;
  readonly head: Head;
  private readonly soles: Record<string, THREE.Vector3[]> = {};

  constructor(head: Head, geometry: THREE.BufferGeometry, mat: THREE.ShaderMaterial, height: number, only?: ReadonlySet<string>, without?: ReadonlySet<string>) {
    this.head = head;
    this.mat = mat;
    this.size = height / head.height;
    const list = head.bones.map((b) => {
      const o = new THREE.Bone();
      o.name = b.name;
      o.position.set(...b.at);
      this.bones[b.name] = o;
      this.rest[b.name] = o.position.clone();
      return o;
    });
    head.bones.forEach((b, i) => {
      if (b.parent) this.bones[b.parent]!.add(list[i]!);
    });
    let g = geometry;
    if (only || without) {
      g = geometry.clone();
      const keep = head.bones.map((b) => (only ? only.has(b.name) : !without!.has(b.name)));
      const I = geometry.index!, S = geometry.getAttribute("skinIndex"), out: number[] = [];
      for (let i = 0; i < I.count; i += 3) if (keep[S.getX(I.getX(i))]) out.push(I.getX(i), I.getX(i + 1), I.getX(i + 2));
      g.setIndex(out);
    }
    this.mesh = new THREE.SkinnedMesh(g, mat);
    this.mesh.add(list[0]!);
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(list));
    this.mesh.frustumCulled = false;
    this.mesh.layers.enable(1);
    this.mesh.scale.setScalar(this.size);
    this.root.add(this.mesh);
    for (const n of ["ankleL", "toeL", "ankleR", "toeR"]) if (this.bones[n]) this.soles[n] = this.underside(n);
  }

  private underside(name: string): THREE.Vector3[] {
    const k = this.head.bones.findIndex((b) => b.name === name), M = this.mesh.skeleton.boneInverses[k]!;
    const S = this.mesh.geometry.getAttribute("skinIndex"), A = this.mesh.geometry.getAttribute("position");
    const all: THREE.Vector3[] = [], out = new Set<THREE.Vector3>();
    for (let i = 0; i < A.count; i++) if (S.getX(i) === k) all.push(new THREE.Vector3().fromBufferAttribute(A, i).applyMatrix4(M));
    if (!all.length) return [];
    for (let a = 0; a < 8; a++) for (const tilt of [0, 0.15, 0.4, 1]) {
      const d = new THREE.Vector3(Math.cos((a * Math.PI) / 4) * tilt, -1, Math.sin((a * Math.PI) / 4) * tilt);
      out.add(all.reduce((p, q) => (d.dot(q) > d.dot(p) ? q : p)));
    }
    return [...out];
  }

  private stand(goal: THREE.Vector3, foot: THREE.Quaternion, toe: number, side: "L" | "R"): void {
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.root.quaternion.clone().invert());
    if (up.y < 0.94) return;
    const bend = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), toe), ball = this.rest[`toe${side}`];
    const heel = (this.soles[`ankle${side}`] ?? []).map((p) => p.clone());
    const tip = ball ? (this.soles[`toe${side}`] ?? []).map((p) => p.clone().applyQuaternion(bend).add(ball)) : [];
    const low = Math.min(...[...heel, ...tip].map((p) => up.dot(p.applyQuaternion(foot))));
    const lack = 0.08 - (this.root.position.y / this.size + up.dot(goal) + low);
    if (Number.isFinite(low) && lack > 0) goal.addScaledVector(up, lack);
  }

  spot(name: string, at: V3 = [0, 0, 0]): THREE.Vector3 {
    this.root.updateMatrixWorld(true);
    return new THREE.Vector3(...at).applyMatrix4(this.bones[name]!.matrixWorld);
  }

  turn(name: string, r: V3 | undefined): void {
    const b = this.bones[name];
    if (!b) return;
    if (r) b.rotation.set(r[0] * D, r[1] * D, r[2] * D, "YXZ");
    else b.rotation.set(0, 0, 0);
  }

  private leg(side: "L" | "R", f: Foot, knees: number): void {
    const s = side === "L" ? 1 : -1;
    const { bones: b, rest } = this;
    const hip = b[`hip${side}`]!, knee = b[`knee${side}`]!, ankle = b[`ankle${side}`]!, toe = b[`toe${side}`];
    const pel = b.pelvis!;
    const at = f.at ?? [0, 0, 0];
    const home = rest.pelvis!.clone().add(rest[`hip${side}`]!).add(rest[`knee${side}`]!).add(rest[`ankle${side}`]!);
    const goal = new THREE.Vector3(home.x + at[0], home.y + at[1], home.z + at[2]);
    const yaw = ((f.yaw ?? 0) * D);
    const foot = new THREE.Quaternion().setFromEuler(new THREE.Euler((f.pitch ?? 0) * D, yaw, (f.roll ?? 0) * D, "YXZ"));
    this.stand(goal, foot, (f.toe ?? 0) * D, side);
    const P = new THREE.Matrix4().compose(pel.position, pel.quaternion, new THREE.Vector3(1, 1, 1));
    const H = rest[`hip${side}`]!.clone().applyMatrix4(P);
    const kv = rest[`knee${side}`]!, av = rest[`ankle${side}`]!;
    const l1 = kv.length(), l2 = av.length();
    const to = goal.clone().sub(H);
    const d = Math.min(to.length(), (l1 + l2) * 0.9995);
    const dir = to.clone().normalize();
    const A = H.clone().addScaledVector(dir, d);
    const fwd = new THREE.Vector3(Math.sin(yaw + s * knees * D), 0, Math.cos(yaw + s * knees * D));
    fwd.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, new THREE.Euler().setFromQuaternion(pel.quaternion, "YXZ").y * 0.5, 0)));
    const side2 = fwd.clone().addScaledVector(dir, -fwd.dot(dir)).normalize();
    const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
    const a = Math.acos(Math.max(-1, Math.min(1, ca)));
    const K = H.clone().addScaledVector(dir, Math.cos(a) * l1).addScaledVector(side2, Math.sin(a) * l1);
    const hint = side2.clone().multiplyScalar(1).addScaledVector(dir, 0.0001);
    const q1 = basis(K.clone().sub(H), hint).multiply(basis(kv, new THREE.Vector3(0, 0, 1)).invert());
    const q2 = basis(A.clone().sub(K), hint).multiply(basis(av, new THREE.Vector3(0, 0, 1)).invert());
    hip.quaternion.copy(pel.quaternion.clone().invert().multiply(q1));
    knee.quaternion.copy(q1.clone().invert().multiply(q2));
    ankle.quaternion.copy(q2.clone().invert().multiply(foot));
    if (toe) toe.rotation.set((f.toe ?? 0) * D, 0, 0);
  }

  private aim(a: string, b: string): void {
    const p = this.bones[a], q = this.bones[b];
    if (!p || !q) return;
    this.root.updateWorldMatrix(true, true);
    const A = new THREE.Vector3().setFromMatrixPosition(p.matrixWorld), B = new THREE.Vector3().setFromMatrixPosition(q.matrixWorld);
    const face = (bone: THREE.Bone, dir: THREE.Vector3): void => {
      const w = new THREE.Quaternion().setFromUnitVectors(Y, dir.clone().normalize());
      const parent = new THREE.Quaternion();
      bone.parent!.getWorldQuaternion(parent);
      const up = new THREE.Vector3(0, 0, 1).applyQuaternion(parent);
      const y = dir.clone().normalize();
      const x = new THREE.Vector3().crossVectors(y, up).normalize();
      const z = new THREE.Vector3().crossVectors(x, y);
      w.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      bone.quaternion.copy(parent.invert().multiply(w));
    };
    face(p, B.clone().sub(A));
    face(q, A.clone().sub(B));
  }

  arm(side: "L" | "R", l: Limb): void {
    const m = (r: V3 | undefined): V3 | undefined => (r ? (side === "L" ? r : [r[0], -r[1], -r[2]]) : undefined);
    this.turn(`shoulder${side}`, m(l.a));
    this.turn(`elbow${side}`, m(l.b));
    this.turn(`wrist${side}`, m(l.c));
    const g = l.grip ?? 0.25;
    const s = side === "L" ? -1 : 1;
    const f = this.bones[`fingers${side}`], t = this.bones[`tips${side}`];
    if (f) f.rotation.set(0, 0, s * g * 82 * D);
    if (t) t.rotation.set(0, 0, s * g * 88 * D);
    const pd = this.bones[`pauldron${side}`];
    if (pd && l.a) {
      const z = m(l.a)![2] * 0.45, x = l.a[0] * 0.28;
      pd.rotation.set(x * D, 0, z * D, "YXZ");
      const lift = Math.max(0, (Math.abs(l.a[2]) - 40) / 90);
      pd.position.copy(this.rest[`pauldron${side}`]!).y += lift * 0.7;
    }
  }

  pose(p: Pose): void {
    const b = this.bones;
    for (const [k, o] of Object.entries(b)) {
      o.position.copy(this.rest[k]!);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(1);
    }
    this.root.position.set(...(p.at ?? [0, 0, 0]));
    this.root.rotation.set((p.lean?.[0] ?? 0) * D, ((p.yaw ?? 0) + (p.lean?.[1] ?? 0)) * D, (p.lean?.[2] ?? 0) * D, "YXZ");
    const h = p.hips ?? [0, 0, 0];
    b.pelvis!.position.add(new THREE.Vector3(...h));
    this.turn("pelvis", p.hipsTurn);
    this.turn("chest", p.chest);
    if (p.head) {
      this.turn("neck", [p.head[0] * 0.3, p.head[1] * 0.4, p.head[2] * 0.3]);
      this.turn("head", [p.head[0] * 0.7, p.head[1] * 0.6, p.head[2] * 0.7]);
    }
    this.leg("L", p.footL ?? {}, p.knees ?? 14);
    this.leg("R", p.footR ?? {}, p.knees ?? 14);
    this.arm("L", p.L ?? {});
    this.arm("R", p.R ?? {});
    this.aim("rodL", "sleeveL");
    this.aim("rodR", "sleeveR");
    if (b.hatch) b.hatch.rotation.set(0, (p.hatch ?? 0) * D, 0);
  }
}

export function reach(rig: Rig, side: "L" | "R", goal: THREE.Vector3, o: { bone?: string; tip?: V3; keep?: number; rounds?: number } = {}): void {
  const S = rig.bones[`shoulder${side}`]!, E = rig.bones[`elbow${side}`]!;
  const bone = rig.bones[o.bone ?? `fingers${side}`]!, tip = new THREE.Vector3(...(o.tip ?? [0, -1.6, 0]));
  const v = [S.rotation.x, S.rotation.y, S.rotation.z, E.rotation.x];
  const v0 = v.slice(), keep = o.keep ?? 0.004;
  const set = (q: number[]): void => {
    S.rotation.set(q[0]!, q[1]!, q[2]!, "YXZ");
    E.rotation.x = Math.min(0, q[3]!);
  };
  const at = (q: number[]): THREE.Vector3 => {
    set(q);
    S.updateWorldMatrix(true, false);
    S.updateMatrixWorld(true);
    return tip.clone().applyMatrix4(bone.matrixWorld);
  };
  rig.root.updateMatrixWorld(true);
  for (let n = 0; n < (o.rounds ?? 24); n++) {
    const p = at(v), e = goal.clone().sub(p);
    if (e.length() < 0.004) break;
    const J: THREE.Vector3[] = v.map((_, i) => {
      const q = v.slice();
      q[i]! += 0.01;
      return at(q).sub(p).multiplyScalar(100);
    });
    const A = Array.from({ length: 4 }, (_, i) => Array.from({ length: 5 }, (_, j) => (j < 4 ? J[i]!.dot(J[j]!) + (i === j ? 0.02 + keep : 0) : J[i]!.dot(e) + keep * (v0[i]! - v[i]!))));
    for (let i = 0; i < 4; i++) for (let k = i + 1; k < 4; k++) {
      const f = A[k]![i]! / A[i]![i]!;
      for (let j = i; j < 5; j++) A[k]![j]! -= f * A[i]![j]!;
    }
    const d = [0, 0, 0, 0];
    for (let i = 3; i >= 0; i--) d[i] = (A[i]![4]! - d.reduce((a, x, j) => a + (j > i ? A[i]![j]! * x : 0), 0)) / A[i]![i]!;
    for (let i = 0; i < 4; i++) v[i] = v[i]! + Math.max(-0.35, Math.min(0.35, d[i]!));
    v[3] = Math.min(0, v[3]!);
  }
  set(v);
}

export async function forged(name: string, inks: (p: Record<number, { color: number }>) => Record<number, Ink>, o: { sheet?: (key: string, g: CanvasRenderingContext2D, w: number, h: number) => void; wear?: number } = {}): Promise<{ head: Head; geometry: THREE.BufferGeometry; make: () => THREE.ShaderMaterial }> {
  const { head, geometry } = await open(`/mech/${name}.fine.bin`);
  let decals: THREE.Texture | null = null;
  if (head.stickers.length && o.sheet) {
    const cols = Math.ceil(Math.sqrt(head.stickers.length)), S = 512;
    const c = document.createElement("canvas");
    c.width = c.height = cols * S;
    const g = c.getContext("2d")!;
    head.stickers.forEach((k, i) => {
      g.save();
      g.translate((i % cols) * S, Math.floor(i / cols) * S);
      g.beginPath();
      g.rect(0, 0, S, S);
      g.clip();
      o.sheet!(k, g, S, S);
      g.restore();
    });
    decals = new THREE.CanvasTexture(c);
    decals.anisotropy = 8;
    decals.minFilter = THREE.LinearMipmapLinearFilter;
  }
  return { head, geometry, make: () => material({ inks: inks(head.palette), decals, wear: o.wear ?? 0 }) };
}

export { dress, plane };

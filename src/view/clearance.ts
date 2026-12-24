import { Bone, Box3, Matrix4, Quaternion, Triangle, Vector3 } from "three/webgpu";
import type { MechModel } from "../mech/build.ts";

const CELL = 0.25;
const PAD = 2;
const SPREAD = 0.5;
const CLUMP = { most: 16, wide: 0.9, slack: 1e-3, step: 5 };
const VEIL = 2;
const WEAVE = 0.5;

type Spot = [x: number, y: number, z: number];

interface Shell {
  points: Float32Array;
  clumps: Float32Array;
  lo: Vector3;
  size: [number, number, number];
  sd: Float32Array;
  least: Float32Array;
  veil: Veil;
  mid: Vector3;
  radius: number;
}
interface Veil {
  rim: number;
  size: [number, number, number];
  least: Float32Array;
}

const tri = new Triangle();
const near = new Vector3();

function shellOf(model: MechModel, bone: string, rest: Vector3): Shell | null {
  const pos = model.solid.getAttribute("position").array as Float32Array;
  const index = model.solid.getIndex()!.array;
  const parts = model.parts.filter((p) => p.armor && p.bone === bone);
  if (!parts.length) return null;
  const faces: Float32Array[] = parts.map(() => new Float32Array(0));
  const lists: number[][] = parts.map(() => []);
  const owner = new Map<number, number>();
  parts.forEach((p, i) => {
    for (let k = p.from; k < p.to; k++) owner.set(k, i);
  });
  for (let i = 0; i < index.length; i += 3) {
    const o = owner.get(index[i]!);
    if (o === undefined) continue;
    for (let k = 0; k < 3; k++) {
      const v = index[i + k]! * 3;
      lists[o]!.push(pos[v]! - rest.x, pos[v + 1]! - rest.y, pos[v + 2]! - rest.z);
    }
  }
  lists.forEach((l, i) => {
    faces[i] = new Float32Array(l);
  });
  const lo = new Vector3(1e9, 1e9, 1e9);
  const hi = new Vector3(-1e9, -1e9, -1e9);
  const kept = new Map<string, Spot>();
  const v = new Vector3();
  for (const f of faces) {
    for (let i = 0; i < f.length; i += 9) {
      tri.a.fromArray(f, i);
      tri.b.fromArray(f, i + 3);
      tri.c.fromArray(f, i + 6);
      lo.min(tri.a).min(tri.b).min(tri.c);
      hi.max(tri.a).max(tri.b).max(tri.c);
      const long = Math.max(tri.a.distanceTo(tri.b), tri.b.distanceTo(tri.c), tri.c.distanceTo(tri.a));
      const n = Math.max(1, Math.ceil(long / SPREAD));
      for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) {
        v.copy(tri.a).multiplyScalar(a / n).addScaledVector(tri.b, b / n).addScaledVector(tri.c, (n - a - b) / n);
        const key = `${Math.round(v.x / SPREAD)},${Math.round(v.y / SPREAD)},${Math.round(v.z / SPREAD)}`;
        if (!kept.has(key)) kept.set(key, [v.x, v.y, v.z]);
      }
    }
  }
  const mid = lo.clone().add(hi).multiplyScalar(0.5);
  const radius = lo.distanceTo(hi) / 2;
  lo.addScalar(-PAD * CELL);
  const size = (["x", "y", "z"] as const).map((k) => Math.ceil((hi[k] - lo[k]) / CELL) + PAD + 1) as [number, number, number];
  const [nx, ny, nz] = size;
  const sd = new Float32Array(nx * ny * nz).fill(1);
  for (const f of faces) carve(f, lo, size, sd);
  const points = new Float32Array(woven([...kept.values()], lo).flat());
  const least = leastOf(size, sd);
  return { points, clumps: clumpsOf(points), lo, size, sd, least, veil: veilOf(size, least), mid, radius };
}

function woven(list: Spot[], lo: Vector3): Spot[] {
  const codeOf = ([x, y, z]: Spot): number => {
    let code = 0;
    const cells = [x - lo.x, y - lo.y, z - lo.z].map((v) => Math.floor(v / WEAVE));
    for (let bit = 7; bit >= 0; bit--) for (const c of cells) code = code * 2 + ((c >> bit) & 1);
    return code;
  };
  return list.map((at) => ({ at, code: codeOf(at) })).toSorted((a, b) => a.code - b.code).map((q) => q.at);
}

function clumpsOf(points: Float32Array): Float32Array {
  const out: number[] = [];
  const at = new Vector3();
  const mid = new Vector3();
  const box = new Box3();
  const farOf = (from: number, to: number): number => {
    box.setFromArray(points.subarray(from, to)).getCenter(mid);
    let far = 0;
    for (let k = from; k < to; k += 3) far = Math.max(far, at.fromArray(points, k).distanceTo(mid));
    return far;
  };
  for (let from = 0, to = 0; from < points.length; from = to) {
    for (to = from + 3; to < points.length && to - from < CLUMP.most * 3 && farOf(from, to + 3) <= CLUMP.wide; ) to += 3;
    const far = farOf(from, to);
    out.push(to, mid.x, mid.y, mid.z, far + CLUMP.slack);
  }
  return new Float32Array(out);
}

function leastOf([nx, ny, nz]: Shell["size"], sd: Float32Array): Float32Array {
  const out = new Float32Array(sd.length).fill(1);
  const [a, b] = [nx, nx * ny];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + a * j + b * k;
    out[o] = Math.min(sd[o]!, sd[o + 1]!, sd[o + a]!, sd[o + a + 1]!, sd[o + b]!, sd[o + b + 1]!, sd[o + a + b]!, sd[o + a + b + 1]!);
  }
  return out;
}

function veilOf(size: Shell["size"], least: Float32Array): Veil {
  const rim = Math.ceil((CLUMP.wide + CLUMP.slack) / CELL);
  let from = least;
  let now: [number, number, number] = [...size];
  for (const axis of [0, 1, 2] as const) {
    const next: [number, number, number] = [...now];
    next[axis] = Math.ceil((now[axis] + rim * 2) / VEIL);
    const out = new Float32Array(next[0] * next[1] * next[2]).fill(1);
    for (let k = 0; k < next[2]; k++) for (let j = 0; j < next[1]; j++) for (let i = 0; i < next[0]; i++) {
      const spot = [i, j, k];
      const first = spot[axis]! * VEIL - rim * 2;
      let low = 1;
      for (let q = Math.max(0, first); q < Math.min(now[axis], first + VEIL + rim * 2); q++) {
        spot[axis] = q;
        low = Math.min(low, from[spot[0]! + now[0] * (spot[1]! + now[1] * spot[2]!)]!);
      }
      out[i + next[0] * (j + next[1] * k)] = low;
    }
    from = out;
    now = next;
  }
  return { rim, size: now, least: from };
}

function carve(f: Float32Array, lo: Vector3, [nx, ny, nz]: [number, number, number], sd: Float32Array): void {
  const id = new Int32Array(sd.length).fill(-1);
  const dist = new Float32Array(sd.length).fill(1e9);
  const at = (x: number, y: number, z: number): number => x + nx * (y + ny * z);
  const p = new Vector3();
  const test = (x: number, y: number, z: number, t: number): void => {
    const c = at(x, y, z);
    if (t < 0 || id[c] === t) return;
    tri.a.fromArray(f, t);
    tri.b.fromArray(f, t + 3);
    tri.c.fromArray(f, t + 6);
    p.set(lo.x + x * CELL, lo.y + y * CELL, lo.z + z * CELL);
    const d = tri.closestPointToPoint(p, near).distanceTo(p);
    if (d < dist[c]!) {
      dist[c] = d;
      id[c] = t;
    }
  };
  const inside = new Uint8Array(sd.length);
  const cell = (v: number, o: number, n: number): number => Math.min(n - 1, Math.max(0, (v - o) / CELL));
  for (let t = 0; t < f.length; t += 9) {
    const xs = [f[t]!, f[t + 3]!, f[t + 6]!];
    const ys = [f[t + 1]!, f[t + 4]!, f[t + 7]!];
    const zs = [f[t + 2]!, f[t + 5]!, f[t + 8]!];
    const x0 = Math.floor(cell(Math.min(...xs), lo.x, nx)), x1 = Math.ceil(cell(Math.max(...xs), lo.x, nx));
    const y0 = Math.floor(cell(Math.min(...ys), lo.y, ny)), y1 = Math.ceil(cell(Math.max(...ys), lo.y, ny));
    const z0 = Math.floor(cell(Math.min(...zs), lo.z, nz)), z1 = Math.ceil(cell(Math.max(...zs), lo.z, nz));
    const area = (xs[1]! - xs[0]!) * (zs[2]! - zs[0]!) - (xs[2]! - xs[0]!) * (zs[1]! - zs[0]!);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) test(x, y, z, t);
      if (Math.abs(area) < 1e-10) continue;
      const qx = lo.x + x * CELL + 0.00131 - xs[0]!;
      const qz = lo.z + z * CELL + 0.00077 - zs[0]!;
      const u = (qx * (zs[2]! - zs[0]!) - (xs[2]! - xs[0]!) * qz) / area;
      const w = ((xs[1]! - xs[0]!) * qz - qx * (zs[1]! - zs[0]!)) / area;
      if (u < 0 || w < 0 || u + w > 1) continue;
      const top = (ys[0]! + u * (ys[1]! - ys[0]!) + w * (ys[2]! - ys[0]!) - lo.y) / CELL;
      for (let y = 0; y < ny && y < top; y++) inside[at(x, y, z)]! ^= 1;
    }
  }
  for (let round = 0; round < 3; round++) {
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      if (x) test(x, y, z, id[at(x - 1, y, z)]!);
      if (y) test(x, y, z, id[at(x, y - 1, z)]!);
      if (z) test(x, y, z, id[at(x, y, z - 1)]!);
    }
    for (let z = nz - 1; z >= 0; z--) for (let y = ny - 1; y >= 0; y--) for (let x = nx - 1; x >= 0; x--) {
      if (x < nx - 1) test(x, y, z, id[at(x + 1, y, z)]!);
      if (y < ny - 1) test(x, y, z, id[at(x, y + 1, z)]!);
      if (z < nz - 1) test(x, y, z, id[at(x, y, z + 1)]!);
    }
  }
  for (let i = 0; i < sd.length; i++) sd[i] = Math.min(sd[i]!, inside[i] ? -dist[i]! : dist[i]!);
}

function sample(s: Shell, x: number, y: number, z: number, out: Vector3): number {
  const [nx, ny, nz] = s.size;
  const gx = (x - s.lo.x) / CELL;
  const gy = (y - s.lo.y) / CELL;
  const gz = (z - s.lo.z) / CELL;
  if (gx < 0 || gy < 0 || gz < 0 || gx >= nx - 1 || gy >= ny - 1 || gz >= nz - 1) return 1;
  const i = Math.floor(gx), j = Math.floor(gy), k = Math.floor(gz);
  const u = gx - i, v = gy - j, w = gz - k;
  const o = i + nx * (j + ny * k);
  const d = s.sd;
  const a = nx, b = nx * ny;
  const c000 = d[o]!, c100 = d[o + 1]!, c010 = d[o + a]!, c110 = d[o + a + 1]!;
  const c001 = d[o + b]!, c101 = d[o + b + 1]!, c011 = d[o + a + b]!, c111 = d[o + a + b + 1]!;
  const y0 = (c000 * (1 - u) + c100 * u) * (1 - v) + (c010 * (1 - u) + c110 * u) * v;
  const y1 = (c001 * (1 - u) + c101 * u) * (1 - v) + (c011 * (1 - u) + c111 * u) * v;
  out.set(
    ((c100 - c000) * (1 - v) + (c110 - c010) * v) * (1 - w) + ((c101 - c001) * (1 - v) + (c111 - c011) * v) * w,
    ((c010 - c000) * (1 - u) + (c110 - c100) * u) * (1 - w) + ((c011 - c001) * (1 - u) + (c111 - c101) * u) * w,
    y1 - y0,
  );
  return y0 * (1 - w) + y1 * w;
}

const stock = new Map<string, Map<string, Shell>>();
function shellsOf(model: MechModel): Map<string, Shell> {
  let found = stock.get(model.id);
  if (found) return found;
  found = new Map();
  for (const b of model.bones) {
    const at = new Vector3();
    for (let q: typeof b | undefined = b; q; q = model.bones.find((n) => n.name === q!.parent)) at.add(new Vector3(...q.at));
    const s = shellOf(model, b.name, at);
    if (s) found.set(b.name, s);
  }
  stock.set(model.id, found);
  return found;
}

export interface Rule {
  move: string;
  by: "turn" | "slide" | "lift";
  with: readonly string[];
  from: readonly string[];
  limit: number;
}

const both = (make: (n: "L" | "R") => Rule[]): Rule[] => [...make("L"), ...make("R")];

const CORE = ["chest", "waist", "pelvis", "head"] as const;
const BOBS = ["bobA", "bobB", "bobC", "bobD"] as const;

export const RULES: readonly Rule[] = [
  { move: "chest", by: "turn", with: ["chest"], from: ["pelvis"], limit: 0.4 },
  { move: "head", by: "turn", with: ["head"], from: ["chest", "bow"], limit: 0.7 },
  { move: "head", by: "lift", with: ["head"], from: ["chest"], limit: 1 },
  ...both((n) => [
    { move: `pack${n}`, by: "turn", with: [`pack${n}`], from: ["chest", "head"], limit: 0.4 },
    { move: `shoulder${n}`, by: "turn", with: [`shoulder${n}`, `elbow${n}`, `float${n}`], from: [...CORE, "hipL", "hipR", "skirtFL", "skirtFR", `skirtS${n}`, "kneeL", "kneeR", ...(n === "L" ? ["bow"] : [])], limit: 1.4 },
    { move: `elbow${n}`, by: "turn", with: [`elbow${n}`], from: [`shoulder${n}`, "chest", "head", ...(n === "L" ? ["bow"] : [])], limit: 1.4 },
  ]),
  { move: "wristR", by: "turn", with: ["blade", "gun"], from: [...CORE, "hipL", "hipR", "kneeL", "kneeR", "skirtFL", "skirtFR", "skirtSL", "skirtSR", "elbowL", "shoulderR", "pauldronR", "bow", "sailL", "sailR", "ankleL", "ankleR", "bugle", "piper", "rack", "fan", "lens", "shell"], limit: 1.6 },
  { move: "wristR", by: "turn", with: ["blade", "gun"], from: ["elbowR"], limit: 1.5 },
  { move: "wristL", by: "turn", with: ["gunL"], from: [...CORE, "hipL", "hipR", "kneeL", "kneeR", "skirtFL", "skirtFR", "elbowR", "shoulderL", "pauldronL", "ankleL", "ankleR", "pumpL", "pumpR"], limit: 1.6 },
  { move: "wristL", by: "turn", with: ["gunL"], from: ["elbowL"], limit: 1.5 },
  ...both((n) => [
    { move: `pauldron${n}`, by: "turn", with: [`pauldron${n}`, ...(n === "L" ? ["bow"] : [])], from: ["head", "chest", "shell", `shoulder${n}`, `elbow${n}`, ...(n === "R" ? ["blade", "gun"] : ["hipL", "kneeL", "skirtSL"])], limit: 0.5 },
    { move: `pauldron${n}`, by: "slide", with: [`pauldron${n}`, ...(n === "L" ? ["bow"] : [])], from: [`shoulder${n}`, `elbow${n}`, "head", "chest", "shell", `pack${n}`, ...(n === "R" ? ["blade", "gun", "bugle"] : ["hipL", "kneeL", "skirtSL", "piper"])], limit: 2 },
    { move: `sail${n}`, by: "turn", with: [`sail${n}`, `jib${n}`, `motor${n}`], from: ["head", "chest", `pauldron${n}`, `shoulder${n}`, `elbow${n}`, `hip${n}`, `knee${n}`], limit: 0.85 },
    { move: `gaiter${n}`, by: "lift", with: [`gaiter${n}`], from: [`ankle${n}`, `toe${n}`], limit: 0.9 },
    { move: `toe${n}`, by: "turn", with: [`toe${n}`], from: [`knee${n}`, `gaiter${n}`], limit: 0.7 },
    { move: `jib${n}`, by: "turn", with: [`jib${n}`], from: [`sail${n}`], limit: 0.3 },
    { move: `jib${n}`, by: "slide", with: [`jib${n}`], from: [`sail${n}`], limit: 0.6 },
    { move: `skirtF${n}`, by: "turn", with: [`skirtF${n}`], from: [`hip${n}`, "chest", "waist", "pelvis", `elbow${n}`], limit: 0.7 },
    { move: `skirtF${n}`, by: "slide", with: [`skirtF${n}`], from: [`hip${n}`, "chest", "waist", "pelvis"], limit: 1.4 },
    { move: `skirtS${n}`, by: "turn", with: [`skirtS${n}`], from: [`hip${n}`, `knee${n}`, "chest"], limit: 0.7 },
    { move: `skirtS${n}`, by: "slide", with: [`skirtS${n}`], from: [`hip${n}`, `knee${n}`, "chest"], limit: 0.9 },
  ]),
  ...both((n) => [
    { move: `float${n}`, by: "turn", with: [`float${n}`], from: [...CORE, "hipL", "hipR", "kneeL", "kneeR", "ankleL", "ankleR", "skirtFL", "skirtFR", `shoulder${n}`, `pauldron${n}`, ...(n === "L" ? ["floatR"] : [])], limit: 0.8 },
    { move: `boom${n}`, by: "turn", with: [`boom${n}`], from: ["head", "chest", `pauldron${n}`, `shoulder${n}`, `elbow${n}`, `float${n}`], limit: 0.8 },
    { move: `tail${n}`, by: "turn", with: [`tail${n}`, `screw${n}`], from: ["chest", "pelvis", `hip${n}`, `knee${n}`, `ankle${n}`, `elbow${n}`, `float${n}`, "skirtB"], limit: 0.8 },
  ]),
  { move: "lens", by: "slide", with: ["lens"], from: ["chest", "head", "pauldronL", "pauldronR", "shoulderL", "shoulderR"], limit: 1.5 },
  { move: "fan", by: "turn", with: ["fan", "index"], from: ["chest", "head", "pauldronL", "pauldronR", "shoulderL", "shoulderR"], limit: 0.4 },
  { move: "rack", by: "turn", with: ["rack"], from: ["chest", "head", "pauldronL", "pauldronR", "shoulderL", "hipL", "hipR"], limit: 0.6 },
  { move: "shell", by: "turn", with: ["shell"], from: ["chest", "head", "pauldronL", "pauldronR", "shoulderL", "shoulderR"], limit: 0.5 },
  { move: "bugle", by: "turn", with: ["bugle"], from: ["chest", "head", "pauldronR", "shoulderR", "elbowR"], limit: 0.7 },
  { move: "piper", by: "turn", with: ["piper"], from: ["chest", "head", "pauldronL", "shoulderL", "elbowL", "bugle"], limit: 0.7 },
  { move: "piper", by: "slide", with: ["piper"], from: ["pauldronL", "chest", "head"], limit: 1.4 },
  { move: "tailA", by: "turn", with: ["tailA", "tailB"], from: ["head", "chest"], limit: 0.85 },
  { move: "tailB", by: "turn", with: ["tailB"], from: ["chest"], limit: 0.9 },
  { move: "hoistA", by: "turn", with: ["hoistA", "hoistB", "hoistC"], from: ["chest", "pauldronL", "shoulderL", "elbowL", "skirtSL"], limit: 0.8 },
  { move: "hoistB", by: "turn", with: ["hoistB", "hoistC"], from: ["elbowL", "skirtSL", "hipL", "kneeL"], limit: 0.9 },
  { move: "skirtB", by: "turn", with: ["skirtB"], from: ["hipL", "hipR", "kneeL", "kneeR", "chest"], limit: 0.8 },
  ...BOBS.map((n): Rule => ({ move: n, by: "turn", with: [n], from: ["pelvis", "hipL", "hipR", "kneeL", "kneeR", "skirtFL", "skirtFR", "skirtB", "gun", "gunL", "elbowL", "elbowR"], limit: 1.2 })),
];

interface Pair {
  mover: Bone;
  wall: Bone;
  a: Shell;
  b: Shell;
  slack: number;
  last: { at: Float64Array; deep: number; spot: Vector3; way: Vector3 };
}
const fresh = (): Pair["last"] => ({ at: new Float64Array(32).fill(NaN), deep: 0, spot: new Vector3(), way: new Vector3() });
function still(at: Float64Array, from: number, now: readonly number[]): boolean {
  for (let i = 0; i < 16; i++) if (at[from + i] !== now[i]) return false;
  return true;
}
interface Fix {
  bone: Bone;
  turn: Quaternion;
  move: Vector3;
  shown: Quaternion;
  slid: Vector3;
  rest: Quaternion;
  place: Vector3;
  chase: number;
  jam: number;
  calm: number;
  tasks: Task[];
}
interface Held {
  bone: Bone;
  shell: Shell;
}
interface Task {
  fix: Fix;
  by: Rule["by"];
  limit: number;
  pairs: Pair[];
}

const RELAX = [0.4, 0.15] as const;
const AFRESH = [[1, 0.7], [0.3, 0.95]] as const;
const CALM = 10;
const FREE = 0.02;
const JAM = 8;
const SLIP = 0.16;
const CHASE = 0.62;
const SNUG = /^(pack|sail|lens|fan|rack|shell|bugle|piper|tail|hoist|skirtB|boom|float)/;
const LOOSE = /^(pauldron|skirt|gaiter|jib|pack|toe|bob|tail|piper)/;
const ARM = /^(shoulder|elbow)/;
const BEND = 0.4;
const SHIFT = 0.45;
const LAG = 0.08;
const NONE = new Quaternion();
const sizeOf = (x: Fix): number => x.turn.angleTo(NONE) + x.move.length();
const HELD: Record<string, readonly string[]> = { wristR: ["blade", "gun", "long", "short", "flagR"], wristL: ["pole", "flagL", "gunL"], floatR: ["floatR"], floatL: ["floatL"] };

export class Clearance {
  private tasks: Task[] = [];
  private fixes: Fix[] = [];
  private rel = new Matrix4();
  private inv = new Matrix4();
  private p = new Vector3();
  private g = new Vector3();
  private c = new Vector3();
  private hitP = new Vector3();
  private hitN = new Vector3();
  private pivot = new Vector3();
  private axis = new Vector3();
  private q = new Quaternion();
  private q2 = new Quaternion();

  private hands: { fix: Fix; held: Held[]; level: Quaternion }[] = [];

  private readonly shells: Map<string, Shell>;

  constructor(model: MechModel, private readonly bones: Record<string, Bone>) {
    const shells = shellsOf(model);
    this.shells = shells;
    bones["root"]!.updateMatrixWorld(true);
    const fixOf = (bone: Bone): Fix => {
      let fix = this.fixes.find((x) => x.bone === bone);
      if (!fix) {
        fix = { bone, turn: new Quaternion(), move: new Vector3(), shown: new Quaternion(), slid: new Vector3(), rest: new Quaternion(), place: new Vector3(), chase: LOOSE.test(bone.name) ? 0.85 : CHASE, jam: 0, calm: 0, tasks: [] };
        this.fixes.push(fix);
      }
      return fix;
    };
    for (const r of RULES) {
      const bone = bones[r.move];
      if (!bone) continue;
      const pairs: Pair[] = [];
      for (const m of r.with) for (const o of r.from) {
        const a = shells.get(m);
        const b = shells.get(o);
        if (!a || !b) continue;
        const pair = { mover: bones[m]!, wall: bones[o]!, a, b, slack: 0, last: fresh() };
        if (o === "pelvis" || SNUG.test(m)) pair.slack = this.probe(pair) * 0.85;
        else if (m.startsWith("gun") && o.startsWith("elbow")) pair.slack = this.probe(pair) + 0.02;
        pairs.push(pair);
      }
      if (!pairs.length) continue;
      const task: Task = { fix: fixOf(bone), by: r.by, limit: r.limit, pairs };
      task.fix.tasks.push(task);
      this.tasks.push(task);
    }
    for (const [wrist, names] of Object.entries(HELD)) {
      const held = names.flatMap((n) => (bones[n] && shells.has(n) ? [{ bone: bones[n]!, shell: shells.get(n)! }] : []));
      if (held.length && bones[wrist]) this.hands.push({ fix: fixOf(bones[wrist]), held, level: new Quaternion() });
    }
  }

  private probe(x: Pair): number {
    const { mover, wall, a, b, last } = x;
    if (mover.scale.x < 0.5 || wall.scale.x < 0.5) return 0;
    const from = mover.matrixWorld.elements, to = wall.matrixWorld.elements;
    if (still(last.at, 0, from) && still(last.at, 16, to)) {
      if (last.deep) {
        this.hitP.copy(last.spot);
        this.hitN.copy(last.way);
      }
      return last.deep;
    }
    this.c.copy(a.mid).applyMatrix4(mover.matrixWorld);
    this.p.copy(b.mid).applyMatrix4(wall.matrixWorld);
    let deep = 0;
    if (this.c.distanceTo(this.p) <= a.radius + b.radius) {
      deep = this.scan(a, mover, b, wall, 1, 0);
      deep = this.scan(b, wall, a, mover, -1, deep);
    }
    last.at.set(from);
    last.at.set(to, 16);
    last.deep = deep;
    if (deep) {
      last.spot.copy(this.hitP);
      last.way.copy(this.hitN);
    }
    return deep;
  }

  private scan(a: Shell, from: Bone, b: Shell, to: Bone, sign: number, deep: number): number {
    this.inv.copy(to.matrixWorld).invert();
    const m = this.rel.multiplyMatrices(this.inv, from.matrixWorld);
    const e = m.elements;
    const e0 = e[0]!, e1 = e[1]!, e2 = e[2]!, e4 = e[4]!, e5 = e[5]!, e6 = e[6]!, e8 = e[8]!, e9 = e[9]!, e10 = e[10]!, e12 = e[12]!, e13 = e[13]!, e14 = e[14]!;
    const nx = b.size[0], ny = b.size[1];
    const lx = b.lo.x, ly = b.lo.y, lz = b.lo.z;
    const hx = lx + nx * CELL, hy = ly + ny * CELL, hz = lz + b.size[2] * CELL;
    const s = a.points, clumps = a.clumps, least = b.least;
    const rim = b.veil.rim, dim = b.veil.least, vx = b.veil.size[0], vy = b.veil.size[1];
    const wide = m.getMaxScaleOnAxis();
    const all = a.radius * wide + CLUMP.slack;
    const ax = e0 * a.mid.x + e4 * a.mid.y + e8 * a.mid.z + e12;
    const ay = e1 * a.mid.x + e5 * a.mid.y + e9 * a.mid.z + e13;
    const az = e2 * a.mid.x + e6 * a.mid.y + e10 * a.mid.z + e14;
    if (ax + all < lx || ax - all > hx || ay + all < ly || ay - all > hy || az + all < lz || az - all > hz) return deep;
    const snug = wide < 1 + 1e-4;
    for (let g = 0, i = 0; g < clumps.length; g += CLUMP.step) {
      const end = clumps[g]!;
      const r = clumps[g + 4]! * wide;
      const cx = clumps[g + 1]!, cy = clumps[g + 2]!, cz = clumps[g + 3]!;
      const mx = e0 * cx + e4 * cy + e8 * cz + e12;
      const my = e1 * cx + e5 * cy + e9 * cz + e13;
      const mz = e2 * cx + e6 * cy + e10 * cz + e14;
      if (mx + r < lx || mx - r > hx || my + r < ly || my - r > hy || mz + r < lz || mz - r > hz
        || (snug && -dim[(((mx - lx) / CELL + rim) / VEIL | 0) + vx * ((((my - ly) / CELL + rim) / VEIL | 0) + vy * (((mz - lz) / CELL + rim) / VEIL | 0))]! <= deep)) {
        i = end;
        continue;
      }
      for (; i < end; i += 3) {
        const x = s[i]!, y = s[i + 1]!, z = s[i + 2]!;
        const px = e0 * x + e4 * y + e8 * z + e12;
        if (px < lx || px > hx) continue;
        const py = e1 * x + e5 * y + e9 * z + e13;
        if (py < ly || py > hy) continue;
        const pz = e2 * x + e6 * y + e10 * z + e14;
        if (pz < lz || pz > hz) continue;
        const cell = ((px - lx) / CELL | 0) + nx * (((py - ly) / CELL | 0) + ny * ((pz - lz) / CELL | 0));
        if (-least[cell]! <= deep) continue;
        const d = -sample(b, px, py, pz, this.g);
        if (d <= deep) continue;
        deep = d;
        this.hitP.set(px, py, pz).applyMatrix4(to.matrixWorld);
        this.hitN.copy(this.g).transformDirection(to.matrixWorld).multiplyScalar(sign);
      }
    }
    return deep;
  }

  private low(x: Held, floor: number): number {
    const e = x.bone.matrixWorld.elements;
    if (x.bone.getWorldScale(this.c).x < 0.5) return 0;
    const s = x.shell.points;
    let deep = 0;
    for (let i = 0; i < s.length; i += 3) {
      const d = floor - (e[1]! * s[i]! + e[5]! * s[i + 1]! + e[9]! * s[i + 2]! + e[13]!);
      if (d <= deep) continue;
      deep = d;
      this.hitP.set(s[i]!, s[i + 1]!, s[i + 2]!).applyMatrix4(x.bone.matrixWorld);
    }
    return deep;
  }

  private swivel(x: Fix, at: Vector3, push: Vector3, depth: number, most: number): number {
    const b = x.bone;
    const axis = at.sub(this.c.setFromMatrixPosition(b.matrixWorld)).cross(push);
    const lever = axis.length();
    if (lever < 0.35) return 0;
    const step = Math.min(depth / lever, most);
    this.q.setFromAxisAngle(axis.divideScalar(lever), step);
    b.parent!.getWorldQuaternion(this.q2);
    const local = this.q.multiply(this.q2).premultiply(this.q2.invert());
    x.turn.premultiply(local).normalize();
    b.quaternion.premultiply(local);
    b.updateMatrixWorld(true);
    return step;
  }

  private lift(floor: number): void {
    for (const { fix, held } of this.hands)
      for (let n = 0; n < 3; n++) {
        let worst = 0;
        for (const x of held) {
          const d = this.low(x, floor);
          if (d <= worst) continue;
          worst = d;
          this.pivot.copy(this.hitP);
        }
        if (worst < 0.02) break;
        this.swivel(fix, this.pivot, this.hitN.set(0, 1, 0), worst, BEND);
      }
  }

  gauge(pairs: readonly (readonly [mover: string, wall: string])[]): () => number {
    const list = pairs.flatMap(([m, o]) => {
      const a = this.shells.get(m);
      const b = this.shells.get(o);
      return a && b ? [{ mover: this.bones[m]!, wall: this.bones[o]!, a, b, slack: 0, last: fresh() }] : [];
    });
    return () => list.reduce((deep, x) => Math.max(deep, this.probe(x)), 0);
  }

  private bound(t: Task): void {
    const { turn, move } = t.fix;
    if (t.by === "turn") {
      const wide = turn.angleTo(NONE);
      if (wide > t.limit) turn.slerp(NONE, 1 - t.limit / wide);
    } else if (move.length() > t.limit) move.setLength(t.limit);
  }

  private recall(root: Bone, floor: number, firm: boolean): void {
    for (const x of this.fixes) {
      x.rest.copy(x.bone.quaternion);
      x.place.copy(x.bone.position);
    }
    root.updateMatrixWorld(true);
    for (const { fix, level } of this.hands) fix.bone.getWorldQuaternion(level);
    for (const x of this.fixes) {
      const big = sizeOf(x) > FREE;
      if (!big) {
        x.turn.identity();
        x.move.set(0, 0, 0);
        continue;
      }
      if (firm && this.clear(x, floor)) {
        x.turn.identity();
        x.move.set(0, 0, 0);
      }
      this.pose(x);
    }
    root.updateMatrixWorld(true);
  }

  private pose(x: Fix): void {
    x.bone.quaternion.copy(x.rest).premultiply(x.turn);
    x.bone.position.copy(x.place).add(x.move);
    x.bone.updateMatrixWorld(true);
  }

  private clear(x: Fix, floor: number): boolean {
    const hand = this.hands.find((h) => h.fix === x);
    if (hand?.held.some((o) => this.low(o, floor) > FREE)) return false;
    return x.tasks.every((t) => t.pairs.every((o) => this.probe(o) - Math.max(0, o.slack) < 0.03));
  }

  private relax(x: Fix, floor: number): void {
    const size = sizeOf(x);
    if (size <= FREE) {
      x.jam = 0;
      return;
    }
    const turn = x.turn.clone();
    const move = x.move.clone();
    const ease = (k: number): void => {
      x.turn.copy(turn).slerp(NONE, k);
      x.move.copy(move).multiplyScalar(1 - k);
      this.keepLevel(x);
      this.pose(x);
    };
    if (x.jam < 0) return ease(Math.min(1, Math.min(SLIP, 0.04 * -x.jam--) / size));
    for (const k of RELAX) {
      ease(k);
      if (!this.clear(x, floor)) continue;
      x.jam = 0;
      return;
    }
    if (!ARM.test(x.bone.name) && ++x.jam % JAM === 0) {
      ease(1);
      if (this.clear(x, floor)) x.jam = -1;
      else if (x.chase > CHASE) {
        ease(0);
        const deep = Math.max(0.03, this.worst(x, floor));
        for (const [k, less] of AFRESH) {
          if (k === 1 && !x.bone.name.startsWith("pauldron")) continue;
          ease(k);
          for (let n = 0; n < 2; n++) for (const t of x.tasks) this.shove(t);
          if (sizeOf(x) > size * less || this.worst(x, floor) > deep) continue;
          if (k < 1) x.jam--;
          else x.calm = CALM;
          return;
        }
      }
    }
    ease(0);
  }

  private worst(x: Fix, floor: number): number {
    const hand = this.hands.find((h) => h.fix === x);
    let deep = hand ? Math.max(...hand.held.map((o) => this.low(o, floor))) : 0;
    for (const t of x.tasks) for (const o of t.pairs) deep = Math.max(deep, this.probe(o) - Math.max(0, o.slack));
    return deep;
  }

  private shove(t: Task): boolean {
    const loose = t.fix.chase > CHASE;
    const most = t.by === "turn" ? BEND : loose ? SHIFT * 2 : SHIFT;
    let spent = 0;
    let moved = false;
    for (let n = 0; n < (loose ? 5 : 3) && spent < most; n++) {
      let worst = 0;
      for (const x of t.pairs) {
        const d = this.probe(x) - Math.max(0, x.slack);
        if (d <= worst) continue;
        worst = d;
        this.pivot.copy(this.hitP);
        this.axis.copy(this.hitN);
      }
      if (worst < 0.03) break;
      const b = t.fix.bone;
      if (t.by === "turn") {
        const step = this.swivel(t.fix, this.pivot, this.axis, worst, most - spent);
        if (!step) break;
        spent += step;
      } else {
        const step = Math.min(worst, most - spent);
        spent += step;
        if (t.by === "lift") this.c.set(0, step, 0);
        else {
          b.parent!.getWorldQuaternion(this.q2);
          this.c.copy(this.axis).applyQuaternion(this.q2.invert()).multiplyScalar(step);
        }
        t.fix.move.add(this.c);
        b.position.add(this.c);
        b.updateMatrixWorld(true);
      }
      moved = true;
    }
    this.bound(t);
    return moved;
  }

  private keepLevel(fix: Fix): void {
    const hand = this.hands.find((x) => x.fix === fix);
    if (!hand) return;
    fix.bone.parent!.getWorldQuaternion(this.q2).invert();
    fix.rest.copy(this.q2).multiply(hand.level);
  }

  solve(root: Bone, floor: number, firm = false): void {
    root.parent?.updateWorldMatrix(true, false);
    this.recall(root, floor, firm);
    for (const x of this.fixes) this.relax(x, floor);
    for (let round = 0; round < 2; round++) {
      let moved = false;
      if (round === 0) this.lift(floor);
      for (const t of this.tasks) {
        if (t.fix.jam < 0) continue;
        this.keepLevel(t.fix);
        if (this.hands.some((x) => x.fix === t.fix)) {
          t.fix.bone.quaternion.copy(t.fix.rest).premultiply(t.fix.turn);
          t.fix.bone.updateMatrixWorld(true);
        }
        if (this.shove(t)) moved = true;
      }
      if (!moved) break;
    }
    this.lift(floor);
    for (const x of this.fixes) {
      const gap = x.shown.angleTo(x.turn);
      const slow = x.calm > 0 && x.calm-- > 0;
      x.shown.slerp(x.turn, slow ? 0.25 : Math.max(x.chase, 1 - LAG / Math.max(LAG, gap)));
      x.slid.lerp(x.move, slow ? 0.25 : x.chase);
      this.keepLevel(x);
      x.bone.quaternion.copy(x.rest).premultiply(x.shown);
      x.bone.position.copy(x.place).add(x.slid);
    }
  }
}

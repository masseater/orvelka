import { Matrix4, Triangle, Vector3 } from "three/webgpu";
import { Cpu } from "../src/ai/cpu.ts";
import { NEUTRAL } from "../src/sim/input.ts";
import { ST, createWorld } from "../src/sim/state.ts";
import { stepWorld } from "../src/sim/world.ts";
import { Actor } from "../src/view/actor.ts";

interface Shell {
  bone: number;
  label: string;
  points: Vector3[];
  tri: Float32Array;
  lo: Vector3;
  hi: Vector3;
}
export interface Clip {
  pair: string;
  parts: string;
  depth: number;
  often: number;
  state: string;
}

function shells(a: Actor): Shell[] {
  const m = a.rig.model;
  const g = m.geometry;
  const pos = g.getAttribute("position");
  const idx = g.getIndex()!.array;
  const names = m.bones.map((b) => b.name);
  const rest = names.map((n) => {
    let at = new Vector3();
    for (let b = m.bones.find((q) => q.name === n); b; b = m.bones.find((q) => q.name === b!.parent)) at = at.add(new Vector3(...b.at));
    return at;
  });
  const owner = new Int32Array(pos.count).fill(-1);
  m.parts.forEach((p, i) => p.armor && owner.fill(i, p.from, p.to));
  const tris: number[][] = m.parts.map(() => []);
  for (let i = 0; i < idx.length; i += 3) {
    const o = owner[idx[i]!]!;
    if (o >= 0) tris[o]!.push(idx[i]!, idx[i + 1]!, idx[i + 2]!);
  }
  const out: Shell[] = [];
  m.parts.forEach((p, i) => {
    if (!p.armor) return;
    const bone = names.indexOf(p.bone);
    const at = (k: number): Vector3 => new Vector3().fromBufferAttribute(pos as never, k).sub(rest[bone]!);
    const seen = new Map<string, Vector3>();
    const keep = (v: Vector3): void => {
      const key = [v.x, v.y, v.z].map((x) => Math.round(x / 0.4)).join();
      if (!seen.has(key)) seen.set(key, v);
    };
    for (let k = 0; k < tris[i]!.length; k += 3) {
      const [a, b, c] = [at(tris[i]![k]!), at(tris[i]![k + 1]!), at(tris[i]![k + 2]!)];
      const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.4));
      for (let q = 0; q <= n; q++) for (let r = 0; r <= n - q; r++) keep(new Vector3().addScaledVector(a, q / n).addScaledVector(b, r / n).addScaledVector(c, (n - q - r) / n));
    }
    const all = [...seen.values()];
    const tri = new Float32Array(tris[i]!.length * 3);
    tris[i]!.forEach((k, n) => at(k).toArray(tri, n * 3));
    const lo = new Vector3(1e9, 1e9, 1e9);
    const hi = new Vector3(-1e9, -1e9, -1e9);
    for (const v of all) {
      lo.min(v);
      hi.max(v);
    }
    out.push({ bone, label: `${p.name || "part"}#${i}`, points: all, tri, lo, hi });
  });
  return out;
}

const face = new Triangle();
const spot = new Vector3();
const RAYS = [[0.0137, 0.9998, 0.0091], [0.9997, 0.0113, 0.0171], [0.0157, 0.0121, 0.9997]];
function enclosed(p: Vector3, s: Shell, d: number[]): boolean {
  const t = s.tri;
  let cross = 0;
  for (let i = 0; i < t.length; i += 9) {
    const ax = t[i]!, ay = t[i + 1]!, az = t[i + 2]!;
    const ex = t[i + 3]! - ax, ey = t[i + 4]! - ay, ez = t[i + 5]! - az;
    const fx = t[i + 6]! - ax, fy = t[i + 7]! - ay, fz = t[i + 8]! - az;
    const hx = d[1]! * fz - d[2]! * fy, hy = d[2]! * fx - d[0]! * fz, hz = d[0]! * fy - d[1]! * fx;
    const det = ex * hx + ey * hy + ez * hz;
    const sx = p.x - ax, sy = p.y - ay, sz = p.z - az;
    if (Math.abs(det) < 1e-12) continue;
    const u = (sx * hx + sy * hy + sz * hz) / det;
    if (u < 0 || u > 1) continue;
    const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex;
    const v = (d[0]! * qx + d[1]! * qy + d[2]! * qz) / det;
    if (v < 0 || u + v > 1) continue;
    if ((fx * qx + fy * qy + fz * qz) / det > 0) cross++;
  }
  return cross % 2 === 1;
}

function depthIn(p: Vector3, s: Shell): number {
  const t = s.tri;
  if (!RAYS.every((d) => enclosed(p, s, d))) return 0;
  let near = 1e9;
  for (let i = 0; i < t.length; i += 9) {
    face.a.fromArray(t, i);
    face.b.fromArray(t, i + 3);
    face.c.fromArray(t, i + 6);
    near = Math.min(near, face.closestPointToPoint(p, spot).distanceTo(p));
  }
  return near;
}

const STATE: Record<number, string> = Object.fromEntries(Object.entries(ST).map(([k, v]) => [v, k]));

export function clips(machine: number, frames = 2400, every = 7): Clip[] {
  const w = createWorld({ stage: 0, seed: 9 + machine, slots: [{ machine, burst: 0 }, null, { machine: machine === 1 ? 0 : 1, burst: 0 }, null] });
  const minds = w.fighters.map((f) => new Cpu(f.slot, 3, 9));
  const f = w.fighters[0]!;
  const actor = new Actor(0, f);
  const parts = shells(actor);
  const names = actor.rig.model.bones.map((b) => b.name);
  const bones = names.map((n) => actor.rig.bones[n]!);
  const found = new Map<string, Clip & { base: number; n: number }>();
  let poses = 0;
  const v = new Vector3();
  const scan = (rest: boolean): void => {
    const world = bones.map((b) => b.matrixWorld);
    const inv = world.map((x) => new Matrix4().copy(x).invert());
    const rel = new Matrix4();
    const best = new Map<string, { d: number; parts: string }>();
    for (const a of parts) for (const b of parts) {
      if (a.bone === b.bone) continue;
      rel.multiplyMatrices(inv[b.bone]!, world[a.bone]!);
      const key = [names[a.bone]!, names[b.bone]!].sort().join("-");
      for (const p of a.points) {
        v.copy(p).applyMatrix4(rel);
        if (v.x < b.lo.x || v.y < b.lo.y || v.z < b.lo.z || v.x > b.hi.x || v.y > b.hi.y || v.z > b.hi.z) continue;
        const d = depthIn(v, b);
        if (d > (best.get(key)?.d ?? 0)) best.set(key, { d, parts: `${names[a.bone]}${a.label}(${p.toArray().map((x) => x.toFixed(1))})>${names[b.bone]}${b.label}(${v.toArray().map((x) => x.toFixed(1))})` });
      }
    }
    for (const [key, x] of best) {
      const e = found.get(key) ?? { pair: key, parts: "", depth: 0, often: 0, state: "", base: 0, n: 0 };
      if (rest) e.base = x.d;
      else {
        if (x.d > 0.3) e.n++;
        if (x.d > e.depth) Object.assign(e, { depth: x.d, parts: x.parts, state: `[${bones[names.indexOf(key.split("-")[0]!)]!.rotation.toArray().slice(0, 3).map((r) => (r as number).toFixed(2))}] ${STATE[f.st]}${f.mk ? `:${f.mk}${f.mStage}` : f.act ? `:${f.act.id}` : ""}` });
      }
      found.set(key, e);
    }
  };
  actor.rig.mesh.updateMatrixWorld(true);
  scan(true);
  for (let i = 0; i < frames && !w.over; i++) {
    stepWorld(w, [0, 1, 2, 3].map((s) => minds.find((m) => m.slot === s)?.think(w) ?? NEUTRAL));
    actor.tick(w, f);
    if (i % every || f.st === ST.dead) continue;
    actor.place(w, f, 1);
    poses++;
    scan(false);
  }
  return [...found.values()].map((e) => ({ pair: e.pair, parts: `${e.parts} rest=${e.base.toFixed(2)}`, depth: +e.depth.toFixed(2), often: +(e.n / poses).toFixed(2), state: e.state })).sort((p, q) => q.depth * q.often - p.depth * p.often);
}

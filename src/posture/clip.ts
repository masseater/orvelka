import { writeFileSync } from "node:fs";
import { Matrix4, Triangle, Vector3 } from "three/webgpu";
import { beforeAll, describe, expect, test } from "vite-plus/test";
import { fold } from "#/mech/index.ts";
import { Actor } from "#/motion/index.ts";
import { ST, createFighter } from "#/sim/index.ts";
import { MACHINES, STAGES, SYSTEM } from "#/tuning/index.ts";
import { exercise } from "./exercise.ts";
import { Seismograph, tremors } from "./tremor.ts";

interface Shell {
  bone: number;
  label: string;
  points: Vector3[];
  tri: Float32Array;
  lo: Vector3;
  hi: Vector3;
  mid: Vector3;
  far: number;
  grids: Grid[];
}
interface Grid {
  d: Vector3;
  u: Vector3;
  v: Vector3;
  lo: [number, number];
  step: [number, number];
  n: number;
  cells: number[][];
}
export interface Clip {
  pair: string;
  parts: string;
  depth: number;
  often: number;
  state: string;
}

const EVERY = 7;
const CALM: Record<string, number> = {
  halyard: 490,
  cutwater: 600,
  bollard: 220,
  kedge: 880,
  fresnel: 380,
  fid: 1300,
  sextant: 420,
  harpoon: 750,
  fender: 780,
  foghorn: 300,
  limpet: 380,
  semaphore: 1050,
  ballast: 680,
  skipjack: 1030,
  outrigger: 380,
  capstan: 420,
  davit: 1710,
};
const RAYS = [
  new Vector3(0.0137, 0.9998, 0.0091),
  new Vector3(0.9997, 0.0113, 0.0171),
  new Vector3(0.0157, 0.0121, 0.9997),
];

function gridOf(tri: Float32Array, d: Vector3): Grid {
  const u = new Vector3(d.y, d.z, d.x).cross(d).normalize();
  const v = d.clone().cross(u).normalize();
  const p = new Vector3();
  const flat = Array.from({ length: tri.length / 3 }, (_, i) => {
    p.fromArray(tri, i * 3);
    return [p.dot(u), p.dot(v)] as const;
  });
  const n = Math.max(1, Math.min(24, Math.ceil(Math.sqrt(tri.length / 18))));
  const lo: [number, number] = [
    Math.min(...flat.map((q) => q[0])),
    Math.min(...flat.map((q) => q[1])),
  ];
  const step: [number, number] = [
    (Math.max(...flat.map((q) => q[0])) - lo[0]) / n + 1e-6,
    (Math.max(...flat.map((q) => q[1])) - lo[1]) / n + 1e-6,
  ];
  const cells: number[][] = Array.from({ length: n * n }, () => []);
  for (let i = 0; i < flat.length; i += 3) {
    const three = [flat[i]!, flat[i + 1]!, flat[i + 2]!];
    const span = (k: 0 | 1): [number, number] => [
      Math.floor((Math.min(...three.map((q) => q[k])) - lo[k]) / step[k]),
      Math.floor((Math.max(...three.map((q) => q[k])) - lo[k]) / step[k]),
    ];
    const [x0, x1] = span(0);
    const [y0, y1] = span(1);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) cells[y * n + x]!.push(i * 3);
  }
  return { d, u, v, lo, step, n, cells };
}

function shells(a: Actor): Shell[] {
  const m = a.rig.model;
  const g = m.solid;
  const pos = g.getAttribute("position");
  const idx = g.getIndex()!.array;
  const names = m.bones.map((b) => b.name);
  const rest = names.map((n) => {
    let at = new Vector3();
    for (
      let b = m.bones.find((q) => q.name === n);
      b;
      b = m.bones.find((q) => q.name === b!.parent)
    )
      at = at.add(new Vector3(...b.at));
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
    const at = (k: number): Vector3 =>
      new Vector3().fromBufferAttribute(pos as never, k).sub(rest[bone]!);
    const seen = new Map<string, Vector3>();
    const keep = (v: Vector3): void => {
      const key = [v.x, v.y, v.z].map((x) => Math.round(x / 0.4)).join();
      if (!seen.has(key)) seen.set(key, v);
    };
    for (let k = 0; k < tris[i]!.length; k += 3) {
      const [a, b, c] = [at(tris[i]![k]!), at(tris[i]![k + 1]!), at(tris[i]![k + 2]!)];
      const n = Math.max(
        1,
        Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.4),
      );
      for (let q = 0; q <= n; q++)
        for (let r = 0; r <= n - q; r++)
          keep(
            new Vector3()
              .addScaledVector(a, q / n)
              .addScaledVector(b, r / n)
              .addScaledVector(c, (n - q - r) / n),
          );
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
    const mid = lo.clone().add(hi).multiplyScalar(0.5);
    out.push({
      bone,
      label: `${p.name || "part"}#${i}`,
      points: all,
      tri,
      lo,
      hi,
      mid,
      far: mid.distanceTo(hi),
      grids: RAYS.map((d) => gridOf(tri, d)),
    });
  });
  return out;
}

const face = new Triangle();
const spot = new Vector3();
function enclosed(p: Vector3, t: Float32Array, g: Grid): boolean {
  const cx = Math.floor((p.dot(g.u) - g.lo[0]) / g.step[0]);
  const cy = Math.floor((p.dot(g.v) - g.lo[1]) / g.step[1]);
  if (cx < 0 || cy < 0 || cx >= g.n || cy >= g.n) return false;
  const { x: dx, y: dy, z: dz } = g.d;
  let cross = 0;
  for (const i of g.cells[cy * g.n + cx]!) {
    const ax = t[i]!,
      ay = t[i + 1]!,
      az = t[i + 2]!;
    const ex = t[i + 3]! - ax,
      ey = t[i + 4]! - ay,
      ez = t[i + 5]! - az;
    const fx = t[i + 6]! - ax,
      fy = t[i + 7]! - ay,
      fz = t[i + 8]! - az;
    const hx = dy * fz - dz * fy,
      hy = dz * fx - dx * fz,
      hz = dx * fy - dy * fx;
    const det = ex * hx + ey * hy + ez * hz;
    const sx = p.x - ax,
      sy = p.y - ay,
      sz = p.z - az;
    if (Math.abs(det) < 1e-12) continue;
    const u = (sx * hx + sy * hy + sz * hz) / det;
    if (u < 0 || u > 1) continue;
    const qx = sy * ez - sz * ey,
      qy = sz * ex - sx * ez,
      qz = sx * ey - sy * ex;
    const v = (dx * qx + dy * qy + dz * qz) / det;
    if (v < 0 || u + v > 1) continue;
    if ((fx * qx + fy * qy + fz * qz) / det > 0) cross++;
  }
  return cross % 2 === 1;
}

function depthIn(p: Vector3, s: Shell): number {
  const t = s.tri;
  if (!s.grids.every((g) => enclosed(p, t, g))) return 0;
  let near = 1e9;
  for (let i = 0; i < t.length; i += 9) {
    face.a.fromArray(t, i);
    face.b.fromArray(t, i + 3);
    face.c.fromArray(t, i + 6);
    near = Math.min(near, face.closestPointToPoint(p, spot).distanceTo(p));
  }
  return near;
}

function drill(machine: number): { clips: Clip[]; shake: number } {
  const actor = new Actor(0, createFighter(0, { machine, burst: 0 }, STAGES[0]!));
  const needle = new Seismograph(MACHINES[machine]!.id);
  const parts = shells(actor);
  const names = actor.rig.model.bones.map((b) => b.name);
  let bones = names.map((n) => actor.rig.bones[n]!);
  const found = new Map<string, Clip & { base: number; n: number }>();
  const nest = new Map<string, number>();
  let poses = 0;
  const v = new Vector3();
  const scan = (at: string, kind: "rest" | "nest" | "human" | "craft"): void => {
    const world = bones.map((b) => b.matrixWorld);
    const inv = world.map((x) => new Matrix4().copy(x).invert());
    const rel = new Matrix4();
    const best = new Map<string, { d: number; parts: string }>();
    const mid = new Map(parts.map((q) => [q, q.mid.clone().applyMatrix4(world[q.bone]!)]));
    const far = new Map(parts.map((q) => [q, q.far * world[q.bone]!.getMaxScaleOnAxis()]));
    for (const a of parts)
      for (const b of parts) {
        if (a.bone === b.bone || mid.get(a)!.distanceTo(mid.get(b)!) > far.get(a)! + far.get(b)!)
          continue;
        rel.multiplyMatrices(inv[b.bone]!, world[a.bone]!);
        const key = [names[a.bone]!, names[b.bone]!].sort().join("-");
        for (const p of a.points) {
          v.copy(p).applyMatrix4(rel);
          if (
            v.x < b.lo.x ||
            v.y < b.lo.y ||
            v.z < b.lo.z ||
            v.x > b.hi.x ||
            v.y > b.hi.y ||
            v.z > b.hi.z
          )
            continue;
          const d = depthIn(v, b);
          if (d > (best.get(key)?.d ?? 0))
            best.set(key, {
              d,
              parts: `${names[a.bone]}${a.label}(${p.toArray().map((x) => x.toFixed(1))})>${names[b.bone]}${b.label}(${v.toArray().map((x) => x.toFixed(1))})`,
            });
        }
      }
    for (const [key, x] of best) {
      if (kind === "nest") nest.set(key, x.d);
      if (kind === "nest" || (kind === "craft" && x.d < (nest.get(key) ?? 0) + 0.25)) continue;
      const e = found.get(key) ?? {
        pair: key,
        parts: "",
        depth: 0,
        often: 0,
        state: "",
        base: 0,
        n: 0,
      };
      if (kind === "rest") e.base = x.d;
      else {
        if (x.d > 0.3) e.n++;
        if (x.d > e.depth)
          Object.assign(e, {
            depth: x.d,
            parts: x.parts,
            state: `[${bones[names.indexOf(key.split("-")[0]!)]!.rotation.toArray()
              .slice(0, 3)
              .map((r) => (r as number).toFixed(2))}] ${at}`,
          });
      }
      found.set(key, e);
    }
  };
  actor.rig.mesh.updateMatrixWorld(true);
  scan("", "rest");
  if (actor.rig.model.craft) {
    fold(actor.rig.model, 1, actor.rig.bones);
    actor.rig.mesh.updateMatrixWorld(true);
    scan("", "nest");
  }
  exercise(machine, (w, f, beat, n, live) => {
    if (n < 0) return;
    needle.take(w, f, beat, n, live);
    const { slung } = live.motion;
    const swapping = slung > 0 && slung < 1;
    if (
      !n ||
      (n % EVERY && !swapping) ||
      f.state === ST.dead ||
      (f.fold > 0 && f.fold < SYSTEM.morph.foldFrames)
    )
      return;
    poses++;
    bones = names.map((b) => live.rig.bones[b]!);
    scan(
      `${beat} ${f.meleeKey ? `${f.meleeKey}${f.meleeStage}@` : ""}${f.action || f.meleeKey ? f.moveFrame : f.stateFrame}`,
      f.fold ? "craft" : "human",
    );
  });
  const list = [...found.values()].map((e) => ({
    pair: e.pair,
    parts: `${e.parts} rest=${e.base.toFixed(2)}`,
    depth: +e.depth.toFixed(2),
    often: +(e.n / poses).toFixed(2),
    state: e.state,
  }));
  return {
    clips: list.sort((p, q) => q.depth * q.often - p.depth * p.often),
    shake: needle.read().shake,
  };
}

export const drills = (cost: number): void => {
  const list = MACHINES.flatMap((m, i) =>
    m.cost === cost && !m.draft ? [[m.name, m.id, i] as const] : [],
  );
  describe.each(list)("%s の演習", (_, id, i) => {
    let seen: ReturnType<typeof drill>;
    beforeAll(() => {
      seen = drill(i);
    }, 120000);
    test("装甲と武器は、どの姿勢でも0.7(全高の約4%)より深くめり込まず、0.45を超えるのは全姿勢の2%まで", () => {
      if (process.env.CLIP)
        writeFileSync(
          `${process.env.CLIP}/${id}.json`,
          JSON.stringify(
            seen.clips.filter((c) => c.depth > 0.3),
            null,
            1,
          ),
        );
      const over = seen.clips.filter((c) => c.depth > 0.7 || (c.depth > 0.45 && c.often > 0.02));
      expect(over.map((c) => `${c.pair} ${c.depth} ${c.often} ${c.state}`)).toEqual([]);
    });
    test("どの部位も、細かく震えない", () => {
      const over =
        seen.shake > CALM[id]!
          ? [
              `${seen.shake.toFixed(0)} > ${CALM[id]}`,
              ...tremors(i)
                .rows.slice(0, 12)
                .map(
                  (r) => `${r.bone} ${r.size.toFixed(2)} ${r.layer} ${r.beat} ${r.from}-${r.to}`,
                ),
            ]
          : [];
      expect(over).toEqual([]);
    }, 120000);
  });
};

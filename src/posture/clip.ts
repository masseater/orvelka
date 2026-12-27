import { writeFileSync } from "node:fs";
import { Matrix4, Triangle, Vector3 } from "three/webgpu";
import { beforeAll, describe, expect, test } from "vite-plus/test";
import { fold } from "#/mech/index.ts";
import { Actor } from "#/motion/index.ts";
import { ST, createFighter } from "#/sim/index.ts";
import { MACHINES, STAGES, SYSTEM } from "#/tuning/index.ts";
import { exercise } from "./exercise.ts";
import { Seismograph, tremors } from "./tremor.ts";

interface Grid {
  dx: number;
  dy: number;
  dz: number;
  ux: number;
  uy: number;
  uz: number;
  vx: number;
  vy: number;
  vz: number;
  lo0: number;
  lo1: number;
  invStep0: number;
  invStep1: number;
  n: number;
  cells: number[][];
}

interface Shell {
  bone: number;
  label: string;
  points: Float32Array;
  tri: Float32Array;
  loX: number;
  loY: number;
  loZ: number;
  hiX: number;
  hiY: number;
  hiZ: number;
  cx: number;
  cy: number;
  cz: number;
  hx: number;
  hy: number;
  hz: number;
  far: number;
  grids: Grid[];
}

interface FloorBone {
  boneIdx: number;
  name: string;
  pts: Float32Array;
  cx: number;
  cy: number;
  cz: number;
  hx: number;
  hy: number;
  hz: number;
}

export interface Clip {
  pair: string;
  parts: string;
  depth: number;
  often: number;
  state: string;
}

const EVERY = 7;
const LYING = [ST.dead, ST.down, ST.getUp, ST.knock, ST.ukemi] as number[];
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
  const count = tri.length / 3;
  const fu = new Float64Array(count);
  const fv = new Float64Array(count);
  let [minU, maxU, minV, maxV] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < count; i++) {
    const px = tri[i * 3]!;
    const py = tri[i * 3 + 1]!;
    const pz = tri[i * 3 + 2]!;
    const qu = px * u.x + py * u.y + pz * u.z;
    const qv = px * v.x + py * v.y + pz * v.z;
    fu[i] = qu;
    fv[i] = qv;
    if (qu < minU) minU = qu;
    if (qu > maxU) maxU = qu;
    if (qv < minV) minV = qv;
    if (qv > maxV) maxV = qv;
  }
  const n = Math.max(1, Math.min(24, Math.ceil(Math.sqrt(tri.length / 18))));
  const invStep0 = 1 / ((maxU - minU) / n + 1e-6);
  const invStep1 = 1 / ((maxV - minV) / n + 1e-6);
  const cells: number[][] = Array.from({ length: n * n }, () => []);
  for (let i = 0; i < count; i += 3) {
    const x0 = Math.floor((Math.min(fu[i]!, fu[i + 1]!, fu[i + 2]!) - minU) * invStep0);
    const x1 = Math.floor((Math.max(fu[i]!, fu[i + 1]!, fu[i + 2]!) - minU) * invStep0);
    const y0 = Math.floor((Math.min(fv[i]!, fv[i + 1]!, fv[i + 2]!) - minV) * invStep1);
    const y1 = Math.floor((Math.max(fv[i]!, fv[i + 1]!, fv[i + 2]!) - minV) * invStep1);
    const triOffset = i * 3;
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) cells[y * n + x]!.push(triOffset);
  }
  return {
    dx: d.x,
    dy: d.y,
    dz: d.z,
    ux: u.x,
    uy: u.y,
    uz: u.z,
    vx: v.x,
    vy: v.y,
    vz: v.z,
    lo0: minU,
    lo1: minV,
    invStep0,
    invStep1,
    n,
    cells,
  };
}

function geometryData(a: Actor): { parts: Shell[]; floorBones: FloorBone[] } {
  const m = a.rig.model;
  const g = m.solid;
  const pos = g.getAttribute("position");
  const idx = g.getIndex()!.array;
  const names = m.bones.map((b) => b.name);
  const rest = names.map((n) => {
    const at = new Vector3();
    for (
      let b = m.bones.find((q) => q.name === n);
      b;
      b = m.bones.find((q) => q.name === b!.parent)
    )
      at.add(new Vector3(...b.at));
    return at;
  });
  const owner = new Int32Array(pos.count).fill(-1);
  m.parts.forEach((p, i) => p.armor && owner.fill(i, p.from, p.to));
  const tris: number[][] = m.parts.map(() => []);
  for (let i = 0; i < idx.length; i += 3) {
    const o = owner[idx[i]!]!;
    if (o >= 0) tris[o]!.push(idx[i]!, idx[i + 1]!, idx[i + 2]!);
  }
  const parts: Shell[] = [];
  const floorBuckets = new Map<string, number[]>();
  m.parts.forEach((p, i) => {
    if (!p.armor) return;
    const bone = names.indexOf(p.bone);
    const rBone = rest[bone]!;
    const bucket = floorBuckets.get(p.bone) ?? [];
    for (let k = p.from; k < p.to; k += 5) {
      bucket.push(pos.getX(k) - rBone.x, pos.getY(k) - rBone.y, pos.getZ(k) - rBone.z);
    }
    floorBuckets.set(p.bone, bucket);

    const seen = new Map<string, [number, number, number]>();
    const keep = (x: number, y: number, z: number): void => {
      const key = `${Math.round(x / 0.4)},${Math.round(y / 0.4)},${Math.round(z / 0.4)}`;
      if (!seen.has(key)) seen.set(key, [x, y, z]);
    };
    const triList = tris[i]!;
    const tri = new Float32Array(triList.length * 3);
    for (let k = 0; k < triList.length; k++) {
      const vi = triList[k]!;
      tri[k * 3] = pos.getX(vi) - rBone.x;
      tri[k * 3 + 1] = pos.getY(vi) - rBone.y;
      tri[k * 3 + 2] = pos.getZ(vi) - rBone.z;
    }
    for (let k = 0; k < tri.length; k += 9) {
      const ax = tri[k]!,
        ay = tri[k + 1]!,
        az = tri[k + 2]!;
      const bx = tri[k + 3]!,
        by = tri[k + 4]!,
        bz = tri[k + 5]!;
      const cx = tri[k + 6]!,
        cy = tri[k + 7]!,
        cz = tri[k + 8]!;
      const dab = Math.hypot(ax - bx, ay - by, az - bz);
      const dbc = Math.hypot(bx - cx, by - cy, bz - cz);
      const dca = Math.hypot(cx - ax, cy - ay, cz - az);
      const n = Math.max(1, Math.ceil(Math.max(dab, dbc, dca) / 0.4));
      for (let q = 0; q <= n; q++)
        for (let r = 0; r <= n - q; r++) {
          const wa = q / n;
          const wb = r / n;
          const wc = 1 - wa - wb;
          keep(
            ax * wa + bx * wb + cx * wc,
            ay * wa + by * wb + cy * wc,
            az * wa + bz * wb + cz * wc,
          );
        }
    }
    const points = new Float32Array(seen.size * 3);
    let idxP = 0;
    for (const [x, y, z] of seen.values()) {
      points[idxP++] = x;
      points[idxP++] = y;
      points[idxP++] = z;
    }
    const b = boundsOf(points);
    parts.push({
      bone,
      label: `${p.name || "part"}#${i}`,
      points,
      tri,
      ...b,
      far: Math.hypot(b.hx, b.hy, b.hz),
      grids: RAYS.map((d) => gridOf(tri, d)),
    });
  });

  const floorBones: FloorBone[] = [];
  for (const [name, list] of floorBuckets) {
    const pts = new Float32Array(list);
    const { cx, cy, cz, hx, hy, hz } = boundsOf(pts);
    floorBones.push({
      boneIdx: names.indexOf(name),
      name,
      pts,
      cx,
      cy,
      cz,
      hx,
      hy,
      hz,
    });
  }
  return { parts, floorBones };
}

function boundsOf(pts: Float32Array) {
  let [loX, loY, loZ, hiX, hiY, hiZ] = [
    Infinity,
    Infinity,
    Infinity,
    -Infinity,
    -Infinity,
    -Infinity,
  ];
  for (let k = 0; k < pts.length; k += 3) {
    const x = pts[k]!,
      y = pts[k + 1]!,
      z = pts[k + 2]!;
    if (x < loX) loX = x;
    if (y < loY) loY = y;
    if (z < loZ) loZ = z;
    if (x > hiX) hiX = x;
    if (y > hiY) hiY = y;
    if (z > hiZ) hiZ = z;
  }
  return {
    loX,
    loY,
    loZ,
    hiX,
    hiY,
    hiZ,
    cx: (loX + hiX) * 0.5,
    cy: (loY + hiY) * 0.5,
    cz: (loZ + hiZ) * 0.5,
    hx: (hiX - loX) * 0.5,
    hy: (hiY - loY) * 0.5,
    hz: (hiZ - loZ) * 0.5,
  };
}

function cellIndex(px: number, py: number, pz: number, g: Grid): number {
  const cx = Math.floor((px * g.ux + py * g.uy + pz * g.uz - g.lo0) * g.invStep0);
  const cy = Math.floor((px * g.vx + py * g.vy + pz * g.vz - g.lo1) * g.invStep1);
  if (cx < 0 || cy < 0 || cx >= g.n || cy >= g.n) return -1;
  return cy * g.n + cx;
}

function enclosedCell(
  px: number,
  py: number,
  pz: number,
  t: Float32Array,
  g: Grid,
  cellIdx: number,
): boolean {
  const { dx, dy, dz } = g;
  let cross = 0;
  for (const i of g.cells[cellIdx]!) {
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
    if (det > -1e-12 && det < 1e-12) continue;
    const invDet = 1 / det;
    const sx = px - ax,
      sy = py - ay,
      sz = pz - az;
    const u = (sx * hx + sy * hy + sz * hz) * invDet;
    if (u < 0 || u > 1) continue;
    const qx = sy * ez - sz * ey,
      qy = sz * ex - sx * ez,
      qz = sx * ey - sy * ex;
    const v = (dx * qx + dy * qy + dz * qz) * invDet;
    if (v < 0 || u + v > 1) continue;
    if ((fx * qx + fy * qy + fz * qz) * invDet > 0) cross++;
  }
  return (cross & 1) === 1;
}

const face = new Triangle();
const spotIn = new Vector3();
const spotOut = new Vector3();

function depthIn(px: number, py: number, pz: number, s: Shell, minNeeded: number): number {
  const t = s.tri;
  const g0 = s.grids[0]!;
  const c0 = cellIndex(px, py, pz, g0);
  if (c0 < 0 || !enclosedCell(px, py, pz, t, g0, c0)) return 0;
  const g1 = s.grids[1]!;
  const c1 = cellIndex(px, py, pz, g1);
  if (c1 < 0 || !enclosedCell(px, py, pz, t, g1, c1)) return 0;
  const g2 = s.grids[2]!;
  const c2 = cellIndex(px, py, pz, g2);
  if (c2 < 0 || !enclosedCell(px, py, pz, t, g2, c2)) return 0;

  spotIn.set(px, py, pz);
  const threshSq = minNeeded * minNeeded;
  let nearSq = Infinity;
  const checkTri = (i: number): boolean => {
    face.a.set(t[i]!, t[i + 1]!, t[i + 2]!);
    face.b.set(t[i + 3]!, t[i + 4]!, t[i + 5]!);
    face.c.set(t[i + 6]!, t[i + 7]!, t[i + 8]!);
    const dSq = face.closestPointToPoint(spotIn, spotOut).distanceToSquared(spotIn);
    if (dSq < nearSq) {
      nearSq = dSq;
      if (nearSq <= threshSq) return false;
    }
    return true;
  };
  for (const i of g0.cells[c0]!) if (!checkTri(i)) return 0;
  for (const i of g1.cells[c1]!) if (!checkTri(i)) return 0;
  for (const i of g2.cells[c2]!) if (!checkTri(i)) return 0;
  for (let i = 0; i < t.length; i += 9) if (!checkTri(i)) return 0;
  return Math.sqrt(nearSq);
}

function drill(machine: number): { clips: Clip[]; shake: number; sunk: string[] } {
  const actor = new Actor(0, createFighter(0, { machine, burst: 0 }, STAGES[0]!));
  const needle = new Seismograph(MACHINES[machine]!.id);
  const { parts, floorBones } = geometryData(actor);
  const names = actor.rig.model.bones.map((b) => b.name);
  let bones = names.map((n) => actor.rig.bones[n]!);
  const inv = names.map(() => new Matrix4());
  const midX = new Float64Array(parts.length);
  const midY = new Float64Array(parts.length);
  const midZ = new Float64Array(parts.length);
  const farArr = new Float64Array(parts.length);
  const pairKeys = Array.from({ length: parts.length }, (_, ai) =>
    Array.from({ length: parts.length }, (_, bi) =>
      [names[parts[ai]!.bone]!, names[parts[bi]!.bone]!].sort().join("-"),
    ),
  );
  const found = new Map<string, Clip & { base: number; n: number }>();
  const nest = new Map<string, number>();
  const rel = new Matrix4();
  let poses = 0;

  const scan = (at: string, kind: "rest" | "nest" | "human" | "craft"): void => {
    for (let i = 0; i < bones.length; i++) inv[i]!.copy(bones[i]!.matrixWorld).invert();
    for (let i = 0; i < parts.length; i++) {
      const q = parts[i]!;
      const b = bones[q.bone]!;
      const e = b.matrixWorld.elements;
      midX[i] = e[0]! * q.cx + e[4]! * q.cy + e[8]! * q.cz + e[12]!;
      midY[i] = e[1]! * q.cx + e[5]! * q.cy + e[9]! * q.cz + e[13]!;
      midZ[i] = e[2]! * q.cx + e[6]! * q.cy + e[10]! * q.cz + e[14]!;
      farArr[i] = q.far * b.matrixWorld.getMaxScaleOnAxis();
    }
    const best = new Map<string, { d: number; parts: string }>();
    for (let ai = 0; ai < parts.length; ai++) {
      const a = parts[ai]!;
      if (bones[a.bone]!.scale.x < 0.5) continue;
      const wa = bones[a.bone]!.matrixWorld;
      const ax = midX[ai]!,
        ay = midY[ai]!,
        az = midZ[ai]!,
        af = farArr[ai]!;
      const pts = a.points;
      for (let bi = 0; bi < parts.length; bi++) {
        const b = parts[bi]!;
        if (a.bone === b.bone || bones[b.bone]!.scale.x < 0.5) continue;
        const r = af + farArr[bi]!;
        const dx = ax - midX[bi]!;
        const dy = ay - midY[bi]!;
        const dz = az - midZ[bi]!;
        if (dx * dx + dy * dy + dz * dz > r * r) continue;
        rel.multiplyMatrices(inv[b.bone]!, wa);
        const e = rel.elements;
        const m0 = e[0]!,
          m1 = e[1]!,
          m2 = e[2]!,
          m4 = e[4]!,
          m5 = e[5]!,
          m6 = e[6]!,
          m8 = e[8]!,
          m9 = e[9]!,
          m10 = e[10]!,
          m12 = e[12]!,
          m13 = e[13]!,
          m14 = e[14]!;
        const rx = m0 * a.cx + m4 * a.cy + m8 * a.cz + m12;
        const ry = m1 * a.cx + m5 * a.cy + m9 * a.cz + m13;
        const rz = m2 * a.cx + m6 * a.cy + m10 * a.cz + m14;
        const ex = Math.abs(m0) * a.hx + Math.abs(m4) * a.hy + Math.abs(m8) * a.hz;
        const ey = Math.abs(m1) * a.hx + Math.abs(m5) * a.hy + Math.abs(m9) * a.hz;
        const ez = Math.abs(m2) * a.hx + Math.abs(m6) * a.hy + Math.abs(m10) * a.hz;
        if (
          rx + ex < b.loX ||
          rx - ex > b.hiX ||
          ry + ey < b.loY ||
          ry - ey > b.hiY ||
          rz + ez < b.loZ ||
          rz - ez > b.hiZ
        )
          continue;
        const key = pairKeys[ai]![bi]!;
        let curBest = best.get(key)?.d ?? 0;
        for (let k = 0; k < pts.length; k += 3) {
          const px = pts[k]!,
            py = pts[k + 1]!,
            pz = pts[k + 2]!;
          const vx = m0 * px + m4 * py + m8 * pz + m12;
          if (vx < b.loX || vx > b.hiX) continue;
          const vy = m1 * px + m5 * py + m9 * pz + m13;
          if (vy < b.loY || vy > b.hiY) continue;
          const vz = m2 * px + m6 * py + m10 * pz + m14;
          if (vz < b.loZ || vz > b.hiZ) continue;
          const d = depthIn(vx, vy, vz, b, curBest);
          if (d > curBest) {
            curBest = d;
            best.set(key, {
              d,
              parts: `${names[a.bone]}${a.label}(${px.toFixed(1)},${py.toFixed(1)},${pz.toFixed(1)})>${names[b.bone]}${b.label}(${vx.toFixed(1)},${vy.toFixed(1)},${vz.toFixed(1)})`,
            });
          }
        }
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

  let floorPoses = 0;
  const sunkCount = new Map<string, number>();
  const worst = new Map<string, { deep: number; state: string }>();

  exercise(machine, (w, f, beat, n, live) => {
    if (n < 0) return;
    needle.take(w, f, beat, n, live);
    const { slung } = live.motion;
    const swapping = slung > 0 && slung < 1;
    bones = names.map((b) => live.rig.bones[b]!);
    if (
      n &&
      (!(n % EVERY) || swapping) &&
      f.state !== ST.dead &&
      !(f.fold > 0 && f.fold < SYSTEM.morph.foldFrames)
    ) {
      poses++;
      scan(
        `${beat} ${f.meleeKey ? `${f.meleeKey}${f.meleeStage}@` : ""}${f.action || f.meleeKey ? f.moveFrame : f.stateFrame}`,
        f.fold ? "craft" : "human",
      );
    }
    if (n % 5 || !f.grounded || LYING.includes(f.state)) return;
    floorPoses++;
    const floor = live.rig.mesh.position.y;
    for (const fb of floorBones) {
      const bone = bones[fb.boneIdx]!;
      if (bone.scale.x < 0.5) continue;
      const e = bone.matrixWorld.elements;
      const m1 = e[1]!,
        m5 = e[5]!,
        m9 = e[9]!,
        m13 = e[13]!;
      const lowerY =
        m1 * fb.cx +
        m5 * fb.cy +
        m9 * fb.cz +
        m13 -
        (Math.abs(m1) * fb.hx + Math.abs(m5) * fb.hy + Math.abs(m9) * fb.hz);
      if (floor - lowerY <= 0.7) continue;
      const pts = fb.pts;
      let maxD = 0;
      for (let k = 0; k < pts.length; k += 3) {
        const d = floor - (m1 * pts[k]! + m5 * pts[k + 1]! + m9 * pts[k + 2]! + m13);
        if (d > maxD) maxD = d;
      }
      if (maxD > 0.7) sunkCount.set(fb.name, (sunkCount.get(fb.name) ?? 0) + 1);
      if (maxD > (worst.get(fb.name)?.deep ?? 0)) {
        worst.set(fb.name, {
          deep: +maxD.toFixed(2),
          state: `${beat} ${f.action || f.meleeKey ? f.moveFrame : f.stateFrame}`,
        });
      }
    }
  });

  const list = [...found.values()].map((e) => ({
    pair: e.pair,
    parts: `${e.parts} rest=${e.base.toFixed(2)}`,
    depth: +e.depth.toFixed(2),
    often: +(e.n / poses).toFixed(2),
    state: e.state,
  }));
  const sunk = [...worst]
    .filter(([b, x]) => x.deep > 0.7 && (sunkCount.get(b) ?? 0) / floorPoses > 0.02)
    .map(
      ([b, x]) => `${b} ${x.deep} ${((sunkCount.get(b) ?? 0) / floorPoses).toFixed(2)} ${x.state}`,
    );
  return {
    clips: list.sort((p, q) => q.depth * q.often - p.depth * p.often),
    shake: needle.read().shake,
    sunk,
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
    test("装甲と武器は、立っているあいだ床に0.7より深く沈まない", () => {
      expect(seen.sunk).toEqual([]);
    });
  });
};

import { SYSTEM } from "../tuning.ts";
import { clamp, cos, len2, sin } from "./math.ts";

export type Solid =
  | { t: "box"; x: number; z: number; hx: number; hz: number; yaw: number; y0: number; y1: number; tag: string }
  | { t: "cyl"; x: number; z: number; r: number; y0: number; y1: number; tag: string }
  | { t: "ramp"; x: number; z: number; hx: number; hz: number; yaw: number; h0: number; h1: number; tag: string }
  | { t: "hill"; x: number; z: number; r: number; h: number; tag: string };

export interface Stage {
  id: string;
  name: string;
  kana: string;
  note: string;
  half: number;
  solids: Solid[];
  spawns: [number, number, number][];
}

const box = (tag: string, x: number, z: number, hx: number, hz: number, y1: number, yaw = 0, y0 = 0): Solid => ({ t: "box", tag, x, z, hx, hz, y1, yaw, y0 });
const cyl = (tag: string, x: number, z: number, r: number, y1: number, y0 = 0): Solid => ({ t: "cyl", tag, x, z, r, y1, y0 });
const ramp = (tag: string, x: number, z: number, hx: number, hz: number, h0: number, h1: number, yaw = 0): Solid => ({ t: "ramp", tag, x, z, hx, hz, h0, h1, yaw });
const hill = (tag: string, x: number, z: number, r: number, h: number): Solid => ({ t: "hill", tag, x, z, r, h });

const SPAWNS: [number, number, number][] = [
  [-22, 78, Math.PI],
  [22, 78, Math.PI],
  [-22, -78, 0],
  [22, -78, 0],
];

export const STAGES: readonly Stage[] = [
  {
    id: "saltpan", name: "SALTPAN", kana: "塩の原", note: "見通しがよく、船骸の陰だけが着地を隠す", half: 235, spawns: SPAWNS,
    solids: [
      box("hull", -84, 6, 13, 46, 26, 0.36),
      box("hull", 92, -18, 12, 34, 20, -0.5),
      box("deck", 0, 0, 20, 9, 7.5, 0.18),
      cyl("saltstack", -56, 130, 9, 24),
      cyl("saltstack", 44, 74, 7, 17),
      cyl("saltstack", 56, -130, 9, 24),
      cyl("saltstack", -46, -76, 7, 17),
      cyl("saltstack", 158, 92, 11, 32),
      cyl("saltstack", -160, -96, 11, 32),
      hill("dune", 130, -130, 62, 13),
      hill("dune", -134, 132, 62, 13),
      hill("dune", -10, -186, 56, 10),
      hill("dune", 14, 190, 56, 10),
    ],
  },
  {
    id: "drydock", name: "DRYDOCK", kana: "空の船渠", note: "両岸が高い。上から撃つか、底で隠れるか", half: 215,
    spawns: [[-22, 84, Math.PI], [22, 84, Math.PI], [-22, -84, 0], [22, -84, 0]],
    solids: [
      box("quay", -128, 42, 58, 74, 15),
      box("quay", 128, -42, 58, 74, 15),
      ramp("ramp", -128, -52, 26, 20, 0, 15),
      ramp("ramp", 128, 52, 26, 20, 15, 0),
      ramp("ramp", -56, 74, 14, 18, 15, 0, Math.PI / 2),
      ramp("ramp", 56, -74, 14, 18, 15, 0, -Math.PI / 2),
      box("block", -18, 34, 7, 12, 11),
      box("block", 18, -34, 7, 12, 11),
      box("block", 0, 0, 6, 6, 6.5, 0.78),
      box("gantry", -44, -8, 4.5, 4.5, 48),
      box("gantry", 44, 8, 4.5, 4.5, 48),
      box("container", -150, 66, 16, 7, 28, 0.2, 15),
      box("container", 150, -66, 16, 7, 28, 0.2, 15),
      box("container", 74, 120, 18, 8, 13, 0.3),
      box("container", -74, -120, 18, 8, 13, 0.3),
      cyl("bollard", -104, -28, 5, 21, 15),
      cyl("bollard", 104, 28, 5, 21, 15),
    ],
  },
  {
    id: "whalefall", name: "WHALEFALL", kana: "鯨の丘", note: "起伏が射線を切る。肋骨の内側は狭い", half: 225, spawns: SPAWNS,
    solids: [
      hill("mound", 0, 0, 66, 19),
      hill("mound", 116, 74, 78, 24),
      hill("mound", -116, -74, 78, 24),
      hill("mound", -104, 112, 52, 12),
      hill("mound", 104, -112, 52, 12),
      cyl("rib", -34, 32, 3.6, 38), cyl("rib", 34, 32, 3.6, 38),
      cyl("rib", -39, 11, 3.8, 42), cyl("rib", 39, 11, 3.8, 42),
      cyl("rib", -39, -11, 3.8, 42), cyl("rib", 39, -11, 3.8, 42),
      cyl("rib", -34, -32, 3.6, 38), cyl("rib", 34, -32, 3.6, 38),
      box("skull", 0, 150, 17, 13, 21, 0.1),
      box("vertebra", 0, -150, 12, 10, 14, 0.3),
      box("vertebra", -168, 24, 10, 14, 15, 0.5),
      box("vertebra", 168, -24, 10, 14, 15, 0.5),
    ],
  },
];

function local(s: { x: number; z: number; yaw: number }, x: number, z: number): [number, number] {
  const c = cos(s.yaw);
  const n = sin(s.yaw);
  const dx = x - s.x;
  const dz = z - s.z;
  return [dx * c - dz * n, dx * n + dz * c];
}

export function hillHeight(s: Extract<Solid, { t: "hill" }>, x: number, z: number): number {
  const dx = x - s.x;
  const dz = z - s.z;
  const q = 1 - (dx * dx + dz * dz) / (s.r * s.r);
  return q > 0 ? s.h * q * q : 0;
}

function rampHeight(s: Extract<Solid, { t: "ramp" }>, x: number, z: number): number {
  const [lx, lz] = local(s, x, z);
  if (Math.abs(lx) > s.hx || Math.abs(lz) > s.hz) return 0;
  return s.h0 + ((s.h1 - s.h0) * (lz + s.hz)) / (2 * s.hz);
}

export function surfaceAt(stage: Stage, x: number, z: number): number {
  let h = 0;
  for (const s of stage.solids) {
    if (s.t === "hill") h = Math.max(h, hillHeight(s, x, z));
    else if (s.t === "ramp") h = Math.max(h, rampHeight(s, x, z));
  }
  return h;
}

export function groundAt(stage: Stage, x: number, z: number, y: number): number {
  let h = surfaceAt(stage, x, z);
  const limit = y + SYSTEM.body.stepUp;
  for (const s of stage.solids) {
    if (s.t === "box") {
      if (s.y1 > limit || s.y1 <= h) continue;
      const [lx, lz] = local(s, x, z);
      if (Math.abs(lx) <= s.hx + 1 && Math.abs(lz) <= s.hz + 1) h = s.y1;
    } else if (s.t === "cyl") {
      if (s.y1 > limit || s.y1 <= h) continue;
      if (len2(x - s.x, z - s.z) <= s.r + 1) h = s.y1;
    }
  }
  return h;
}

export function pushOut(stage: Stage, p: { x: number; y: number; z: number; vx: number; vz: number }, climb = false): void {
  const r = SYSTEM.body.radius;
  for (const s of stage.solids) {
    if (s.t === "hill" || s.t === "ramp") continue;
    if (p.y >= s.y1 - SYSTEM.body.stepUp || p.y + SYSTEM.body.height <= s.y0) continue;
    const vault = climb && s.y1 - p.y <= SYSTEM.body.vault;
    if (s.t === "cyl") {
      const dx = p.x - s.x;
      const dz = p.z - s.z;
      const d = len2(dx, dz);
      const min = s.r + r;
      if (d >= min) continue;
      const nx = d > 0 ? dx / d : 1;
      const nz = d > 0 ? dz / d : 0;
      p.x = s.x + nx * min;
      p.z = s.z + nz * min;
      if (vault) {
        p.y += SYSTEM.body.vaultRise;
        continue;
      }
      const vn = p.vx * nx + p.vz * nz;
      if (vn < 0) {
        p.vx -= vn * nx;
        p.vz -= vn * nz;
      }
      continue;
    }
    const [lx, lz] = local(s, p.x, p.z);
    const ox = s.hx + r - Math.abs(lx);
    const oz = s.hz + r - Math.abs(lz);
    if (ox <= 0 || oz <= 0) continue;
    const c = cos(s.yaw);
    const n = sin(s.yaw);
    const ax = ox < oz ? (lx < 0 ? -1 : 1) : 0;
    const az = ox < oz ? 0 : lz < 0 ? -1 : 1;
    const nx = ax * c + az * n;
    const nz = -ax * n + az * c;
    const m = Math.min(ox, oz);
    p.x += nx * m;
    p.z += nz * m;
    if (vault) {
      p.y += SYSTEM.body.vaultRise;
      continue;
    }
    const vn = p.vx * nx + p.vz * nz;
    if (vn < 0) {
      p.vx -= vn * nx;
      p.vz -= vn * nz;
    }
  }
  const lim = stage.half - r;
  if (Math.abs(p.x) > lim) {
    p.x = clamp(p.x, -lim, lim);
    p.vx = 0;
  }
  if (Math.abs(p.z) > lim) {
    p.z = clamp(p.z, -lim, lim);
    p.vz = 0;
  }
}

function slab(o: number, d: number, lo: number, hi: number, span: [number, number]): boolean {
  if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
  let a = (lo - o) / d;
  let b = (hi - o) / d;
  if (a > b) [a, b] = [b, a];
  if (a > span[0]) span[0] = a;
  if (b < span[1]) span[1] = b;
  return span[0] <= span[1];
}

export function segmentHit(stage: Stage, ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
  let best = 2;
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  for (const s of stage.solids) {
    if (s.t === "box") {
      const [lx, lz] = local(s, ax, az);
      const [mx, mz] = local(s, bx, bz);
      const span: [number, number] = [0, 1];
      if (slab(lx, mx - lx, -s.hx, s.hx, span) && slab(ay, dy, s.y0, s.y1, span) && slab(lz, mz - lz, -s.hz, s.hz, span)) best = Math.min(best, span[0]);
    } else if (s.t === "cyl") {
      const ox = ax - s.x;
      const oz = az - s.z;
      const a = dx * dx + dz * dz;
      const b = ox * dx + oz * dz;
      const c = ox * ox + oz * oz - s.r * s.r;
      const span: [number, number] = [0, 1];
      if (a < 1e-9) {
        if (c > 0) continue;
      } else {
        const q = b * b - a * c;
        if (q < 0) continue;
        const e = Math.sqrt(q);
        span[0] = Math.max(0, (-b - e) / a);
        span[1] = Math.min(1, (-b + e) / a);
        if (span[0] > span[1]) continue;
      }
      if (slab(ay, dy, s.y0, s.y1, span)) best = Math.min(best, span[0]);
    }
  }
  const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const lowest = Math.min(ay, by);
  if (lowest < 26) {
    const n = Math.max(1, Math.ceil(length / 3));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      if (t >= best) break;
      const y = ay + dy * t;
      if (y <= surfaceAt(stage, ax + dx * t, az + dz * t)) {
        best = (i - 0.5) / n;
        break;
      }
    }
  }
  return best <= 1 ? best : -1;
}

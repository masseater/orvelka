import { clamp, cos, len2, len3, sin } from "#/math.ts";
import { SYSTEM, type Solid, type Stage } from "#/tuning/index.ts";

const CELL = 40;
const MARGIN = 16;
interface Spot {
  s: Solid;
  r: number;
}
export type Brittle = Extract<Solid, { hp?: number }> & { hp: number };
interface Plan {
  all: Spot[];
  brittle: Brittle[];
  half: number;
  n: number;
  cells: Spot[][];
}
const plans = new WeakMap<Solid[], Plan>();
const none: Spot[] = [];
let latest: { solids: Solid[]; plan: Plan } | undefined;

function planOf(stage: Stage): Plan {
  if (latest?.solids === stage.solids) return latest.plan;
  const plan = plans.get(stage.solids) ?? draft(stage);
  latest = { solids: stage.solids, plan };
  return plan;
}

function draft(stage: Stage): Plan {
  const all = stage.solids.map((s): Spot => ({ s, r: "r" in s ? s.r + 1 : len2(s.hx, s.hz) + 2 }));
  const n = all.length ? Math.ceil((stage.half * 2) / CELL) : 0;
  const cells = Array.from({ length: n * n }, (_, i) => {
    const x = (i % n) * CELL - stage.half;
    const z = Math.floor(i / n) * CELL - stage.half;
    return all.filter(
      ({ s, r }) =>
        len2(s.x - clamp(s.x, x, x + CELL), s.z - clamp(s.z, z, z + CELL)) <= r + MARGIN,
    );
  });
  const brittle = stage.solids.filter((s): s is Brittle => "hp" in s && s.hp !== undefined);
  const plan = { all, brittle, half: stage.half, n, cells };
  plans.set(stage.solids, plan);
  return plan;
}

const RUINS_KEPT = 64;
const ruins: { from: Stage; gone: Solid; left: Stage }[] = [];
export function without(from: Stage, gone: Solid): Stage {
  const known = ruins.find((r) => r.from === from && r.gone === gone);
  if (known) return known.left;
  const { all, brittle, half, n, cells } = planOf(from);
  const stays = ({ s }: Spot): boolean => s !== gone;
  const left = { ...from, solids: from.solids.filter((s) => s !== gone) };
  plans.set(left.solids, {
    all: all.filter(stays),
    brittle: brittle.filter((s) => s !== gone),
    half,
    n,
    cells: cells.map((c) => (c.every(stays) ? c : c.filter(stays))),
  });
  ruins.push({ from, gone, left });
  if (ruins.length > RUINS_KEPT) ruins.shift();
  return left;
}

function around(stage: Stage, x: number, z: number): Spot[] {
  const p = planOf(stage);
  if (!p.n) return none;
  const i = clamp(Math.floor((x + p.half) / CELL), 0, p.n - 1);
  const k = clamp(Math.floor((z + p.half) / CELL), 0, p.n - 1);
  return p.cells[k * p.n + i]!;
}

function local(s: { x: number; z: number; yaw: number }, x: number, z: number): [number, number] {
  const c = cos(s.yaw);
  const n = sin(s.yaw);
  const dx = x - s.x;
  const dz = z - s.z;
  return [dx * c - dz * n, dx * n + dz * c];
}

export interface Point {
  x: number;
  y: number;
  z: number;
}

function nearestOn(s: Brittle, p: Point): Point {
  const y = clamp(p.y, s.y0, s.y1);
  if (s.t === "cyl") {
    const k = Math.min(1, s.r / Math.max(0.001, len2(p.x - s.x, p.z - s.z)));
    return { x: s.x + (p.x - s.x) * k, y, z: s.z + (p.z - s.z) * k };
  }
  const [lx, lz] = local(s, p.x, p.z);
  const [mx, mz] = [clamp(lx, -s.hx, s.hx), clamp(lz, -s.hz, s.hz)];
  const [c, n] = [cos(s.yaw), sin(s.yaw)];
  return { x: s.x + mx * c + mz * n, y, z: s.z - mx * n + mz * c };
}

export interface Touched {
  solid: Brittle;
  at: Point;
}

export function brittleNear(
  stage: Stage,
  a: Readonly<Point>,
  b: Readonly<Point>,
  reach: number,
): Touched[] {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const long = dx * dx + dz * dz;
  return planOf(stage).brittle.flatMap((solid) => {
    const k = long > 0 ? clamp(((solid.x - a.x) * dx + (solid.z - a.z) * dz) / long, 0, 1) : 0;
    const p = { x: a.x + dx * k, y: a.y + dy * k, z: a.z + dz * k };
    const at = nearestOn(solid, p);
    return len3(p.x - at.x, p.y - at.y, p.z - at.z) <= reach ? [{ solid, at }] : [];
  });
}

export function hillHeight(s: Extract<Solid, { t: "hill" }>, x: number, z: number): number {
  const dx = x - s.x;
  const dz = z - s.z;
  const q = 1 - (dx * dx + dz * dz) / (s.r * s.r);
  return q > 0 ? s.h * q * q : 0;
}

const rampTop = (s: Extract<Solid, { t: "ramp" }>, lz: number): number =>
  s.h0 + ((s.h1 - s.h0) * (clamp(lz, -s.hz, s.hz) + s.hz)) / (2 * s.hz);

function rampHeight(s: Extract<Solid, { t: "ramp" }>, x: number, z: number): number {
  const [lx, lz] = local(s, x, z);
  return Math.abs(lx) > s.hx || Math.abs(lz) > s.hz ? 0 : rampTop(s, lz);
}

type Slope = Extract<Solid, { t: "hill" | "ramp" }>;

const slopeHeight = (slopes: readonly Slope[], x: number, z: number): number =>
  slopes.reduce(
    (h, s) => Math.max(h, s.t === "hill" ? hillHeight(s, x, z) : rampHeight(s, x, z)),
    0,
  );

export function surfaceAt(stage: Stage, x: number, z: number): number {
  let h = 0;
  for (const { s } of around(stage, x, z)) {
    if (s.t === "hill") h = Math.max(h, hillHeight(s, x, z));
    else if (s.t === "ramp") h = Math.max(h, rampHeight(s, x, z));
  }
  return h;
}

export function groundAt(stage: Stage, x: number, z: number, y: number): number {
  let h = surfaceAt(stage, x, z);
  const limit = y + SYSTEM.body.stepUp;
  for (const { s } of around(stage, x, z)) {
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

function overlap(
  s: Exclude<Solid, { t: "hill" }>,
  lx: number,
  lz: number,
  r: number,
): [number, number, number] | null {
  if (s.t === "cyl") {
    const d = len2(lx, lz);
    if (d >= s.r + r) return null;
    return d > 0 ? [lx / d, lz / d, s.r + r - d] : [1, 0, s.r + r];
  }
  const ox = s.hx + r - Math.abs(lx);
  const oz = s.hz + r - Math.abs(lz);
  if (ox <= 0 || oz <= 0) return null;
  const c = cos(s.yaw);
  const n = sin(s.yaw);
  const ax = ox < oz ? (lx < 0 ? -1 : 1) : 0;
  const az = ox < oz ? 0 : lz < 0 ? -1 : 1;
  return [ax * c + az * n, -ax * n + az * c, Math.min(ox, oz)];
}

export function pushOut(
  stage: Stage,
  p: { x: number; y: number; z: number; vx: number; vy: number; vz: number },
  climb = false,
): void {
  const { radius: r, height, stepUp, vault, vaultRise } = SYSTEM.body;
  const was = p.y - p.vy;
  for (const { s } of around(stage, p.x, p.z)) {
    if (s.t === "hill") continue;
    const [lx, lz] = s.t === "cyl" ? [p.x - s.x, p.z - s.z] : local(s, p.x, p.z);
    const top = s.t === "ramp" ? rampTop(s, lz) : s.y1;
    const foot = s.t === "ramp" ? 0 : s.y0;
    if (Math.max(p.y, was) >= top - stepUp || p.y + height <= foot) continue;
    const out = overlap(s, lx, lz, r);
    if (!out) continue;
    if (was + height <= foot) {
      p.y = foot - height;
      p.vy = 0;
      continue;
    }
    const [nx, nz, m] = out;
    p.x += nx * m;
    p.z += nz * m;
    if (climb && top - p.y <= vault) {
      p.y += vaultRise;
      continue;
    }
    const vn = p.vx * nx + p.vz * nz;
    if (vn < 0) {
      p.vx -= vn * nx * SYSTEM.inertia.lose.wall;
      p.vz -= vn * nz * SYSTEM.inertia.lose.wall;
    }
  }
  const lim = stage.half - r;
  if (Math.abs(p.x) > lim) {
    p.x = clamp(p.x, -lim, lim);
    p.vx *= 1 - SYSTEM.inertia.lose.wall;
  }
  if (Math.abs(p.z) > lim) {
    p.z = clamp(p.z, -lim, lim);
    p.vz *= 1 - SYSTEM.inertia.lose.wall;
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

export function segmentHit(
  stage: Stage,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  wallsOnly = false,
): number {
  let best = 2;
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const flat = dx * dx + dz * dz;
  let slopes: Slope[] | undefined;
  for (const { s, r } of flat < MARGIN * MARGIN ? around(stage, ax, az) : planOf(stage).all) {
    const k = flat > 0 ? clamp(((s.x - ax) * dx + (s.z - az) * dz) / flat, 0, 1) : 0;
    const gx = ax + dx * k - s.x;
    const gz = az + dz * k - s.z;
    if (gx * gx + gz * gz > r * r) continue;
    if (s.t === "hill" || s.t === "ramp") {
      if (!wallsOnly) (slopes ??= []).push(s);
      continue;
    }
    if (s.t === "box") {
      const [lx, lz] = local(s, ax, az);
      const [mx, mz] = local(s, bx, bz);
      const span: [number, number] = [0, 1];
      if (
        slab(lx, mx - lx, -s.hx, s.hx, span) &&
        slab(ay, dy, s.y0, s.y1, span) &&
        slab(lz, mz - lz, -s.hz, s.hz, span)
      )
        best = Math.min(best, span[0]);
    } else {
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
  if (!slopes)
    return Math.min(ay, by) <= 0
      ? Math.min(best, ay <= 0 ? 0 : ay / (ay - by))
      : best <= 1
        ? best
        : -1;
  const n = Math.max(1, Math.ceil(Math.sqrt(flat + dy * dy) / 3));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (t >= best) break;
    if (ay + dy * t > slopeHeight(slopes, ax + dx * t, az + dz * t)) continue;
    best = (i - 0.5) / n;
    break;
  }
  return best <= 1 ? best : -1;
}

import type { BufferGeometry } from "three/webgpu";
import { type Stage, groundAt, segmentHit, surfaceAt } from "../sim/stage.ts";
import type { Spot } from "./bout.ts";

const GRID = 20;
const EDGE = 130;
const FENCE = { gap: 95, reach: [-60, 210], rate: 1 / 60 } as const;
const TURNS = 16;
const AHEAD = [-60, 150] as const;
const ASIDE = 60;
const CELL = 15;
const STEEP = 9;
const EYE = 90;
const APART = 150;
const VISTA = [110, 330] as const;
const TILE = 4;
const YARD = { back: -30, fore: 110, far: -25, near: 62, lane: 16, low: 1.3 } as const;

const heading = (yaw: number): [number, number] => [Math.sin(yaw), Math.cos(yaw)];

function bumps(stage: Stage, { x, z, yaw }: Spot): number {
  const [s, k] = heading(yaw);
  const floor = groundAt(stage, x, z, 200);
  let worst = 0;
  for (let u = AHEAD[0]; u <= AHEAD[1]; u += CELL) {
    for (let v = -ASIDE; v <= ASIDE; v += CELL) {
      const [px, pz] = [x + s * u + k * v, z + k * u - s * v];
      if (Math.max(Math.abs(px), Math.abs(pz)) > stage.half - 20) return Infinity;
      worst = Math.max(worst, Math.abs(groundAt(stage, px, pz, 200) - floor));
      if (worst > STEEP) return Infinity;
    }
  }
  return worst;
}

function fenced(stage: Stage, { x, z, yaw }: Spot): number {
  const [s, k] = heading(yaw);
  return Math.max(0, ...FENCE.reach.flatMap((u) => [x + s * u, z + k * u]).map((q) => Math.abs(q) - stage.half + FENCE.gap)) * FENCE.rate;
}

function airy(stage: Stage, { x, z, yaw }: Spot, side: number): number {
  const [s, k] = heading(yaw);
  const y = groundAt(stage, x, z, 200);
  let n = 0;
  for (const u of [-20, 30, 80]) {
    const [px, pz] = [x + s * u, z + k * u];
    for (const lean of [-0.7, 0, 0.7]) {
      const [dx, dz] = heading(yaw + (side * Math.PI) / 2 + lean);
      const hit = segmentHit(stage, px, y + 9, pz, px + dx * EYE, y + 9, pz + dz * EYE);
      n += hit < 0 ? 1 : hit;
    }
  }
  return n / 9;
}

function vista(stage: Stage, { x, z, yaw }: Spot, side: number): number {
  const [s, k] = heading(yaw);
  let n = 0;
  for (const o of stage.solids) {
    const [dx, dz] = [o.x - x - s * 30, o.z - z - k * 30];
    const away = -(dx * k - dz * s) * side;
    const along = dx * s + dz * k;
    const tall = "y1" in o ? o.y1 : "h" in o ? o.h : o.h1;
    if (away > VISTA[0] && away < VISTA[1] && Math.abs(along) < away * 0.8) n += Math.min(1, tall / 50);
  }
  return Math.min(1, n / 5);
}

type Relief = (x: number, z: number) => number;

function reliefOf(stage: Stage, shape: BufferGeometry): Relief {
  const n = Math.ceil((stage.half * 2) / TILE);
  const tops = new Float32Array(n * n);
  const tile = (x: number, z: number): number => (Math.max(Math.abs(x), Math.abs(z)) < stage.half ? Math.floor((x + stage.half) / TILE) * n + Math.floor((z + stage.half) / TILE) : -1);
  const at = shape.getAttribute("position");
  for (let i = 0; i < at.count; i++) {
    const [x, z] = [at.getX(i), at.getZ(i)];
    const k = tile(x, z);
    if (k >= 0) tops[k] = Math.max(tops[k]!, at.getY(i) - surfaceAt(stage, x, z));
  }
  return (x, z) => tops[tile(x, z)] ?? 0;
}

function mess(relief: Relief, { x, z, yaw }: Spot, side: number): number {
  const [s, k] = heading(yaw);
  let [n, all] = [0, 0];
  for (let u = YARD.back; u <= YARD.fore; u += TILE) {
    for (let v = YARD.far; v <= YARD.near; v += TILE) {
      const weight = Math.abs(v) < YARD.lane ? 3 : 1;
      all += weight;
      if (relief(x + s * u + k * v * side, z + k * u - s * v * side) > YARD.low) n += weight;
    }
  }
  return n / all;
}

export interface Place extends Spot {
  side: -1 | 1;
}

export function placesOf(stage: Stage, shape: BufferGeometry, sun: readonly [number, number, number], count: number): Place[] {
  const relief = reliefOf(stage, shape);
  const lit = Math.atan2(sun[0], sun[2]);
  const list: (Place & { score: number })[] = [];
  for (let x = EDGE - stage.half; x <= stage.half - EDGE; x += GRID) {
    for (let z = EDGE - stage.half; z <= stage.half - EDGE; z += GRID) {
      for (let n = 0; n < TURNS; n++) {
        const yaw = (n / TURNS) * Math.PI * 2;
        for (const side of [-1, 1] as const) {
          const warm = Math.cos(yaw + (side * Math.PI) / 2 - lit);
          const spot = { x, z, yaw, side };
          const rough = warm < 0.6 ? Infinity : bumps(stage, spot);
          if (rough < Infinity) list.push({ ...spot, score: warm * 0.6 + airy(stage, spot, side) * 2 + vista(stage, spot, side) * 1.2 - rough * 0.15 - mess(relief, spot, side) * 14 - fenced(stage, spot) });
        }
      }
    }
  }
  const out: typeof list = [];
  for (const p of list.sort((a, b) => b.score - a.score)) {
    if (out.length < count && out.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > APART)) out.push(p);
  }
  return out;
}

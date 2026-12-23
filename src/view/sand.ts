import { type Stage, groundAt } from "../sim/stage.ts";
import type { V } from "./air.ts";
import { clamp } from "./keys.ts";
import type { Kit } from "./kit.ts";
import { ARC } from "./trails.ts";

const LIFE = 30;
const LANES = 7;
const FADE = 4;

export interface Keel {
  x: number; y: number; z: number;
  dx: number; dz: number;
  wide: number;
  tall: number;
  lead: number;
  deep: readonly [number, number];
}

interface Row extends Keel {
  low: [number, number];
  run: number;
  age: number;
  lit: number;
}

export class Sand {
  private readonly beds = new Map<number, Row[]>();

  constructor(private readonly kit: Kit) {}

  tick(stage: Stage, slot: number, now: Keel | null): void {
    let rows = this.beds.get(slot);
    if (!rows) this.beds.set(slot, (rows = []));
    for (const r of rows) r.age++;
    while (rows[0] && rows[0].age > LIFE) rows.shift();
    if (!now) return;
    const keel = { ...now, x: now.x + now.dx * now.lead, z: now.z + now.dz * now.lead };
    const last = rows.at(-1);
    const gone = last ? Math.hypot(keel.x - last.x, keel.z - last.z) : 0;
    if (gone > 14 || (last && last.age > 1)) rows.length = 0;
    if (!rows.length && Math.max(...keel.deep) < 0.05) return;
    const low = ([1, -1] as const).map((s) => groundAt(stage, keel.x + keel.dz * s * (keel.wide + 3), keel.z - keel.dx * s * (keel.wide + 3), keel.y + 3)) as [number, number];
    rows.push({ ...keel, low, run: (rows.at(-1)?.run ?? slot * 71) + gone, age: 0, lit: this.kit.lit(stage, keel.x, low[0], keel.z) });
  }

  draw(slot: number, alpha: number): void {
    const rows = this.beds.get(slot);
    if (!rows || rows.length < 3) return;
    const { air, arcs, dust } = this.kit;
    const [sx, sy, sz] = air.dir;
    const [sun, sky, under] = [air.light.value, air.sky.value, air.bounce.value];
    ([1, -1] as const).forEach((s, i) => {
      if (!rows.some((r) => r.deep[i]! > 0.04)) return;
      const shape = rows.map((r) => {
        const age = r.age + alpha;
        const deep = r.deep[i]!;
        const t = clamp(age / LIFE, 0, 1);
        const h = r.tall * deep * (1 - Math.exp(-age / (1.4 + r.tall * 0.4))) * (1 - 0.62 * t * t);
        return { h, out: r.wide + r.tall * 1.7 * deep * (1 - Math.exp(-age / 12)), flop: 0.4 + 0.9 * t, t, deep };
      });
      const arm = (row: number): readonly [number, number] => [rows[row]!.dz * s, -rows[row]!.dx * s];
      arcs.sheet(rows.length, LANES, (row, v) => {
        const { h, out, flop } = shape[row]!;
        const u = 1 - v;
        const [b, c, d] = [3 * u * u * v, 3 * u * v * v, v * v * v];
        const o = out + h * (b * 0.06 + c * 0.42 + d * (0.7 + flop));
        const [ox, oz] = arm(row);
        return [rows[row]!.x + ox * o, rows[row]!.low[i]! - 0.3 + h * (b * 0.6 + c * 1.16 + d * (1.12 - 0.4 * flop)), rows[row]!.z + oz * o];
      }, (row, v) => {
        const { flop } = shape[row]!;
        const u = 1 - v;
        const [p, q, r] = [3 * u * u, 6 * u * v, 3 * v * v];
        const across = p * 0.06 + q * 0.36 + r * (0.28 + flop);
        const up = p * 0.6 + q * 0.56 + r * (-0.04 - 0.4 * flop);
        const long = Math.hypot(across, up) || 1;
        const [ox, oz] = arm(row);
        const face = (-up * (ox * sx + oz * sz) + across * sy) / long;
        const k = rows[row]!.lit * (0.34 + 0.66 * clamp(0.5 + 0.62 * face, 0, 1));
        return [dust[0] * (sun.x * k + sky.x * 0.8 + under.x * 0.3), dust[1] * (sun.y * k + sky.y * 0.8 + under.y * 0.3), dust[2] * (sun.z * k + sky.z * 0.8 + under.z * 0.3)] as V;
      }, ARC.sand, (slot * 0.37 + i * 0.53) % 7, (_, row) => clamp(shape[row]!.deep * 2.4, 0, 1) * clamp(row / FADE, 0, 1) * clamp((rows.length - 1 - row) / 2, 0, 1), { run: (row) => rows[row]!.run, worn: (row) => 1 - shape[row]!.t });
    });
  }

  clear(): void {
    this.beds.clear();
  }
}

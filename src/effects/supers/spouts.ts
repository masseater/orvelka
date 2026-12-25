import type { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { GLOW } from "#/effects/glows.ts";
import { ASH, type Kit } from "#/effects/kit.ts";
import { SPUME } from "#/effects/splash.ts";
import { ARC } from "#/effects/trails.ts";
import { lin, type V } from "#/render/index.ts";
import { groundAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { gain } from "#/vec.ts";

const TAU = Math.PI * 2;
const RISE = 0.22;
const HANG = 0.38;
const ROWS = 15;
const LANES = 6;
const DRAG = 0.9;
const CROWN = 14;
const STOOP = 0.72;
export const BRINE: V = lin(0x3f9db2);

type Flat = readonly [x: number, z: number];
export interface Spout {
  at: V;
  tall: number;
  r: number;
  life: number;
  lean?: Flat;
  dirt?: V;
  thick?: number;
  hub?: Flat;
}

interface Prong extends Omit<Spout, "at" | "dirt" | "hub"> {
  off: Flat;
}

interface Column extends Required<Omit<Spout, "dirt" | "thick" | "hub">> {
  hub: Flat | null;
  body: V;
  age: number;
  seed: number;
}

export const facing = (at: V, [x, z]: Flat, eye: Vector3): number => {
  const [ax, az, ex, ez] = [at[0] - x, at[2] - z, eye.x - x, eye.z - z];
  return Math.max(0, (ax * ex + az * ez) / (Math.hypot(ax, az) * Math.hypot(ex, ez) || 1));
};

export class Spouts {
  private readonly kit: Kit;
  private list: Column[] = [];

  constructor(kit: Kit) {
    this.kit = kit;
  }

  add(stage: Stage, o: Spout): void {
    const { kit } = this;
    const { at, tall, r, life, lean = [0, 0], thick = 1, hub = null } = o;
    const sea = !o.dirt || kit.wet(at);
    const [body, spray] = sea ? [BRINE, SPUME] : [null, o.dirt!];
    if (body) this.list.push({ at, tall, r, life, lean, hub, body, age: 0, seed: kit.r(9, 0) });
    const n = Math.round((3 + tall * 0.12) * thick);
    const lit = kit.lit(stage, at[0], at[1], at[2]);
    for (let i = 0; i < n; i++) {
      const reach = tall * (0.16 + (0.96 * (i + kit.r(0.8, 0.2))) / n);
      const wide = kit.r(0.1);
      const turn = kit.r(Math.PI);
      kit.clouds.add({
        at: [at[0] + kit.r(r * 0.4), at[1] + r * 0.6, at[2] + kit.r(r * 0.4)],
        vel: [
          (lean[0] + Math.cos(turn) * wide) * reach * (1 - DRAG),
          reach * (1 - DRAG) * 1.12,
          (lean[1] + Math.sin(turn) * wide) * reach * (1 - DRAG),
        ],
        size: r * kit.r(1.25, 0.85),
        grow: r * 0.05,
        life: life * kit.r(1.25, 0.8),
        tint: spray,
        alpha: 0.72,
        drag: DRAG,
        lift: -0.011 * (1 + tall / 30),
        from: kit.r(8, 3),
        lit,
        rush: 1.3,
        tilt: 3,
      });
    }
    for (let i = 0; i < 2 + tall * 0.12; i++) {
      const a = kit.r(Math.PI);
      const up = Math.sqrt(tall * 0.11) * kit.r(1.15, 0.7);
      kit.glows.add(GLOW.streak, {
        at: [at[0], at[1] + 1, at[2]],
        vel: [lean[0] * up + Math.cos(a) * 0.16 * up, up, lean[1] * up + Math.sin(a) * 0.16 * up],
        size: 0.1 + r * 0.03,
        color: body ? [2, 2, 1.95] : gain(spray, 1.5),
        life: life * kit.r(1.2, 0.8),
        fall: 0.055,
        drag: 0.99,
        stretch: 2.6,
        hold: 0.8,
        floor: at[1],
      });
    }
  }

  crown(stage: Stage, [x, y, z]: V, prong: (i: number, c: number, e: number) => Prong): void {
    const { kit } = this;
    for (let i = 0; i < CROWN; i++) {
      const a = (i / CROWN) * TAU + kit.r(0.2);
      const { off, ...spout } = prong(i, Math.cos(a), Math.sin(a));
      const [px, pz] = [x + off[0], z + off[1]];
      this.add(stage, {
        ...spout,
        at: [px, groundAt(stage, px, pz, y + 4), pz],
        dirt: i % 3 ? kit.dust : gain(ASH, 1.4),
        hub: [x, z],
      });
    }
  }

  tick(): void {
    this.list = this.list.filter((q) => ++q.age < q.life);
  }

  draw(alpha: number, eye: Vector3): void {
    for (const { at, tall, r, life, lean, hub, body, age, seed } of this.list) {
      const t = (age + alpha - 1) / life;
      const up = 1 - (1 - clamp(t / RISE, 0, 1)) ** 2;
      const low = 1 - STOOP * (hub ? facing(at, hub, eye) : 0);
      const high = tall * low * up * (1 - 0.82 * clamp((t - HANG) / (1 - HANG), 0, 1) ** 2);
      const away = Math.atan2(at[2] - eye.z, at[0] - eye.x);
      this.kit.arcs.sheet(
        ROWS,
        LANES,
        (i, v) => {
          const a = away + (i / (ROWS - 1)) * TAU;
          const out = r * (0.62 + 0.6 * (1 - v) ** 3 + (0.2 + 1.5 * t) * v * v);
          const h =
            high * v * (1 + 0.11 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 5 - seed * 2));
          return [
            at[0] + lean[0] * h + Math.cos(a) * out,
            at[1] - 0.4 + h,
            at[2] + lean[1] * h + Math.sin(a) * out,
          ];
        },
        body,
        ARC.surf,
        seed,
        (u) =>
          0.72 * clamp((1 - t) * 2.6, 0, 1) * (0.14 + 0.86 * Math.abs(Math.cos(u * TAU)) ** 1.3),
        (i) => 0.07 + 0.1 * (i / (ROWS - 1)),
      );
    }
  }

  clear(): void {
    this.list = [];
  }
}

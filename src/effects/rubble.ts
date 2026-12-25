import { lin, type V } from "#/render/index.ts";
import { groundAt, type SimEvent, type World } from "#/sim/index.ts";
import type { Breakable, Thud, Upright } from "#/stage/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";
import { BOARD, LUMP, SPLINTER } from "./shards.ts";

interface Matter {
  dust: V;
  paints: readonly V[];
  kinds: readonly number[];
  size: number;
  glint?: V;
}

const HOT: V = [2.6, 1.25, 0.3];
const MATTER: Record<Breakable, Matter> = {
  windpump: {
    dust: lin(0xc4b8a8),
    paints: [lin(0x857b70), lin(0xe0d8c6)],
    kinds: [1, 2, 1],
    size: 0.8,
    glint: HOT,
  },
  salthouse: {
    dust: lin(0xdcd7cc),
    paints: [lin(0x92806a), lin(0xb4a48c), lin(0x7c6a58)],
    kinds: [BOARD, BOARD, 0],
    size: 1,
  },
  container: {
    dust: lin(0xb9a893),
    paints: [lin(0x465968), lin(0x9a6450), lin(0xc6bca8), lin(0x628c86)],
    kinds: [0, 1, 3, 2],
    size: 1.2,
    glint: HOT,
  },
  scaffold: {
    dust: lin(0xbdb4a6),
    paints: [lin(0x7c756c), lin(0xb09a78)],
    kinds: [2, BOARD, 1],
    size: 0.8,
    glint: HOT,
  },
  floodlight: {
    dust: lin(0xbdb4a6),
    paints: [lin(0x7c756c), lin(0xd8d2c4)],
    kinds: [1, 2, 3],
    size: 0.8,
    glint: [2.8, 2.1, 1.1],
  },
  rib: {
    dust: lin(0xe6dfcf),
    paints: [lin(0xefe6d3), lin(0xd3c5ab)],
    kinds: [SPLINTER, LUMP, SPLINTER],
    size: 1,
  },
  reef: {
    dust: lin(0xc9c8b6),
    paints: [lin(0xb49a70), lin(0xa4b09c), lin(0xd8ccb2)],
    kinds: [LUMP, LUMP, SPLINTER],
    size: 0.9,
  },
  coral: {
    dust: lin(0xdcd6c4),
    paints: [lin(0xe0d5bf), lin(0xc4a470)],
    kinds: [SPLINTER, LUMP],
    size: 0.6,
  },
  saltstack: {
    dust: lin(0xdce2e3),
    paints: [lin(0xbfe0e0), lin(0xe6f0ee), lin(0xe0b877)],
    kinds: [SPLINTER, SPLINTER, LUMP],
    size: 0.9,
    glint: [2.1, 2.5, 2.5],
  },
};

const HEAVY = 2.4;
const SLENDER = 1.8;
const SIFTS = 5;
const HALF = 0.5;

export class Rubble {
  private readonly kit: Kit;
  private readonly field: Stage;
  private readonly toppled = new Set<number>();

  constructor(kit: Kit, field: Stage) {
    this.kit = kit;
    this.field = field;
  }

  private lumps(
    { paints, kinds, size }: Matter,
    at: V,
    n: number,
    speed: number,
    floor: number,
    way: V,
    k = 1,
  ): void {
    const { kit } = this;
    for (let i = 0; i < n; i++) {
      const d = kit.around(0.8);
      const v = speed * kit.r(1.2, 0.35);
      kit.shards.add({
        at: [at[0] + d[0], at[1] + d[1], at[2] + d[2]],
        vel: [
          (way[0] + d[0] * 0.6) * v,
          (way[1] + d[1] * 0.4 + 0.35) * v,
          (way[2] + d[2] * 0.6) * v,
        ],
        size: size * k * kit.r(1.5, 0.45),
        color: paints[Math.floor(kit.r(paints.length - 0.01, 0))]!,
        life: kit.r(130, 70),
        floor,
        kind: kinds[Math.floor(kit.r(kinds.length - 0.01, 0))]!,
      });
    }
  }

  private sift(
    stage: Stage,
    { x, z, y0, y1 }: Upright,
    wide: number,
    tint: V,
    n: number,
    size: number,
  ): void {
    const { kit } = this;
    for (let i = 0; i < n; i++) {
      const turn = kit.r(Math.PI);
      const y = y0 + (y1 - y0) * (0.2 + (0.72 * (i + kit.r(0.5, 0))) / n);
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      kit.clouds.add({
        at: [x + c * wide, y, z + s * wide],
        vel: [c * 0.09, -0.06, s * 0.09],
        size: size * kit.r(1.25, 0.75),
        grow: size * 0.03,
        life: kit.r(70, 44),
        delay: Math.floor(kit.r(8, 0)),
        tint,
        alpha: 0.5,
        drag: 0.95,
        lift: -0.0035,
        from: kit.r(12, 6),
        lit: kit.lit(stage, x, y, z),
        rush: 1.4,
        tilt: 1,
      });
    }
  }

  private of(host: number): { solid: Upright; matter: Matter; wide: number } {
    const solid = this.field.solids[host] as Upright;
    return {
      solid,
      matter: MATTER[solid.tag],
      wide: solid.t === "cyl" ? solid.r : Math.min(solid.hx, solid.hz),
    };
  }

  struck(w: World, e: SimEvent): void {
    const { kit } = this;
    const { solid, matter, wide } = this.of(e.a);
    const at: V = [e.x, e.y, e.z];
    const [dx, dz] = [e.x - solid.x, e.z - solid.z];
    const far = Math.max(0.1, Math.hypot(dx, dz));
    const out: V = [dx / far, 0.2, dz / far];
    const floor = groundAt(w.stage, e.x + out[0] * 6, e.z + out[2] * 6, e.y + 2);
    const k = Math.min(1.5, Math.max(0.25, e.v / 80));
    kit.puffs([e.x + out[0], e.y, e.z + out[2]], k < 0.4 ? 1 : 3, {
      stage: w.stage,
      size: 1.4 + 1.8 * k,
      speed: 0.12 + 0.2 * k,
      up: 0.05,
      alpha: 0.62,
      life: 30 + 14 * k,
      tint: matter.dust,
      from: 5,
    });
    this.lumps(matter, at, Math.round(1 + 4 * k), 0.45 + 0.5 * k, floor, out, 0.5 + 0.35 * k);
    if (matter.glint && k > 0.4)
      kit.sparks(at, Math.round(6 * k), 0.9, {
        color: matter.glint,
        way: out,
        size: 0.1,
        life: 26,
        fall: 0.05,
        stretch: 0.9,
        floor,
      });
    if (e.t === "chip") {
      this.toppled.delete(e.a);
      if (k > 0.4 && w.walls[e.a]! < 0.5) this.sift(w.stage, solid, wide, matter.dust, 2, 2.6);
      return;
    }
    const tall = solid.y1 - solid.y0;
    this.lumps(matter, at, 16, 1.1, floor, [out[0] * 0.5, 0.3, out[2] * 0.5]);
    this.lumps(
      matter,
      [solid.x - out[0] * wide * 0.8, e.y, solid.z - out[2] * wide * 0.8],
      12,
      1.2,
      floor,
      [-out[0], 0.3, -out[2]],
    );
    if (matter.glint)
      kit.sparks(at, 26, 1.5, {
        color: matter.glint,
        spread: 1.2,
        size: 0.13,
        life: 34,
        fall: 0.045,
        stretch: 0.9,
        floor,
      });
    kit.puffs([solid.x, e.y, solid.z], 7, {
      stage: w.stage,
      size: 3.4 + wide * 0.16,
      speed: 0.34,
      up: 0.02,
      alpha: 0.6,
      life: 54,
      tint: matter.dust,
      ring: wide * 0.9,
      from: 7,
    });
    this.sift(w.stage, solid, wide, matter.dust, SIFTS, 3 + tall * 0.05);
    kit.quake(e.x, e.y, e.z, 0.7);
  }

  landed(w: World, thuds: readonly Thud[]): void {
    const { kit } = this;
    for (const {
      host,
      at: { x, y, z },
      along,
      size,
      speed,
      down,
    } of thuds) {
      const { solid, matter, wide } = this.of(host - 1);
      const floor = groundAt(w.stage, x, z, y + 1);
      const k = Math.min(1.4, (size / 3) * (0.5 + speed));
      const heavy = size > HEAVY;
      for (const part of along.length() > size * SLENDER ? [-0.8, 0, 0.8] : [0]) {
        kit.puffs([x + along.x * part, floor, z + along.z * part], heavy ? 3 : 1, {
          stage: w.stage,
          size: 1.6 + 2 * k,
          speed: 0.14 + 0.24 * k,
          up: 0.05 + 0.04 * k,
          alpha: 0.6,
          life: 40 + 22 * k,
          tint: matter.dust,
          ring: size * 0.8,
          from: 6,
        });
      }
      if (heavy) this.lumps(matter, [x, floor + 0.6, z], 2, 0.6, floor, [0, 0.8, 0], 0.7);
      if (down < HALF || this.toppled.has(host - 1)) continue;
      this.toppled.add(host - 1);
      const tall = solid.y1 - solid.y0;
      kit.skirt(
        [(solid.x + x) / 2, floor, (solid.z + z) / 2],
        wide * 1.4 + Math.min(tall * 0.5, wide * 2),
        {
          stage: w.stage,
          from: wide * 1.1,
          tall: 2.6 + Math.min(tall * 0.08, wide * 0.3),
          alpha: 0.7,
          life: 52,
          tint: matter.dust,
        },
      );
      kit.quake(x, y, z, 1.1);
    }
  }

  clear(): void {
    this.toppled.clear();
  }
}

export function thud(kit: Kit, w: World, { x, y, z }: { x: number; y: number; z: number }): void {
  for (const s of [-9, 0, 9])
    kit.skirt([x + s * 0.4, y, z + s * 0.2], 21, {
      stage: w.stage,
      from: 4,
      tall: 6,
      alpha: 0.85,
      life: 66,
    });
  kit.debris([x, y + 0.6, z], 16, 0.8, y, { paint: kit.dust, size: 0.45 });
  kit.marks.add(GLOW.disc, {
    at: [x, y + 0.35, z],
    size: 8,
    grow: 2,
    color: [1.5, 1.35, 1.1],
    alpha: 0.45,
    life: 18,
    spin: 0,
  });
  kit.quake(x, y, z, 2.6);
}

import type { Group, Vector3 } from "three/webgpu";
import { Air, Sides, lin, type V } from "#/render/index.ts";
import { groundAt, segmentHit } from "#/sim/index.ts";
import type { Arena, StageLook } from "#/stage/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { gain } from "#/vec.ts";
import { Beams } from "./beams.ts";
import { Clouds } from "./clouds.ts";
import { Columns } from "./columns.ts";
import { GLOW, Glows } from "./glows.ts";
import { Imprints } from "./imprints.ts";
import { Peek } from "./peek.ts";
import { BOOK } from "./plume.ts";
import { Shards } from "./shards.ts";
import { SPUME, column, crown, drops, spatter } from "./splash.ts";
import { Strokes } from "./strokes.ts";
import { Surge } from "./surge.ts";
import { Arcs, Trails } from "./trails.ts";

export const RUST: V = lin(0x7a3b22);
export const IRON: V = lin(0x4a4340);
export const SOOT: V = [0.075, 0.066, 0.062];
export const ASH: V = [0.3, 0.27, 0.25];
export const STEAM: V = [0.95, 0.92, 0.88];
export const EMBER: V = [7.5, 2.9, 0.62];
export const SPARK: V = [8, 5.4, 2.4];
export const SEA: V = lin(0x63c7a6);
export const JET: V = [1.0, 0.24, 0.02];
export const BEHIND = 7;
const CROWD = 16;
const SPACED = 12;

export interface Boom {
  stage: Stage;
  long?: number;
  paint?: V;
  lumps?: number;
  soot?: number;
  scar?: boolean;
  force?: number;
}

export interface Shake {
  x: number;
  y: number;
  z: number;
  power: number;
  slot: number;
}

export type Ground = Pick<Arena, "lamps" | "field" | "wet">;

export class Kit {
  readonly lamps: Arena["lamps"];
  readonly air: Air;
  readonly sides = new Sides();
  readonly peek = new Peek();
  readonly clouds: Clouds;
  readonly glows: Glows;
  readonly marks: Imprints;
  readonly beams: Beams;
  readonly columns: Columns;
  readonly trails: Trails;
  readonly arcs: Arcs;
  readonly strokes: Strokes;
  readonly shards = new Shards();
  readonly surge = new Surge();
  readonly dust: V;
  shakes: Shake[] = [];
  dim = 0;
  force = 1;
  private readonly wetness: Arena["wet"];
  private queue: { wait: number; run: () => void }[] = [];
  private blasts: { at: V; age: number }[] = [];
  private seed = 7;
  private beat = 0;

  constructor(group: Group, look: StageLook, { lamps, field, wet }: Ground) {
    this.lamps = lamps;
    this.wetness = wet;
    this.air = new Air(look.sky);
    this.dust = lin(look.dust);
    this.marks = new Imprints(90, this.air, this.sides, field, 2);
    this.trails = new Trails(9000, this.air, this.sides, 4);
    this.clouds = new Clouds(760, this.air, this.peek, 5);
    this.glows = new Glows(900, this.air, this.sides, 6);
    this.beams = new Beams(420, this.air, this.sides, this.peek, 7);
    this.columns = new Columns(16, this.air, this.sides, this.beams.clock, 7);
    this.arcs = new Arcs(9000, this.air, this.sides, this.peek, 6, this.beams.clock);
    this.strokes = new Strokes(9000, this.air, this.sides, this.peek, 7);
    group.add(
      this.marks.mesh,
      this.trails.mesh,
      this.clouds.mesh,
      this.glows.mesh,
      this.beams.mesh,
      this.columns.mesh,
      this.arcs.mesh,
      this.strokes.mesh,
      ...this.shards.meshes,
    );
  }

  r(a = 1, b = -a): number {
    this.seed = (this.seed * 48271) % 2147483647;
    return b + (a - b) * (this.seed / 2147483647);
  }

  around(flat = 1): V {
    const a = this.r(Math.PI);
    const e = this.r(1) * flat;
    const s = Math.sqrt(1 - e * e);
    return [Math.cos(a) * s, e, Math.sin(a) * s];
  }

  after(wait: number, run: () => void): void {
    this.queue.push({ wait, run });
  }

  tick(): void {
    this.beat++;
    this.blasts = this.blasts.filter((b) => ++b.age < SPACED);
    this.shakes.length = 0;
    const due = this.queue.filter((q) => --q.wait <= 0);
    this.queue = this.queue.filter((q) => q.wait > 0);
    this.clouds.tick();
    this.glows.tick();
    this.marks.tick();
    this.lamps.tick();
    this.surge.tick();
    this.shards.tick((at, k, hot) => {
      this.clouds.add({
        at,
        size: 0.7 + 0.5 * k,
        grow: 0.07,
        life: 30,
        tint: SOOT,
        alpha: 0.62 * k,
        from: 6,
        lift: 0.004,
      });
      if (hot > 0.3)
        this.glows.add(GLOW.orb, { at, size: 0.9 * hot, color: EMBER, life: 5, alpha: 0.7 });
    });
    for (const q of due) q.run();
  }

  open(alpha: number): void {
    this.beams.begin((this.beat + alpha) / 60);
    this.columns.begin();
    this.trails.begin();
    this.arcs.begin();
    this.strokes.begin();
    this.surge.draw(this.arcs, this.air, alpha);
  }

  close(): void {
    this.beams.end();
    this.columns.end();
    this.trails.end();
    this.arcs.end();
    this.strokes.end();
  }

  eye(alpha: number, eye: Vector3): void {
    const soft = 1 - this.force;
    this.clouds.write(alpha, eye, soft);
    this.glows.write(alpha, eye, Math.max(this.dim, soft));
    this.marks.write(alpha);
    this.shards.write(alpha);
    this.lamps.write(alpha);
  }

  clear(): void {
    this.queue = [];
    this.blasts = [];
    this.clouds.clear();
    this.glows.clear();
    this.marks.clear();
    this.shards.clear();
    this.surge.clear();
    this.lamps.clear();
  }

  lit(stage: Stage, x: number, y: number, z: number): number {
    const [dx, dy, dz] = this.air.dir;
    return segmentHit(stage, x, y + 2, z, x + dx * 260, y + 2 + dy * 260, z + dz * 260) < 0
      ? 1
      : 0.14;
  }

  lapped(at: V): number {
    return this.wetness(...at);
  }

  wet(at: V): boolean {
    return this.lapped(at) > 0.5;
  }

  soil(at: V): V {
    return this.wet(at) ? SPUME : this.dust;
  }

  quake(x: number, y: number, z: number, power: number, slot = -1): void {
    this.shakes.push({ x, y, z, power, slot });
  }

  sparks(
    at: V,
    n: number,
    speed: number,
    o: {
      color?: V;
      size?: number;
      life?: number;
      way?: V;
      spread?: number;
      floor?: number;
      fall?: number;
      stretch?: number;
    } = {},
  ): void {
    const { way, spread = 1 } = o;
    for (let i = 0; i < n; i++) {
      const d = this.around();
      const k = speed * this.r(1, 0.25);
      const v: V = way
        ? [
            way[0] * k + d[0] * k * spread,
            way[1] * k + d[1] * k * spread,
            way[2] * k + d[2] * k * spread,
          ]
        : [d[0] * k, (d[1] * 0.8 + 0.25) * k, d[2] * k];
      this.glows.add(GLOW.streak, {
        at,
        vel: v,
        size: (o.size ?? 0.14) * this.r(1.3, 0.6),
        color: o.color ?? (i % 3 ? EMBER : SPARK),
        life: (o.life ?? 22) * this.r(1.35, 0.55),
        drag: 0.93,
        fall: o.fall ?? 0.034,
        stretch: o.stretch ?? 2.4,
        floor: o.floor ?? -999,
        flown: way !== undefined,
      });
    }
  }

  debris(
    at: V,
    n: number,
    speed: number,
    floor: number,
    o: { paint?: V; clod?: number; size?: number; hot?: number; smoky?: number; way?: V } = {},
  ): void {
    const sod: V = [at[0], floor, at[2]];
    if (o.clod && this.wet(sod)) return drops(this, sod, n * 2, speed, (o.size ?? 0.5) * 3);
    const paint = o.clod ? gain(this.dust, o.clod) : o.paint;
    for (let i = 0; i < n; i++) {
      const d = this.around(0.7);
      const k = speed * this.r(1, 0.35);
      const way = o.way ?? [0, 0.75, 0];
      this.shards.add({
        at: [at[0] + d[0], at[1] + d[1], at[2] + d[2]],
        vel: [(d[0] + way[0]) * k, (Math.abs(d[1]) * 0.6 + way[1]) * k, (d[2] + way[2]) * k],
        size: (o.size ?? 0.5) * this.r(1.35, 0.5),
        color: paint && i % 4 ? paint : i % 2 ? RUST : IRON,
        life: this.r(150, 80),
        floor,
        hot: (o.hot ?? 0) * this.r(1, 0.4),
        smoky: i < (o.smoky ?? 0),
      });
    }
  }

  puffs(
    at: V,
    n: number,
    o: {
      stage: Stage;
      size: number;
      speed?: number;
      up?: number;
      alpha?: number;
      life?: number;
      tint?: V;
      floor?: number;
      ring?: number;
      from?: number;
      drag?: number;
    },
  ): void {
    const lit = this.lit(o.stage, at[0], at[1], at[2]);
    const tint = o.tint ?? this.dust;
    const drag = o.drag ?? 0.9;
    const ring = o.ring ?? o.size * 0.4;
    if (!o.tint && this.wet(at)) {
      const { size, speed = 0, alpha = 0.6, life = 40, up = 0.04 } = o;
      return spatter(this, at, n, { size, speed, alpha, life, ring, up, lit });
    }
    const reach = ring + (o.speed ?? 0) / (1 - drag);
    const full = n > 5 ? Math.max(o.size * 1.5, (reach * Math.PI * 0.92) / n) : o.size * 1.6;
    for (let i = 0; i < n; i++) {
      const a = ((i + this.r(0.42)) / n) * Math.PI * 2;
      const k = (o.speed ?? 0) * this.r(1.15, 0.7);
      const w = this.r(1.1, 0.9);
      const size = o.size * this.r(1.2, 0.72);
      const life = (o.life ?? 40) * this.r(1.25, 0.75);
      this.clouds.add({
        at: [at[0] + Math.cos(a) * ring, at[1] + size * 0.42, at[2] + Math.sin(a) * ring],
        vel: [Math.cos(a) * k, (o.up ?? 0.04) * this.r(1.4, 0.5), Math.sin(a) * k],
        size,
        grow: (2 * Math.max(0, full * this.r(1.15, 0.8) - size)) / life,
        life,
        tint: [tint[0] * w, tint[1] * w, tint[2] * w],
        alpha: o.alpha ?? 0.6,
        drag,
        from: o.from ?? this.r(16, 8),
        lit,
        rush: 1.5,
        tilt: 0.7,
      });
    }
  }

  skirt(
    [x, y, z]: V,
    R: number,
    o: {
      stage: Stage;
      from?: number;
      tall?: number;
      alpha?: number;
      life?: number;
      tint?: V;
      drag?: number;
    },
  ): void {
    const {
      from = R * 0.24,
      tall = R * 0.2 + 0.6,
      life = 30 + R * 1.2,
      drag = 0.88,
      alpha = 0.7,
      tint = this.dust,
    } = o;
    const wave = { stage: o.stage, from, tall, life, drag, alpha, lit: this.lit(o.stage, x, y, z) };
    if (!o.tint && this.wet([x, y, z])) return crown(this, [x, y, z], R, wave);
    const wet = tint === SPUME ? 1 : 0;
    this.surge.add([x, y, z], R, { ...wave, tint, wet }, () => this.r(1, 0));
  }

  hoop(stage: Stage, [x, y, z]: V, r: number, wide: number, color: V, alpha: number): void {
    const n = Math.round(Math.min(72, 30 + r * 0.9));
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
      return { x: px, y: groundAt(stage, px, pz, y + 8) + 0.5, z: pz };
    });
    this.trails.add(
      pts,
      () => wide,
      color,
      () => alpha,
    );
  }

  loop([x, y, z]: V, side: V, up: V, r: number, wide: number, color: V, alpha: number): void {
    const pts = Array.from({ length: 33 }, (_, i) => {
      const [c, s] = [Math.cos((i / 32) * Math.PI * 2) * r, Math.sin((i / 32) * Math.PI * 2) * r];
      return {
        x: x + side[0] * c + up[0] * s,
        y: y + side[1] * c + up[1] * s,
        z: z + side[2] * c + up[2] * s,
      };
    });
    this.trails.add(
      pts,
      () => wide,
      color,
      () => alpha,
    );
  }

  spume(
    at: V,
    n: number,
    o: { stage: Stage; way: V; speed: number; size?: number; spread?: number; life?: number },
  ): void {
    const { way, speed, size = 1.2, spread = 0.5, life = 24 } = o;
    const lit = this.lit(o.stage, at[0], at[1], at[2]);
    for (let i = 0; i < n; i++) {
      const d = this.around();
      const k = speed * this.r(1.2, 0.5);
      this.clouds.add({
        at: [at[0] + d[0] * size * 0.5, at[1] + d[1] * size * 0.4, at[2] + d[2] * size * 0.5],
        vel: [
          (way[0] + d[0] * spread) * k,
          (way[1] + d[1] * spread) * k,
          (way[2] + d[2] * spread) * k,
        ],
        size: size * this.r(1.3, 0.7),
        grow: size * 0.055,
        life: life * this.r(1.2, 0.7),
        tint: SPUME,
        alpha: 0.46,
        drag: 0.9,
        lift: -0.012,
        from: this.r(9, 4),
        lit,
        rush: 1.3,
        tilt: 2,
      });
    }
    this.sparks(at, n * 3, speed * 1.5, {
      color: [1.9, 1.9, 1.85],
      way: [way[0], way[1] + 0.5, way[2]],
      spread: spread * 1.3,
      size: 0.13,
      life: 20,
      fall: 0.07,
      stretch: 1.2,
    });
  }

  boom(at: V, R: number, o: Boom): void {
    const [x, y, z] = at;
    const k = R / 6;
    const long = o.long ?? 1;
    const floor = groundAt(o.stage, x, z, y + 4);
    const low = y - floor < R + 2.5;
    const lit = this.lit(o.stage, x, y, z);
    const soot = o.soot ?? 0.92;
    const over = Math.max(BEHIND, R * 0.9);
    this.lamps.flash(
      [x, y + over, z],
      [1, 0.6, 0.3],
      Math.min(10 * R * R, 7 * over * over) * (o.force ?? 1),
      13 + R,
    );
    const front = -Math.max(BEHIND, R * 0.7);
    const share =
      1 /
      (1 +
        this.blasts.filter((b) => Math.hypot(b.at[0] - x, b.at[1] - y, b.at[2] - z) < CROWD)
          .length);
    this.blasts.push({ at, age: 0 });
    this.glows.add(GLOW.star, {
      at,
      size: 2.1 * R,
      grow: 0.12 * R,
      color: [5, 3.8, 2.3],
      alpha: share,
      life: 4,
      hold: 0.7,
      front,
    });
    this.glows.add(GLOW.orb, {
      at,
      size: 2.9 * R,
      color: [1.5, 0.62, 0.16],
      alpha: 0.8 * share,
      life: 9,
      hold: 0.45,
      front,
    });
    this.glows.add(GLOW.ring, {
      at,
      size: 0.9 * R,
      grow: 0.36 * R,
      color: [1.7, 1.25, 0.8],
      alpha: 0.42,
      life: 8,
      spin: 0,
      hold: 0.1,
    });
    const life = (28 + 2.7 * R) * long;
    this.clouds.add({
      at,
      book: BOOK.blast,
      size: 1.28 * R,
      grow: 0.012 * R,
      life,
      tint: SOOT,
      alpha: soot,
      fire: 1.05,
      vel: [0, 0.03 * k, 0],
      lift: 0.0012,
      rush: 1.75,
      lit,
      spin: 0.004,
      tilt: 3,
    });
    const n = 3 + Math.round(k * 1.5);
    for (let i = 0; i < n; i++) {
      const d = this.around(0.8);
      const far = R * this.r(0.78, 0.42);
      if (low) d[1] = Math.abs(d[1]) * 0.8;
      this.clouds.add({
        at: [x + d[0] * far, y + d[1] * far, z + d[2] * far],
        vel: [d[0] * R * 0.024, d[1] * R * 0.024, d[2] * R * 0.024],
        book: BOOK.blast,
        size: R * this.r(0.86, 0.52),
        grow: 0.01 * R,
        life: life * this.r(1, 0.66),
        tint: SOOT,
        alpha: soot * 0.92,
        fire: this.r(1.25, 0.8),
        delay: Math.floor(this.r(4, 0)),
        drag: 0.93,
        lift: 0.0016,
        rush: 1.7,
        lit,
        tilt: 3,
      });
    }
    this.sparks(at, Math.round(10 + 9 * k), 0.75 + 0.16 * R, {
      size: 0.1 + 0.012 * R,
      life: 20 + R,
      floor,
    });
    this.debris(at, o.lumps ?? Math.round(2 + 3 * k), 0.42 + 0.055 * R, floor, {
      ...(o.paint ? { paint: o.paint } : {}),
      size: 0.3 + 0.03 * R,
      hot: 0.9,
      smoky: Math.round(k),
    });
    if (R > 8)
      this.puffs([x, y, z], Math.round(R * 0.5), {
        stage: o.stage,
        size: R * 0.55,
        speed: 0.12,
        up: 0.12,
        alpha: 0.6 * soot,
        life: 70 * long,
        tint: ASH,
        ring: R * 0.35,
        from: 8,
        drag: 0.96,
      });
    if (!low) return;
    if (this.wet([x, floor, z])) column(this, [x, floor, z], R, lit);
    this.skirt([x, floor, z], R * 1.65 + 2, {
      stage: o.stage,
      from: R * 0.45,
      tall: R * 0.34 + 0.4,
      alpha: 0.72,
      life: 40 + R,
    });
    this.marks.ring({
      at: [x, floor, z],
      size: R * 0.8,
      grow: 0.42 * R,
      color: [1.5, 1.35, 1.1],
      alpha: 0.4,
      life: 10,
      hold: 0.2,
    });
    if ((o.scar ?? true) && !this.wet([x, floor, z]))
      this.marks.scar({
        at: [x, floor, z],
        size: R * 1.05,
        color: [0.03, 0.024, 0.022],
        alpha: 0.85,
        life: 620,
      });
  }
}

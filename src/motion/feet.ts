import { clamp } from "#/math.ts";
import { ease, mix } from "./keyframes.ts";
import { SIDE, type Side } from "./leg.ts";

const SWING = 0.44;
const LEASH = 4.2;
const wrap = (a: number): number => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

export interface Sole {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  lift: number;
  rise: number;
  bank: number;
}
export interface FootMark {
  side: Side;
  hard: number;
  x: number;
  y: number;
  z: number;
}
export interface Ground {
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  push: readonly [x: number, z: number];
  at(x: number, z: number): number;
}
export interface Rest {
  x: number;
  z: number;
  out: number;
  pitch: number;
}
export type Footing = "gait" | "plant" | "set" | "ride" | "free";
export interface Pace {
  walk: number;
  span: number;
  slack: number;
  brisk: boolean;
}

interface Trip {
  on: boolean;
  t: number;
  span: number;
  high: number;
  hard: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}
interface Local {
  x: number;
  z: number;
  yaw: number;
}

const sole = (): Sole => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, lift: 0, rise: 0, bank: 0 });
const trip = (): Trip => ({
  on: false,
  t: 0,
  span: 1,
  high: 1,
  hard: 0.3,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
});
const local = (): Local => ({ x: 0, z: 0, yaw: 0 });

export interface FeetState {
  sole: Record<Side, Sole>;
  trip: Record<Side, Trip>;
  glide: Record<Side, Local>;
  loose: Record<Side, boolean>;
  mode: Footing;
  phase: number;
  scrape: number;
  yaw: number;
  fresh: boolean;
}

export const feetState = (): FeetState => ({
  sole: { L: sole(), R: sole() },
  trip: { L: trip(), R: trip() },
  glide: { L: local(), R: local() },
  loose: { L: true, R: true },
  mode: "free",
  phase: 0,
  scrape: 0,
  yaw: 0,
  fresh: true,
});

const BOTH = ["L", "R"] as const;
const BRISK = { high: 0.7, hard: 0.5 };
const SLACK = 0.6;
const GRIPS: ReadonlySet<Footing> = new Set(["gait", "plant"]);
const other = (n: Side): Side => (n === "L" ? "R" : "L");

export class Feet {
  readonly reach: number;
  readonly stride: number;
  readonly high: number;
  s = feetState();
  marks: FootMark[] = [];
  constructor(reach: number, stride: number, high = 1.7) {
    this.reach = reach;
    this.stride = stride;
    this.high = high;
  }

  private place(g: Ground, r: Rest, n: Side, ahead = 0): { x: number; z: number; yaw: number } {
    const sn = Math.sin(g.yaw);
    const cs = Math.cos(g.yaw);
    const x = SIDE[n] * r.x;
    return {
      x: g.x + cs * x + sn * r.z + g.vx * ahead,
      z: g.z - sn * x + cs * r.z + g.vz * ahead,
      yaw: g.yaw + SIDE[n] * r.out,
    };
  }

  private lie(g: Ground, o: Sole): void {
    const y = (x: number, z: number): number => clamp(g.at(x, z), g.y - 1.8, g.y + 2.4);
    o.y = y(o.x, o.z);
    const sn = Math.sin(o.yaw);
    const cs = Math.cos(o.yaw);
    o.rise = clamp(
      Math.atan2(y(o.x + sn * 1.2, o.z + cs * 1.2) - y(o.x - sn * 1.2, o.z - cs * 1.2), 2.4),
      -0.6,
      0.6,
    );
    o.bank = clamp(Math.atan2(y(o.x + cs, o.z - sn) - y(o.x - cs, o.z + sn), 2), -0.5, 0.5);
  }

  private depart(n: Side, span: number, high: number, hard: number): void {
    const o = this.s.sole[n];
    this.s.trip[n] = {
      on: true,
      t: 0,
      span: Math.max(3, span),
      high,
      hard,
      x: o.x,
      y: o.y + o.lift,
      z: o.z,
      yaw: o.yaw,
      pitch: o.pitch,
    };
  }

  private arrive(n: Side): void {
    const t = this.s.trip[n];
    const o = this.s.sole[n];
    t.on = false;
    o.lift = 0;
    this.marks.push({ side: n, hard: t.hard, x: o.x, y: o.y, z: o.z });
  }

  private carry(
    g: Ground,
    n: Side,
    k: number,
    to: { x: number; z: number; yaw: number },
    rest: number,
  ): void {
    const o = this.s.sole[n];
    const t = this.s.trip[n];
    const u = ease(k);
    o.x = mix(t.x, to.x, u);
    o.z = mix(t.z, to.z, u);
    o.yaw = t.yaw + wrap(to.yaw - t.yaw) * u;
    this.lie(g, o);
    const from = mix(t.y, o.y, u) - o.y;
    o.lift = Math.max(0, from) + t.high * Math.sin(Math.PI * clamp(k, 0, 1) ** 0.85);
    const full = Math.min(1, t.high);
    const off = mix(t.pitch, Math.max(t.pitch, 0.42 * full), ease(k / 0.22));
    o.pitch = mix(mix(off, -0.26 * full, ease((k - 0.12) / 0.64)), rest, ease((k - 0.74) / 0.26));
  }

  private pivot(g: Ground, turn: number): void {
    const a = turn * clamp((Math.abs(turn) - 0.02) / 0.05, 0, 0.92);
    if (!a) return;
    const cs = Math.cos(a);
    const sn = Math.sin(a);
    const ox = g.x - g.vx;
    const oz = g.z - g.vz;
    for (const n of BOTH)
      for (const o of [this.s.sole[n], this.s.trip[n]]) {
        const x = o.x - ox;
        const z = o.z - oz;
        o.x = ox + x * cs + z * sn;
        o.z = oz + z * cs - x * sn;
        o.yaw += a;
      }
    this.s.scrape = Math.abs(a) * 4;
  }

  private part(g: Ground, rest: Record<Side, Rest>): void {
    const { sole: o, trip: t } = this.s;
    const cs = Math.cos(g.yaw);
    const sn = Math.sin(g.yaw);
    const dx = o.L.x - o.R.x;
    const dz = o.L.z - o.R.z;
    const wide = dx * cs - dz * sn;
    const long = Math.abs(dx * sn + dz * cs);
    const lack = (rest.L.x + rest.R.x) * mix(0.72, 0.4, ease((long - 1.5) / 3.5)) - wide;
    if (lack <= 0) return;
    const share = t.L.on === t.R.on ? 0.5 : t.L.on ? 1 : 0;
    for (const n of BOTH) {
      const k = SIDE[n] * lack * (n === "L" ? share : 1 - share);
      if (!k) continue;
      o[n].x += cs * k;
      o[n].z -= sn * k;
      this.lie(g, o[n]);
    }
  }

  private leash(g: Ground, rest: Record<Side, Rest>): void {
    for (const n of BOTH) {
      if (this.s.trip[n].on) continue;
      const o = this.s.sole[n];
      const p = this.place(g, rest[n], n);
      const x = o.x - p.x;
      const z = o.z - p.z;
      const d = Math.hypot(x, z);
      if (d <= LEASH) continue;
      o.x = p.x + (x * LEASH) / d;
      o.z = p.z + (z * LEASH) / d;
      this.lie(g, o);
      this.s.scrape = Math.max(this.s.scrape, d - LEASH);
    }
  }

  private follow(g: Ground, n: Side): void {
    const o = this.s.sole[n];
    const l = this.s.glide[n];
    o.x = g.x + Math.cos(g.yaw) * l.x + Math.sin(g.yaw) * l.z;
    o.z = g.z - Math.sin(g.yaw) * l.x + Math.cos(g.yaw) * l.z;
    o.yaw = g.yaw + l.yaw;
    this.lie(g, o);
  }

  private shove([x, z]: Ground["push"]): void {
    for (const n of BOTH)
      for (const o of [this.s.sole[n], this.s.trip[n]]) {
        o.x += x;
        o.z += z;
      }
  }

  private borne(mode: Footing, g: Ground, rest: Record<Side, Rest>): void {
    const s = this.s;
    const gripped = GRIPS.has(s.mode);
    for (const n of BOTH) {
      const o = s.sole[n];
      const l = s.glide[n];
      if (s.mode !== "set") s.loose[n] = !gripped || s.trip[n].on;
      if (gripped) {
        const dx = o.x - g.x + g.vx;
        const dz = o.z - g.z + g.vz;
        l.x = clamp(dx * Math.cos(g.yaw) - dz * Math.sin(g.yaw), -5, 5);
        l.z = clamp(dx * Math.sin(g.yaw) + dz * Math.cos(g.yaw), -5, 5);
        l.yaw = wrap(o.yaw - g.yaw);
        s.trip[n].on = false;
      }
      const x = SIDE[n] * rest[n].x - l.x;
      const z = rest[n].z - l.z;
      if (Math.hypot(x, z) > SLACK) s.loose[n] = true;
      if (mode !== "set" || s.loose[n]) {
        const k = mode === "free" ? 0.16 : s.mode === "free" ? 0.6 : 0.24;
        l.x += x * k;
        l.z += z * k;
        l.yaw += (SIDE[n] * rest[n].out - l.yaw) * k;
        o.pitch += (rest[n].pitch - o.pitch) * 0.4;
      }
      o.lift *= 0.6;
      this.follow(g, n);
    }
    s.scrape = mode === "free" ? 0 : Math.hypot(g.vx, g.vz);
    s.mode = mode;
  }

  hold(g: Ground): void {
    if (GRIPS.has(this.s.mode)) return;
    for (const n of BOTH) this.follow(g, n);
    this.s.yaw = g.yaw;
  }

  step(
    mode: Footing,
    g: Ground,
    rest: Record<Side, Rest>,
    { walk, span, slack, brisk }: Pace,
  ): void {
    const s = this.s;
    this.marks = [];
    s.scrape = 0;
    const speed = Math.hypot(g.vx, g.vz);
    if (s.fresh) {
      for (const n of BOTH) {
        const o = s.sole[n];
        Object.assign(o, this.place(g, rest[n], n), { pitch: rest[n].pitch, lift: 0 });
        this.lie(g, o);
        s.trip[n].on = false;
        s.glide[n] = { x: SIDE[n] * rest[n].x, z: rest[n].z, yaw: SIDE[n] * rest[n].out };
      }
      s.mode = "free";
      s.yaw = g.yaw;
      s.fresh = false;
    }
    this.shove(g.push);
    if (GRIPS.has(s.mode)) this.pivot(g, wrap(g.yaw - s.yaw));
    s.yaw = g.yaw;
    if (!GRIPS.has(mode)) return this.borne(mode, g, rest);
    if (mode === "gait") {
      const pace = Math.max(speed, walk * 0.55);
      if (s.mode !== "gait") {
        const lag = (n: Side): number => (s.sole[n].x - g.x) * g.vx + (s.sole[n].z - g.z) * g.vz;
        s.phase = s.trip.L.on ? 0 : s.trip.R.on || lag("L") >= lag("R") ? 0.5 : 0;
        for (const n of BOTH) s.trip[n].on = false;
      }
      const beat = pace / this.stride;
      s.phase = (s.phase + beat) % 1;
      const over = (this.stride * (1 - SWING)) / 2;
      const vx = g.vx / Math.max(0.01, speed);
      const vz = g.vz / Math.max(0.01, speed);
      const full = clamp(speed / walk, 0, 1.2);
      for (const n of BOTH) {
        const u = (s.phase + (n === "L" ? 0 : 0.5)) % 1;
        const t = s.trip[n];
        if (u < SWING) {
          if (!t.on) this.depart(n, 1, 1.5, 0.35);
          t.hard = 0.35;
          t.high = this.high;
          const p = this.place(g, rest[n], n, (SWING - u) / beat);
          p.x += vx * over * full;
          p.z += vz * over * full;
          this.carry(g, n, u / SWING, p, -0.13 * full);
        } else {
          if (t.on) this.arrive(n);
          const off = 0.4 * full * ease(((u - SWING) / (1 - SWING) - 0.62) / 0.38);
          s.sole[n].pitch += (rest[n].pitch + off - s.sole[n].pitch) * 0.34;
          s.sole[n].lift *= 0.6;
        }
      }
      this.part(g, rest);
      this.leash(g, rest);
      s.mode = mode;
      return;
    }
    let worst: Side | null = null;
    let need = 1;
    for (const n of BOTH) {
      const o = s.sole[n];
      if (s.mode === "gait" && s.trip[n].on) {
        const left = 1 - clamp((s.phase + (n === "L" ? 0 : 0.5)) % 1, 0, SWING) / SWING;
        this.depart(n, span * left, 1.7 * left, 0.3);
      }
      const t = s.trip[n];
      const far = Math.hypot(o.x - g.x, o.z - g.z) > this.reach;
      if (t.on) {
        t.t++;
        const left = Math.max(0, t.span - t.t);
        const fade = Math.min(1, 1 / (0.4 + speed * 0.25));
        this.carry(g, n, t.t / t.span, this.place(g, rest[n], n, left * fade), rest[n].pitch);
        if (t.t >= t.span) this.arrive(n);
        continue;
      }
      const p = this.place(g, rest[n], n);
      o.pitch += (rest[n].pitch - o.pitch) * 0.2;
      o.lift *= 0.6;
      const gap =
        Math.hypot(o.x - p.x, o.z - p.z) / slack +
        Math.abs(wrap(o.yaw - p.yaw)) / 0.5 +
        (far ? 9 : 0);
      if (brisk && gap > 1) this.depart(n, span, BRISK.high, BRISK.hard);
      else if (gap > need) {
        need = gap;
        worst = n;
      }
    }
    if (worst) {
      const t = s.trip[other(worst)];
      if (!t.on || t.t / t.span > 0.55 || need > 9)
        this.depart(
          worst,
          need > 9 ? Math.min(6, span) : span,
          clamp(0.5 + need * 0.4, 0.7, 2),
          0.28,
        );
    }
    this.part(g, rest);
    this.leash(g, rest);
    s.mode = mode;
  }
}

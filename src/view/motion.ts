import { Euler, Matrix4, Quaternion, Vector3 } from "three/webgpu";
import { ST, type Fighter, type World, alive, spec } from "../sim/state.ts";
import { groundAt } from "../sim/stage.ts";
import { wrap } from "../sim/math.ts";
import { HEAVY } from "../tuning.ts";
import { ACTS, ARCS, CHANNELS, type Channel, type Form, type Hold, KEEL, MOVES, THRUST, type Part, type Pose, STYLES, SWINGS, type Style, zero } from "./pose.ts";
import { Clearance } from "./clearance.ts";
import type { MechRig } from "./rig.ts";

const SIDE = { L: 1, R: -1 } as const;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const ease = (t: number): number => {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
};

const sweep = (af: number, start: number, active: number): number => ease((af - start + 5) / (active + 6));

const LEAD: Partial<Record<Channel, number>> = { waistY: 1.5, waistX: 1.5, yaw: 1.6, chestY: 1.28, chestX: 1.28, chestZ: 1.28, pitch: 1.4, Lx: 1.7, Lz: 1.7, Rx: 1.7, Rz: 1.7, Lp: 1.7, Rp: 1.7, py: 1.7 };

const FOOT: ReadonlySet<Channel> = new Set(["Lx", "Ly", "Lz", "Lp", "Rx", "Ry", "Rz", "Rp", "py"] as Channel[]);
const CORE: ReadonlySet<Channel> = new Set(["pitch", "roll", "yaw", "tumble", "waistX", "waistY", "waistZ", "chestX", "chestY", "chestZ"] as Channel[]);
const SLING = 1.25;
const WRIST = 1.1;
const BEND = 2.3;
const KNEE = 1.95;
const SOFT: ReadonlySet<Channel> = new Set(["sail", "sailL", "sailUp", "sailBack", "skirt", "heat"] as Channel[]);

const FORM: Partial<Record<number, Form>> = { [ST.dash]: "dash", [ST.rise]: "rise", [ST.fall]: "fall", [ST.step]: "step", [ST.land]: "land", [ST.guard]: "guard", [ST.guardHit]: "guard" };

export interface FootMark {
  side: "L" | "R";
  hard: number;
}

export class Motion {
  readonly style: Style;
  cur = zero();
  prev = zero();
  private vel = zero();
  private phase = 0;
  private idle: number;
  private lastPlant = 0;
  private spinAngle = 0;
  marks: FootMark[] = [];
  private grip = { on: 0, h: new Vector3(-4, 0, 2), d: new Vector3(0, 0, 1), e: new Vector3(0, -1, 0) };
  private gripWas = { on: 0, h: new Vector3(-4, 0, 2), d: new Vector3(0, 0, 1), e: new Vector3(0, -1, 0) };
  private angle = 0;
  private tilt = 0;
  private tmp = { v: new Vector3(), q: new Quaternion(), q2: new Quaternion(), q3: new Quaternion(), e: new Euler(), m: new Matrix4() };
  private slack: number;
  private readonly clear: Clearance;
  private readonly ball: number;
  private readonly tuck: number;
  private legs: { thigh: number; shin: number; sole: number };

  constructor(readonly rig: MechRig, seed = 0) {
    this.style = STYLES[rig.model.id]!;
    this.idle = seed * 1.7;
    const at = (n: string) => rig.model.bones.find((b) => b.name === n)!.at;
    const knee = at("kneeL");
    const ankle = at("ankleL");
    this.legs = { thigh: Math.hypot(knee[1], knee[2]), shin: Math.hypot(ankle[1], ankle[2]), sole: at("pelvis")[1] + at("hipL")[1] + knee[1] + ankle[1] };
    this.slack = this.style.gunBody ? 0.3 : at("skirtFL")[2] * 0.75;
    this.cur.gun = 1;
    this.prev.gun = 1;
    this.clear = new Clearance(rig.model, rig.bones);
    this.tuck = Math.cos(Math.PI - (STYLES[rig.model.id]!.knee ?? KNEE));
    this.ball = rig.model.bones.find((d) => d.name === "toeL")!.at[2];
  }

  kick(c: Channel, v: number): void {
    this.vel[c] += v;
  }

  struck(ahead: number, across: number, k: number, melee: boolean): void {
    this.blow = { ahead, across, k: Math.min(1.4, k * (melee ? 1.25 : 0.9)) };
  }

  private blow = { ahead: -1, across: 0, k: 1 };

  mirror(o: Motion): void {
    this.cur = { ...o.cur };
    this.prev = { ...o.prev };
    this.spinAngle = o.spinAngle;
    this.point = { ...o.point };
    this.pointWas = { ...o.pointWas };
    this.look = { ...o.look };
    this.idle = o.idle;
    this.sway = { ...o.sway };
    this.swayWas = { ...o.swayWas };
    for (const [a, b] of [[this.grip, o.grip], [this.gripWas, o.gripWas]] as const) {
      a.on = b.on;
      a.h.copy(b.h);
      a.d.copy(b.d);
      a.e.copy(b.e);
    }
    for (const n of ["L", "R"] as const) {
      this.poles[n].copy(o.poles[n]);
      this.polesWas[n].copy(o.polesWas[n]);
    }
    this.clear.copy(o.clear);
  }

  reset(): void {
    this.vel = zero();
  }

  tick(w: World, f: Fighter): void {
    this.prev = { ...this.cur };
    this.marks.length = 0;
    this.gripWas.on = this.grip.on;
    this.gripWas.h.copy(this.grip.h);
    this.gripWas.d.copy(this.grip.d);
    this.gripWas.e.copy(this.grip.e);
    if (f.stop > 0) {
      this.clear.hold();
      this.polesWas.R.copy(this.poles.R);
      this.polesWas.L.copy(this.poles.L);
      return;
    }
    const p = zero();
    const s = this.style;
    this.idle += 1 / 60;
    let omega = 15;
    let upper = 15;
    const speed = Math.hypot(f.vx, f.vz);
    const fx = Math.sin(f.yaw);
    const fz = Math.cos(f.yaw);
    const ahead = f.vx * fx + f.vz * fz;
    const side = f.vx * fz - f.vz * fx;
    const put = (o: Part): void => {
      for (const k in o) p[k as Channel] = o[k as Channel]!;
    };
    put(s.carry);
    const breath = Math.sin(this.idle * 1.7);
    const st = s.stance;
    put({ Lx: st, Rx: st, Lz: 0.55, Rz: -0.75, py: -0.45 - breath * 0.05 });
    p.chestX += breath * 0.014 + 0.02;
    p.headX = -p.chestX * 0.8 - p.waistX * 0.8;
    p.Lk = 0.16;
    p.Rk = 0.2;

    const air = (o: Part): void => put({ py: 0, Lp: 0.5, Rp: 0.6, ...o });
    switch (f.st) {
      case ST.ground: {
        const k = clamp(speed / 0.4, 0, 1);
        if (k > 0.05 && !s.hover) {
          this.phase = (this.phase + speed / s.stride) % 1;
          this.gait(p, this.phase, k, s.stride);
          omega = 34;
        } else if (s.hover && k > 0.05) {
          put({ pitch: 0.1 * k, Lz: 1.1, Rz: -1.2, py: -0.8 + Math.sin(this.idle * 5) * 0.06 });
          p.pitch = 0.14 * k;
        }
        if (k <= 0.05) {
          put(s.rest);
          p.py -= breath * 0.05;
          p.chestX += breath * 0.014;
          p.headX = -p.chestX * 0.8 - p.waistX * 0.8;
          p.headY = -(p.yaw + p.waistY + p.chestY);
          omega = 9;
          upper = 9;
        }
        break;
      }
      case ST.rise: {
        const k = clamp(f.sf / 10, 0, 1);
        const fwd = clamp(ahead / 1.6, -1, 1);
        const lat = clamp(side / 1.6, -1, 1);
        air({ pitch: 0.04 + fwd * 0.42, roll: -lat * 0.4, Lz: mix(0.9, 2.1, k) - fwd * 0.6, Rz: mix(-0.4, -1.7, k) - fwd * 1.6, Ly: mix(0.6, 3.5, k), Ry: mix(0.4, 0.5, k) + Math.abs(fwd) * 1.4, Lx: st + 0.3, Rx: st + 0.5 + Math.max(0, lat) * 0.6, Lp: 0.35, Rp: 1.05, chestX: -0.2 - fwd * 0.08, waistX: -0.08, headX: -0.1 - fwd * 0.3 });
        p.rz += 0.16;
        p.lz += 0.22;
        p.le -= 0.2;
        p.sail = 0.22;
        p.sailBack = -0.1;
        p.heat = 1;
        break;
      }
      case ST.fall: {
        const k = clamp(-f.vy / 1.2, 0, 1);
        const fwd = clamp(ahead / 1.6, -1, 1);
        const lat = clamp(side / 1.6, -1, 1);
        const reach = clamp(1 - (f.y - groundAt(w.stage, f.x, f.z, f.y + 2)) / 22, 0, 1) * k;
        air({ pitch: 0.06 + fwd * 0.4 - reach * 0.22, roll: -lat * 0.4, Lz: 1.9 - fwd * 1.1 + reach * 0.6, Rz: -1.3 - fwd * 2.2 + reach * 1.2, Ly: 2.5 - reach * 2.4, Ry: 1.5 + Math.abs(fwd) * 1.5 - reach * 1.6, Lx: st + 0.5, Rx: st + 0.7 + Math.max(0, lat) * 0.5, Lp: 0.3 - reach * 0.35, Rp: 0.9 - reach * 0.8, chestX: 0.16 + reach * 0.16, waistX: 0.08, headX: 0.12 - fwd * 0.25 });
        p.rz += 0.4 * k + reach * 0.2;
        p.lz += 0.5 * k + reach * 0.2;
        p.lx -= 0.2 * k;
        p.sail = 0.35 * k;
        p.sailUp = 0.3 * k;
        p.heat = 0.25;
        omega = 10;
        break;
      }
      case ST.dash: {
        const burst = clamp(1 - (f.sf - 4) / 12, 0, 1);
        const gather = f.sf < 4;
        const gait = s.hover && f.grounded;
        const sway = Math.sin(f.sf * 0.13) * 0.11 * clamp((f.sf - 10) / 16, 0, 1);
        const swim = Math.sin(f.sf * 0.13 - 0.9) * clamp((f.sf - 12) / 16, 0, 1);
        const lean = gait ? 0.3 + burst * 0.2 : gather ? 0.42 : (1.08 + burst * 0.24) * s.dive;
        air(gather
          ? { pitch: lean, py: -0.6, Lz: 1.6, Rz: -0.6, Ly: 3.1, Ry: 3.6, Lp: 0.3, Rp: 0.9, waistX: 0.2, chestX: 0.3, headX: -0.5 }
          : { pitch: lean, yaw: sway + 0.3, Lz: 0.6 - burst * 1.4, Rz: -6.4 - burst * 0.8 + swim * 0.9, Ly: 5.2 - burst * 0.4 + swim * 0.5, Ry: 3.4 + burst * 0.5 - swim * 0.6, Lx: st + 0.7, Rx: st + 0.9, Lp: 0.75, Rp: 1.6, waistX: -0.12, waistY: -0.1, chestY: -0.16, chestX: -0.2, chestZ: sway, headX: -lean * 0.78 });
        if (gait) put({ pitch: 0.16 + burst * 0.14, yaw: sway * 0.5, Lz: 2.7, Rz: 0.7, Lx: 1.7, Rx: 1.9, Ly: 0.1, Ry: 0.1, Lp: -0.12, Rp: -0.08, py: -1.9, chestX: 0.16, headX: -0.3 });
        const cruise = gait ? 0 : ease((f.sf - 11) / 12);
        if (!gait && !gather) {
          const k = burst;
          if (s.glide === "ski") put({ pitch: 0.42 + k * 0.2, Lz: 1.7 + swim * 0.4, Rz: 0.5 - swim * 0.4, Lx: st + 0.5, Rx: st + 0.5, Ly: 1.5, Ry: 1.1, Lp: -0.3, Rp: -0.1, waistX: 0.14, chestX: 0.12, headX: -0.42 });
          if (s.glide === "ball") put({ pitch: 0.95 + k * 0.25, Lz: 0.4, Rz: -1.2, Lx: st + 0.7, Rx: st + 0.7, Ly: 3.7 + swim * 0.3, Ry: 3.2 - swim * 0.3, Lp: 0.7, Rp: 1.0, waistX: 0.3, chestX: 0.3, headX: -1.0 });
          if (s.glide === "dart") put({ pitch: 1.38 + k * 0.1, yaw: sway, Lz: -7.0 + swim, Rz: -8.0 - swim, Lx: st + 0.15, Rx: st + 0.15, Ly: 5.2, Ry: 4.6, Lp: 1.4, Rp: 1.6, waistX: -0.16, chestX: -0.22, headX: -0.9 });
          if (s.glide === "sail") put({ pitch: 0.5 + k * 0.3, yaw: sway - 0.3, Lz: 2.4 + swim * 0.4, Rz: -3.4 - swim * 0.5, Lx: st + 0.3, Rx: st + 0.3, Ly: 4.4, Ry: 0.7, Lp: 0.9, Rp: 1.3, waistX: -0.1, chestX: -0.16, headX: -0.2 });
        }
        p.pitch = mix(p.pitch, p.pitch * 0.78, cruise);
        p.headX = mix(p.headX, p.headX * 0.8, cruise);
        p.waistY += 0.16 * cruise;
        if (!s.glide) {
          p.Lz += (1.9 + swim * 0.9) * cruise;
          p.Ry += 0.8 * cruise;
        }
        p.rx = mix(p.rx + 0.42, -1.12 - swim * 0.08, cruise);
        p.re = mix(p.re, -0.62, cruise);
        p.rw = mix(p.rw, p.rw * 0.4, cruise);
        p.lx += mix(0.55, 0.12, cruise);
        p.le -= 0.4 * cruise;
        p.lz += 0.18;
        p.roll = clamp(-wrap(Math.atan2(f.dirX, f.dirZ) - f.yaw) * 0.6, -0.5, 0.5);
        p.sail = 0.42 + burst * 0.2;
        p.sailBack = 0.5 + burst * 0.35 + swim * 0.1;
        p.sailUp = swim * 0.12;
        p.pitch += swim * 0.05;
        p.heat = 0.62 + burst * 0.38;
        omega = f.sf < 10 ? 38 : 12;
        upper = f.sf < 10 ? 30 : 12;
        break;
      }
      case ST.dashEnd:
      case ST.stepEnd:
        air({ pitch: -0.36, Lz: 3.0, Rz: 1.0, Ly: 1.5, Ry: 1.9, Lp: -0.3, Rp: 0, chestX: 0.24, waistX: 0.1, headX: 0.05 });
        omega = 22;
        upper = 11;
        p.lz += 0.4;
        p.rz += 0.25;
        p.sail = 0.6;
        p.sailUp = 0.2;
        p.heat = 0.4;
        break;
      case ST.step: {
        const dir = f.dirX * fz - f.dirZ * fx;
        const fwd = f.dirX * fx + f.dirZ * fz;
        const k = clamp(1 - f.sf / 22, 0, 1);
        air({
          roll: -dir * 0.52 * (0.35 + k), pitch: fwd * 0.42 * (0.35 + k), px: 0, py: f.grounded ? -1.6 : -0.4,
          Lx: st + Math.max(0, -dir) * 2.6 * k, Rx: st + Math.max(0, dir) * 2.6 * k, Lz: -fwd * 2, Rz: -fwd * 2.8 - 0.6, Ly: dir > 0 ? 1.4 : 0.2, Ry: dir > 0 ? 0.2 : 1.4, Lp: 0.4, Rp: 0.5,
          chestZ: dir * 0.2, headX: -0.05,
        });
        p.lz += 0.35;
        p.rz += 0.3;
        p.sail = 0.5 * k;
        p.sailUp = 0.25;
        p.heat = 1;
        omega = 34;
        upper = 26;
        break;
      }
      case ST.slide:
        put({ py: -2.3, pitch: -0.22, Lz: 2.6, Rz: -1.6, Lp: -0.05, Rp: 0.4, chestX: 0.3, headX: -0.1, yaw: -0.35 });
        p.lz += 0.45;
        p.sail = 0.7;
        p.heat = 0.5;
        omega = 24;
        break;
      case ST.land: {
        const long = f.sd > 30 ? 1 : 0;
        const hold = f.sd * (long ? 0.7 : 0.55);
        const down = f.sf < hold ? 1 : 1 - ease((f.sf - hold) / Math.max(1, f.sd - hold));
        const deep = mix(4.8, 6.4, clamp((f.sd - 18) / 22, 0, 1)) - (s.gunBody ? 0.4 : 0);
        const late = f.sf < 4 ? 0.25 : 1;
        put({ py: mix(-0.45, -deep, down), Lz: 1.7, Rz: -2.0, Lx: st + 0.6, Rx: st + 0.6, Rp: 0.6 * down, Ry: f.sf < 3 ? 1.3 : 0, chestX: 0.58 * down * late * s.heavy + 0.02, waistX: 0.27 * s.heavy * down * late, headX: -0.62 * down * late });
        if (long) {
          put({ Lz: 2.4, Rz: -2.7, Rp: 1.05 * down, chestY: 0.3 * down, chestZ: 0.14 * down, lx: -0.75 * down, lz: 0.35, le: -0.25, lg: -0.2 });
          p.rx += 0.5 * down;
          p.rz += 0.35 * down;
        }
        this.cur.heat = Math.min(this.cur.heat, 0.05);
        if (!long) {
          p.lz += 0.55 * down;
          p.lx -= 0.3 * down;
          p.rz += 0.3 * down;
        }
        const lag = f.sf < 5 ? 1 : 0;
        p.sail = lag ? 0.75 : 0.1 * down;
        p.sailUp = lag ? 0.9 : -0.5 * down;
        p.sailBack = lag ? 0 : 0.35 * down;
        omega = f.sf < 7 ? 46 : 15;
        upper = f.sf < 10 ? 26 : 14;
        break;
      }
      case ST.guard:
      case ST.guardHit: {
        const hit = f.st === ST.guardHit ? 1 : 0;
        const y = f.grounded ? 0 : 1;
        put({ py: -1.7 * (1 - y), Lz: 1.9, Rz: -2, Ly: y * 0.9, Ry: y * 1.5, Rp: 0.4, waistY: -0.4, chestY: -0.5, chestX: 0.25 - hit * 0.3, headY: 0.7, lx: -1.25, ly: 0.35, lz: 0.05, le: -1.35, lt: 0.5, rx: 0.4, rz: 0.3, re: -1.1 });
        omega = 32;
        upper = 40;
        break;
      }
      case ST.burst: {
        const k = clamp(f.sf / 10, 0, 1);
        air({ py: f.grounded ? -0.8 : 0, Lz: 1.2, Rz: -1.2, Lx: st + 0.7, Rx: st + 0.7, Lp: 0, Rp: 0.1, chestX: mix(0.5, -0.34, k), waistX: mix(0.3, -0.12, k), headX: mix(0.3, -0.25, k) });
        put(k < 0.6 ? { rx: -0.5, re: -1.8, lx: -0.5, le: -1.8 } : { rx: 0.35, rz: 0.95, re: -0.45, lx: 0.35, lz: 0.95, le: -0.45 });
        p.sail = 1.1 * k;
        p.sailUp = 0.6;
        p.heat = 1;
        omega = 26;
        upper = 30;
        break;
      }
      case ST.stagger:
      case ST.recoil: {
        const k = 1 - ease(f.sf / Math.max(1, f.sd));
        const wob = Math.sin(f.sf * 0.42) * 0.1 * k;
        const z = this.blow;
        const q = k * z.k;
        put({ py: f.grounded ? -1.7 * q - 0.4 : 0, pitch: 0.36 * q * z.ahead, roll: -0.3 * q * z.across, pz: 1.1 * q * z.ahead, px: 0.9 * q * z.across, Lz: 2.0 - 1.4 * q * z.ahead, Rz: -1.8 - 1.0 * q * z.ahead, Lx: st + 0.5 + q * z.across, Rx: st + 0.5 - q * z.across, Ly: f.grounded ? Math.max(0, -z.ahead) * 1.2 * q : 1, Ry: f.grounded ? 0 : 1.6, Rp: 0.3 * q, chestX: 0.5 * q * z.ahead + wob, waistX: 0.28 * q * z.ahead, chestY: -0.85 * q * z.across, waistY: -0.35 * q * z.across, chestZ: -0.55 * q * z.across + wob, headX: -0.55 * q * z.ahead, headY: 0.9 * q * z.across, rx: 0.9 * q * z.ahead - 0.1, rz: 0.55 + 0.6 * q, re: -0.35 - 0.4 * (1 - k), lx: 1.1 * q * z.ahead - 0.1, lz: 0.6 + 0.7 * q, le: -0.5 });
        p.sail = 0.5 * k;
        omega = f.sf < 6 ? 36 : 12;
        upper = omega;
        break;
      }
      case ST.stun: {
        const j = Math.sin(f.sf * 1.9) * 0.07;
        put({ py: f.grounded ? -1.5 : 0, Lz: 1.0, Rz: -0.9, Lx: st - 0.2, Rx: st - 0.2, Ly: f.grounded ? 0 : 1.2, Ry: f.grounded ? 0 : 1.6, chestX: 0.36 + j, waistX: 0.2, headX: 0.3 + j * 2, chestZ: j, rx: -0.3 + j * 2, rz: 0.7, re: -1.0 - j, lx: -0.3 - j * 2, lz: 0.6, le: -1.2 + j });
        upper = 40;
        break;
      }
      case ST.knock: {
        const k = clamp(f.sf / 30, 0, 1);
        const late = clamp((f.sf - 4) / 8, 0, 1);
        const drag = Math.sin(f.sf * 0.17) * late * Math.max(0.35, 1 - f.sf / 70);
        const z = this.blow;
        air({ tumble: mix(0.35, 1.4, k), yaw: -(z.across || 0.4) * Math.min(1.5, f.sf * 0.034), roll: -z.across * 0.4 * (1 - k) + Math.sin(f.sf * 0.09) * 0.3, Lz: 1.8, Rz: 0.2, Ly: 1.6, Ry: 2.4, Lx: st + 0.6, Rx: st + 0.9, chestX: mix(-0.35, 0.36, late), waistX: mix(-0.2, 0.15, late), headX: mix(0.55, -0.3, late) + drag * 0.2, rx: mix(0.2, -1.35, late) + drag * 0.5, rz: 1.0 + drag * 0.3, re: -0.5 - drag * 0.35, lx: mix(0.1, -1.0, late) - drag * 0.45, lz: 1.15 - drag * 0.3, le: -0.45 + drag * 0.3, sail: 0.7, sailUp: 0.6 });
        p.Lz += drag * 1.7;
        p.Rz -= drag * 1.9;
        p.Ly += late * 0.9 + drag * 0.6;
        omega = 16;
        upper = 12;
        break;
      }
      case ST.down:
        put({ tumble: 1.5, py: -this.legs.sole - 5.2, Lz: 0.6, Rz: 0.2, Ly: 0.2, Ry: 0.7, Lx: st + 0.7, Rx: st + 0.4, Lp: 0.4, Rp: 0.3, chestX: 0.06, headX: -0.1, rx: -0.3, rz: 0.9, re: -0.5, lx: -0.2, lz: 1.1, le: -0.3, sail: 1.0 });
        omega = 24;
        break;
      case ST.getUp: {
        const k = ease(f.sf / Math.max(1, f.sd));
        const m = clamp(1 - k * 1.7, 0, 1);
        put({ tumble: 1.5 * m, py: mix(-2.9, -0.5, clamp(k * 1.6 - 0.6, 0, 1)) - m * 5, Lz: 1.8, Rz: -1.8, Rp: 0.6, chestX: 0.5 * (1 - k), waistX: 0.3 * (1 - k), headX: -0.4 * (1 - k), rx: 0.2, rz: 0.5, re: -0.8 });
        p.heat = 0.7;
        omega = 16;
        break;
      }
      case ST.ukemi: {
        const k = clamp(f.sf / f.sd, 0, 1);
        air({ tumble: 1.3 * (1 - k) - 0.5 * Math.sin(k * 3.1), Lz: 1.4, Rz: -1, Ly: 2.4, Ry: 2.8, chestX: 0.4 * (1 - k) });
        p.lz += 0.7;
        p.rz += 0.7;
        p.sail = 0.8;
        p.heat = 1;
        omega = 20;
        break;
      }
      case ST.haul: {
        const k = clamp(f.sf / 14, 0, 1);
        const swing = Math.sin(f.sf * 0.22) * (1 - k * 0.5);
        air({ pitch: -0.55 * (1 - k) + 0.2 * k, roll: swing * 0.18, Lz: 3.4 - k * 1.6, Rz: 2.2 - k * 2.6, Ly: 1.2 + swing, Ry: 2.4 - swing, Lx: st + 0.5, Rx: st + 0.7, Lp: 0.7, Rp: 1.0, chestX: 0.42 * (1 - k), waistX: 0.2 * (1 - k), headX: 0.4 * (1 - k), rx: -0.7 + swing * 0.3, rz: 0.75, re: -0.5, lx: -0.9 - swing * 0.3, lz: 0.85, le: -0.4, sail: 0.7, sailUp: 0.5, heat: 0.5 });
        omega = 24;
        upper = 20;
        break;
      }
      case ST.enter:
        air({ pitch: 0.12, Lz: 1.2, Rz: -1.2, Ly: 0.8, Ry: 1.4, Lp: 0.4, Rp: 0.5, sail: 0.5, sailUp: 0.4, heat: 1 });
        break;
      case ST.act:
        if (!f.grounded) {
          const fwd = clamp(ahead / 1.8, -1, 1);
          const lat = clamp(side / 1.8, -1, 1);
          air({ pitch: 0.06 + fwd * 0.34, roll: -lat * 0.32, Lz: 2.1 - fwd * 1.2, Rz: -1.8 - fwd * 2, Ly: 2.4, Ry: 1.3 + Math.abs(fwd) * 1.2, Lx: st + 0.4, Rx: st + 0.7, Lp: 0.3, Rp: 0.95 });
          p.heat = 0.45;
        }
        break;
      default:
    }

    const form = s.forms?.[FORM[f.st]!];
    if (form && !(s.hover && f.grounded && f.st === ST.dash)) {
      const k = f.st === ST.land ? 1 - ease((f.sf - f.sd * 0.5) / Math.max(1, f.sd * 0.5)) : f.st === ST.dash && f.sf < 4 ? 0 : 1;
      for (const c in form) p[c as Channel] += form[c as Channel]! * k;
    }
    if (f.grounded && f.act && !f.mk && this.point.jolt > 0) {
      const k = this.point.jolt * (ACTS[f.act.id]?.kick ?? 0);
      p.pz -= k * 1.6;
      p.pitch -= k * 0.16;
      p.Rz -= k * 0.8;
    }
    const rope = w.lines[f.team as 0 | 1];
    if (rope.by === f.slot && (rope.haul >= 0 || rope.taut > 2) && !f.act && !f.mk && f.st <= ST.stepEnd) {
      put({ lx: 0.5, lz: 0.75, le: -1.5, ly: -0.4, lg: 1 });
      p.chestY += 0.34;
      p.waistY += 0.16;
      upper = Math.max(upper, 32);
    }
    if (f.burstLeft > 0) p.heat = Math.max(p.heat, 0.7);
    if (f.mode === 1 && this.rig.model.id === "halyard") {
      p.sail = Math.max(p.sail, 0) + 0.55;
      p.sailUp += 0.25;
    }
    const t = w.fighters.find((o) => o.slot === f.target);
    let aimY = 0;
    let aimP = 0;
    if (t && alive(t)) {
      const dx = t.x - f.x;
      const dz = t.z - f.z;
      const d = Math.max(4, Math.hypot(dx, dz));
      aimY = clamp(wrap(Math.atan2(dx, dz) - f.yaw), -1.9, 1.9);
      aimP = Math.atan2(t.y - f.y, d);
      if (f.st !== ST.down && f.st !== ST.knock && f.st !== ST.getUp) {
        p.headY += clamp(aimY, -1.1, 1.1) * 0.8;
        p.headX += -aimP * 0.6;
      }
    }

    let twist = 0;
    if (f.mk) {
      const id = `${this.rig.model.id}.${f.mk}`;
      const list = MOVES[id]!;
      const sw = SWINGS[list[Math.min(f.mStage, list.length - 1)]!]!;
      const stage = spec(f).melee[f.mk].stages[f.mStage]!;
      this.swing(p, put, sw, f.mPhase === 0 ? -1 : f.af, stage.start, stage.active, stage.total, f.grounded === 1);
      if (f.mPhase === 0) {
        p.pitch = 0.78;
        p.headX = -0.6;
        put({ Lz: -1.6, Rz: -5.0, Ly: 3.8, Ry: 3.0, Lp: 0.9, Rp: 1.4, py: 0 });
        p.heat = 1;
        p.sailBack = 0.5;
      }
      if (sw.spin && f.mPhase === 1 && f.af >= stage.start - 3) twist = clamp((f.af - stage.start + 3) / (stage.active + 8), 0, 1) * Math.PI * 2 * (stage.hits ? 2 : 1);
      upper = f.mPhase === 0 ? 24 : f.af < stage.start - 4 ? 30 : f.af < stage.start + stage.active + 4 ? 74 : 24;
      omega = Math.max(omega, upper * 0.7);
      if (s.swap) put({ blade: 1, gun: 0 });
    } else if (f.act) {
      const a = f.act;
      const d = ACTS[a.id];
      if (d) {
        const on = f.af < a.total - 6;
        const heavy = a.move === "stop" || f.actTurned === 1;
        if (d.swing) {
          const spinning = (HEAVY[a.id]?.hits ?? 0) > 6;
          if (spinning && f.af >= a.start && f.af < a.start + 60) {
            const n = Math.floor((f.af - a.start) / 5);
            const q = SWINGS[n % 2 ? "slashLR" : "slashRL"]!;
            this.swing(p, put, q, ((f.af - a.start) % 5) + 3, 4, 3, 30, f.grounded === 1);
            twist = ((f.af - a.start) / 20) * Math.PI * 2;
            upper = 70;
          } else {
            const strike = a.start;
            this.swing(p, put, SWINGS[spinning ? "overhead" : d.swing]!, spinning && f.af > 60 ? f.af - 78 + strike : f.af, strike, 8, a.total, f.grounded === 1);
            upper = f.af < strike - 4 ? 18 : f.af < strike + 10 ? 60 : 22;
          }
          if (s.swap) put({ blade: 1, gun: 0 });
        } else if (on) {
          put(d.ready);
          const fired = f.af >= a.start - 1;
          if (d.fire && fired) put(d.fire);
          upper = f.af < a.start ? 34 : 24;
          if (d.aim) {
            const lead = d.aim === "R" ? 1 : d.aim === "L" ? -1 : 0;
            const body = clamp(aimY - lead * 0.45, -1.7, 1.7);
            p.waistY = body * 0.42;
            p.chestY = body * 0.5;
            const rest = aimY - p.waistY - p.chestY;
            p.headY = clamp(rest, -1, 1);
            p.aimP = aimP;
            const lift = -aimP - p.pitch - p.chestX - p.waistX;
            if (d.aim === "R" || d.aim === "both") put({ rx: -1.54 + lift, ry: rest, rz: 0, re: -0.04, rw: this.style.aimWrist, rwy: 0 });
            if (d.aim === "L" || d.aim === "both") put({ lx: -1.54 + lift, ly: rest, lz: 0, le: -0.04, lw: -1.35, lg: -0.3 });
            if (d.aim === "both") put({ rw: 0 });
            if (d.aim === "body") p.pack = 0;
          }
        }
        if (on && d.legs === "wide" && f.af < a.start + 14) put(f.grounded ? { Lx: st + 0.9, Rx: st + 0.9, Lz: 1.7, Rz: -2.0, Lk: 0.4, Rk: 0.5, Rp: 0.2, py: -2.1 } : { Lz: 1.2, Rz: -1.4, Lx: st + 0.6, Rx: st + 0.6, Ly: 0.6, Ry: 1.0 });
        if (heavy) {
          const g = f.grounded === 1;
          if (d.legs === "brace") put(g ? (s.gunBody ? { Lz: 2.1, Rz: -2.3, Rp: 0.3, py: -1.7 } : { Lz: 2.4, Rz: -2.6, Rp: 0.35, py: -2.3 }) : { Lz: 1.8, Rz: -1.9, Ly: 0.5, Ry: 1.6 });
          if (d.legs === "kneel") put(g ? { Lz: 2.4, Rz: -2.2, Rp: 0.9, py: -3.4 } : { Lz: 2.2, Rz: -1.8, Ly: 1.4, Ry: 2.2 });
          if (d.legs === "charge") put({ Lz: 2.2, Rz: -3.2, Ly: 0.6, Ry: 1.2, Rp: 0.9, py: g ? -2 : -0.6 });
          if (d.legs === "leap") put(f.af < a.start - 4 ? { Lz: 1.2, Rz: -2.2, Ly: 2.4, Ry: 2.8, Rp: 1 } : {});
        }
      }
    }
    p.pitch += s.lean * (f.st === ST.ground ? 0.5 : 0);
    p.skirt = clamp(-f.vy * 0.3 + Math.abs(ahead) * 0.12, -0.1, 0.6);
    p.sailBack += clamp(ahead * 0.05, -0.2, 0.25);
    this.spinAngle = twist;
    if ((s.wield?.always && f.mode === 1) || w.shots.some((o) => !o.dead && o.owner === f.slot && o.spec.kind === "boomerang" && o.spec.look === "blade")) p.blade = 0;
    this.wield(f);

    const heavy = f.st === ST.land ? Math.max(1, s.heavy) : s.heavy;
    for (const c of CHANNELS) {
      if (c === "gun" || c === "blade") {
        this.cur[c] = p[c];
        continue;
      }
      const w0 = (FOOT.has(c) ? omega * 1.15 : SOFT.has(c) ? 9 : c === "pitch" || c === "roll" || c === "tumble" || c === "yaw" || c === "bank" ? omega : upper) * heavy;
      const z = SOFT.has(c) ? 0.42 : FOOT.has(c) ? (c === "py" ? 0.8 : 0.97) : CORE.has(c) ? 0.8 : 0.7;
      const x = this.cur[c] - p[c];
      const v = this.vel[c];
      const wd = w0 * Math.sqrt(1 - z * z);
      const e = Math.exp((-z * w0) / 60);
      const co = Math.cos(wd / 60) * e;
      const si = (Math.sin(wd / 60) / wd) * e;
      this.cur[c] = p[c] + x * co + (v + z * w0 * x) * si;
      this.vel[c] = v * co - (w0 * w0 * x + z * w0 * v) * si;
    }
    this.drag(f, ahead, side);
    this.sight(f, aimY, aimP);
    this.polesWas.R.copy(this.poles.R);
    this.polesWas.L.copy(this.poles.L);
    this.frame(1, f, w, true);
    const base = this.rig.bones["root"]!.parent!.getWorldPosition(this.tmp.v).y;
    this.clear.solve(this.rig.bones["root"]!, base + Math.max(-40, groundAt(w.stage, f.x, f.z, f.y + 2) - f.y));
  }

  private look = { x: 0, y: 0, k: 0 };
  private point = { R: 0, L: 0, y: 0, p: 0, jolt: 0 };
  private pointWas = { R: 0, L: 0, y: 0, p: 0, jolt: 0 };
  private joltV = 0;

  private sight(f: Fighter, yaw: number, pitch: number): void {
    const n = this.point;
    this.pointWas = { ...n };
    const d = f.act && !f.mk ? ACTS[f.act.id] : undefined;
    const on = f.act && d && f.af < f.act.total - 6 ? d.aim : undefined;
    for (const k of ["R", "L"] as const) n[k] += ((on === k || on === "both" ? 1 : 0) - n[k]) * (on ? 0.34 : 0.16);
    if (on) {
      n.y += (yaw - n.y) * 0.5;
      n.p += (pitch - n.p) * 0.5;
    }
    const horn = f.act && !f.mk && f.act.move === "stop" ? 1 : 0;
    this.look.k += (horn - this.look.k) * 0.2;
    this.look.x += (yaw - this.look.x) * 0.4;
    this.look.y += (Math.sin(pitch) - this.look.y) * 0.4;
    const shots = f.act?.spawns ?? [];
    for (const o of shots) if (d?.kick && o.at === f.af) this.joltV += (d.kick * 7.5) / Math.sqrt(shots.length);
    const w0 = 15 * this.style.heavy;
    this.joltV += (-w0 * w0 * n.jolt - 2 * 0.55 * w0 * this.joltV) / 60;
    n.jolt = clamp(n.jolt + this.joltV / 60, -0.2, 0.6);
  }

  private level(side: "R" | "L", alpha: number): void {
    const [o, n] = [this.pointWas, this.point];
    const k = mix(o[side], n[side], alpha);
    if (k < 0.02) return;
    const b = this.rig.bones;
    const yaw = mix(o.y, n.y, alpha);
    const pitch = mix(o.p, n.p, alpha) + mix(o.jolt, n.jolt, alpha) * 0.6;
    const want = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const now = new Vector3(0, -1, 0).transformDirection(this.chain(side === "R" && b["gun"] ? "gun" : `elbow${side}`, new Matrix4()));
    const inv = new Quaternion().setFromRotationMatrix(this.chain("chest", new Matrix4())).invert();
    const turn = new Quaternion().setFromUnitVectors(now.applyQuaternion(inv), want.applyQuaternion(inv));
    b[`shoulder${side}`]!.quaternion.premultiply(new Quaternion().slerp(turn, k));
  }

  private pace = { z: 0, x: 0, y: 0 };
  private pull = { z: 0, x: 0, y: 0 };
  private swayWas = { z: 0, x: 0, y: 0 };
  private sway = { z: 0, x: 0, y: 0 };

  private drag(f: Fighter, ahead: number, side: number): void {
    const now = { z: ahead, x: side, y: f.vy };
    const w0 = 10.5 * this.style.heavy;
    this.swayWas = { ...this.sway };
    for (const k of ["z", "x", "y"] as const) {
      const jump = clamp(now[k] - this.pace[k], -2.4, 2.4);
      this.pace[k] = now[k];
      this.pull[k] -= jump * SLING;
      const a = -w0 * w0 * this.sway[k] - 2 * 0.3 * w0 * this.pull[k];
      this.pull[k] += a / 60;
      this.sway[k] = clamp(this.sway[k] + this.pull[k] / 60, -0.5, 0.5);
    }
  }

  private reel = 0;

  private wield(f: Fighter): void {
    const id = this.rig.model.id;
    const kit = this.style.wield;
    if (!kit) return;
    const keel = { ...KEEL, ...kit.keel };
    const g = this.grip;
    const to = (o: Hold, rate: number): void => {
      const v = this.tmp.v;
      g.h.lerp(v.set(...o.h), rate);
      g.d.lerp(v.set(...o.d).normalize(), rate).normalize();
      g.e.lerp(v.set(...o.e).normalize(), rate).normalize();
    };
    const plan = f.act && !f.mk ? ACTS[f.act.id] : undefined;
    if (plan?.loose || (kit.always && f.mode === 1 && !f.mk && !plan?.swing)) {
      g.on *= 0.7;
      return;
    }
    if (plan?.point && f.af < f.act!.total - 6) {
      g.on += (1 - g.on) * 0.45;
      const { y, p } = this.point;
      const d: [number, number, number] = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
      const back = this.point.jolt * 6;
      to({ h: [-1.9 * Math.cos(y) + d[0] * (4.6 - back), 1.3 + d[1] * 4.6, 1.9 * Math.sin(y) + d[2] * (4.6 - back)], d, e: [0, -1, 0] }, 0.5);
      return;
    }
    let name = "";
    let af = 0;
    let start = 0;
    let active = 4;
    let total = 24;
    if (f.mk) {
      const list = MOVES[`${id}.${f.mk}`]!;
      name = list[Math.min(f.mStage, list.length - 1)]!;
      const s = spec(f).melee[f.mk].stages[f.mStage]!;
      af = f.mPhase === 0 ? -9 : f.af;
      start = s.start;
      active = s.active;
      total = s.total;
    } else if (f.act && ACTS[f.act.id]?.swing) {
      const a = f.act;
      af = f.af;
      start = a.start;
      active = 6;
      name = ACTS[a.id]!.swing!;
      if ((HEAVY[a.id]?.hits ?? 0) > 6) {
        if (f.af >= a.start && f.af < a.start + 60) {
          name = Math.floor((f.af - a.start) / 5) % 2 ? "slashLR" : "slashRL";
          af = ((f.af - a.start) % 5) + 3;
          start = 4;
          active = 2;
        } else if (f.af >= a.start + 60) {
          name = "overhead";
          start = a.start + 74;
        }
      }
    }
    if (name) {
      g.on += (1 - g.on) * 0.4;
      const arc = ARCS[name];
      if (!arc) {
        to(af < start - 3 ? THRUST.wind : THRUST.hit, af < start - 3 ? 0.4 : 0.55);
        return;
      }
      const over = af - start - active - Math.min(9, Math.max(4, (total - start - active) * 0.4 + 1));
      if (over > 0) {
        to(keel.guard, 0.1 + 0.16 * clamp(over / 8, 0, 1));
        this.angle = arc.to;
        return;
      }
      const t = sweep(af, start, active);
      if (af < start - 5) {
        this.angle += (arc.from - this.angle) * 0.42;
        this.tilt += (arc.tilt - this.tilt) * 0.42;
      } else {
        this.angle = arc.from + (arc.to - arc.from) * t;
        this.tilt = arc.tilt;
      }
      const way = Math.sign(arc.to - arc.from);
      const ray = (a: number): [number, number, number] => [Math.sin(a) * Math.cos(this.tilt), -Math.sin(a) * Math.sin(this.tilt), Math.cos(a)];
      const lead = this.angle + way * 0.3;
      const r = ray(lead);
      const { reach } = kit;
      const q = this.angle;
      const e: [number, number, number] = [Math.cos(q) * Math.cos(this.tilt) * way, -Math.cos(q) * Math.sin(this.tilt) * way, -Math.sin(q) * way];
      to({ h: [r[0] * reach - 2.4, r[1] * reach + 1.4, r[2] * reach + 0.6], d: ray(q), e }, af < start - 5 ? 0.55 : 1);
      return;
    }
    if (!kit.always) {
      g.on *= 0.8;
      return;
    }
    const st = f.st;
    if (st === ST.knock || st === ST.down || st === ST.getUp || st === ST.stun) {
      g.on *= 0.85;
      return;
    }
    g.on += (1 - g.on) * 0.25;
    if (st === ST.ground || st === ST.enter) to(keel.rest, 0.16);
    else if (st === ST.land || st === ST.guard || st === ST.guardHit || st === ST.stagger || st === ST.slide) to(keel.side, 0.25);
    else to(keel.trail, 0.2);
  }

  private chain(name: string, out: Matrix4): Matrix4 {
    out.identity();
    for (let o = this.rig.bones[name]!; o && o.name !== "root"; o = o.parent as typeof o) {
      o.updateMatrix();
      out.premultiply(o.matrix);
    }
    return out;
  }

  private poles = { R: new Vector3(-0.5, -0.3, -0.8), L: new Vector3(0.5, -0.3, -0.8) };
  private polesWas = { R: new Vector3(-0.5, -0.3, -0.8), L: new Vector3(0.5, -0.3, -0.8) };

  private reach(side: "L" | "R", goal: Vector3, turn: Quaternion | null, k: number, alpha: number, learn: boolean): void {
    const b = this.rig.bones;
    const chest = this.chain("chest", new Matrix4());
    const base = new Quaternion().setFromRotationMatrix(chest);
    const inv = base.clone().invert();
    const sh = b[`shoulder${side}`]!;
    const el = b[`elbow${side}`]!;
    const wr = b[`wrist${side}`]!;
    const from = sh.position.clone().applyMatrix4(chest);
    const way = goal.clone().sub(from).applyQuaternion(inv);
    const p = new Vector3();
    if (learn) {
      const s = SIDE[side];
      const up = ease((way.y / Math.max(0.1, way.length()) - 0.05) / 0.75);
      p.set(s * mix(0.5, 0.75, up), mix(-0.32, 0.25, up), mix(-0.8, 0.62, up));
      const dir = way.clone().normalize();
      p.addScaledVector(dir, -p.dot(dir)).normalize();
      this.poles[side].lerp(p, 0.3).normalize();
      p.copy(this.poles[side]);
    } else p.lerpVectors(this.polesWas[side], this.poles[side], alpha);
    const e = el.position;
    const w = wr.position;
    const A = e.length();
    const B = w.length();
    const shut = Math.sqrt(A * A + B * B + 2 * A * B * Math.cos(this.style.fold ?? BEND));
    const d = clamp(way.length(), Math.max(Math.abs(A - B) + 2.5, shut), A + B - 0.06);
    way.normalize();
    const bend = Math.PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1));
    const eq = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -bend);
    const end = w.clone().applyQuaternion(eq).add(e).normalize();
    const sq = new Quaternion().setFromUnitVectors(end, way);
    const knee = e.clone().applyQuaternion(sq);
    knee.addScaledVector(way, -knee.dot(way));
    p.addScaledVector(way, -p.dot(way));
    if (knee.lengthSq() > 1e-4 && p.lengthSq() > 1e-4) sq.premultiply(new Quaternion().setFromUnitVectors(knee.normalize(), p.normalize()));
    sh.quaternion.slerp(sq, k);
    el.quaternion.slerp(eq, k);
    if (turn) {
      const hand = base.clone().multiply(sh.quaternion).multiply(el.quaternion).invert().multiply(turn);
      const down = new Vector3(0, -1, 0).applyQuaternion(hand);
      const fold = Math.acos(clamp(-down.y, -1, 1));
      if (fold > WRIST) hand.premultiply(new Quaternion().setFromAxisAngle(down.cross(new Vector3(0, -1, 0)).normalize(), fold - WRIST));
      wr.quaternion.slerp(hand, k);
    }
  }

  private gait(p: Pose, phase: number, k: number, stride: number): void {
    const half = stride * 0.24 * k;
    const foot = (ph: number): { z: number; y: number; pitch: number } => {
      const u = ((ph % 1) + 1) % 1;
      if (u < 0.52) {
        const t = u / 0.52;
        return { z: mix(half, -half, t), y: 0, pitch: t > 0.7 ? (t - 0.7) * 1.6 : 0 };
      }
      const t = (u - 0.52) / 0.48;
      return { z: mix(-half, half, ease(t)), y: Math.sin(t * Math.PI) * 1.9 * k, pitch: mix(0.7, -0.22, ease(t)) };
    };
    const a = foot(phase);
    const b = foot(phase + 0.5);
    p.Lz = a.z;
    p.Ly = a.y;
    p.Lp = a.pitch;
    p.Rz = b.z;
    p.Ry = b.y;
    p.Rp = b.pitch;
    const beat = Math.floor(phase * 2);
    if (beat !== this.lastPlant) {
      this.lastPlant = beat;
      this.marks.push({ side: beat ? "R" : "L", hard: 0.35 });
    }
    p.py = -0.95 * k - 0.2 + Math.abs(Math.cos(phase * Math.PI * 2)) * 0.34;
    p.pitch = 0.16 * k;
    p.roll = Math.cos(phase * Math.PI * 2) * 0.035;
    p.waistY = -Math.cos(phase * Math.PI * 2) * 0.1 * k;
    p.chestY = -Math.cos(phase * Math.PI * 2) * 0.12 * k;
    p.lx += -Math.cos((phase + 0.5) * Math.PI * 2) * 0.42 * k;
    p.rx += -Math.cos(phase * Math.PI * 2) * 0.2 * k;
    p.le -= 0.25 * k;
  }

  private swing(p: Pose, put: (o: Part) => void, sw: { wind: Part; hit: Part }, af: number, start: number, active: number, total: number, ground: boolean): void {
    const legs = { Ly: p.Ly, Ry: p.Ry, py: p.py };
    if (af < start - 5) put(sw.wind);
    else {
      for (const c in sw.hit) {
        const k = ease(((af - start + 5) / (active + 6)) * (LEAD[c as Channel] ?? 1.1));
        p[c as Channel] = mix(sw.wind[c as Channel] ?? p[c as Channel], sw.hit[c as Channel]!, k);
      }
      const after = af - start - active - Math.min(8, Math.max(3, (total - start - active) * 0.4));
      if (after > 0) {
        const span = Math.min(15, Math.max(8, total - start - active - 5));
        const k = ease(after / span);
        const home: Part = { ...this.style.carry, ...this.style.rest };
        for (const c in sw.hit) {
          const n = c as Channel;
          const late = n === "chestY" || n === "waistY" ? ease((after - 2) / span) : n[0] === "R" ? ease((after - span * 0.45) / (span * 0.55)) : n[0] === "L" ? ease(after / (span * 0.55)) : k;
          p[n] = mix(p[n], home[n] ?? 0, late);
        }
        if (ground) {
          p.Ly += Math.sin(Math.PI * clamp(after / (span * 0.55), 0, 1)) * 2;
          p.Ry += Math.sin(Math.PI * clamp((after - span * 0.45) / (span * 0.55), 0, 1)) * 2.2;
          p.py += Math.sin(Math.PI * k) * 0.35;
        }
      }
    }
    if (!ground) {
      p.py = Math.max(p.py, -0.6);
      p.Ly += legs.Ly;
      p.Ry += legs.Ry;
    }
    p.headY = -(p.waistY + p.chestY) * 0.7;
    p.sail = -0.12;
    p.sailL = 0;
    p.sailUp = 0.1;
    p.sailBack = 0.75;
    p.rg = 1;
  }

  apply(alpha: number, f: Fighter, w: World | null): void {
    this.frame(alpha, f, w, false);
    this.clear.show(alpha);
    this.rig.bones["root"]!.updateMatrixWorld(true);
  }

  private frame(alpha: number, f: Fighter, w: World | null, learn: boolean): void {
    const { v, q, q2, q3, e } = this.tmp;
    const b = this.rig.bones;
    const lag = (k: "x" | "y" | "z"): number => mix(this.swayWas[k], this.sway[k], alpha);
    const [sz, sx, sy] = [lag("z"), lag("x"), lag("y")];
    const aimed = f.act && !f.mk ? ACTS[f.act.id]?.aim : undefined;
    const free = (side: "R" | "L"): number => (aimed === side || aimed === "both" ? 0.12 : 1);
    const calm = aimed ? 0.35 : 1;
    const jolt = mix(this.pointWas.jolt, this.point.jolt, alpha);
    const ride: Part = {
      py: Math.min(0, sy) * 2.2, chestX: (sz * 0.42 - sy * 0.35) * calm, waistX: (sz * 0.22 - sy * 0.18) * calm, chestZ: -sx * 0.4 * calm, waistZ: -sx * 0.2 * calm, headX: (sz * -0.3 + sy * 0.3) * calm,
      rx: -sz * 0.9 * free("R"), lx: -sz * 1.15 * free("L"), rz: (sx * 0.7 + Math.max(-0.25, sy) * 0.9) * free("R"), lz: (-sx * 0.8 + Math.max(-0.25, sy) * 1.1) * free("L"), re: (sy * 0.6 - Math.abs(sz) * 0.3) * free("R"), le: (sy * 0.8 - Math.abs(sz) * 0.4) * free("L"),
      sailBack: -sz * 0.9, sailUp: sy * 1.4, skirt: Math.abs(sz) * 0.5 + Math.max(0, sy) * 0.8,
    };
    ride.chestX! -= jolt * 0.45;
    ride.waistX! -= jolt * 0.2;
    ride.headX! += jolt * 0.35;
    ride.pz = -jolt * 2.6;
    ride.py! -= jolt * 1.1;
    ride.re! -= jolt * 1.5 * this.point.R;
    ride.le! -= jolt * 1.5 * this.point.L;
    ride.sailBack! += jolt * 0.8;
    const g = (c: Channel): number => mix(this.prev[c], this.cur[c], alpha) + (ride[c] ?? 0);
    const set = (n: string, x: number, y: number, z: number, order: "XYZ" | "YXZ" | "ZXY" | "ZYX" = "YXZ"): void => {
      b[n]?.rotation.set(x, y, z, order);
    };
    const model = this.rig.model;
    const rest = (n: string) => model.bones.find((d) => d.name === n)!.at;
    const pel = rest("pelvis");
    const root = b["root"]!;
    const tumble = g("tumble");
    const mid = pel[1] + 1;
    root.rotation.set(-tumble, this.spinAngle, 0, "YXZ");
    root.position.set(0, mid - Math.cos(tumble) * mid + 0, Math.sin(tumble) * mid);
    if (tumble > 0.9 && f.st === ST.down) root.position.y = 0;
    for (const n of ["L", "R"]) for (const k of ["pauldron", "skirtS", "jib", "gaiter"]) b[`${k}${n}`]?.position.set(...rest(`${k}${n}`));
    for (const k of ["lens", "piper"]) if (b[k]) b[k].position.set(...rest(k));
    const pelvis = b["pelvis"]!;
    pelvis.position.set(pel[0] + g("px"), pel[1] + g("py"), pel[2] + g("pz"));
    pelvis.rotation.set(g("pitch"), g("yaw"), g("roll"), "YXZ");
    const planted = f.grounded === 1 && tumble < 0.3;
    const heel = (n: "L" | "R"): number => {
      const roll = g(`${n}p`);
      return planted ? Math.max(0, this.legs.sole * (Math.cos(roll) - 1) + Math.abs(Math.sin(roll)) * this.ball - g(`${n}y`)) : 0;
    };
    if (planted) for (const n of ["L", "R"] as const) {
      const { thigh, shin, sole } = this.legs;
      const bent = thigh * thigh + shin * shin - 2 * thigh * shin * this.tuck;
      const away = g(`${n}z`) - g("pz");
      const wide = g(`${n}x`);
      const least = sole + g(`${n}y`) + heel(n) + Math.sqrt(Math.max(1, bent - away * away - wide * wide)) - rest(`hip${n}`)[1];
      pelvis.position.y = Math.max(pelvis.position.y, least);
    }
    const lean = this.style.gunBody ? clamp(g("waistX") + g("chestX"), -0.5, 0.3) - g("waistX") : g("chestX");
    set("waist", g("waistX"), g("waistY"), g("waistZ"));
    set("chest", lean, g("chestY"), g("chestZ"));
    b["head"]!.position.set(...rest("head"));
    set("neck", g("headX") * 0.35, g("headY") * 0.35, 0);
    set("head", g("headX") * 0.65, g("headY") * 0.65, 0);

    for (const [k, n] of [["r", "R"], ["l", "L"]] as const) {
      const s = SIDE[n];
      const x = g(`${k}x` as Channel);
      const y = g(`${k}y` as Channel);
      const z = g(`${k}z` as Channel) * s;
      set(`shoulder${n}`, x, y, z);
      set(`elbow${n}`, Math.max(-(this.style.fold ?? BEND), g(`${k}e` as Channel)), g(`${k}t` as Channel) * s, 0);
      set(`wrist${n}`, g(`${k}w` as Channel), g(`${k}wy` as Channel), 0, "YXZ");
      const grip = g(`${k}g` as Channel);
      set(`fingers${n}`, 0, 0, -s * grip * 1.24);
      set(`tips${n}`, 0, 0, -s * grip * 1.86);
      const up = clamp(-x - 0.4, 0, 1.6);
      const out = clamp(z * s - 0.2, 0, 1.4);
      set(`pauldron${n}`, clamp(x * 0.28, -0.42, 0.3), y * 0.2, s * (out * 0.8 + up * 0.2));
    }

    this.level("R", alpha);
    this.level("L", alpha);

    const on = mix(this.gripWas.on, this.grip.on, alpha);
    if (on > 0.02) {
      const o = this.gripWas;
      const n = this.grip;
      const chest = new Vector3().setFromMatrixPosition(this.chain("chest", new Matrix4()));
      const d = o.d.clone().lerp(n.d, alpha).normalize();
      const y = o.e.clone().lerp(n.e, alpha).negate();
      y.addScaledVector(d, -y.dot(d)).normalize();
      const x = y.clone().cross(d);
      const turn = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, d));
      const at = o.h.clone().lerp(n.h, alpha).add(chest);
      at.sub(new Vector3(...rest("blade")).applyQuaternion(turn));
      this.reach("R", at, turn, on, alpha, learn);
    }
    const hold = g("hold");
    if (hold > 0.02 && model.muzzles["fore"]) {
      const m = model.muzzles["fore"];
      const at = new Vector3(...m.at).applyMatrix4(this.chain(m.bone, new Matrix4()));
      this.reach("L", at, null, hold, alpha, learn);
    }

    const pq = pelvis.quaternion;
    const pinv = q3.copy(pq).invert();
    for (const n of ["L", "R"] as const) {
      const s = SIDE[n];
      const hip = rest(`hip${n}`);
      let gy = 0;
      if (w && f.grounded && f.st !== ST.down) {
        const lx = s * (hip[0] * s + g(`${n}x`));
        const lz = g(`${n}z`);
        const c = Math.cos(f.yaw);
        const sn = Math.sin(f.yaw);
        gy = clamp(groundAt(w.stage, f.x + lx * c + lz * sn, f.z - lx * sn + lz * c, f.y + 2) - f.y, -1.6, 2.2);
      }
      v.set(s * (hip[0] * s + g(`${n}x`)), this.legs.sole + g(`${n}y`) + heel(n) + gy, g(`${n}z`));
      v.sub(pelvis.position).applyQuaternion(pinv);
      v.x -= hip[0];
      v.y -= hip[1];
      v.z -= hip[2];
      const { thigh, shin } = this.legs;
      const d = clamp(v.length(), Math.sqrt(thigh * thigh + shin * shin - 2 * thigh * shin * this.tuck), thigh + shin - 0.04);
      v.normalize();
      const inner = Math.acos(clamp((thigh * thigh + shin * shin - d * d) / (2 * thigh * shin), -1, 1));
      const lead = Math.acos(clamp((thigh * thigh + d * d - shin * shin) / (2 * thigh * d), -1, 1));
      const hx = Math.max(-1.62, -Math.asin(clamp(v.z, -1, 1)) - lead);
      const hz = s * clamp(s * Math.atan2(v.x, Math.max(0.3, -v.y)), -0.14, 0.62);
      const splay = g(`${n}k` as Channel) * s;
      const hb = b[`hip${n}`]!;
      hb.rotation.set(hx, 0, hz, "ZXY");
      const kb = b[`knee${n}`]!;
      kb.rotation.set(Math.PI - inner, 0, 0);
      set(`cuff${n}`, (Math.PI - inner) * 0.5, 0, 0);
      q.copy(pq).multiply(hb.quaternion).multiply(kb.quaternion).invert();
      const fp = g(`${n}p`);
      q2.setFromEuler(e.set(fp, splay, 0, "YXZ"));
      const ab = b[`ankle${n}`]!;
      ab.quaternion.copy(q.multiply(q2));
      const ankleBend = clamp(ab.rotation.x, -1.1, 1.1);
      if (ankleBend !== ab.rotation.x) ab.rotation.x = ankleBend;
      set(`toe${n}`, f.grounded && fp > 0.05 ? -Math.min(0.7, fp * 0.9) : 0.12, 0, 0);
      const sk = g("skirt");
      set(`skirtF${n}`, clamp(hx * 1.14 - 0.14, -2, 0) - sk * 0.12, 0, hz * 0.95);
      const slide = clamp(-hx - 0.7, 0, 0.9) * this.slack;
      b[`skirtF${n}`]!.position.set(...rest(`skirtF${n}`)).add(v.set(0, slide, slide * 0.5));
      set(`skirtS${n}`, clamp(hx * 0.3, -0.5, 0.2), 0, s * (clamp(hz * s, 0, 0.9) * 0.85 + sk * 0.3 + clamp(-hx, 0, 1) * 0.12));
    }
    const rear = Math.max(b["hipL"]!.rotation.x, b["hipR"]!.rotation.x);
    set("skirtB", clamp(rear * 0.8, 0, 0.9) + g("skirt") * 0.4, 0, 0);

    const open = g("sail");
    const up = g("sailUp");
    const back = g("sailBack");
    for (const n of ["L", "R"] as const) {
      const s = SIDE[n];
      const wide = open + (n === "L" ? g("sailL") : 0);
      set(`sail${n}`, back * 0.7, s * (-wide * 0.35), s * (wide * 0.75 + up * 0.5), "ZYX");
      set(`jib${n}`, back * 0.25, s * wide * 0.3, s * (wide * 0.75), "ZYX");
      set(`pack${n}`, -g("pack") * 0.5, 0, 0);
    }
    const scale = (n: string, k: number): void => {
      b[n]?.scale.setScalar(k > 0.5 ? 1 : 0.0001);
    };
    scale("gun", g("gun"));
    scale("blade", g("blade"));
    if (model.id === "bollard") {
      const lift = clamp(-g("aimP") - jolt * 0.5, -0.7, 0.7);
      const wide = clamp(1 - Math.abs(g("chestY")) * 2, 0, 1) * (f.act ? 0 : 0.16);
      set("cannonL", lift, wide, 0);
      set("cannonR", lift, -wide, 0);
    }
    if (model.id === "kedge") {
      scale("short", f.mode ? 0 : 1);
      scale("long", f.mode ? 1 : 0);
      const pull = f.act && (f.act.id === "kedge.spshot" || f.act.id === "kedge.cs" || f.act.id === "kedge.super") ? 1 : 0;
      this.reel += pull * 0.2 + Math.hypot(f.vx, f.vz) * 0.006;
      set("drum", this.reel, 0, 0);
      set("boom", clamp(-g("pitch") * 0.7 - g("chestX") * 0.8 + g("pack") * 0.5, -0.9, 0.5), 0, 0);
    }
    if (b["tailA"]) {
      const sky = -(g("pitch") + g("chestX") + g("waistX") + g("headX")) * 0.55;
      const flow = clamp(Math.hypot(f.vx, f.vz) * 0.42, 0, 0.95);
      const beat = this.idle * 5.2;
      const ribbon = b["tailC"] ? 1 : 0.8;
      set("tailA", sky + flow * 0.35 * ribbon + sy * 0.7 - sz * 0.5, sx * 0.7 + Math.sin(beat) * 0.05, 0);
      set("tailB", flow * 0.75 + sy * 0.9 - sz * 0.6 + Math.sin(beat - 0.9) * 0.07, sx * 0.9 + Math.sin(beat - 0.9) * 0.1, 0);
      set("tailC", flow * 0.7 + sy * 0.9 - sz * 0.7 + Math.sin(beat - 1.8) * 0.1, sx + Math.sin(beat - 1.8) * 0.16, 0);
    }
    if (b["flagR"]) {
      const beat = this.idle * 6;
      const pull = clamp(Math.hypot(f.vx, f.vz, f.vy * 0.6) * 0.2, 0, 0.5);
      set("flagR", 0, 0, sx * 0.9 + Math.sin(beat) * (0.08 + pull * 0.22));
      set("flagL", 0, 0, sx * 0.9 + Math.sin(beat + 1.4) * (0.08 + pull * 0.22));
    }
    if (b["fan"]) {
      const open = g("pack");
      set("fan", -0.1 - open * 0.16 + sz * 0.25, sx * 0.2, 0);
      set("index", 0, 0, clamp(Math.sin(this.idle * 0.6) * 0.3 + open * 0.6 + sx * 0.6, -0.75, 0.75));
    }
    if (b["lens"]) set("lens", clamp(-g("pitch") * 0.5 - g("chestX") * 0.5 - this.point.p * this.point.R, -0.4, 0.5) + sz * 0.2, sx * 0.25, this.idle * 0.12 + jolt * 0.6);
    if (b["rack"]) set("rack", 0.16 + sz * 0.18, 0, sx * 0.25);
    if (b["shell"]) set("shell", clamp(g("pack"), 0, 1.1) * 0.85 - (1 - clamp(g("pack"), 0, 1)) * clamp(g("chestX") + g("waistX") + g("pitch"), 0, 0.5) + sz * 0.12 - sy * 0.1, 0, sx * 0.14);
    if (b["bugle"]) {
      const lift = clamp(-Math.asin(clamp(this.look.y, -1, 1)) * this.look.k - (g("pitch") + g("chestX") + g("waistX")) * 0.7, -0.45, 0.4);
      set("bugle", lift - jolt * 0.5, clamp(this.look.x * this.look.k, -0.35, 0.35), 0);
      set("piper", lift * 0.5 + sz * 0.1, 0, sx * 0.1);
    }
    this.rig.uniforms.heat.value = clamp(g("heat"), 0, 1);
  }
}

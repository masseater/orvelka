import { PerspectiveCamera, Vector3 } from "three/webgpu";
import { segmentHit, surfaceAt, type Stage } from "../sim/stage.ts";
import { ST, type Fighter } from "../sim/state.ts";
import type { Shake } from "./effects.ts";

const wrap = (a: number): number => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

export const CAMERA = { distance: 41, pivot: 12, fov: 56, turn: 0.17, tilt: 0.12, shake: 1 };

const CREST = 20;
const CORE = 9.5;
const CLEAR = 0.045;
const LOW = 0.2;
const STEEP = 1.05;
const CLASH = 0.62;
const TURN = 0.4;
const SKY = 0.6;
const WAIST = 0.86;

interface State {
  yaw: number;
  rise: number;
  reach: number;
  fov: number;
  lift: number;
  near: number;
  tx: number;
  ty: number;
  tz: number;
  far: number;
  vx: number;
  vz: number;
  wx: number;
  wz: number;
}

export class Follow {
  readonly camera = new PerspectiveCamera(CAMERA.fov, 1, 0.6, 5200);
  private cur: State = { yaw: 0, rise: LOW, reach: CAMERA.distance, fov: CAMERA.fov, lift: 0, near: 0, tx: 0, ty: 0, tz: 0, far: 0, vx: 0, vz: 0, wx: 0, wz: 0 };
  private prev: State = { ...this.cur };
  private trauma = 0;
  private clock = 0;
  private push = new Vector3();
  private ready = false;
  private v = new Vector3();
  private look = new Vector3();
  shake = 1;

  tick(stage: Stage, f: Fighter, t: Fighter | undefined, shakes: Shake[]): void {
    this.prev = { ...this.cur };
    const c = this.cur;
    let yaw = f.yaw;
    let near = 0;
    let far = 0;
    let foe = [Math.sin(c.yaw) * 60, 0, Math.cos(c.yaw) * 60];
    let rise = LOW;
    if (t) {
      const dx = t.x - f.x;
      const dz = t.z - f.z;
      const d = Math.hypot(dx, dz);
      if (d > 3) yaw = Math.atan2(dx, dz);
      else yaw = c.yaw;
      const over = t.y - f.y;
      near = clamp((46 - d) / 26, 0, 1) * (Math.abs(over) < 30 ? 1 : 0);
      far = clamp((d - 70) / 90, 0, 1);
      foe = [dx, over, dz];
      rise = this.over(d, over, c.reach, STEEP + (CLASH - STEEP) * near);
    }
    if (!this.ready) {
      c.yaw = yaw;
      c.rise = rise;
      this.ready = true;
      this.prev = { ...c };
    }
    const gap = wrap(yaw - c.yaw);
    c.yaw += gap * clamp(CAMERA.turn * (1 - near * 0.6) + Math.abs(gap) * 0.03, 0, 0.3);
    c.rise += (rise - c.rise) * CAMERA.tilt;
    const rush = f.st === ST.dash || (f.mk !== "" && f.mPhase === 0) ? 1 : 0;
    const strike = f.mk !== "" && f.mPhase === 1 ? 1 : 0;
    c.fov += (CAMERA.fov - c.far * 10 + (f.st === ST.dash && f.sf < 16 ? 7 : rush * 3.5) - strike * 2 - c.fov) * (rush ? 0.2 : 0.09);
    c.lift += ((f.st === ST.land && f.sf < 8 ? -3.2 : 0) + clamp(-f.vy * 0.5, -0.9, 0.9) - c.lift) * 0.3;
    const brawl = near * (f.mk !== "" || (t && t.mk) ? 1 : 0);
    for (const [k, v] of [["tx", foe[0]!], ["ty", foe[1]!], ["tz", foe[2]!]] as const) c[k] += (v - c[k]) * 0.2;
    c.near += (brawl - c.near) * (brawl > c.near ? 0.15 : 0.045);
    c.far += (far - c.far) * 0.05;
    c.vx = f.vx;
    c.vz = f.vz;
    c.wx += (f.vx - c.wx) * 0.09;
    c.wz += (f.vz - c.wz) * 0.09;
    const reach = this.clear(stage, f.x, f.y + 13, f.z, c);
    c.reach += (reach - c.reach) * (reach < c.reach ? 0.45 : 0.06);
    for (const s of shakes) {
      const d = Math.hypot(s.x - f.x, s.y - f.y, s.z - f.z);
      const own = s.slot === f.slot ? 1 : 0.42;
      const k = s.power * own * clamp(1.15 - d / 170, 0, 1);
      this.trauma = Math.min(1.5, this.trauma + k * 0.42);
      if (d > 1) this.push.add(this.v.set((f.x - s.x) / d, 0.2, (f.z - s.z) / d).multiplyScalar(k * 0.5));
    }
    this.trauma *= 0.87;
    this.push.multiplyScalar(0.76);
    this.clock++;
  }

  private over(d: number, y: number, r: number, most: number): number {
    const lead = Math.atan2(y, Math.max(30, d));
    let e = clamp(LOW - Math.max(0, lead) * 0.5, -0.12, LOW);
    for (; e < most; e += 0.02) {
      const back = r * Math.cos(e);
      const high = CAMERA.pivot + r * Math.sin(e);
      if (Math.atan2(y + CORE - high, d + back) - Math.atan2(CREST - high, back) > CLEAR) break;
    }
    return Math.min(e, most);
  }

  private clear(stage: Stage, x: number, y: number, z: number, c: State): number {
    const D = CAMERA.distance;
    const flat = Math.cos(c.rise) * D;
    const hit = segmentHit(stage, x, y, z, x - Math.sin(c.yaw) * flat, y + Math.sin(c.rise) * D, z - Math.cos(c.yaw) * flat);
    return hit < 0 ? D : clamp(D * hit * 0.92, D * 0.7, D);
  }

  frame(alpha: number, at: Vector3, stage: Stage, aspect: number): void {
    const a = this.prev;
    const b = this.cur;
    const m = (k: keyof State): number => a[k] + (b[k] - a[k]) * alpha;
    const near = m("near");
    const orbit = a.yaw + wrap(b.yaw - a.yaw) * alpha + near * TURN;
    const rise = m("rise");
    const s = Math.sin(orbit);
    const c = Math.cos(orbit);
    const cam = this.camera;
    const wide = clamp(1.5 / aspect, 0.92, 1.35);
    const lx = clamp((m("wx") - m("vx")) * 1.1, -2.4, 2.4);
    const lz = clamp((m("wz") - m("vz")) * 1.1, -2.4, 2.4);
    const px = at.x + lx;
    const py = at.y + CAMERA.pivot + m("lift");
    const pz = at.z + lz;
    const place = (r: number): Vector3 => cam.position.set(px - s * Math.cos(rise) * r, py + Math.sin(rise) * r, pz - c * Math.cos(rise) * r);
    const base = m("reach") * wide * (1 + near * 0.12);
    const half = Math.tan((m("fov") * Math.PI) / 360);
    const span = Math.atan(SKY * half) + Math.atan(WAIST * half);
    const tx = at.x + m("tx");
    const ty = at.y + m("ty");
    const tz = at.z + m("tz");
    const high = (): number => Math.atan2(ty + 17 - cam.position.y, Math.hypot(tx - cam.position.x, tz - cam.position.z));
    const low = (): number => Math.atan2(at.y + 7 - cam.position.y, Math.hypot(at.x - cam.position.x, at.z - cam.position.z));
    const need = (r: number): number => {
      place(r);
      return Math.abs(high() - low());
    };
    let grow = 1;
    if (need(base) > span) {
      let hi = 2.2;
      for (let i = 0; i < 8; i++) {
        const mid = (grow + hi) / 2;
        if (need(base * mid) > span) grow = mid;
        else hi = mid;
      }
    }
    place(base * grow);
    const floor = surfaceAt(stage, cam.position.x, cam.position.z);
    const lowest = floor > at.y + 9 ? -999 : floor + 3;
    if (cam.position.y < lowest) cam.position.y = lowest;
    const foe = Math.atan2(ty + CORE - cam.position.y, Math.hypot(tx - cam.position.x, tz - cam.position.z));
    const own = low();
    const gaze = clamp(foe - Math.atan(0.2 * half), Math.max(foe, high()) - Math.atan(SKY * half), own + Math.atan(WAIST * half));
    this.look.set(cam.position.x + s * 60, cam.position.y + Math.tan(clamp(gaze, -1.35, 1.35)) * 60, cam.position.z + c * 60);
    const t = this.trauma ** 1.6 * this.shake;
    const n = this.clock + alpha;
    cam.position.addScaledVector(this.push, this.shake);
    this.look.x += Math.sin(n * 1.9) * t * 1.5;
    this.look.y += Math.sin(n * 2.35 + 1) * t * 1.9;
    this.look.z += Math.sin(n * 2.1 + 2) * t * 1.5;
    cam.up.set(0, 1, 0);
    cam.lookAt(this.look);
    cam.rotateZ(Math.sin(n * 1.55) * t * 0.022);
    cam.fov = m("fov") * (aspect < 1.2 ? 1.12 : 1);
    cam.aspect = aspect;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }

  get heading(): number {
    return this.cur.yaw + this.cur.near * TURN;
  }
}

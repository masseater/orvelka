import { PerspectiveCamera, Vector3 } from "three/webgpu";
import { segmentHit, surfaceAt, type Stage } from "../sim/stage.ts";
import { ST, type Fighter } from "../sim/state.ts";
import type { Shake } from "./effects.ts";

const wrap = (a: number): number => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

export const CAMERA = { distance: 76, height: 37, fov: 48, turn: 0.17, tilt: 0.12, shake: 1 };

const SHOULDER = 0.44;
const BRAWL = 1.2;
const HEAD = 0.56;
const FEET = 0.83;
const FLANK = 0.5;
const OWN = 0.66;

interface State {
  yaw: number;
  pitch: number;
  reach: number;
  fov: number;
  lift: number;
  near: number;
  side: number;
  tx: number;
  ty: number;
  tz: number;
  far: number;
  mx: number;
  my: number;
  mz: number;
  vx: number;
  vz: number;
  wx: number;
  wz: number;
}

export class Follow {
  readonly camera = new PerspectiveCamera(CAMERA.fov, 1, 0.6, 5200);
  private cur: State = { yaw: 0, pitch: 0, reach: CAMERA.distance, fov: CAMERA.fov, lift: 0, near: 0, side: 0, tx: 0, ty: 0, tz: 0, far: 0, mx: 0, my: 0, mz: 0, vx: 0, vz: 0, wx: 0, wz: 0 };
  private prev: State = { ...this.cur };
  private trauma = 0;
  private clock = 0;
  private push = new Vector3();
  private ready = false;
  private marked = false;
  private v = new Vector3();
  private look = new Vector3();
  shake = 1;

  tick(stage: Stage, f: Fighter, t: Fighter | undefined, shakes: Shake[]): void {
    this.prev = { ...this.cur };
    const c = this.cur;
    let yaw = f.yaw;
    let pitch = 0;
    let near = 0;
    let far = 0;
    let mid = [0, 0, 0];
    let side = 0;
    this.marked = !!t;
    let foe = [Math.sin(c.yaw) * 60, 0, Math.cos(c.yaw) * 60];
    if (t) {
      const dx = t.x - f.x;
      const dz = t.z - f.z;
      const d = Math.hypot(dx, dz);
      if (d > 3) yaw = Math.atan2(dx, dz);
      else yaw = c.yaw;
      pitch = clamp(Math.atan2(t.y - f.y, Math.max(26, d)), -0.6, 0.34);
      near = clamp((58 - d) / 30, 0, 1) * (Math.abs(t.y - f.y) < 40 ? 1 : 0);
      far = clamp((d - 70) / 90, 0, 1);
      const over = t.y - f.y;
      side = clamp((160 - d) / 80, 0.55, 1) * (1 + clamp((66 - d) / 40, 0, 1) * 0.45) * clamp(1.4 - Math.abs(over - 4) / (over < 4 ? 70 : 34), 0, 1);
      foe = [dx, Math.max(0, over), dz];
      if (near > 0) mid = [dx * 0.5, (t.y - f.y) * 0.5, dz * 0.5];
    }
    if (!this.ready) {
      c.yaw = yaw;
      c.pitch = pitch;
      this.ready = true;
      this.prev = { ...c };
    }
    const gap = wrap(yaw - c.yaw);
    c.yaw += gap * clamp(CAMERA.turn * (1 - near * 0.9) + Math.abs(gap) * 0.03, 0, 0.3);
    c.pitch += (pitch - c.pitch) * CAMERA.tilt;
    const rush = f.st === ST.dash || (f.mk !== "" && f.mPhase === 0) ? 1 : 0;
    const strike = f.mk !== "" && f.mPhase === 1 ? 1 : 0;
    c.fov += (CAMERA.fov - c.far * 14 + (f.st === ST.dash && f.sf < 16 ? 7 : rush * 3.5) - strike * 2 - c.fov) * (rush ? 0.2 : 0.09);
    c.lift += ((f.st === ST.land && f.sf < 8 ? -3.2 : 0) + clamp(-f.vy * 0.5, -0.9, 0.9) - c.lift) * 0.3;
    const brawl = near * (f.mk !== "" || t?.mk ? 1 : 0.62);
    c.side += (side - c.side) * 0.11;
    for (const [k, v] of [["tx", foe[0]!], ["ty", foe[1]!], ["tz", foe[2]!]] as const) c[k] += (v - c[k]) * 0.2;
    c.near += (brawl - c.near) * (brawl > c.near ? 0.15 : 0.045);
    for (const [k, v] of [["mx", mid[0]!], ["my", mid[1]!], ["mz", mid[2]!]] as const) c[k] += (v - c[k]) * 0.16;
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

  private clear(stage: Stage, x: number, y: number, z: number, c: State): number {
    const s = Math.sin(c.yaw);
    const k = Math.cos(c.yaw);
    const p = Math.cos(c.pitch * 0.72);
    const q = Math.sin(c.pitch * 0.72);
    const D = CAMERA.distance;
    const hit = segmentHit(stage, x, y, z, x - s * p * D, y - q * D + CAMERA.height - 13, z - k * p * D);
    return hit < 0 ? D : clamp(D * hit * 0.92, D * 0.76, D);
  }

  frame(alpha: number, at: Vector3, stage: Stage, aspect: number): void {
    const a = this.prev;
    const b = this.cur;
    const m = (k: keyof State): number => a[k] + (b[k] - a[k]) * alpha;
    const near = m("near");
    const yaw = a.yaw + wrap(b.yaw - a.yaw) * alpha;
    const orbit = yaw + Math.max(near * BRAWL, m("side") * SHOULDER);
    const pitch = m("pitch");
    const reach = m("reach");
    const s = Math.sin(orbit);
    const c = Math.cos(orbit);
    const cam = this.camera;
    const tight = 1 - (CAMERA.distance - reach) / 60;
    const wide = clamp(1.5 / aspect, 0.9, 1.35);
    const ph = pitch * 0.72;
    const slip = 2.4;
    const lx = clamp((m("wx") - m("vx")) * slip, -7, 7);
    const lz = clamp((m("wz") - m("vz")) * slip, -7, 7);
    const ox = m("mx") * near;
    const oy = m("my") * near;
    const oz = m("mz") * near;
    const px = at.x + ox + lx;
    const py = at.y + oy + CAMERA.height * tight * (1 - near * 0.42) + m("lift");
    const pz = at.z + oz + lz;
    const place = (r: number): Vector3 => cam.position.set(px - s * Math.cos(ph) * r, py - Math.sin(ph) * r, pz - c * Math.cos(ph) * r);
    const base = reach * wide * (1 - near * 0.2) * (1 + m("far") * 0.1);
    const half = Math.tan((m("fov") * Math.PI) / 360);
    const span = Math.atan(HEAD * half) + Math.atan(FEET * half);
    const tx = at.x + m("tx");
    const ty = at.y + m("ty") + 19;
    const tz = at.z + m("tz");
    const need = (r: number): number => {
      const p = place(r);
      return Math.atan2(ty - p.y, Math.hypot(tx - p.x, tz - p.z)) + Math.atan2(p.y - at.y + 1, Math.hypot(at.x - p.x, at.z - p.z));
    };
    let grow = 1;
    if (need(base) > span) {
      let hi = 1.9;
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
    const ahead = 74 - near * 68;
    this.look.set(at.x + ox + lx + s * Math.cos(pitch) * ahead, at.y + oy + 11.5 + Math.sin(pitch) * ahead, at.z + oz + lz + c * Math.cos(pitch) * ahead);
    this.frameTop(tx, ty, tz, half);
    this.frameFeet(at, m("fov"));
    if (this.marked) this.frameSide(at, tx, tz, Math.atan(half * aspect));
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

  private frameTop(x: number, y: number, z: number, half: number): void {
    const p = this.camera.position;
    const flat = Math.hypot(this.look.x - p.x, this.look.z - p.z);
    const top = Math.atan2(y - p.y, Math.hypot(x - p.x, z - p.z));
    const gaze = Math.atan2(this.look.y - p.y, flat);
    const room = Math.atan(HEAD * half);
    if (top - gaze > room) this.look.y = p.y + Math.tan(top - room) * flat;
  }

  private frameSide(at: Vector3, x: number, z: number, wide: number): void {
    const p = this.camera.position;
    const dx = this.look.x - p.x;
    const dz = this.look.z - p.z;
    const gaze = Math.atan2(dx, dz);
    const foe = wrap(Math.atan2(x - p.x, z - p.z) - gaze);
    const own = wrap(Math.atan2(at.x - p.x, at.z - p.z) - gaze);
    const over = (v: number, room: number): number => v - clamp(v, -room, room);
    const want = over(foe, wide * FLANK);
    const turn = want - clamp(over(own - want, wide * OWN), -Math.abs(want), Math.abs(want)) * 0.5;
    if (!turn) return;
    const s = Math.sin(turn);
    const c = Math.cos(turn);
    this.look.x = p.x + dx * c + dz * s;
    this.look.z = p.z + dz * c - dx * s;
  }

  private frameFeet(at: Vector3, fov: number): void {
    const p = this.camera.position;
    const down = Math.atan2(p.y - at.y + 1, Math.hypot(at.x - p.x, at.z - p.z));
    const flat = Math.hypot(this.look.x - p.x, this.look.z - p.z);
    const gaze = Math.atan2(this.look.y - p.y, flat);
    const room = Math.atan(FEET * Math.tan((fov * Math.PI) / 360));
    if (gaze + down > room) this.look.y = p.y + Math.tan(room - down) * flat;
  }

  get heading(): number {
    return this.cur.yaw + Math.max(this.cur.near * BRAWL, this.cur.side * SHOULDER);
  }
}

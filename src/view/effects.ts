import { type BufferGeometry, Color, Group, InstancedMesh, Matrix4, Quaternion, type Scene, Vector3 } from "three/webgpu";
import { munition } from "../mech/munition.ts";
import { groundAt } from "../sim/stage.ts";
import { savable } from "../sim/line.ts";
import { ST, type Fighter, type Shot, type SimEvent, type World, alive, bySlot } from "../sim/state.ts";
import { CARDS, HEAVY, type Look } from "../tuning.ts";
import { reachOf } from "../sim/shots.ts";
import type { Actor } from "./actor.ts";
import { barges } from "./helpers.ts";
import { mechMaterial } from "./material.ts";
import { Beams, Jets, Ribbons, SPRITE, Sprites } from "./particles.ts";

type V = [number, number, number];
const lin = (hex: number): V => {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
};

export const PAINT: Record<string, V> = { halyard: [0.72, 0.68, 0.6], cutwater: [0.24, 0.05, 0.2], bollard: [0.7, 0.36, 0.06], kedge: [0.05, 0.3, 0.25], fresnel: [0.05, 0.08, 0.22], fid: [0.4, 0.62, 0.72], sextant: [0.36, 0.16, 0.08], harpoon: [0.32, 0.02, 0.05], fender: [0.75, 0.13, 0.01], foghorn: [0.26, 0.31, 0.34], limpet: [0.1, 0.12, 0.03], semaphore: [0.6, 0.58, 0.55] };
const TEAM: readonly V[] = [lin(0xff9a14), lin(0xe0184e)];
const PALE: V = [1, 0.95, 0.84];
const DULL: V = lin(0x8d857b);
const RUST: V = lin(0x7a3b22);
const IRON: V = lin(0x4a4340);
const SEA: V = lin(0x63c7a6);
const JET: V = [1.0, 0.2, 0.015];
export const BURST_TINT: readonly V[] = [lin(0xff5a26), lin(0x5fd0a8), lin(0xffb01e), lin(0xf2e6ff)];

const SOLID: Partial<Record<Look, string>> = { shell: "shell", bolt: "bolt", missile: "missile", lob: "lob", mine: "mine", hook: "hook", blade: "blade", fin: "fin", wall: "wall", drone: "drone", lens: "lens", dart: "dart", needle: "needle", spear: "spear", buoy: "buoy", barnacle: "barnacle" };
const LIMIT: Record<string, number> = { shell: 40, bolt: 40, missile: 48, lob: 12, mine: 24, hook: 4, blade: 4, fin: 8, wall: 4, drone: 24, lens: 8, dart: 32, needle: 24, spear: 16, buoy: 48, barnacle: 40 };

const MUZZLES: Record<string, string[]> = {
  "halyard.main": ["gun"], "halyard.spshot": ["gun"], "halyard.cs": ["gun"], "halyard.super": ["gun"],
  "cutwater.main": ["palm"], "cutwater.sub": ["palm"], "cutwater.cs": ["palm", "palmR"],
  "bollard.main": ["cannonL", "cannonR"], "bollard.super": ["cannonL", "cannonR"], "bollard.cs": ["cannonL"], "bollard.sub": ["podL", "podR"], "bollard.spshot": ["mortar"],
  "kedge.main.a": ["gun"], "kedge.main.b": ["gunLong"], "kedge.sub.b": ["gunLong"], "kedge.sub.a": ["packL", "packR"],
  "fresnel.main": ["gun"], "fresnel.spshot": ["gun"], "fresnel.cs": ["gun"], "fresnel.super": ["lens"], "fresnel.spmelee": ["palm"],
  "fid.main": ["palm"], "fid.sub": ["palm"], "fid.spshot": ["packL", "packR"], "fid.cs": ["blade"],
  "sextant.main": ["gun"], "sextant.spshot": ["gun"], "sextant.cs": ["gun"], "sextant.sub": ["packL", "packR"], "sextant.super": ["packL", "packR"],
  "harpoon.main.a": ["palm"], "harpoon.cs": ["palm"], "harpoon.main.b": ["hand"], "harpoon.spshot": ["blade"],
  "fender.main": ["palm"], "fender.super": ["palm", "fistR"], "fender.sub": ["palm", "fistR"],
  "foghorn.main": ["gun"], "foghorn.spshot": ["bugle"], "foghorn.cs": ["bugle"], "foghorn.super": ["bugle"],
  "limpet.main": ["gunR", "gunL"], "limpet.spshot": ["top"], "limpet.sub": ["packL", "packR"],
  "semaphore.main": ["gun"],
};

interface Track {
  id: number;
  look: Look;
  team: number;
  pts: { x: number; y: number; z: number }[];
  off: Vector3;
  roll: number;
  dying: number;
  homing: number;
  shot: Shot | null;
  prev: Vector3;
  now: Vector3;
  dir: Vector3;
}

export interface Shake {
  x: number; y: number; z: number;
  power: number;
  slot: number;
}

export class Effects {
  readonly group = new Group();
  readonly smoke = new Sprites(900, false);
  readonly glow = new Sprites(700, true);
  readonly beams = new Beams(220);
  readonly jets = new Jets(160);
  readonly lines = new Ribbons(9000, false);
  readonly arcs = new Ribbons(6000, true);
  shakes: Shake[] = [];
  private tracks = new Map<number, Track>();
  private solids: Record<string, InstancedMesh> = {};
  private seed = 7;
  private m = new Matrix4();
  private q = new Quaternion();
  private v = new Vector3();
  private s = new Vector3();
  private z = new Vector3(0, 0, 1);
  private counter = new Map<number, number>();

  constructor(scene: Scene, private dust: V) {
    const { material, uniforms } = mechMaterial();
    uniforms.dust.value = 0;
    uniforms.heat.value = 1;
    for (const name of Object.values(SOLID)) {
      const g: BufferGeometry = munition(name);
      const mesh = new InstancedMesh(g, material, LIMIT[name]!);
      mesh.count = 0;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.solids[name] = mesh;
      this.group.add(mesh);
    }
    this.group.add(this.smoke.mesh, this.glow.mesh, this.beams.mesh, this.jets.mesh, this.lines.mesh, this.arcs.mesh);
    scene.add(this.group);
  }

  private r(a = 1, b = -a): number {
    this.seed = (this.seed * 48271) % 2147483647;
    return b + (a - b) * (this.seed / 2147483647);
  }

  private burstOut(at: V, n: number, speed: number, color: V, size: number, life: number, stretch = 2.2): void {
    for (let i = 0; i < n; i++) {
      const a = this.r(Math.PI);
      const e = this.r(1, -0.6);
      const k = speed * this.r(1, 0.35);
      this.glow.add(SPRITE.streak, { at, vel: [Math.cos(a) * Math.cos(e) * k, Math.sin(e) * k, Math.sin(a) * Math.cos(e) * k], size, color, life: life * this.r(1.2, 0.6), drag: 0.86, fall: 0.03, stretch });
    }
  }

  private cutOf(by: Actor | undefined, dx: number, dz: number): V {
    const rows = by?.blade;
    if (rows && rows.length > 8) {
      const p = rows[rows.length - 1]!.b;
      const q = rows[rows.length - 7]!.b;
      const v = [p[0] - q[0], p[1] - q[1], p[2] - q[2]] as const;
      const n = Math.hypot(...v);
      if (n > 0.5) return [v[0] / n + dx * 0.5, v[1] / n, v[2] / n + dz * 0.5];
    }
    return [dx, 0.25, dz];
  }

  private flakes(at: V, n: number, speed: number, floor: number, paint?: V): void {
    for (let i = 0; i < n; i++) {
      const a = this.r(Math.PI);
      const k = speed * this.r(1, 0.3);
      this.smoke.add(SPRITE.flake, { at, vel: [Math.cos(a) * k, this.r(1.1, 0.2) * speed, Math.sin(a) * k], size: this.r(0.75, 0.2), color: paint && i % 3 ? paint : this.r() > 0.2 ? RUST : IRON, life: this.r(70, 34), drag: 0.965, fall: 0.055, spin: this.r(0.5, 0.15), floor });
    }
  }

  private puff(at: V, n: number, spread: number, size: number, color: V, alpha: number, life: number, floor: number, lift = 0.05): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + this.r(0.4);
      const k = spread * this.r(1, 0.55);
      this.smoke.add(SPRITE.smoke, { at: [at[0] + Math.cos(a) * size * 0.4, at[1] + this.r(0.6, 0), at[2] + Math.sin(a) * size * 0.4], vel: [Math.cos(a) * k, lift * this.r(1.4, 0.5), Math.sin(a) * k], size: size * this.r(1.2, 0.75), grow: size * 0.05, color, alpha, life: life * this.r(1.2, 0.8), drag: 0.9, floor });
    }
  }

  private explode(w: World, x: number, y: number, z: number, k: number, color: V): void {
    const f = groundAt(w.stage, x, z, y + 4);
    const at: V = [x, y, z];
    this.glow.add(SPRITE.flash, { at, size: 2.8 * k, grow: 0.3 * k, color: [3.0, 2.5, 1.8], life: 4 });
    this.glow.add(SPRITE.flash, { at, size: 4 * k, grow: 0.2, color: [color[0] * 1.6, color[1] * 1.6, color[2] * 1.6], life: 8, alpha: 0.5 });
    this.glow.add(SPRITE.ring, { at, size: 3.4 * k, grow: 1.5 * k, color: [color[0] * 1.3 + 0.3, color[1] * 1.3 + 0.2, color[2] * 1.3 + 0.15], alpha: 0.3, life: 8, spin: 0 });
    this.burstOut(at, Math.round(14 * k), 1.7 * Math.sqrt(k), [2.6, 1.5, 0.7], 0.2, 20, 2.6);
    this.puff(at, Math.round(6 * k), 0.34 * k, 2.6 * k, [0.34, 0.27, 0.23], 0.3, 26, -999, 0.09);
    this.puff([x, y + k, z], Math.round(3 * k), 0.16 * k, 2 * k, [0.8, 0.42, 0.18], 0.4, 12, -999, 0.12);
    this.flakes(at, Math.round(7 * k), 0.8 * Math.sqrt(k), f);
    if (y - f < 9) {
      this.puff([x, f, z], Math.round(9 * k), 0.95 * k, 2.4 * k, this.dust, 0.5, 38, f, 0.04);
      this.smoke.add(SPRITE.ground, { at: [x, f + 0.35, z], size: 4 * k, grow: 1.4 * k, color: PALE, alpha: 0.5, life: 20, spin: 0 });
    }
  }

  private onEvent(w: World, e: SimEvent, actors: Actor[]): void {
    const f = e.a >= 0 ? bySlot(w, e.a) : undefined;
    const actor = actors.find((a) => a.slot === e.a);
    const at: V = [e.x, e.y, e.z];
    const team = f ? TEAM[f.team]! : TEAM[0]!;
    switch (e.t) {
      case "shoot": {
        const [source, look] = e.s.split("|") as [string, Look];
        const shot = w.shots.find((s) => s.id === e.b);
        const names = MUZZLES[source] ?? MUZZLES[CARDS.get(source)?.base ?? ""];
        const n = this.counter.get(e.a) ?? 0;
        this.counter.set(e.a, n + 1);
        const off = new Vector3();
        let pos = new Vector3(...at);
        if (actor && f && names) {
          const name = names[n % names.length]!;
          if (actor.rig.model.muzzles[name]) {
            actor.place(w, f, 1);
            pos = actor.point(name);
            off.copy(pos).sub(new Vector3(...at));
          }
        }
        if (shot) {
          const p = new Vector3(shot.x, shot.y, shot.z);
          this.tracks.set(shot.id, { id: shot.id, look, team: shot.team, pts: [], off, roll: 0, dying: 0, homing: 1, shot, prev: p.clone(), now: p, dir: new Vector3(shot.vx, shot.vy, shot.vz).normalize() });
        }
        if (e.v && f && actor) {
          for (const n of ["gun", "gunL"]) if (actor.rig.model.muzzles[n]) {
            const p = actor.point(n);
            this.glow.add(SPRITE.flash, { at: [p.x, p.y, p.z], size: 1.8, color: [team[0] * 2.4, team[1] * 2.4, team[2] * 2.4], life: 6 });
          }
          const t = bySlot(w, f.target);
          const g = groundAt(w.stage, e.x, e.z, (t?.y ?? 0) + 6);
          for (let i = 0; i < 2; i++) this.smoke.add(SPRITE.ground, { at: [e.x, g + 0.5, e.z], size: 9 - i * 4, grow: -0.12, color: [team[0] * 2, team[1] * 2, team[2] * 2], alpha: 0.85, life: 26, spin: 0.02 });
          break;
        }
        if (look === "drone" || look === "wall" || look === "mine" || look === "lens" || look === "dart" || look === "fog" || look === "barnacle") break;
        const big = look === "laser" ? 2.4 : look === "lance" ? 1.9 : look === "bolt" ? 1.5 : look === "tracer" ? 0.6 : look === "missile" ? 0.7 : 1;
        const p: V = [pos.x, pos.y, pos.z];
        this.glow.add(SPRITE.flash, { at: p, size: 1.5 * big, color: [2.8, 2.2, 1.4], life: 4 });
        this.glow.add(SPRITE.flash, { at: p, size: 2 * big, color: [team[0] * 1.8, team[1] * 1.8, team[2] * 1.8], life: 5, alpha: 0.55 });
        if (look === "shell" || look === "bolt" || look === "lance" || look === "lob") this.puff(p, look === "shell" ? 2 : 5, 0.22 * big, 1.1 * big, [0.62, 0.55, 0.47], 0.42, 22, -999, 0.05);
        if (f && f.y - groundAt(w.stage, f.x, f.z, f.y) < 2 && big > 1.2) this.puff([f.x, f.y, f.z], 8, 0.7, 2.2, this.dust, 0.42, 30, f.y, 0.03);
        if (big > 1.2) this.shakes.push({ x: at[0], y: at[1], z: at[2], power: 0.35 * big, slot: e.a });
        break;
      }
      case "hit": {
        const by = bySlot(w, e.b);
        const c = by ? TEAM[by.team]! : TEAM[1]!;
        const melee = /\.(n|f|s|b|d)$/.test(e.s) || e.s in HEAVY;
        const k = Math.min(1.5, Math.max(0.5, e.v / 75));
        if (melee && by) {
          const l = Math.hypot(e.x - by.x, e.z - by.z) || 1;
          at[0] -= ((e.x - by.x) / l) * 2.4;
          at[2] -= ((e.z - by.z) / l) * 2.4;
        }
        this.glow.add(SPRITE.flash, { at, size: (melee ? 1.3 : 1.7) * k, color: [4.6, 4.1, 3.3], life: 3 });
        this.glow.add(SPRITE.flash, { at, size: (melee ? 2.2 : 2.8) * k, color: [2.6, 1.1, 0.3], alpha: melee ? 0.5 : 0.7, life: melee ? 4 : 6 });
        this.glow.add(SPRITE.ring, { at, size: 1.4, grow: 0.62 * k, color: [c[0] * 1.5, c[1] * 1.5, c[2] * 1.5], alpha: 0.32, life: 6, spin: 0 });
        this.burstOut(at, Math.round((melee ? 20 : 12) * k), melee ? 2.3 : 1.6, [2.8, 1.7, 0.8], 0.17, 16, 2.6);
        this.flakes(at, Math.round(6 * k), 0.62, f ? groundAt(w.stage, f.x, f.z, f.y + 3) : -999, actor && PAINT[actor.rig.model.id]);
        this.puff(at, Math.round(2 * k), 0.16, 1.6 * k, [0.36, 0.3, 0.27], 0.42, 24, -999, 0.08);
        if (melee && by) {
          const dx = e.x - by.x;
          const dz = e.z - by.z;
          const l = Math.hypot(dx, dz) || 1;
          this.glow.add(SPRITE.streak, { at, vel: [(dz / l) * 0.5, this.r(0.5), (-dx / l) * 0.5], size: 0.6, color: [3.4, 3.0, 2.3], life: 8, drag: 0.9, stretch: 22 });
          const cut = this.cutOf(actors.find((q) => q.slot === e.b), dx / l, dz / l);
          for (let i = 0; i < 10 * k; i++) {
            const u = this.r(2.6, 1.1);
            this.glow.add(SPRITE.streak, { at, vel: [cut[0] * u + this.r(0.35), cut[1] * u + this.r(0.35) + 0.1, cut[2] * u + this.r(0.35)], size: 0.24, color: i % 3 ? [4.2, 1.9, 0.5] : [6, 5, 3.6], life: this.r(17, 9), drag: 0.93, fall: 0.03, stretch: 5 });
          }
          const floor = f ? groundAt(w.stage, f.x, f.z, f.y + 3) : -999;
          for (let i = 0; i < (k > 0.9 ? 5 : 3); i++) this.smoke.add(SPRITE.flake, { at, vel: [cut[0] * 0.7 + this.r(0.3), this.r(1.0, 0.45), cut[2] * 0.7 + this.r(0.3)], size: this.r(1.25, 0.6), color: i % 2 ? IRON : (actor && PAINT[actor.rig.model.id]) || IRON, life: this.r(80, 50), drag: 0.975, fall: 0.055, spin: this.r(0.4, 0.15), floor });
        }
        if (actor && by && f) {
          const dx = f.x - by.x;
          const dz = f.z - by.z;
          const l = Math.hypot(dx, dz) || 1;
          actor.hit(dx / l, dz / l, 0.7 * k, at);
          const ahead = (dx / l) * Math.sin(f.yaw) + (dz / l) * Math.cos(f.yaw);
          const across = (dx / l) * Math.cos(f.yaw) - (dz / l) * Math.sin(f.yaw);
          let lean = across;
          if (melee) {
            const cut = this.cutOf(actors.find((q) => q.slot === e.b), dx / l, dz / l);
            const swing = cut[0] * Math.cos(f.yaw) - cut[2] * Math.sin(f.yaw);
            lean = Math.max(-1, Math.min(1, swing * 1.5));
            const striker = actors.find((q) => q.slot === e.b);
            striker?.motion.kick("chestY", -5 * lean);
            striker?.motion.kick("pitch", -2.4 * k);
            striker?.motion.kick("pz", -16 * k);
          }
          actor.motion.struck(ahead, lean, k, melee);
          actor.motion.kick("chestX", 7 * k * ahead);
          actor.motion.kick("headX", 9 * k);
          actor.motion.kick("chestY", -9 * k * lean);
          actor.motion.kick("roll", -4 * k * lean);
        }
        this.shakes.push({ x: e.x, y: e.y, z: e.z, power: (melee ? 1.1 : 0.8) * k, slot: e.a }, { x: e.x, y: e.y, z: e.z, power: melee ? 0.6 * k : 0.12, slot: e.b });
        break;
      }
      case "guard":
      case "deflect":
        this.glow.add(SPRITE.ring, { at, size: 2.4, grow: 0.9, color: [1.2, 2.6, 2.1], life: 12, spin: 0 });
        this.glow.add(SPRITE.flash, { at, size: 4, color: [1.8, 3, 2.6], life: 7 });
        this.burstOut(at, 14, 1.9, [1.4, 2.6, 2.2], 0.14, 14);
        this.shakes.push({ x: e.x, y: e.y, z: e.z, power: 0.5, slot: e.a });
        break;
      case "blast":
        this.explode(w, e.x, e.y, e.z, Math.max(0.6, e.v / 5.5), TEAM[bySlot(w, e.b)?.team ?? 0]!);
        this.shakes.push({ x: e.x, y: e.y, z: e.z, power: 0.6, slot: -1 });
        break;
      case "wall": {
        this.glow.add(SPRITE.flash, { at, size: 3, color: [2.4, 1.9, 1.3], life: 6 });
        this.burstOut(at, 8, 1.1, [2.2, 1.4, 0.7], 0.13, 12);
        this.puff(at, 4, 0.3, 1.6, this.dust, 0.5, 26, -999, 0.08);
        break;
      }
      case "fizzle":
        this.flakes(at, 22, 0.8, groundAt(w.stage, e.x, e.z, e.y + 2));
        this.puff(at, 10, 0.5, 3, this.dust, 0.5, 30, groundAt(w.stage, e.x, e.z, e.y + 2));
        break;
      case "dash": {
        if (!f) break;
        const g = groundAt(w.stage, f.x, f.z, f.y + 2);
        const near = f.y - g < 9;
        if (near) this.puff([f.x, g, f.z], 9, 0.9, 2.3, this.dust, 0.5, 30, g, 0.05);
        const c: V = [f.x - f.dirX * 3, f.y + 9, f.z - f.dirZ * 3];
        this.glow.add(SPRITE.ring, { at: c, size: 2.2, grow: 0.8, color: [1.5, 1.1, 0.7], life: 11, alpha: 0.5, normal: [f.dirX, 0.05, f.dirZ], spin: 0 });
        break;
      }
      case "step": {
        if (!f) break;
        const g = groundAt(w.stage, f.x, f.z, f.y + 2);
        const c = e.v ? team : SEA;
        this.smoke.add(SPRITE.ground, { at: [f.x, Math.max(g + 0.3, f.y + 0.4), f.z], size: 3, grow: 0.7, color: [c[0] * 1.2, c[1] * 1.2, c[2] * 1.2], alpha: 0.6, life: 11, spin: 0 });
        if (e.v) this.smoke.add(SPRITE.ground, { at: [f.x, f.y + 1, f.z], size: 4, grow: 0.6, color: [2, 1.8, 1.4], alpha: 0.9, life: 14, spin: 0 });
        for (let i = 0; i < 9; i++) this.glow.add(SPRITE.streak, { at: [f.x + this.r(3), f.y + this.r(16, 2), f.z + this.r(3)], vel: [-f.dirX * 0.9, 0, -f.dirZ * 0.9], size: 0.12, color: e.v ? [2.6, 2, 1.1] : [c[0] * 2, c[1] * 2, c[2] * 2], life: 12, drag: 0.9, stretch: 5 });
        if (f.y - g < 3) this.puff([f.x, g, f.z], 6, 0.7, 1.9, this.dust, 0.45, 24, g);
        break;
      }
      case "jump":
        if (f) {
          const g = groundAt(w.stage, f.x, f.z, f.y + 2);
          if (f.y - g < 5) this.puff([f.x, g, f.z], 10, 0.75, 2.2, this.dust, 0.5, 32, g, 0.05);
        }
        break;
      case "land":
        if (f) {
          const hard = e.v ? 1.6 : 1.1;
          this.puff([f.x, f.y, f.z], Math.round(24 * hard), 1.9 * hard, 2.3 * hard, [this.dust[0] * 1.7, this.dust[1] * 1.7, this.dust[2] * 1.7], 0.86, 38 * hard, f.y, 0.03);
          this.flakes([f.x, f.y + 0.4, f.z], Math.round(9 * hard), 0.55, f.y);
          this.smoke.add(SPRITE.ground, { at: [f.x, f.y + 0.3, f.z], size: 3, grow: 1.1 * hard, color: PALE, alpha: 0.55, life: 16, spin: 0 });
          if (e.v) this.flakes([f.x, f.y + 0.6, f.z], 8, 0.5, f.y);
          this.shakes.push({ x: f.x, y: f.y, z: f.z, power: 0.62 * hard, slot: e.a });
        }
        break;
      case "down":
        if (f) {
          this.puff([f.x, f.y, f.z], 16, 1.1, 2.8, this.dust, 0.6, 42, f.y, 0.06);
          this.flakes([f.x, f.y + 1, f.z], 9, 0.6, f.y);
          this.shakes.push({ x: f.x, y: f.y, z: f.z, power: 0.9, slot: e.a });
        }
        break;
      case "kill":
        this.explode(w, e.x, e.y, e.z, 2.3, team);
        this.explode(w, e.x + 2, e.y + 4, e.z - 1, 1.4, team);
        this.shakes.push({ x: e.x, y: e.y, z: e.z, power: 2.2, slot: e.a });
        break;
      case "burst": {
        const c = BURST_TINT[f?.burstType ?? 0]!;
        this.glow.add(SPRITE.ring, { at, size: 4, grow: 0.9, color: [c[0] * 2, c[1] * 2, c[2] * 2], life: 9, spin: 0 });
        this.glow.add(SPRITE.flash, { at, size: 7, grow: 0.4, color: [c[0] * 1.8, c[1] * 1.8, c[2] * 1.8], life: 10 });
        this.burstOut(at, 26, 2.4, [c[0] * 2.4, c[1] * 2.4, c[2] * 2.4], 0.2, 26);
        if (actor) actor.rig.uniforms.tint.value.setRGB(...c);
        this.shakes.push({ x: e.x, y: e.y, z: e.z, power: 0.9, slot: e.a });
        break;
      }
      case "haul": {
        const m = actors.find((q) => q.slot === e.b);
        const v = bySlot(w, e.b);
        if (!m || !v || !actor) break;
        actor.motion.kick("chestX", -9);
        actor.motion.kick("chestY", 8);
        actor.motion.kick("pitch", -5);
        m.motion.kick("chestX", 12);
        m.motion.kick("headX", 14);
        const g = groundAt(w.stage, v.x, v.z, v.y + 2);
        this.puff([v.x, g, v.z], 16, 1.3, 2.4, this.dust, 0.62, 34, g, 0.06);
        this.glow.add(SPRITE.ring, { at: [v.x, v.y + 9, v.z], size: 2.6, grow: 1.1, color: [SEA[0] * 3, SEA[1] * 3, SEA[2] * 3], life: 12, spin: 0 });
        for (let i = 0; i < 16; i++) this.glow.add(SPRITE.streak, { at: [v.x + this.r(3), v.y + this.r(14, 1), v.z + this.r(3)], vel: [v.vx * 0.5 + this.r(0.2), 0.5 + this.r(0.3), v.vz * 0.5 + this.r(0.2)], size: 0.16, color: [SEA[0] * 3.4, SEA[1] * 3.4, SEA[2] * 3.4], life: 20, drag: 0.94, stretch: 5 });
        this.shakes.push({ x: v.x, y: v.y, z: v.z, power: 0.9, slot: e.b }, { x: e.x, y: e.y, z: e.z, power: 0.45, slot: e.a });
        break;
      }
      case "snap":
        this.glow.add(SPRITE.flash, { at, size: 5, color: [4.4, 3.4, 2.2], life: 6 });
        this.burstOut(at, 26, 2.4, [3.4, 1.2, 0.8], 0.18, 22);
        this.flakes(at, 14, 0.8, -999);
        this.shakes.push({ x: e.x, y: e.y, z: e.z, power: 0.7, slot: e.a });
        break;
      case "trip":
        this.glow.add(SPRITE.ring, { at, size: 3, grow: 1.3, color: [team[0] * 2.4, team[1] * 2.4, team[2] * 2.4], life: 14, spin: 0 });
        this.burstOut(at, 24, 2.2, [3.2, 2.4, 1.3], 0.18, 20);
        this.shakes.push({ x: e.x, y: e.y, z: e.z, power: 0.9, slot: e.b });
        break;
      case "counter":
      case "clash":
      case "splice":
        this.glow.add(SPRITE.ring, { at, size: 2.4, grow: 0.8, color: [2.2, 2.4, 1.4], life: 8, alpha: 0.7, spin: 0 });
        this.burstOut(at, 14, 2, [2.4, 2.4, 1.4], 0.16, 18);
        break;
      case "mode":
      case "tow":
        if (e.t === "tow" && e.v === 2) {
          const m = bySlot(w, e.b);
          if (m) for (let i = 0; i < 14; i++) this.glow.add(SPRITE.streak, { at: [m.x + this.r(4), m.y + this.r(9, 0), m.z + this.r(4)], vel: [0, this.r(0.9, 0.4), 0], size: 0.2, color: [SEA[0] * 3, SEA[1] * 3, SEA[2] * 3], life: 26, drag: 0.98, stretch: 5 });
        }
        this.glow.add(SPRITE.ring, { at, size: 2, grow: 0.7, color: [SEA[0] * 2, SEA[1] * 2, SEA[2] * 2], life: 16, spin: 0 });
        break;
      case "spawn":
        if (f) actor?.snap(f);
        break;
      default:
    }
  }

  tick(w: World, actors: Actor[]): void {
    this.shakes.length = 0;
    this.smoke.tick();
    this.glow.tick();
    for (const e of w.events) this.onEvent(w, e, actors);
    const live = new Set<number>();
    for (const s of [...w.shots, ...barges(w)]) {
      live.add(s.id);
      let t = this.tracks.get(s.id);
      if (!t) {
        const p = new Vector3(s.x, s.y, s.z);
        t = { id: s.id, look: s.spec.look, team: s.team, pts: [], off: new Vector3(), roll: 0, dying: 0, homing: s.track, shot: s, prev: p.clone(), now: p, dir: new Vector3(s.vx, s.vy, s.vz).normalize() };
        this.tracks.set(s.id, t);
      }
      t.shot = s;
      t.prev.copy(t.now);
      t.now.set(s.x, s.y, s.z);
      if (t.off.lengthSq() > 0) t.off.multiplyScalar(s.spec.kind === "laser" ? 1 : 0.8);
      if (s.vx || s.vy || s.vz) t.dir.set(s.vx, s.vy, s.vz).normalize();
      t.roll += t.look === "blade" ? 0.52 : t.look === "lob" ? 0.16 : t.look === "buoy" ? 0.12 : 0.03;
      t.homing += ((s.track ? 1 : 0) - t.homing) * 0.3;
      t.pts.push({ x: s.x + t.off.x, y: s.y + t.off.y, z: s.z + t.off.z });
      const keep = t.look === "missile" ? 26 : t.look === "lob" ? 20 : t.look === "tracer" ? 5 : 11;
      if (t.pts.length > keep) t.pts.shift();
      if (["beam", "lance", "shell", "bolt"].includes(t.look)) this.glow.add(SPRITE.flash, { at: [s.x, s.y, s.z], size: t.look === "lance" || t.look === "bolt" ? 4.2 : 2.9, color: [TEAM[s.team]![0] * 1.9, TEAM[s.team]![1] * 1.9, TEAM[s.team]![2] * 1.9], alpha: 0.6, life: 2 });
      if (t.look === "wave") {
        const r = reachOf(s);
        const c = TEAM[s.team]!;
        const still = s.spec.speed < 0.1;
        const n: V = still ? [0, 1, 0] : [t.dir.x, t.dir.y, t.dir.z];
        const k = Math.min(1, (s.spec.life - s.age) / 12 + 0.15);
        if (still) this.glow.add(SPRITE.ring, { at: [s.x, s.y + 2, s.z], size: r * 1.05, color: [c[0] * 2 + 0.5, c[1] * 2 + 0.4, c[2] * 2 + 0.3], alpha: 0.6 * k, life: 9, normal: n, spin: 0 });
        if (still) this.glow.add(SPRITE.ring, { at: [s.x, s.y - 5, s.z], size: r * 0.9, color: [2, 1.8, 1.4], alpha: 0.36 * k, life: 7, normal: n, spin: 0 });
        if (!still && s.age % 2 === 0) this.glow.add(SPRITE.ring, { at: [s.x, s.y, s.z], size: r * 1.15, grow: 0.05, color: [c[0] * 2.2 + 0.4, c[1] * 2.2 + 0.32, c[2] * 2.2 + 0.24], alpha: 0.85 * k, life: 9, normal: n, spin: 0 });
        if (!still && s.age % 3 === 0) this.glow.add(SPRITE.ring, { at: [s.x, s.y, s.z], size: r * 0.62, grow: 0.09, color: [2.6, 2.2, 1.6], alpha: 0.5 * k, life: 7, normal: n, spin: 0 });
        const g = groundAt(w.stage, s.x, s.z, s.y);
        if (s.y - g < r + 10 && s.age % 2 === 0 && !still) this.puff([s.x, g, s.z], 3, 0.6, 1.2 + r * 0.3, this.dust, 0.4, 24, g, 0.05);
      }
      if (t.look === "fog" && s.age % 3 === 0) {
        const out = Math.min(1, s.age / 30) * Math.min(1, (s.spec.life - s.age) / 60);
        for (let i = 0; i < 4; i++) {
          const a = this.r(Math.PI);
          const d = s.spec.radius * Math.sqrt(this.r(1, 0)) * out;
          const x = s.x + Math.cos(a) * d;
          const z = s.z + Math.sin(a) * d;
          this.smoke.add(SPRITE.smoke, { at: [x, groundAt(w.stage, x, z, s.y + 8) + this.r(17, 2), z], vel: [this.r(0.05), 0.02, this.r(0.05)], size: this.r(9, 6), grow: 0.02, color: [0.82, 0.86, 0.88], alpha: 0.24 * out, life: 76, drag: 0.99 });
        }
      }
      if (t.look === "missile" && s.age % 3 === 0) this.smoke.add(SPRITE.smoke, { at: [s.x, s.y, s.z], size: 0.7, grow: 0.09, color: [0.72, 0.66, 0.58], alpha: 0.3, life: 22 });
      if (t.look === "mine" && s.age > 24 && s.age % 40 === 0) this.glow.add(SPRITE.ring, { at: [s.x, s.y, s.z], size: 2, grow: 0.42, color: TEAM[s.team]!, alpha: 0.7, life: 22, spin: 0 });
      if (t.look === "laser" && s.age % 2 === 0) {
        const e: V = [s.x + s.vx * s.length, s.y + s.vy * s.length, s.z + s.vz * s.length];
        if (s.length < 425) {
          this.glow.add(SPRITE.flash, { at: e, size: 3 + s.spec.radius, color: [2.6, 1.9, 1.2], life: 5 });
          this.burstOut(e, 3, 1.6, [2.6, 1.5, 0.7], 0.15, 14);
          if (s.age % 6 === 0) this.puff(e, 3, 0.5, 2.2, this.dust, 0.42, 28, -999, 0.12);
        }
      }
    }
    for (const [id, t] of this.tracks) {
      if (live.has(id)) continue;
      t.shot = null;
      t.dying++;
      t.pts.shift();
      if (t.dying > 6 && t.pts.length < 2) this.tracks.delete(id);
    }
    for (const a of actors) {
      const f = bySlot(w, a.slot)!;
      this.around(w, f, a);
    }
  }

  private around(w: World, f: Fighter, a: Actor): void {
    const g = groundAt(w.stage, f.x, f.z, f.y + 2);
    for (const m of a.motion.marks) {
      const side = (m.side === "L" ? 1 : -1) * 2.2;
      this.puff([f.x + Math.cos(f.yaw) * side, f.y, f.z - Math.sin(f.yaw) * side], 2, 0.18, 1.1, this.dust, 0.34, 20, f.y);
    }
    if (f.st === ST.dash && f.sf > 3 && w.frame % 2 === 0) {
      const v: V = [f.vx, 0, f.vz];
      for (let i = 0; i < (f.sf < 16 ? 4 : 2); i++) {
        const o = this.r(7);
        this.glow.add(SPRITE.streak, { at: [f.x + f.dirZ * o + f.dirX * 4, f.y + this.r(17, 0), f.z - f.dirX * o + f.dirZ * 4], vel: [-v[0] * 0.12, 0, -v[2] * 0.12], size: 0.09, color: [1.5, 1.42, 1.25], alpha: 0.6, life: 13, drag: 0.98, stretch: 26 });
      }
      if (f.y - g < 16) {
        const k = 1 - (f.y - g) / 16;
        for (const s of [-1, 1]) this.puff([f.x + f.dirZ * s * 2.4, g, f.z - f.dirX * s * 2.4], 1, 0.4, 1.4 + 1.5 * k, this.dust, 0.5 * k + 0.08, 40, g, 0.07);
      }
    }
    if (f.st === ST.rise && f.y - g < 14 && w.frame % 3 === 0) {
      const k = 1 - (f.y - g) / 14;
      this.puff([f.x + this.r(2), g, f.z + this.r(2)], 2, 0.5, 1.8 * k + 0.4, this.dust, 0.36 * k, 26, g, 0.05);
    }
    if (f.st === ST.stagger && f.grounded && f.sf < 16) for (const n of ["@toeL", "@toeR"]) {
      const p = a.point(n);
      this.puff([p.x, f.y, p.z], 2, 0.34, 1.3, [this.dust[0] * 1.5, this.dust[1] * 1.5, this.dust[2] * 1.5], 0.6, 30, f.y, 0.03);
    }
    if (f.st === ST.slide && w.frame % 2 === 0) this.puff([f.x, f.y, f.z], 2, 0.5, 1.6, this.dust, 0.45, 24, f.y, 0.06);
    if (f.st === ST.knock && w.frame % 4 === 0) this.smoke.add(SPRITE.smoke, { at: [f.x, f.y + 8, f.z], size: 1.5, grow: 0.1, color: [0.4, 0.34, 0.3], alpha: 0.4, life: 26 });
    if (f.hp / f.hpMax < 0.3 && alive(f) && w.frame % 7 === 0) this.smoke.add(SPRITE.smoke, { at: [f.x + this.r(1.4), f.y + this.r(13, 8), f.z + this.r(1.4)], vel: [0, 0.16, 0], size: 0.9, grow: 0.07, color: [0.2, 0.17, 0.16], alpha: 0.38, life: 34 });
    if (f.yellow && w.frame % 5 === 0) this.glow.add(SPRITE.streak, { at: [f.x + this.r(2.6), f.y + this.r(15, 1), f.z + this.r(2.6)], vel: [0, 0.3, 0], size: 0.12, color: [1.4, 1.2, 0.4], life: 16, stretch: 6 });
    if (f.st === ST.stun && w.frame % 3 === 0) this.glow.add(SPRITE.streak, { at: [f.x + this.r(2.6), f.y + this.r(15, 4), f.z + this.r(2.6)], vel: [this.r(1), this.r(1), this.r(1)], size: 0.12, color: [1.2, 2.6, 2.2], life: 6, stretch: 3 });
    if (f.burstLeft > 0 && w.frame % 2 === 0) {
      const c = BURST_TINT[f.burstType]!;
      this.glow.add(SPRITE.streak, { at: [f.x + this.r(3.4), f.y + this.r(12, 0), f.z + this.r(3.4)], vel: [0, this.r(0.7, 0.3), 0], size: 0.15, color: [c[0] * 2.2, c[1] * 2.2, c[2] * 2.2], life: 20, drag: 0.98, stretch: 4 });
    }
  }

  frame(w: World, actors: Actor[], alpha: number, eye: Vector3): void {
    const counts: Record<string, number> = {};
    this.beams.begin();
    this.jets.begin();
    this.lines.begin();
    this.arcs.begin();
    for (const t of this.tracks.values()) {
      const c = TEAM[t.team]!;
      const tail: V = [DULL[0] + (c[0] - DULL[0]) * t.homing, DULL[1] + (c[1] - DULL[1]) * t.homing, DULL[2] + (c[2] - DULL[2]) * t.homing];
      const s = t.shot;
      const p = this.v.lerpVectors(t.prev, t.now, alpha).add(t.off).clone();
      const pts = s && t.pts.length ? [...t.pts.slice(0, -1), { x: p.x, y: p.y, z: p.z }] : t.pts;
      const far = p.distanceTo(eye);
      const floor = far * 0.0052;
      const r0 = s?.spec.radius ?? 2;
      const fade = s ? 1 : Math.max(0, 1 - t.dying / 7);
      if (t.look === "needle" || t.look === "spear") this.lines.trail(pts, (k) => k * Math.max(floor * 0.8, t.look === "spear" ? 0.4 : 0.26), tail, (k) => k * 0.8 * fade);
      else if (t.look === "buoy") this.lines.trail(pts, (k) => 0.3 + k * r0 * 0.5, tail, (k) => k * 0.34 * fade);
      else if (t.look === "missile") this.lines.trail(pts, (k) => 0.18 + k * 0.42, tail, (k) => k * 0.62 * fade);
      else if (t.look === "beam" || t.look === "lance" || t.look === "tracer") this.lines.trail(pts, (k) => k * Math.max(floor * 0.7, t.look === "lance" ? 0.62 : t.look === "tracer" ? 0.16 : 0.34), tail, (k) => k * k * 0.75 * fade);
      else if (t.look === "shell" || t.look === "bolt" || t.look === "fin" || t.look === "lob") this.lines.trail(pts, (k) => 0.1 + k * Math.max(floor * 0.8, t.look === "bolt" ? 0.7 : 0.45), tail, (k) => k * 0.72 * fade);
      if (!s) continue;
      const r = s.spec.radius;
      if (t.look === "beam" || t.look === "lance" || t.look === "tracer") {
        const L = t.look === "lance" ? 20 : t.look === "tracer" ? 6.5 : 12;
        const R = Math.max(t.look === "lance" ? r * 0.8 : t.look === "tracer" ? 0.4 : 1.05, floor * (t.look === "tracer" ? 0.55 : 1));
        const born = Math.min(L, s.age * s.spec.speed);
        this.beams.put([p.x - t.dir.x * born, p.y - t.dir.y * born, p.z - t.dir.z * born], [p.x + t.dir.x * 1.5, p.y + t.dir.y * 1.5, p.z + t.dir.z * 1.5], R, c, 0);
        continue;
      }
      if (t.look === "laser") {
        const k = Math.min(1, s.age / 5) * Math.min(1, (s.spec.life - s.age) / 8 + 0.12);
        const e: V = [s.x + s.vx * s.length, s.y + s.vy * s.length, s.z + s.vz * s.length];
        this.beams.put([p.x, p.y, p.z], e, r * 0.9 * k, c, 2, 1.1);
        this.beams.put([p.x, p.y, p.z], [p.x + t.dir.x * 5, p.y + t.dir.y * 5, p.z + t.dir.z * 5], r * 1.25 * k, c, 0, 1);
        continue;
      }
      if (t.look === "wave" || t.look === "fog") continue;
      const name = SOLID[t.look]!;
      const i = counts[name] ?? 0;
      const mesh = this.solids[name]!;
      if (i >= LIMIT[name]!) continue;
      counts[name] = i + 1;
      let scale = t.look === "fin" ? 1.7 : t.look === "hook" ? 1.6 : t.look === "shell" ? 1.35 : t.look === "missile" ? 1.25 : 1;
      if (t.look === "shell" || t.look === "bolt" || t.look === "missile" || t.look === "fin" || t.look === "lob") scale = Math.max(scale, floor * (t.look === "bolt" ? 1.5 : 1.9));
      if (t.look === "needle" || t.look === "spear") {
        scale = Math.max(t.look === "spear" ? 0.62 + r * 0.24 : 1.5, floor * 1.7);
        const back = Math.min(t.look === "spear" ? 11 : 7, s.age * s.spec.speed);
        this.beams.put([p.x - t.dir.x * back, p.y - t.dir.y * back, p.z - t.dir.z * back], [p.x, p.y, p.z], Math.max(t.look === "spear" ? 0.6 : 0.42, floor * 0.75), c, 0);
      }
      if (t.look === "buoy") scale = Math.max(r / 1.9, floor);
      if (t.look === "shell" || t.look === "bolt") {
        const back = Math.min(t.look === "bolt" ? 13 : 9, s.age * s.spec.speed);
        const w = Math.max(t.look === "bolt" ? 0.75 : 0.52, floor * 0.85);
        this.beams.put([p.x - t.dir.x * back, p.y - t.dir.y * back, p.z - t.dir.z * back], [p.x, p.y, p.z], w, c, 0);
      }
      if (t.look === "wall") {
        const up = Math.min(1, s.age / 12);
        const out = Math.min(1, (s.spec.life - s.age) / 14);
        this.q.setFromAxisAngle(this.s.set(0, 1, 0), s.length);
        p.y -= (1 - Math.min(up, out) ** 0.6) * 21;
      } else if (t.look === "lens") {
        const mark = bySlot(w, s.target);
        const yaw = mark ? Math.atan2(mark.x - p.x, mark.z - p.z) : s.length;
        this.q.setFromAxisAngle(this.s.set(0, 1, 0), yaw);
        p.y += Math.sin((w.frame + alpha) * 0.05 + s.id) * 0.5;
        scale = 0.8 * Math.min(1, s.age / 14, Math.max(0.01, (s.spec.life - s.age) / 14));
        const fresh = w.shots.some((o) => o.age < 6 && o !== s && Math.abs(o.x - o.vx * o.age - s.x) + Math.abs(o.z - o.vz * o.age - s.z) < 1);
        if (fresh) this.glow.add(SPRITE.flash, { at: [p.x, p.y, p.z], size: 5, color: [c[0] * 3, c[1] * 3, c[2] * 3], life: 3 });
        this.jets.put(p.clone().add(new Vector3(0, -2.9, 0)), new Vector3(0, -1, 0), 0.3, 1.8, JET, s.id);
      } else if (t.look === "dart") {
        const mark = bySlot(w, s.target);
        const to = mark ? new Vector3(mark.x - s.x, mark.y + 9 - s.y, mark.z - s.z).normalize() : t.dir.clone();
        this.q.setFromUnitVectors(this.z, to);
        scale = 1.5 * Math.min(1, 0.3 + s.age / 8, Math.max(0.01, (s.spec.life - s.age) / 10));
        this.jets.put(p.clone().addScaledVector(to, -1.9), to.clone().negate(), 0.3, 1.6 + Math.hypot(s.vx, s.vy, s.vz) * 1.4, JET, s.id);
      } else if (t.look === "barnacle") {
        const fixed = s.spec.kind === "drone";
        const step = Math.hypot(s.vx, s.vz);
        this.q.setFromAxisAngle(this.s.set(0, 1, 0), fixed ? s.length : step > 0.05 ? Math.atan2(s.vx, s.vz) : s.id);
        if (fixed) p.y = groundAt(w.stage, s.x, s.z, s.y + 4);
        else p.y += Math.abs(Math.sin((w.frame + alpha) * 0.4 + s.id)) * step * 0.7 - 1;
        scale = (fixed ? 1.75 : 1.05) * Math.min(1, 0.2 + s.age / 12, Math.max(0.01, (s.spec.life - s.age) / 10));
        if ((w.frame + s.id * 7) % (step > 0.3 ? 10 : 40) < 4) this.glow.add(SPRITE.flash, { at: [p.x, p.y + 2.4 * scale, p.z], size: 1.2, color: [c[0] * 3, c[1] * 3, c[2] * 3], life: 2 });
      } else if (t.look === "drone") {
        this.q.setFromAxisAngle(this.s.set(0, 1, 0), s.length || bySlot(w, s.owner)!.yaw);
        p.y += Math.sin((w.frame + alpha) * 0.07 + s.id) * 0.5;
        scale = Math.min(1, s.age / 10, (s.spec.life - s.age) / 8 + 0.01);
        this.jets.put(p.clone().add(new Vector3(0, -0.6, 0)), new Vector3(0, -1, 0), 0.4, 2.4, JET, s.id);
      } else if (t.look === "mine") {
        this.q.setFromAxisAngle(this.s.set(0, 1, 0), w.frame * 0.012 + s.id);
        p.y += Math.sin((w.frame + alpha) * 0.05 + s.id) * 0.35;
        scale = Math.min(1, 0.3 + s.age / 14);
        if ((w.frame + s.id * 7) % (s.age > 24 ? 18 : 60) < 5) this.glow.add(SPRITE.flash, { at: [p.x, p.y + 2.7, p.z], size: 1.3, color: [c[0] * 3, c[1] * 3, c[2] * 3], life: 2 });
      } else {
        this.q.setFromUnitVectors(this.z, t.dir);
        if (t.look === "blade") this.q.multiply(new Quaternion().setFromAxisAngle(this.s.set(1, 0, 0), t.roll + alpha * 0.52)).premultiply(new Quaternion().setFromAxisAngle(t.dir, 1.35));
        else if (t.look === "buoy") {
          this.q.setFromAxisAngle(this.s.set(0, 1, 0), t.roll * 2 + alpha * 0.24 + s.id);
          this.q.premultiply(new Quaternion().setFromAxisAngle(this.s.set(t.dir.z, 0, -t.dir.x).normalize(), 0.22));
        } else this.q.multiply(new Quaternion().setFromAxisAngle(t.look === "lob" ? this.s.set(1, 0, 0) : this.z, t.roll));
        if (t.look === "missile") this.jets.put(p.clone().addScaledVector(t.dir, -1.9), t.dir.clone().negate(), 0.34, 3.4, JET, s.id);
        if (t.look === "fin") this.jets.put(p.clone().addScaledVector(t.dir, -1.7), t.dir.clone().negate(), 0.28, 3, JET, s.id);
        if (t.look === "hook") {
          const o = actors.find((a) => a.slot === s.owner);
          if (o?.rig.model.muzzles["palm"]) {
            const h = o.point("palm");
            const chain = [];
            for (let k = 0; k <= 14; k++) chain.push({ x: h.x + (p.x - h.x) * (k / 14), y: h.y + (p.y - h.y) * (k / 14) - Math.sin((k / 14) * Math.PI) * 0.8 + (k % 2) * 0.18, z: h.z + (p.z - h.z) * (k / 14) });
            this.lines.trail(chain, () => 0.62, [0.1, 0.07, 0.09], () => 1);
            this.lines.trail(chain, (u) => (Math.floor(u * 28) % 2 ? 0.42 : 0.2), [1.1, 0.95, 0.7], () => 1);
          }
        }
      }
      mesh.setMatrixAt(i, this.m.compose(p, this.q, this.s.setScalar(scale)));
    }
    for (const [name, mesh] of Object.entries(this.solids)) {
      mesh.count = counts[name] ?? 0;
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.ropes(w, actors, alpha, eye);
    for (const a of actors) {
      const f = bySlot(w, a.slot)!;
      if (f.st === ST.dead) continue;
      const c = TEAM[f.team]!;
      const heat = Math.max(0, a.motion.cur.heat);
      const n = new Vector3();
      a.rig.model.nozzles.forEach((z, i) => {
        const k = z.group === "sail" ? Math.max(0, heat - 0.25) * Math.min(1, Math.max(0, a.motion.cur.sail) * 1.6) : z.group === "leg" ? Math.max(0, heat - 0.45) * 1.5 : heat;
        if (k < 0.12) return;
        const b = a.rig.bones[z.bone]!;
        const at = b.localToWorld(new Vector3(...z.at));
        n.set(...z.dir).normalize().transformDirection(b.matrixWorld);
        const len = z.r * (4 + 15 * k) * (f.st === ST.dash ? (f.sf < 4 ? 0.5 : f.sf < 13 ? 2.1 : 1.25) : 1);
        this.jets.put(at, n, z.r * 0.76, len, f.burstLeft > 0 ? BURST_TINT[f.burstType]! : JET, i + a.slot * 7);
      });
      if (a.rig.model.id === "halyard" && a.motion.cur.blade > 0.5) {
        const p = a.point("blade");
        const e = a.point("blade", [0, 0, 10.6]);
        this.beams.put([p.x, p.y, p.z], [e.x, e.y, e.z], 0.86, c, 1, 1);
      }
      if (a.blade.length > 2) {
        const rows = a.blade.slice().sort((x, y) => y.age - x.age);
        const sail = a.rig.model.id === "halyard";
        const pale = PAINT[a.rig.model.id]!;
        const root = sail ? 0.05 : 0.02;
        const edge = rows.map((r) => ({ a: [r.a[0] + (r.b[0] - r.a[0]) * root, r.a[1] + (r.b[1] - r.a[1]) * root, r.a[2] + (r.b[2] - r.a[2]) * root] as V, b: r.b }));
        this.arcs.sheet(edge, sail ? [0.7, 1.15, 1.1] : [c[0] * 0.55 + pale[0] * 0.3, c[1] * 0.55 + pale[1] * 0.3, c[2] * 0.55 + pale[2] * 0.3], sail ? [2.4, 3, 2.9] : [2.6, 1.5, 0.7], (k) => k ** 3 * 0.55, 5);
      }
      if (f.act?.barrier?.around && f.af >= f.act.barrier.from && f.af <= f.act.barrier.to) {
        const rows: { a: V; b: V }[] = [];
        for (let i = 0; i <= 24; i++) {
          const u = (i / 24) * Math.PI * 2 + w.frame * 0.04;
          const wide = 8.6 + Math.sin(u * 5) * 0.3;
          rows.push({ a: [a.at.x + Math.sin(u) * wide, a.at.y + 0.6, a.at.z + Math.cos(u) * wide], b: [a.at.x + Math.sin(u) * wide * 0.72, a.at.y + 9, a.at.z + Math.cos(u) * wide * 0.72] });
        }
        this.arcs.sheet(rows, [1.6, 0.7, 1.0], [0.4, 0.14, 0.24], () => 0.42);
      } else if (f.act?.barrier && f.af >= f.act.barrier.from && f.af <= f.act.barrier.to) {
        const s = Math.sin(a.yaw);
        const k = Math.cos(a.yaw);
        for (const side of [-1, 1]) {
          const rows: { a: V; b: V }[] = [];
          for (let i = 0; i <= 10; i++) {
            const u = i / 10;
            const y = a.at.y + 1 + u * 17;
            const sx = side * (0.6 + u * 1.6);
            const fz = 8.5 - (u - 0.45) ** 2 * 7;
            const wide = side * (4.6 + Math.sin(u * 9 + w.frame * 0.7) * 0.6);
            rows.push({ a: [a.at.x + s * (fz - 7) + k * wide, y, a.at.z + k * (fz - 7) - s * wide], b: [a.at.x + s * fz + k * sx * 0.3, y, a.at.z + k * fz - s * sx * 0.3] });
          }
          this.arcs.sheet(rows, [0.5, 1.3, 1.05], [1.6, 2.6, 2.2], (u) => Math.sin(u * Math.PI) * 0.8);
        }
      }
      if (f.st === ST.guard || f.st === ST.guardHit) {
        const s = Math.sin(a.yaw);
        const k = Math.cos(a.yaw);
        const rows: { a: V; b: V }[] = [];
        for (let i = 0; i <= 12; i++) {
          const u = (i / 12) * 2 - 1;
          const o = u * 6.4;
          const z = 6.5 - u * u * 3.2;
          const x0 = a.at.x + s * z + k * o;
          const z0 = a.at.z + k * z - s * o;
          rows.push({ a: [x0, a.at.y + 2, z0], b: [x0, a.at.y + 17, z0] });
        }
        const hot = f.st === ST.guardHit ? 2.4 : 1;
        this.arcs.sheet(rows, [0.35 * hot, 0.9 * hot, 0.72 * hot], [0.7 * hot, 1.6 * hot, 1.3 * hot], (u) => Math.sin(u * Math.PI) * 0.5);
      }
    }
    this.beams.end();
    this.jets.end();
    this.lines.end();
    this.arcs.end();
    this.eye(alpha, eye);
  }

  private ropes(w: World, actors: Actor[], alpha: number, eye: Vector3): void {
    if (w.setup.noLine) return;
    for (const team of [0, 1] as const) {
      const pair = w.fighters.filter((f) => f.team === team);
      const [a, b] = pair.map((f) => actors.find((q) => q.slot === f.slot)!);
      if (!a || !b || !alive(pair[0]!) || !alive(pair[1]!)) continue;
      const k = w.lines[team];
      const ready = k.cool <= 0;
      if (!ready && k.haul < 0) continue;
      const p = a.point("@chest", [0, 0.4, -2.2]);
      const q = b.point("@chest", [0, 0.4, -2.2]);
      const d = p.distanceTo(q);
      if (d > 190) continue;
      const live = k.haul >= 0 || k.taut > 0;
      const hot = k.haul >= 0 ? 1 : Math.min(1, k.taut / 8);
      const t = w.frame + alpha;
      const sag = live ? 0 : Math.min(9, 2 + d * 0.05);
      const hum = k.taut > 0 ? 0.28 : k.haul >= 0 ? 0.5 * Math.max(0, 1 - (pair.find((f) => f.slot === k.haul)?.sf ?? 0) / 18) : 0;
      const n = Math.min(64, 12 + Math.round(d / 3));
      const pts: { x: number; y: number; z: number }[] = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const x = p.x + (q.x - p.x) * u;
        const z = p.z + (q.z - p.z) * u;
        const low = groundAt(w.stage, x, z, Math.max(p.y, q.y)) + 0.5;
        const y = p.y + (q.y - p.y) * u - Math.sin(u * Math.PI) * sag + Math.sin(u * Math.PI) * Math.sin(u * 34 + t * 1.9) * hum;
        pts.push({ x, y: live ? y : Math.max(low, y), z });
      }
      const c = TEAM[team]!;
      const reach = (u: number): number => new Vector3(p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u, p.z + (q.z - p.z) * u).distanceTo(eye);
      const wide = (u: number, base: number): number => Math.max(base, reach(u) * (live ? 0.0032 : 0.0013));
      const near = (u: number): number => Math.min(1, Math.max(0, (reach(u) - 22) / 30));
      if (!live) {
        this.lines.trail(pts, (u) => wide(u, 0.16), [0.12, 0.08, 0.09], (u) => 0.55 * near(u));
        this.lines.trail(pts, (u) => wide(u, 0.16) * 0.6, [c[0] * 0.7 + 0.2, c[1] * 0.7 + 0.2, c[2] * 0.7 + 0.2], (u) => (Math.floor(u * n * 0.5) % 2 ? 0.75 : 0.3) * near(u));
        continue;
      }
      this.arcs.trail(pts, (u) => wide(u, 0.62), [0.1, 0.04, 0.07], (u) => 0.8 * near(u));
      this.arcs.trail(pts, (u) => wide(u, 0.62) * 0.7, [c[0] * 1.6, c[1] * 1.6, c[2] * 1.6], (u) => (0.45 + 0.55 * hot) * near(u));
      const run = k.haul >= 0 ? (t * 0.055) % 1 : (t * 0.03) % 1;
      const flow = k.haul >= 0 && k.haul === a.slot ? -1 : 1;
      this.arcs.trail(pts, (u) => wide(u, 0.62) * 0.42, [4, 3.6, 2.8], (u) => Math.max(0, 1 - Math.abs(((((u * 4 - flow * run * 4) % 1) + 1) % 1) - 0.5) * 3.4) * hot * near(u));
    }
    for (const f of w.fighters) {
      if (f.st !== ST.land || !savable(f) || w.frame % 6 !== 0 || w.lines[f.team as 0 | 1].cool > 0) continue;
      this.smoke.add(SPRITE.ground, { at: [f.x, f.y + 0.5, f.z], size: 8, grow: -0.3, color: [SEA[0] * 2, SEA[1] * 2, SEA[2] * 2], alpha: 0.5, life: 12, spin: 0 });
    }
  }

  eye(alpha: number, eye: Vector3): void {
    this.smoke.write(alpha, eye);
    this.glow.write(alpha, eye);
  }

  clear(): void {
    this.tracks.clear();
    this.smoke.clear();
    this.glow.clear();
  }
}

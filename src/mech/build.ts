import { BufferAttribute, BufferGeometry, Color, Euler, Matrix4, Quaternion, Vector3 } from "three/webgpu";
import type { Sheet } from "./sheet.ts";
import { type Poly, type V3, bake, fittings, reseed } from "./poly.ts";

export const MAT = {
  main: 0, second: 1, accent: 2, frame: 3, steel: 4, rubber: 5, eye: 6, heat: 7, trim: 8, brass: 9, mark: 10, gun: 11, edge: 12, deep: 13, print: 14,
} as const;

export interface Paint {
  color: number;
  rough: number;
  metal: number;
  glow?: number;
  kind?: number;
}
export type Palette = Record<number, Paint>;

const PRINT: Paint = { color: 0x57504c, rough: 0.7, metal: 0 };

export interface BoneDef {
  name: string;
  parent: string | null;
  at: V3;
}

export interface Nozzle {
  bone: string;
  at: V3;
  dir: V3;
  r: number;
  group: "back" | "leg" | "side" | "sail";
  craft?: true;
}

export interface Fold {
  turn?: [number, number, number, number];
  at?: [number, number, number];
  when?: [number, number];
}

export interface Craft {
  pose: Record<string, Fold>;
}

export interface PartInfo {
  bone: string;
  name: string;
  armor: boolean;
  from: number;
  to: number;
}

export interface MechModel {
  id: string;
  geometry: BufferGeometry;
  levels: BufferGeometry[];
  solid: BufferGeometry;
  bones: BoneDef[];
  nozzles: Nozzle[];
  muzzles: Record<string, { bone: string; at: V3 }>;
  parts: PartInfo[];
  sheet: Sheet | null;
  props: Record<string, BufferGeometry>;
  height: number;
  craft?: Craft;
}

export interface AddOptions {
  at?: V3;
  rot?: V3;
  bevel?: number;
  name?: string;
  both?: boolean;
}

export class Builder {
  bones: BoneDef[] = [];
  nozzles: Nozzle[] = [];
  muzzles: Record<string, { bone: string; at: V3 }> = {};
  parts: PartInfo[] = [];
  props: Record<string, BufferGeometry> = {};
  private pos: number[] = [];
  private nor: number[] = [];
  private info: number[] = [];
  private bone: number[] = [];
  private idx: number[] = [];

  constructor(readonly id: string, readonly palette: Palette, seed: number) {
    reseed(seed);
  }

  joint(name: string, parent: string | null, at: V3): void {
    this.bones.push({ name, parent, at });
  }

  pair(name: string, parent: string, at: V3): void {
    const has = this.bones.some((b) => b.name === `${parent}L`);
    this.joint(`${name}L`, has ? `${parent}L` : parent, at);
    this.joint(`${name}R`, has ? `${parent}R` : parent, [-at[0], at[1], at[2]]);
  }

  private put(bone: string, poly: Poly, o: AddOptions, armor: boolean): void {
    const bi = this.bones.findIndex((b) => b.name === bone);
    if (bi < 0) throw new Error(`bone ${bone}`);
    const from = this.pos.length / 3;
    this.append(poly, o);
    const to = this.pos.length / 3;
    for (let i = from; i < to; i++) this.bone.push(bi);
    this.parts.push({ bone, name: o.name ?? "", armor, from, to });
    if (!armor) return;
    this.fit(poly, o);
    const end = this.pos.length / 3;
    for (let i = to; i < end; i++) this.bone.push(bi);
    if (end > to) this.parts.push({ bone, name: "fitting", armor: false, from: to, to: end });
  }

  private fit(poly: Poly, o: AddOptions): void {
    const q = o.rot || o.at ? poly.clone() : poly;
    if (o.rot) q.turn(o.rot[0], o.rot[1], o.rot[2]);
    if (o.at) q.move(o.at[0], o.at[1], o.at[2]);
    const b = fittings(q, { stud: MAT.steel, print: MAT.print });
    const base = this.pos.length / 3;
    for (const v of b.pos) this.pos.push(v);
    for (const v of b.nor) this.nor.push(v);
    for (const v of b.info) this.info.push(v);
    for (const v of b.idx) this.idx.push(v + base);
  }

  private append(poly: Poly, o: AddOptions): void {
    let q = poly;
    if (o.rot || o.at) {
      q = poly.clone();
      if (o.rot) q.turn(o.rot[0], o.rot[1], o.rot[2]);
      if (o.at) q.move(o.at[0], o.at[1], o.at[2]);
    }
    const b = bake(q, o.bevel ?? 0.045);
    const base = this.pos.length / 3;
    for (const v of b.pos) this.pos.push(v);
    for (const v of b.nor) this.nor.push(v);
    for (const v of b.info) this.info.push(v);
    for (const v of b.idx) this.idx.push(v + base);
  }

  armor(bone: string, poly: Poly, o: AddOptions = {}): void {
    this.put(bone, poly, o, true);
  }

  frame(bone: string, poly: Poly, o: AddOptions = {}): void {
    this.put(bone, poly, o, false);
  }

  sides(bone: string, make: (s: 1 | -1) => Poly, o: AddOptions = {}, armor = true): void {
    for (const s of [1, -1] as const) {
      let p = make(s);
      if (o.rot) p.turn(o.rot[0], o.rot[1], o.rot[2]);
      if (o.at) p.move(o.at[0], o.at[1], o.at[2]);
      if (s < 0) p = p.mirror();
      const name = this.bones.some((b) => b.name === `${bone}L`) ? `${bone}${s > 0 ? "L" : "R"}` : bone;
      this.put(name, p, { bevel: o.bevel, name: o.name }, armor);
    }
  }

  grow(bone: string, k: V3): void {
    const at = this.bones.findIndex((b) => b.name === bone);
    this.bone.forEach((b, i) => {
      if (b !== at) return;
      for (const q of [0, 1, 2] as const) this.pos[i * 3 + q]! *= k[q];
    });
  }

  reshape(form: Record<string, V3>): void {
    const of = (name: string): V3 => form[name] ?? (/[LR]$/.test(name) ? form[name.slice(0, -1)] : undefined) ?? [1, 1, 1];
    const by = (v: V3, k: V3): V3 => [v[0] * k[0], v[1] * k[1], v[2] * k[2]];
    const drop = (): number => ["hipL", "kneeL", "ankleL"].reduce((s, n) => s + this.bones.find((b) => b.name === n)!.at[1], 0);
    const was = drop();
    for (const [i, b] of this.bone.entries()) {
      const k = of(this.bones[b]!.name);
      const n = new Vector3(this.nor[i * 3]! / k[0], this.nor[i * 3 + 1]! / k[1], this.nor[i * 3 + 2]! / k[2]).normalize();
      for (const q of [0, 1, 2] as const) {
        this.pos[i * 3 + q]! *= k[q];
        this.nor[i * 3 + q] = n.getComponent(q);
      }
    }
    for (const b of this.bones) if (b.parent) b.at = by(b.at, of(b.parent));
    const pelvis = this.bones.find((b) => b.name === "pelvis")!;
    pelvis.at = [pelvis.at[0], pelvis.at[1] + was - drop(), pelvis.at[2]];
    for (const n of this.nozzles) n.at = by(n.at, of(n.bone));
    for (const m of Object.values(this.muzzles)) m.at = by(m.at, of(m.bone));
  }

  nozzle(bone: string, at: V3, dir: V3, r: number, group: Nozzle["group"]): void {
    if (this.bones.some((b) => b.name === `${bone}L`)) {
      this.nozzles.push({ bone: `${bone}L`, at, dir, r, group });
      this.nozzles.push({ bone: `${bone}R`, at: [-at[0], at[1], at[2]], dir: [-dir[0], dir[1], dir[2]], r, group });
    } else this.nozzles.push({ bone, at, dir, r, group });
  }

  prop(name: string, polys: { poly: Poly; bevel?: number }[]): void {
    const b = new Builder(name, this.palette, 3);
    b.joint("root", null, [0, 0, 0]);
    for (const p of polys) b.armor("root", p.poly, { bevel: p.bevel });
    this.props[name] = b.geometry();
  }

  geometry(): BufferGeometry {
    const n = this.pos.length / 3;
    const color = new Float32Array(n * 3);
    const surf = new Float32Array(n * 4);
    const wear = new Float32Array(n * 2);
    const look = new Float32Array(n * 4);
    const c = new Color();
    const rest = this.restMatrices();
    const v = new Vector3();
    const position = new Float32Array(this.pos);
    for (let i = 0; i < n; i++) {
      const m = this.info[i * 4]!;
      const p = this.palette[m] ?? PRINT;
      c.setHex(p.color);
      const r = this.info[i * 4 + 3]!;
      color[i * 3] = c.r;
      color[i * 3 + 1] = c.g;
      color[i * 3 + 2] = c.b;
      surf[i * 4] = p.rough;
      surf[i * 4 + 1] = p.metal;
      surf[i * 4 + 2] = p.glow ?? 0;
      surf[i * 4 + 3] = r;
      wear[i * 2] = this.info[i * 4 + 1]!;
      wear[i * 2 + 1] = this.info[i * 4 + 2]!;
      look[i * 4] = 1 - wear[i * 2 + 1]! * 0.7;
      look[i * 4 + 1] = wear[i * 2]!;
      const bm = rest[this.bone[i] ?? 0]!;
      v.set(position[i * 3]!, position[i * 3 + 1]!, position[i * 3 + 2]!).applyMatrix4(bm);
      position[i * 3] = v.x;
      position[i * 3 + 1] = v.y;
      position[i * 3 + 2] = v.z;
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(position, 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute("aColor", new BufferAttribute(color, 3));
    g.setAttribute("aSurf", new BufferAttribute(surf, 4));
    g.setAttribute("aWear", new BufferAttribute(wear, 2));
    g.setAttribute("aLook", new BufferAttribute(look, 4));
    const si = new Uint16Array(n * 4);
    const sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      si[i * 4] = this.bone[i] ?? 0;
      sw[i * 4] = 1;
    }
    g.setAttribute("skinIndex", new BufferAttribute(si, 4));
    g.setAttribute("skinWeight", new BufferAttribute(sw, 4));
    g.setIndex(new BufferAttribute(new Uint32Array(this.idx), 1));
    return g;
  }

  restMatrices(): Matrix4[] {
    const out: Matrix4[] = [];
    const one = new Vector3(1, 1, 1);
    this.bones.forEach((b, i) => {
      const m = new Matrix4().compose(new Vector3(...b.at), new Quaternion().setFromEuler(new Euler()), one);
      if (b.parent) m.premultiply(out[this.bones.findIndex((q) => q.name === b.parent)]!);
      out[i] = m;
    });
    return out;
  }

  finish(height: number): MechModel {
    const geometry = this.geometry();
    return { id: this.id, geometry, levels: [geometry], solid: geometry, sheet: null, bones: this.bones, nozzles: this.nozzles, muzzles: this.muzzles, parts: this.parts, props: this.props, height };
  }
}

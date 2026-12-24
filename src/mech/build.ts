import { BufferAttribute, BufferGeometry, Color, Euler, Matrix4, Quaternion, Vector3 } from "three/webgpu";
import { type Baked, bake } from "./bake.ts";
import type { Shells } from "./shells.ts";
import type { Sheet } from "./sheet.ts";
import { type Poly, type V3, fittings, reseed } from "./poly.ts";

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
  settle?: true;
}

export interface Craft {
  pose: Record<string, Fold>;
}
export type Shut = Record<string, NonNullable<Fold["turn"]>>;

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
  shut?: Shut;
  shells?: Shells;
}

export interface AddOptions {
  at?: V3;
  rot?: V3;
  bevel?: number;
  name?: string;
  both?: boolean;
}

function placed(poly: Poly, o: AddOptions): Poly {
  if (!o.rot && !o.at) return poly;
  const q = poly.clone();
  if (o.rot) q.turn(...o.rot);
  if (o.at) q.move(...o.at);
  return q;
}

export class Builder {
  bones: BoneDef[] = [];
  parts: PartInfo[] = [];
  private readonly pieces: { of: Baked; bone: number }[] = [];
  private count = 0;

  constructor(readonly id: string, readonly palette: Palette, seed: number) {
    reseed(seed);
  }

  joint(name: string, parent: string | null, at: V3): void {
    this.bones.push({ name, parent, at });
  }

  private put(bone: string, poly: Poly, o: AddOptions, armor: boolean): void {
    const bi = this.bones.findIndex((b) => b.name === bone);
    if (bi < 0) throw new Error(`bone ${bone}`);
    const from = this.count;
    const to = this.add(bake(placed(poly, o), o.bevel ?? 0.045), bi);
    this.parts.push({ bone, name: o.name ?? "", armor, from, to });
    if (!armor) return;
    const end = this.add(fittings(placed(poly, o), { stud: MAT.steel, print: MAT.print }), bi);
    if (end > to) this.parts.push({ bone, name: "fitting", armor: false, from: to, to: end });
  }

  private add(of: Baked, bone: number): number {
    this.pieces.push({ of, bone });
    return (this.count += of.pos.length / 3);
  }

  armor(bone: string, poly: Poly, o: AddOptions = {}): void {
    this.put(bone, poly, o, true);
  }

  frame(bone: string, poly: Poly, o: AddOptions = {}): void {
    this.put(bone, poly, o, false);
  }

  geometry(): BufferGeometry {
    const n = this.count;
    const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), color = new Float32Array(n * 3);
    const surf = new Float32Array(n * 4), wear = new Float32Array(n * 2), look = new Float32Array(n * 4);
    const skin = new Uint16Array(n * 4), weight = new Float32Array(n * 4);
    const index = new Uint32Array(this.pieces.reduce((sum, { of }) => sum + of.idx.length, 0));
    const rest = this.restMatrices();
    const v = new Vector3();
    const paints = new Map<number, { c: Color; p: Paint }>();
    const paint = (m: number): { c: Color; p: Paint } => {
      let found = paints.get(m);
      if (!found) {
        const p = this.palette[m] ?? PRINT;
        paints.set(m, (found = { c: new Color(p.color), p }));
      }
      return found;
    };
    let at = 0;
    let tri = 0;
    for (const { of: { pos, nor, info, idx }, bone } of this.pieces) {
      position.set(pos, at * 3);
      normal.set(nor, at * 3);
      for (const q of idx) index[tri++] = q + at;
      for (let k = 0; k * 3 < pos.length; k++, at++) {
        const { c, p } = paint(info[k * 4]!);
        const edge = info[k * 4 + 1]!, cav = info[k * 4 + 2]!;
        color[at * 3] = c.r;
        color[at * 3 + 1] = c.g;
        color[at * 3 + 2] = c.b;
        surf[at * 4] = p.rough;
        surf[at * 4 + 1] = p.metal;
        surf[at * 4 + 2] = p.glow ?? 0;
        surf[at * 4 + 3] = info[k * 4 + 3]!;
        wear[at * 2] = edge;
        wear[at * 2 + 1] = cav;
        look[at * 4] = 1 - wear[at * 2 + 1]! * 0.7;
        look[at * 4 + 1] = edge;
        v.fromArray(position, at * 3).applyMatrix4(rest[bone]!).toArray(position, at * 3);
        skin[at * 4] = bone;
        weight[at * 4] = 1;
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(position, 3));
    g.setAttribute("normal", new BufferAttribute(normal, 3));
    g.setAttribute("aColor", new BufferAttribute(color, 3));
    g.setAttribute("aSurf", new BufferAttribute(surf, 4));
    g.setAttribute("aWear", new BufferAttribute(wear, 2));
    g.setAttribute("aLook", new BufferAttribute(look, 4));
    g.setAttribute("skinIndex", new BufferAttribute(skin, 4));
    g.setAttribute("skinWeight", new BufferAttribute(weight, 4));
    g.setIndex(new BufferAttribute(index, 1));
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
}

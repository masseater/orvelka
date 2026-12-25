import type { PartInfo, Stamp } from "#/mech/index.ts";
import type { V3 } from "#/vec.ts";
import type { Blueprint, Decal, PartSpec } from "./blueprint.ts";
import type { Carved } from "./carve.ts";
import { KIND } from "./kit.ts";
import type { Lit } from "./occlude.ts";
import type { Bulk } from "./pack.ts";

export interface Piece {
  spec: PartSpec;
  part: number;
  bone: string;
  mirror: boolean;
}

export interface Wall {
  pos: Float32Array;
  idx: Uint32Array;
  key: string;
}

const PANE = 31;
const MARKED = 6;

const sideOf = (bone: string): string | undefined => /[LR]$/.exec(bone)?.[0];

function kin(b: Blueprint, bone: string): Set<string> {
  const me = b.bones.find((q) => q.name === bone)!;
  const side = sideOf(bone);
  const out = new Set([bone]);
  if (b.lone.has(bone)) return out;
  for (const q of b.bones) {
    if (b.lone.has(q.name)) continue;
    const hand = sideOf(q.name);
    if (side && hand && hand !== side) continue;
    if (
      q.name === me.parent ||
      q.parent === bone ||
      (q.parent && q.parent === me.parent && q.parent !== "root")
    )
      out.add(q.name);
  }
  return out;
}

const facing = ({ right: r, up: u }: Decal, nor: Float32Array, q: number): boolean =>
  nor[q * 3]! * (r[1] * u[2] - r[2] * u[1]) +
    nor[q * 3 + 1]! * (r[2] * u[0] - r[0] * u[2]) +
    nor[q * 3 + 2]! * (r[0] * u[1] - r[1] * u[0]) >
  0.15;

function kindle(s: Lit, panes: ReadonlySet<number>, flames: ReadonlySet<number>): void {
  const fire: number[] = [];
  const glass: number[] = [];
  s.mat.forEach((m, v) => {
    if (flames.has(m & PANE)) fire.push(v);
    else if (panes.has(m & PANE)) glass.push(v);
  });
  const step = Math.max(1, Math.floor(fire.length / 260));
  const lamps = fire.filter((_, i) => i % step === 0);
  for (const v of glass) {
    let best = 0;
    for (const f of lamps) {
      const x = s.pos[f * 3]! - s.pos[v * 3]!;
      const y = s.pos[f * 3 + 1]! - s.pos[v * 3 + 1]!;
      const z = s.pos[f * 3 + 2]! - s.pos[v * 3 + 2]!;
      const d = Math.sqrt(x * x + y * y + z * z) || 1e-6;
      const face = (x * s.nor[v * 3]! + y * s.nor[v * 3 + 1]! + z * s.nor[v * 3 + 2]!) / d;
      best = Math.max(best, Math.max(0, face * 1.25 - 0.25) / (1 + (d / 0.8) ** 1.5));
    }
    s.ao[v] = Math.round(Math.min(1, best) * 255);
  }
}

const bulkOf = (verts: number, corners: number): Bulk => ({
  pos: new Float32Array(verts * 3),
  nor: new Float32Array(verts * 3),
  bone: new Uint8Array(verts),
  mat: new Uint8Array(verts),
  ao: new Uint8Array(verts),
  tone: new Uint8Array(verts),
  ridge: new Uint8Array(verts),
  stamp: new Uint8Array(verts),
  idx: new Uint32Array(corners),
});

const total = <T>(list: readonly T[], of: (one: T) => number): number =>
  list.reduce((n, one) => n + of(one), 0);

export class Casting {
  readonly pieces: readonly Piece[];
  readonly stamps: Stamp[] = [];
  readonly stickers: readonly string[];
  private readonly blueprint: Blueprint;
  private readonly carved: readonly Carved[];
  private readonly rest: Readonly<Record<string, V3>>;
  private readonly stampOf = new Map<string, number>();
  private lit: Lit[][] = [];

  constructor(blueprint: Blueprint, carved: readonly Carved[]) {
    this.blueprint = blueprint;
    this.carved = carved;
    this.pieces = blueprint.parts.flatMap((spec, part) => [
      { spec, part, bone: spec.bone, mirror: false },
      ...(spec.twin ? [{ spec, part, bone: spec.twin, mirror: true }] : []),
    ]);
    this.rest = Object.fromEntries(blueprint.bones.map((q) => [q.name, blueprint.rest(q.name)]));
    this.stickers = [...new Set(blueprint.decals.map((d) => d.key))];
  }

  prisms(bone: string, lit?: boolean): number[] {
    const { loose, palette } = this.blueprint;
    return Object.entries(loose?.[bone]?.palette ?? palette)
      .filter(([, v]) => v.kind === KIND.prism && (lit === undefined || lit === !!v.glow))
      .map(([k]) => Number(k));
  }

  wallOf(bone: string, twin: boolean): Wall {
    const near = kin(this.blueprint, bone);
    const list = this.pieces.filter(
      (p) => near.has(p.bone) && (!twin || p.spec.twin !== null || !sideOf(p.bone)),
    );
    const skinOf = ({ part }: Piece) => this.carved[part]!.levels[0]!;
    const pos = new Float32Array(total(list, (p) => skinOf(p).pos.length));
    const idx = new Uint32Array(total(list, (p) => skinOf(p).idx.length));
    let v = 0;
    let i = 0;
    for (const p of list) {
      const s = skinOf(p);
      const o = [0, 1, 2].map((k) => this.rest[p.bone]![k]! - this.rest[bone]![k]!);
      const base = v / 3;
      for (let q = 0; q < s.pos.length; q += 3) {
        pos[v++] = (p.mirror ? -1 : 1) * s.pos[q]! + o[0]!;
        pos[v++] = s.pos[q + 1]! + o[1]!;
        pos[v++] = s.pos[q + 2]! + o[2]!;
      }
      for (const q of s.idx) idx[i++] = q + base;
    }
    const key = list
      .map((p) => `${this.carved[p.part]!.key}${p.mirror}${p.bone}${this.rest[p.bone]!.join()}`)
      .join();
    return { pos, idx, key };
  }

  light(lit: Lit[][]): void {
    this.lit = lit;
    this.blueprint.parts.forEach((p, i) => {
      const panes = new Set(this.prisms(p.bone, false));
      const flames = new Set(this.prisms(p.bone, true));
      if (panes.size) for (const s of lit[i]!) kindle(s, panes, flames);
    });
  }

  heaviest(by: number): { name: string; tris: number[] }[] {
    return this.blueprint.parts
      .map((p, k) => ({
        name: `${p.bone}.${p.name}${p.twin ? " x2" : ""}`,
        tris: this.lit[k]!.map((l) => (l.idx.length / 3) * (p.twin ? 2 : 1)),
      }))
      .sort((p, q) => q.tris[by]! - p.tris[by]!);
  }

  gather(level: number, pieces = this.pieces): Bulk {
    const { bones, decals } = this.blueprint;
    const use = pieces.map((p) => ({ p, s: this.lit[p.part]![level]! }));
    const out = bulkOf(
      total(use, (u) => u.s.mat.length),
      total(use, (u) => u.s.idx.length),
    );
    let v = 0;
    let i = 0;
    for (const { p, s } of use) {
      const o = this.rest[p.bone]!;
      const k = p.mirror ? -1 : 1;
      const bone = bones.findIndex((q) => q.name === p.bone);
      for (let q = 0; q < s.idx.length; q += 3) {
        out.idx[i++] = s.idx[q]! + v;
        out.idx[i++] = s.idx[q + (p.mirror ? 2 : 1)]! + v;
        out.idx[i++] = s.idx[q + (p.mirror ? 1 : 2)]! + v;
      }
      for (let q = 0; q < s.mat.length; q++, v++) {
        out.pos[v * 3] = s.pos[q * 3]! * k + o[0];
        out.pos[v * 3 + 1] = s.pos[q * 3 + 1]! + o[1];
        out.pos[v * 3 + 2] = s.pos[q * 3 + 2]! + o[2];
        out.nor[v * 3] = s.nor[q * 3]! * k;
        out.nor[v * 3 + 1] = s.nor[q * 3 + 1]!;
        out.nor[v * 3 + 2] = s.nor[q * 3 + 2]!;
        out.bone[v] = bone;
        out.mat[v] = s.mat[q]! & 63;
        out.ao[v] = s.ao[q]!;
        out.tone[v] = s.tone[q]!;
        out.ridge[v] = s.ridge[q]!;
        const mark = s.mat[q]! >> MARKED;
        if (mark && facing(decals[mark - 1]!, s.nor, q)) out.stamp[v] = this.stamp(mark, p);
      }
    }
    return out;
  }

  hull(): { bulk: Bulk; parts: PartInfo[] } {
    const walls = this.pieces.filter((p) => p.spec.armor);
    const solidOf = ({ part }: Piece) => this.carved[part]!.solid;
    const bulk = bulkOf(
      total(walls, (p) => solidOf(p).pos.length / 3),
      total(walls, (p) => solidOf(p).idx.length),
    );
    const parts: PartInfo[] = [];
    let v = 0;
    let i = 0;
    for (const p of walls) {
      const s = solidOf(p);
      const o = this.rest[p.bone]!;
      const k = p.mirror ? -1 : 1;
      parts.push({
        bone: p.bone,
        name: p.spec.name,
        armor: true,
        from: v,
        to: v + s.pos.length / 3,
      });
      for (let q = 0; q < s.idx.length; q += 3) {
        bulk.idx[i++] = s.idx[q]! + v;
        bulk.idx[i++] = s.idx[q + (p.mirror ? 2 : 1)]! + v;
        bulk.idx[i++] = s.idx[q + (p.mirror ? 1 : 2)]! + v;
      }
      for (let q = 0; q < s.pos.length; q += 3, v++) {
        bulk.pos[v * 3] = s.pos[q]! * k + o[0];
        bulk.pos[v * 3 + 1] = s.pos[q + 1]! + o[1];
        bulk.pos[v * 3 + 2] = s.pos[q + 2]! + o[2];
      }
    }
    return { bulk, parts };
  }

  private stamp(n: number, { bone, mirror }: Piece): number {
    const key = `${n}${bone}`;
    const old = this.stampOf.get(key);
    if (old) return old;
    const d = this.blueprint.decals[n - 1]!;
    const o = this.rest[bone]!;
    const s = mirror ? -1 : 1;
    this.stamps.push({
      at: [o[0] + d.at[0] * s, o[1] + d.at[1], o[2] + d.at[2]],
      right: [(d.right[0] * 2) / d.w, (d.right[1] * 2 * s) / d.w, (d.right[2] * 2 * s) / d.w],
      up: [(d.up[0] * 2 * s) / d.h, (d.up[1] * 2) / d.h, (d.up[2] * 2) / d.h],
      spot: this.stickers.indexOf(d.key),
    });
    if (this.stamps.length > 255) throw new Error(`${this.blueprint.id}: too many stamps`);
    this.stampOf.set(key, this.stamps.length);
    return this.stamps.length;
  }
}

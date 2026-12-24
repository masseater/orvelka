import type { BoneDef } from "../../src/mech/build.ts";
import type { Blueprint } from "./blueprint.ts";
import { hash } from "./cache.ts";
import { type Skin, weldIds } from "./finish.ts";
import type { V3 } from "./sdf.ts";
import type { Carved } from "./worker.ts";

export interface Limb {
  size?: number;
  grow?: number;
  keep?: number;
  girth?: readonly V3[];
  shift?: V3;
  like?: string;
}
export type Stance = Readonly<Record<string, Limb>>;

interface Warp {
  size: number;
  along(y: number): { y: number; slope: number };
  girth(y: number): [number, number];
}
interface Island {
  lo: [number, number, number];
  hi: [number, number, number];
}

const NEXT: Record<string, string> = { hip: "knee", knee: "ankle", shoulder: "elbow", elbow: "wrist", pelvis: "waist", waist: "chest", chest: "neck" };
const SMALL = 0.5;
const BELL = 2;
const stem = (name: string): string => name.replace(/[LR]$/, "");
const sideOf = (name: string): string => name.slice(stem(name).length);

function warpOf(limb: Limb, reach: number): Warp {
  const long = Math.abs(reach), way = Math.sign(reach) || 1;
  const keep = Math.min(limb.keep ?? long * 0.24, long * 0.42), more = long * ((limb.grow ?? 1) - 1), slope = 1 + more / Math.max(1e-6, long - keep * 2);
  const rings = limb.girth ?? [[0, 1, 1]];
  return {
    size: limb.size ?? 1,
    along(y) {
      const d = y * way;
      if (!more || d <= keep) return { y, slope: 1 };
      return d >= long - keep ? { y: y + more * way, slope: 1 } : { y: (keep + (d - keep) * slope) * way, slope };
    },
    girth(y) {
      const t = (y * way) / (long || 1), k = rings.findIndex((r) => r[0] >= t);
      const b = rings[k < 0 ? rings.length - 1 : k]!, a = rings[Math.max(0, (k < 0 ? rings.length : k) - 1)]!;
      const u = b[0] === a[0] ? 1 : Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))), w = u * u * (3 - 2 * u);
      return [a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w];
    },
  };
}

const point = (w: Warp, [x, y, z]: V3): V3 => {
  const [gx, gz] = w.girth(y);
  return [x * gx * w.size, w.along(y).y * w.size, z * gz * w.size];
};

function islands(pos: Float32Array, idx: Uint32Array): Island[] {
  const ids = weldIds(pos), up = ids.map((_, i) => i);
  const find = (a: number): number => {
    while (up[a] !== a) a = up[a] = up[up[a]!]!;
    return a;
  };
  for (let t = 0; t < idx.length; t += 3) for (const k of [1, 2]) up[find(ids[idx[t + k]!]!)] = find(ids[idx[t]!]!);
  const all = new Map<number, Island>();
  return Array.from(ids, (id, v) => {
    const root = find(id);
    let me = all.get(root);
    if (!me) all.set(root, (me = { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }));
    for (let k = 0; k < 3; k++) {
      me.lo[k] = Math.min(me.lo[k]!, pos[v * 3 + k]!);
      me.hi[k] = Math.max(me.hi[k]!, pos[v * 3 + k]!);
    }
    return me;
  });
}

function reshape(pos: Float32Array, idx: Uint32Array, w: Warp, size: number, hard: readonly V3[]): { pos: Float32Array; scale: Float32Array } {
  const out = new Float32Array(pos.length), scale = new Float32Array(pos.length), whole = islands(pos, idx), k = w.size * size;
  whole.forEach(({ lo, hi }, v) => {
    const at = v * 3, mid = [0, 1, 2].map((q) => (lo[q]! + hi[q]!) / 2) as unknown as V3;
    const high = hi[1] - lo[1], stiff = high < SMALL || (high < BELL && hard.some((h) => h.every((c, q) => c > lo[q]! - 0.25 && c < hi[q]! + 0.25)));
    const y = stiff ? mid[1] : pos[at + 1]!, [gx, gz] = w.girth(y), on = w.along(y), round = lo[0] < 0 && hi[0] > 0 && lo[2] < 0 && hi[2] > 0;
    const s = stiff ? (round ? [gx, 1, gz] : [1, 1, 1]) : [gx, on.slope, gz];
    const move = stiff ? (round ? [0, on.y - y, 0] : [mid[0] * (gx - 1), on.y - y, mid[2] * (gz - 1)]) : null;
    for (let q = 0; q < 3; q++) {
      scale[at + q] = s[q]!;
      out[at + q] = (move ? pos[at + q]! * (q === 1 ? 1 : s[q]!) + move[q]! : q === 1 ? on.y : pos[at + q]! * s[q]!) * k;
    }
  });
  return { pos: out, scale };
}

function rebuild(s: Skin, w: Warp, size: number, hard: readonly V3[]): Skin {
  const { pos, scale } = reshape(s.pos, s.idx, w, size, hard);
  if (!s.lean) return { ...s, pos };
  const lean = new Float32Array(s.lean.length);
  s.idx.forEach((v, c) => {
    const n = [0, 1, 2].map((q) => s.lean![c * 3 + q]! / scale[v * 3 + q]!), l = Math.hypot(...n) || 1;
    for (let q = 0; q < 3; q++) lean[c * 3 + q] = n[q]! / l;
  });
  return { ...s, pos, lean };
}

export function stand(b: Blueprint, carved: readonly Carved[]): Carved[] {
  const find = (name: string): BoneDef | undefined => b.bones.find((q) => q.name === name);
  const limb = (name: string): Limb => b.stance[name] ?? b.stance[stem(name)] ?? {};
  const warps = Object.fromEntries(b.bones.map(({ name }) => {
    const { like } = limb(name), as = like ? `${like}${sideOf(name)}` : name, to = NEXT[stem(as)], next = to && (find(`${to}${sideOf(as)}`) ?? find(to));
    return [name, warpOf(limb(as), next && next.parent === as ? next.at[1] : 0)];
  }));
  const old = Object.fromEntries(["neck", "pelvis", "ankleL"].map((n) => [n, b.rest(n)[1]])) as Record<"neck" | "pelvis" | "ankleL", number>;
  const bones = b.bones.map((q) => {
    const at = q.parent ? point(warps[q.parent]!, q.at) : q.at, s = limb(q.name).shift ?? [0, 0, 0], hand = /[a-zA-Z]R$/.test(q.name) ? -1 : 1;
    return { ...q, at: [at[0] + s[0] * hand, at[1] + s[1], at[2] + s[2]] as V3 };
  });
  b.bones = bones;
  const root = bones.find((q) => q.name === "pelvis")!, rise = old.ankleL - b.rest("ankleL")[1];
  root.at = [root.at[0], root.at[1] + rise, root.at[2]];
  const size = b.stance["root"]?.size ?? old.neck / b.rest("neck")[1];
  b.bones = bones.map((q) => ({ ...q, at: q.at.map((v) => v * size) as unknown as V3 }));
  const place = (bone: string, at: V3): V3 => point(warps[bone] ?? warps[`${bone}L`]!, at).map((v) => v * size) as unknown as V3;
  const scaleOf = (bone: string): number => (warps[bone] ?? warps[`${bone}L`]!).size * size;
  const jets = new Map<string, V3[]>();
  for (const z of b.nozzles) jets.set(z.bone, [...(jets.get(z.bone) ?? []), z.at]);
  b.nozzles = b.nozzles.map((z) => ({ ...z, at: place(z.bone, z.at), r: z.r * scaleOf(z.bone) }));
  b.muzzles = Object.fromEntries(Object.entries(b.muzzles).map(([k, m]) => [k, { ...m, at: place(m.bone, m.at) }]));
  b.decals = b.decals.map((d) => ({ ...d, at: place(d.bone, d.at), w: d.w * scaleOf(d.bone), h: d.h * scaleOf(d.bone) }));
  if (b.craft) b.craft = { pose: Object.fromEntries(Object.entries(b.craft.pose).map(([k, f]) => [k, f.at ? { ...f, at: f.at.map((v) => v * size) as [number, number, number] } : f])) };
  return carved.map((c, i) => {
    const { bone } = b.parts[i]!, w = warps[bone]!, hard = jets.get(bone) ?? [];
    return {
      key: hash("stance", String(BELL), c.key, JSON.stringify([limb(bone), limb(bone).like && limb(limb(bone).like!), size, hard])),
      levels: c.levels.map((s) => rebuild(s, w, size, hard)),
      solid: { pos: reshape(c.solid.pos, c.solid.idx, w, size, hard).pos, idx: c.solid.idx },
    };
  });
}

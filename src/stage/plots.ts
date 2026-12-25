import {
  BufferAttribute,
  BufferGeometry,
  Vector3,
  type Camera,
  type TypedArray,
} from "three/webgpu";
import { density } from "#/render/index.ts";
import { spanOf } from "./glass.ts";
import { patchOf, type Patch, type Span } from "./quilt.ts";

const SIDE = 5;
const TURNS = 5;
const HOSTS = 256;
const CLOSER = 0.92;
export const GRAIN = { low: 0.12, far: 0.2 };
const ROD = { wide: 1.5, long: 6, finer: 4 };
export const SNAP = 1024;
const WELD = 1000;
const APART = 2 ** 20;

export interface Lots {
  near: Span[];
  low: Span[];
  far: Span[];
}

export function divide(
  g: BufferGeometry,
  hosts: readonly Span[],
  half: number,
): { hosts: Span[]; plots: Span[] } {
  const index = g.getIndex()!.array as Uint32Array;
  const at = g.getAttribute("position").array;
  const owner = g.getAttribute("aHost").array;
  const cell = (v: number): number =>
    Math.min(SIDE - 1, Math.max(0, Math.floor(((v + half) / (2 * half)) * SIDE)));
  const lot = (x: number, z: number): number => cell(z) * SIDE + cell(x);
  const home = new Map(hosts.map((h) => [h.host, lot(h.at[0], h.at[2])]));
  const lots = Array.from({ length: SIDE * SIDE }, (): number[] => []);
  const mid = (i: number, k: number): number =>
    (at[index[i]! * 3 + k]! + at[index[i + 1]! * 3 + k]! + at[index[i + 2]! * 3 + k]!) / 3;
  for (let i = 0; i < index.length; i += 3)
    lots[home.get(owner[index[i]!]!) ?? lot(mid(i, 0), mid(i, 2))]!.push(i);
  const out = new Uint32Array(index.length);
  const moved = new Map<number, number>();
  const starts = new Set(hosts.map((h) => h.start));
  let to = 0;
  const runs = lots.map((list) => {
    const start = to;
    for (const i of list) {
      if (starts.has(i)) moved.set(i, to);
      out[to++] = index[i]!;
      out[to++] = index[i + 1]!;
      out[to++] = index[i + 2]!;
    }
    return { start, count: to - start };
  });
  g.setIndex(new BufferAttribute(out, 1));
  return {
    hosts: hosts.map((h) => ({ ...h, start: moved.get(h.start)! })),
    plots: runs.filter((r) => r.count).map((r) => spanOf(g, 0, r.start, r.count)),
  };
}

class Triples {
  size = 0;
  private readonly slots: Int32Array;
  private readonly keys: Int32Array;

  constructor(most: number) {
    this.slots = new Int32Array(2 ** Math.ceil(Math.log2(most * 2))).fill(-1);
    this.keys = new Int32Array(most * 3);
  }

  id(a: number, b: number, c: number): number {
    const { slots, keys } = this;
    const mask = slots.length - 1;
    let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791);
    for (h = (h ^ (h >>> 15)) & mask; slots[h]! >= 0; h = (h + 1) & mask) {
      const k = slots[h]! * 3;
      if (keys[k] === a && keys[k + 1] === b && keys[k + 2] === c) return slots[h]!;
    }
    keys.set([a, b, c], this.size * 3);
    return (slots[h] = this.size++);
  }
}

function rodsOf(index: Uint32Array, at: ArrayLike<number>, grain: number): Uint8Array {
  const n = at.length / 3;
  const weld = new Triples(n);
  const joint = new Int32Array(n);
  for (let v = 0; v < n; v++)
    joint[v] = weld.id(
      Math.round(at[v * 3]! * WELD),
      Math.round(at[v * 3 + 1]! * WELD),
      Math.round(at[v * 3 + 2]! * WELD),
    );
  const up = Int32Array.from({ length: weld.size }, (_, i) => i);
  const root = (v: number): number => {
    let a = joint[v]!;
    while (up[a] !== a) a = up[a] = up[up[a]!]!;
    return a;
  };
  for (let i = 0; i < index.length; i += 3) {
    const r = root(index[i]!);
    up[root(index[i + 1]!)] = r;
    up[root(index[i + 2]!)] = r;
  }
  const [lo, hi, area] = [
    new Float32Array(weld.size * 3).fill(Infinity),
    new Float32Array(weld.size * 3).fill(-Infinity),
    new Float64Array(weld.size),
  ];
  for (let v = 0; v < n; v++)
    for (let k = 0, r = root(v) * 3; k < 3; k++, r++) {
      lo[r] = Math.min(lo[r]!, at[v * 3 + k]!);
      hi[r] = Math.max(hi[r]!, at[v * 3 + k]!);
    }
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < index.length; i += 3) {
    a.fromArray(at, index[i]! * 3);
    b.fromArray(at, index[i + 1]! * 3).sub(a);
    c.fromArray(at, index[i + 2]! * 3).sub(a);
    area[root(index[i]!)]! += b.cross(c).length() / 2;
  }
  return Uint8Array.from({ length: n }, (_, v) => {
    const r = root(v);
    const long = Math.hypot(
      hi[r * 3]! - lo[r * 3]!,
      hi[r * 3 + 1]! - lo[r * 3 + 1]!,
      hi[r * 3 + 2]! - lo[r * 3 + 2]!,
    );
    return +(long > grain * ROD.long && area[r]! < 4 * long * grain * ROD.wide);
  });
}

export function thin(
  g: BufferGeometry,
  plots: readonly Span[],
  grain: number,
): { shape: BufferGeometry; plots: Span[] } {
  const index = g.getIndex()!.array as Uint32Array;
  const n = g.getAttribute("position").count;
  const from = Object.entries(g.attributes).map(([name, a]) => ({
    name,
    size: a.itemSize,
    array: a.array,
    sum: new Float32Array(n * a.itemSize),
  }));
  const of = (name: string): ArrayLike<number> => g.getAttribute(name).array;
  const [at, normal, color, owner] = [of("position"), of("normal"), of("aColor"), of("aHost")];
  const { array: wear, itemSize: wears } = g.getAttribute("aWear");
  const faced = new Uint8Array(n);
  const [spots, paints, points] = [new Triples(n), new Triples(n), new Triples(n)];
  const spot = new Int32Array(n),
    point = new Int32Array(n).fill(-1);
  const mass = new Uint32Array(n),
    many = new Uint32Array(n),
    head = new Int32Array(n);
  const middle = new Float64Array(n * 3);
  const rods = rodsOf(index, at, grain);
  for (let v = 0; v < n; v++) {
    const fine = rods[v] ? ROD.finer / grain : 1 / grain;
    const s = (spot[v] = spots.id(
      Math.floor(at[v * 3]! * fine) + rods[v]! * APART,
      Math.floor(at[v * 3 + 1]! * fine),
      Math.floor(at[v * 3 + 2]! * fine),
    ));
    mass[s]!++;
    for (let k = 0; k < 3; k++) middle[s * 3 + k]! += at[v * 3 + k]!;
  }
  const turn = (x: number): number => Math.round((x + 1) * ((TURNS - 1) / 2));
  const tone = (x: number): number => Math.round(x * 255);
  const add = (v: number): number => {
    if (point[v]! >= 0) return point[v]!;
    const [a, b, c] = [v * 3, v * 3 + 1, v * 3 + 2];
    const way = (turn(normal[a]!) * TURNS + turn(normal[b]!)) * TURNS + turn(normal[c]!);
    const p = points.id(
      spot[v]!,
      way * HOSTS + owner[v]!,
      paints.id(tone(color[a]!), tone(color[b]!), tone(color[c]!)),
    );
    point[v] = p;
    head[p] = spot[v]!;
    many[p]!++;
    if (!wear[v * wears]) faced[p] = 1;
    for (const { array, size, sum } of from)
      for (let k = 0; k < size; k++) sum[p * size + k]! += array[v * size + k]!;
    return p;
  };
  const out = new Uint32Array(index.length);
  let to = 0;
  const runs = plots.map((span) => {
    const start = to;
    for (let i = span.start; i < span.start + span.count; i += 3) {
      const [a, b, c] = [index[i]!, index[i + 1]!, index[i + 2]!];
      if (spot[a] === spot[b] || spot[b] === spot[c] || spot[a] === spot[c]) continue;
      out[to++] = add(a);
      out[to++] = add(b);
      out[to++] = add(c);
    }
    return { ...span, start, count: to - start };
  });
  const shape = new BufferGeometry();
  for (const { name, size, sum } of from) {
    const list = sum.slice(0, points.size * size);
    for (let p = 0; p < points.size; p++)
      for (let k = 0; k < size; k++)
        list[p * size + k] =
          name === "position"
            ? middle[head[p]! * 3 + k]! / mass[head[p]!]!
            : name === "aWear" && !k && faced[p]
              ? 0
              : sum[p * size + k]! / many[p]!;
    shape.setAttribute(name, new BufferAttribute(list, size));
  }
  shape.setIndex(new BufferAttribute(out.slice(0, to), 1));
  return { shape, plots: runs };
}

export function lean(g: BufferGeometry): BufferGeometry {
  const at = g.getAttribute("position").array;
  for (let i = 0; i < at.length; i++) at[i] = Math.round(at[i]! * SNAP) / SNAP + 0;
  const pack = (
    name: string,
    Kind: Int8ArrayConstructor | Uint8ArrayConstructor | Uint16ArrayConstructor,
    most: number,
  ): void => {
    const { array, itemSize, count } = g.getAttribute(name);
    const out = new Kind(count * 4);
    for (let v = 0; v < count; v++)
      for (let k = 0; k < itemSize; k++)
        out[v * 4 + k] = Math.round(array[v * itemSize + k]! * most);
    g.setAttribute(name, new BufferAttribute(out, 4, true));
  };
  pack("normal", Int8Array, 127);
  pack("aColor", Uint16Array, 65535);
  pack("aSurf", Uint8Array, 255);
  pack("aWear", Uint8Array, 255);
  return g;
}

export function join(parts: readonly BufferGeometry[]): {
  shape: BufferGeometry;
  starts: number[];
} {
  const lined = <T extends TypedArray>(arrays: readonly T[]): T => {
    const out = new (arrays[0]!.constructor as new (n: number) => T)(
      arrays.reduce((n, a) => n + a.length, 0),
    );
    arrays.reduce((at, a) => (out.set(a, at), at + a.length), 0);
    return out;
  };
  const shape = new BufferGeometry();
  for (const [name, { itemSize, normalized }] of Object.entries(parts[0]!.attributes))
    shape.setAttribute(
      name,
      new BufferAttribute(
        lined(parts.map((g) => g.getAttribute(name).array as TypedArray)),
        itemSize,
        normalized,
      ),
    );
  const starts: number[] = [];
  let [at, first] = [0, 0];
  const index = lined(
    parts.map((g) => {
      const from = first;
      starts.push(at);
      at += g.index!.count;
      first += g.getAttribute("position").count;
      return (g.index!.array as Uint32Array).map((v) => v + from);
    }),
  );
  return { shape: shape.setIndex(new BufferAttribute(index, 1)), starts };
}

export function nearby({ near, low, far }: Lots): (camera: Camera) => readonly Patch[] {
  const lots = [
    ...near.map((p, i) => ({ fine: patchOf(p), rough: patchOf(low[i]!) as Patch | null })),
    ...far.map((p) => ({ fine: patchOf(p), rough: null })),
  ].map((l) => ({ ...l, away: 0, worn: false }));
  const out: Patch[] = [];
  return (camera) => {
    const e = camera.matrixWorld.elements;
    const enough = density(camera) * GRAIN.low;
    for (const lot of lots) {
      const { center: c, radius } = lot.fine.ball;
      lot.away = Math.hypot(c.x - e[12]!, c.y - e[13]!, c.z - e[14]!) - radius / 2;
      lot.worn = lot.away > enough * (lot.worn ? CLOSER : 1);
    }
    lots
      .sort((a, b) => a.away - b.away)
      .forEach((l, i) => (out[i] = (l.worn && l.rough) || l.fine));
    return out;
  };
}

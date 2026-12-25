import { ShapeUtils, Vector2, type BufferGeometry } from "three/webgpu";
import { cross, dot, sub, unit, type V3 } from "#/vec.ts";

export interface Split {
  at: V3;
  way: V3;
  low?: Split;
  high?: Split;
}
export interface Core {
  aColor: readonly number[];
  aSurf: readonly number[];
  aWear: readonly number[];
}
export interface Lump {
  skin: number[];
  core: number[];
}

const WELD = 2000;

export const layers = (
  cuts: readonly Split[],
  leaf: (k: number) => Split | undefined = () => undefined,
  k = 0,
): Split | undefined => {
  const cut = cuts[k];
  if (!cut) return leaf(k);
  const [low, high] = [leaf(k), layers(cuts, leaf, k + 1)];
  return { ...cut, ...(low && { low }), ...(high && { high }) };
};

export const leafAt = (plan: Split | undefined, p: V3): number => {
  if (!plan) return 0;
  return dot(sub(p, plan.at), plan.way) < 0
    ? leafAt(plan.low, p)
    : leavesOf(plan.low) + leafAt(plan.high, p);
};
export const leavesOf = (plan: Split | undefined): number =>
  plan ? leavesOf(plan.low) + leavesOf(plan.high) : 1;

export class Shell {
  readonly lists: { name: string; size: number; array: number[] }[];
  private readonly at: number[];

  constructor(g: BufferGeometry, names: readonly string[]) {
    this.lists = names.map((name) => ({
      name,
      size: g.getAttribute(name).itemSize,
      array: Array.from(g.getAttribute(name).array),
    }));
    this.at = this.lists.find((l) => l.name === "position")!.array;
  }

  spot(i: number): V3 {
    return [this.at[i * 3]!, this.at[i * 3 + 1]!, this.at[i * 3 + 2]!];
  }

  private add(
    value: (list: { name: string; size: number; array: number[] }, k: number) => number,
  ): number {
    const i = this.at.length / 3;
    for (const l of this.lists) for (let k = 0; k < l.size; k++) l.array.push(value(l, k));
    return i;
  }

  private between(a: number, b: number, t: number): number {
    return this.add(
      ({ size, array }, k) =>
        array[a * size + k]! + (array[b * size + k]! - array[a * size + k]!) * t,
    );
  }

  private key(i: number): string {
    return this.spot(i)
      .map((v) => Math.round(v * WELD))
      .join();
  }

  private halve(
    faces: readonly number[],
    side: (i: number) => number,
    rim: Map<string, number[]>,
  ): [number[], number[]] {
    const [low, high]: [number[], number[]] = [[], []];
    for (let f = 0; f < faces.length; f += 3) {
      const face = [faces[f]!, faces[f + 1]!, faces[f + 2]!];
      const d = face.map(side);
      const parts: [number[], number[]] = [[], []];
      const cut: number[] = [];
      face.forEach((a, k) => {
        const [b, da, db] = [face[(k + 1) % 3]!, d[k]!, d[(k + 1) % 3]!];
        parts[da < 0 ? 0 : 1].push(a);
        if (da < 0 === db < 0) return;
        const m = da < 0 ? this.between(a, b, da / (da - db)) : this.between(b, a, db / (db - da));
        cut[da < 0 ? 0 : 1] = m;
        parts[0].push(m);
        parts[1].push(m);
      });
      parts.forEach((p, i) => {
        for (let k = 1; k + 1 < p.length; k++) (i ? high : low).push(p[0]!, p[k]!, p[k + 1]!);
      });
      if (cut.length < 2) continue;
      const [out, back] = cut as [number, number];
      const from = this.key(back);
      if (from !== this.key(out)) rim.set(from, [...(rim.get(from) ?? []), out]);
    }
    return [low, high];
  }

  private loops(rim: Map<string, number[]>): number[][] {
    const out: number[][] = [];
    for (const [first, list] of rim) {
      while (list.length) {
        const loop: number[] = [];
        for (let k = first; rim.get(k)?.length; k = this.key(loop.at(-1)!))
          loop.push(rim.get(k)!.pop()!);
        if (loop.length > 2) out.push(loop);
      }
    }
    return out;
  }

  private cap(loops: readonly number[][], way: V3, look: Core): [number[], number[]] {
    const x = unit(cross(Math.abs(way[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], way));
    const y = cross(way, x);
    const flat = loops.map((loop) => ({
      loop,
      line: loop.map((i) => new Vector2(dot(this.spot(i), x), dot(this.spot(i), y))),
    }));
    const rims = flat.filter(({ line }) => ShapeUtils.area(line) > 0);
    const holes = flat.filter(({ line }) => ShapeUtils.area(line) < 0);
    const inside = (p: Vector2, line: readonly Vector2[]): boolean =>
      line.reduce((odd, a, i) => {
        const b = line[(i + 1) % line.length]!;
        return a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
          ? !odd
          : odd;
      }, false);
    const [low, high]: [number[], number[]] = [[], []];
    for (const { loop, line } of rims) {
      const own = holes.filter((h) => inside(h.line[0]!, line));
      const all = [loop, ...own.map((h) => h.loop)].flat();
      const lay = (sign: 1 | -1): number[] =>
        all.map((i) => {
          const p = this.spot(i);
          return this.add(({ name }, k) =>
            name === "position"
              ? p[k]!
              : name === "normal"
                ? way[k]! * sign
                : look[name as keyof Core][k]!,
          );
        });
      const [up, down] = [lay(1), lay(-1)];
      for (const [a, b, c] of ShapeUtils.triangulateShape(
        line,
        own.map((h) => h.line),
      ) as [number, number, number][]) {
        low.push(up[a]!, up[b]!, up[c]!);
        high.push(down[a]!, down[c]!, down[b]!);
      }
    }
    return [low, high];
  }

  split(whole: Lump, plan: Split | undefined, look: Core): Lump[] {
    if (!plan) return [whole];
    const way = unit(plan.way);
    const side = (i: number): number => dot(sub(this.spot(i), plan.at), way);
    const rim = new Map<string, number[]>();
    const [skin, core] = [this.halve(whole.skin, side, rim), this.halve(whole.core, side, rim)];
    const caps = this.cap(this.loops(rim), way, look);
    const halves = [0, 1].map((i): Lump => ({ skin: skin[i]!, core: [...core[i]!, ...caps[i]!] }));
    return [...this.split(halves[0]!, plan.low, look), ...this.split(halves[1]!, plan.high, look)];
  }
}

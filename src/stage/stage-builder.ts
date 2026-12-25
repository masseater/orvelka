import { BufferAttribute, type BufferGeometry } from "three/webgpu";
import { Builder, type AddOptions, type Palette, type PartInfo, type Poly } from "#/mech/index.ts";
import type { V3 } from "#/vec.ts";
import { spanOf } from "./glass.ts";
import type { Span } from "./quilt.ts";

export const BODY = 0.05;

export class StageBuilder extends Builder {
  readonly spans: Span[] = [];
  private host = "root";
  private readonly fine = new Set<PartInfo>();

  constructor(id: string, palette: Palette, seed: number, hosts = 0) {
    super(id, palette, seed);
    this.joint("root", null, [0, 0, 0]);
    for (let i = 1; i <= hosts; i++) this.joint(`${i}`, null, [0, 0, 0]);
  }

  under(host: number, build: () => void): void {
    this.host = host ? `${host}` : "root";
    build();
    this.host = "root";
  }

  place(p: Poly, at: V3, yaw = 0, o: AddOptions = {}): void {
    const from = this.parts.length;
    this.frame(this.host, yaw ? p.turn(0, yaw, 0) : p, { ...o, at });
    if ((o.bevel ?? 0) < BODY) for (const x of this.parts.slice(from)) this.fine.add(x);
  }

  override geometry(): BufferGeometry {
    const g = super.geometry();
    const of = g.getAttribute("skinIndex");
    g.setAttribute(
      "aHost",
      new BufferAttribute(
        Float32Array.from({ length: of.count }, (_, i) => of.getX(i)),
        1,
      ),
    );
    const [wear, look] = [g.getAttribute("aWear"), g.getAttribute("aLook")];
    g.setAttribute(
      "aWear",
      new BufferAttribute(
        Float32Array.from({ length: of.count * 4 }, (_, i) =>
          i % 4 < 2 ? wear.array[(i >> 2) * 2 + (i % 4)]! : look.array[i]!,
        ),
        4,
      ),
    );
    for (const name of ["skinIndex", "aLook"]) g.deleteAttribute(name);
    this.group(g);
    g.computeBoundingSphere();
    return g;
  }

  private group(g: BufferGeometry): void {
    const index = g.getIndex()!.array as Uint32Array;
    let from = 0;
    const runs = this.parts.map((part) => {
      let end = from;
      while (end < index.length && index[end]! < part.to) end += 3;
      const run = { part, tris: index.subarray(from, end) };
      from = end;
      return run;
    });
    const out = new Uint32Array(index.length);
    g.setIndex(new BufferAttribute(out, 1));
    let at = 0;
    this.bones.forEach(({ name }, host) => {
      const own = runs.filter((r) => r.part.bone === name).toReversed();
      const lay = (list: typeof own): number => {
        const start = at;
        for (const { tris } of list) {
          out.set(tris, at);
          at += tris.length;
        }
        return start;
      };
      lay(own.filter((r) => this.fine.has(r.part)));
      const start = lay(own.filter((r) => !this.fine.has(r.part)));
      if (host && at > start) this.spans.push(spanOf(g, host, start, at - start));
    });
  }
}

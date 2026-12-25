import { BufferAttribute, BufferGeometry } from "three/webgpu";
import { MAT, coatsOf, type Paint } from "#/mech/index.ts";
import type { Solid, Stage } from "#/tuning/index.ts";
import { cross, sub, type V3 } from "#/vec.ts";
import type { Block } from "./block.ts";
import { aged } from "./carcass.ts";
import { spanOf } from "./glass.ts";
import { coral, costa, gypsum, reef } from "./growth.ts";
import { LATTICE, seatIn, stance, type Lattice } from "./lattice.ts";
import { LOOKS, linear } from "./looks.ts";
import type { Span } from "./quilt.ts";
import { Shell, leafAt, leavesOf, type Core, type Split } from "./shatter.ts";
import { BODY, StageBuilder } from "./stage-builder.ts";
import { stow } from "./stowage.ts";
import { floodlight, salthouse, scaffold, windpump } from "./yard.ts";

export interface Chunk {
  host: number;
  stem: number;
  at: V3;
  half: V3;
  yaw: number;
  turns?: V3;
}
export interface Mosaic<T = BufferGeometry> {
  shape: T;
  hosts: Span[];
  plots: Span[];
  chunks: Chunk[];
}

const NAMES = ["position", "normal", "aColor", "aSurf", "aWear"];

const makers = {
  saltstack: gypsum,
  windpump,
  salthouse,
  container: stow,
  scaffold,
  floodlight,
  rib: costa,
  reef,
  coral,
} satisfies Record<string, (s: never, coat: number) => Block[]>;

export type Breakable = keyof typeof makers;
export type Upright = Extract<Solid, { y0: number }> & { tag: Breakable };

export const breaks = (s: Solid): s is Upright => "hp" in s && s.tag in makers;

const coreOf = ({ color, rough, metal, clear = 0 }: Paint): Core => ({
  aColor: linear(color),
  aSurf: [rough, metal, 0, 0.5],
  aWear: [0, 0, 0, clear],
});

function boxOf(shell: Shell, faces: readonly number[], yaw: number): { at: V3; half: V3 } {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const [lo, hi] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ] as [number[], number[]];
  for (const i of faces) {
    const [x, y, z] = shell.spot(i);
    [x * c - z * s, y, x * s + z * c].forEach((v, k) => {
      lo[k] = Math.min(lo[k]!, v);
      hi[k] = Math.max(hi[k]!, v);
    });
  }
  const [x, y, z] = lo.map((v, k) => (v + hi[k]!) / 2) as [number, number, number];
  return {
    at: [x * c + z * s, y, z * c - x * s],
    half: lo.map((v, k) => (hi[k]! - v) / 2) as unknown as V3,
  };
}

const turner = (yaw: number): ((p: V3) => V3) => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return ([a, b, d]) => [a * c + d * s, b, d * c - a * s];
};

function inlay(
  shell: Shell,
  faces: readonly number[],
  lattice: Lattice,
  { x, y0, z }: Upright,
  yaw: number,
): void {
  const [color, surf, wear] = ["aColor", "aSurf", "aWear"].map(
    (name) => shell.lists.find((l) => l.name === name)!.array,
  ) as [number[], number[], number[]];
  const [seated, back] = [seatIn(lattice), turner(-yaw)];
  const stands = stance(lattice.axes.map(turner(yaw)), lattice.warm);
  for (const i of new Set(faces)) {
    const { seat, tall } = seated(back(sub(shell.spot(i), [x, y0, z])));
    stands.forEach((v, k) => (color[i * 3 + k] = v));
    seat.forEach((v, k) => (surf[i * 4 + k] = v));
    [wear[i * 4 + 2], wear[i * 4 + 3]] = [tall, LATTICE.kind];
  }
}

const FLAT = 1e-3;

const solidOnly = (shell: Shell, faces: readonly number[]): readonly number[] =>
  faces.filter((_, i) => {
    const [a, b, c] = [0, 1, 2].map((k) => shell.spot(faces[i - (i % 3) + k]!)) as [V3, V3, V3];
    const [u, v] = [sub(b, a), sub(c, a)];
    const longest = Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(...sub(c, b)));
    return Math.hypot(...cross(u, v)) > FLAT * longest;
  });

const SEAM = 0.04;

function sunk(shell: Shell, faces: readonly number[]): void {
  const [at, normal] = ["position", "normal"].map(
    (name) => shell.lists.find((l) => l.name === name)!.array,
  ) as [number[], number[]];
  for (const i of new Set(faces))
    for (let k = i * 3; k < i * 3 + 3; k++) at[k]! -= normal[k]! * SEAM;
}

function placed(plan: Split | undefined, { x, y0, z }: Upright, yaw: number): Split | undefined {
  if (!plan) return undefined;
  const turned = turner(yaw);
  const [u, v, w] = turned(plan.at);
  const [low, high] = [plan.low, plan.high].map((p) => placed(p, { x, y0, z } as Upright, yaw));
  return {
    at: [u + x, v + y0, w + z],
    way: turned(plan.way),
    ...(low && { low }),
    ...(high && { high }),
  };
}

export function buildBrittle(stage: Stage): Mosaic {
  const { palette } = LOOKS[stage.id]!;
  const coats = coatsOf(stage);
  const made = stage.solids.flatMap((s, i) =>
    breaks(s)
      ? [
          {
            s,
            host: i + 1,
            yaw: "yaw" in s ? s.yaw : 0,
            blocks: makers[s.tag]!(s as never, coats[i]!),
          },
        ]
      : [],
  );
  const parts = made.flatMap(({ s, yaw, blocks }) =>
    blocks.flatMap((block) => block.parts.map((part) => ({ s, yaw, part }))),
  );
  const b = new StageBuilder(`${stage.id}-brittle`, palette, 7, parts.length);
  parts.forEach(({ s, yaw, part: { poly, bevel } }, i) =>
    b.under(i + 1, () => b.place(poly, [s.x, s.y0, s.z], yaw, { bevel })),
  );
  const baked = aged(
    b.geometry(),
    stage,
    parts.map(({ s }) => s),
  );
  const [owner, order] = [baked.getAttribute("aHost").array, baked.getIndex()!.array];
  const faces = new Map(parts.map(({ part }) => [part, [] as number[]]));
  for (let i = 0; i < order.length; i++)
    faces.get(parts[owner[order[i]!]! - 1]!.part)!.push(order[i]!);
  const shell = new Shell(baked, NAMES);
  const chunks: Chunk[] = [];
  const [from, of, index]: [number[], number[], number[]] = [[], [], []];
  const runs = made.map(({ s, host, yaw, blocks }) => {
    const [fine, body]: [number[], number[]] = [[], []];
    for (const { stem, parts: own, yaw: turn = 0, core = MAT.deep, plan: drawn, turns } of blocks) {
      const plan = placed(drawn, s, yaw);
      const lumps = Array.from({ length: leavesOf(plan) }, () => ({
        skin: [] as number[],
        core: [] as number[],
        fine: [] as number[],
      }));
      for (const part of own) {
        const all = faces.get(part)!;
        const inlaid = (faces: readonly number[]): readonly number[] => {
          if (part.lattice) inlay(shell, faces, part.lattice, s, yaw);
          return faces;
        };
        if (!(part.body ?? part.bevel >= BODY))
          lumps[leafAt(plan, boxOf(shell, all, 0).at)]!.fine.push(...inlaid(all));
        else
          shell.split({ skin: all, core: [] }, plan, coreOf(palette[core]!)).forEach((lump, k) => {
            lumps[k]!.skin.push(...inlaid(lump.skin));
            lumps[k]!.core.push(...inlaid(lump.core));
            if (part.lattice) sunk(shell, lump.core);
          });
      }
      for (const lump of lumps) {
        const solid = lump.skin.length ? [...lump.skin, ...lump.core] : lump.fine;
        if (!solid.length) continue;
        const moved = new Map<number, number>();
        const lay = (list: readonly number[]): number[] =>
          solidOnly(shell, list).map((i) => {
            let to = moved.get(i);
            if (to === undefined) {
              moved.set(i, (to = from.length));
              from.push(i);
              of.push(chunks.length);
            }
            return to;
          });
        fine.push(...lay(lump.fine), ...lay(lump.core));
        body.push(...lay(lump.skin));
        chunks.push({
          host,
          stem,
          yaw: turn + yaw,
          ...boxOf(shell, solid, turn + yaw),
          ...(turns && { turns }),
        });
      }
    }
    const start = index.length;
    for (const list of [fine, body]) for (const i of list) index.push(i);
    return { host, start, fine: fine.length, body: body.length };
  });
  const shape = new BufferGeometry();
  for (const { name, size, array } of shell.lists)
    shape.setAttribute(
      name,
      new BufferAttribute(
        Float32Array.from(
          { length: from.length * size },
          (_, k) => array[from[Math.floor(k / size)]! * size + (k % size)]!,
        ),
        size,
      ),
    );
  shape.setAttribute("aHost", new BufferAttribute(Float32Array.from(of), 1));
  shape.setIndex(new BufferAttribute(Uint32Array.from(index), 1));
  shape.computeBoundingSphere();
  return {
    shape,
    chunks,
    hosts: runs.map(({ host, start, fine, body }) => spanOf(shape, host, start + fine, body)),
    plots: runs.map(({ host, start, fine, body }) => spanOf(shape, host, start, fine + body)),
  };
}

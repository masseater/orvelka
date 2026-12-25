import { BufferAttribute, BufferGeometry } from "three/webgpu";
import { MAT, coatsOf, type Paint } from "#/mech/index.ts";
import type { Solid, Stage } from "#/tuning/index.ts";
import type { V3 } from "#/vec.ts";
import type { Block } from "./block.ts";
import { aged } from "./carcass.ts";
import { spanOf } from "./glass.ts";
import { coral, costa, gypsum, reef } from "./growth.ts";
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

function placed(plan: Split | undefined, { x, y0, z }: Upright, yaw: number): Split | undefined {
  if (!plan) return undefined;
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const turned = ([a, b, d]: V3): V3 => [a * c + d * s, b, d * c - a * s];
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
        if (!(part.body ?? part.bevel >= BODY))
          lumps[leafAt(plan, boxOf(shell, all, 0).at)]!.fine.push(...all);
        else
          shell.split({ skin: all, core: [] }, plan, coreOf(palette[core]!)).forEach((lump, k) => {
            lumps[k]!.skin.push(...lump.skin);
            lumps[k]!.core.push(...lump.core);
          });
      }
      for (const lump of lumps) {
        const solid = lump.skin.length ? [...lump.skin, ...lump.core] : lump.fine;
        if (!solid.length) continue;
        const moved = new Map<number, number>();
        const lay = (list: readonly number[]): number[] =>
          list.map((i) => {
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

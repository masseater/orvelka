import type { BufferGeometry } from "three/webgpu";
import type { MechModel } from "./build.ts";
import { levelsOf, unpack } from "./pack.ts";
import { shellsOf } from "./shells.ts";
import { type Slab, block, buffersOf, slab } from "./slab.ts";

interface Sent<T> {
  sent: T;
  transfer: ArrayBuffer[];
}
export type Crate = Omit<MechModel, "geometry" | "levels" | "solid"> & { levels: Slab[]; solid: Slab };

export async function crate(file: Uint8Array): Promise<Sent<Crate>> {
  const model = await unpack(file);
  const levels = model.levels.map(slab), solid = slab(model.solid), shells = shellsOf(model);
  const { geometry: _, ...rest } = model;
  const tables = [...shells.values()].flatMap((s) => [s.points, s.clumps, s.sd, s.dents, s.veil.dents].map((a) => a.buffer as ArrayBuffer));
  return { sent: { ...rest, levels, solid, shells }, transfer: [...buffersOf([...levels, solid]), ...tables] };
}

export function uncrate(c: Crate): MechModel {
  const levels = c.levels.map(block);
  return { ...c, geometry: levels[0]!, levels, solid: block(c.solid) };
}

export async function crateFine(file: Uint8Array): Promise<Sent<Slab[]>> {
  const sent = (await levelsOf(file)).map(slab);
  return { sent, transfer: buffersOf(sent) };
}

export const uncrateFine = (list: Slab[]): BufferGeometry[] => list.map(block);

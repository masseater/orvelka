import type { BufferGeometry } from "three/webgpu";
import type { MechModel } from "./build.ts";
import { levelsOf, unpack } from "./pack.ts";
import { buffersOf, packGeometry, unpackGeometry, type PackedGeometry } from "./packed-geometry.ts";
import { shellsOf } from "./shells.ts";

interface Sent<T> {
  sent: T;
  transfer: ArrayBuffer[];
}
export type Crate = Omit<MechModel, "geometry" | "levels" | "solid"> & {
  levels: PackedGeometry[];
  solid: PackedGeometry;
};

export async function crate(file: Uint8Array): Promise<Sent<Crate>> {
  const model = await unpack(file);
  const levels = model.levels.map(packGeometry),
    solid = packGeometry(model.solid),
    shells = shellsOf(model);
  const { geometry: _, ...rest } = model;
  const tables = [...shells.values()].flatMap((s) =>
    [s.points, s.clumps, s.sd, s.dents, s.veil.dents].map((a) => a.buffer as ArrayBuffer),
  );
  return {
    sent: { ...rest, levels, solid, shells },
    transfer: [...buffersOf([...levels, solid]), ...tables],
  };
}

export function uncrate(c: Crate): MechModel {
  const levels = c.levels.map(unpackGeometry);
  return { ...c, geometry: levels[0]!, levels, solid: unpackGeometry(c.solid) };
}

export async function crateFine(file: Uint8Array): Promise<Sent<PackedGeometry[]>> {
  const sent = (await levelsOf(file)).map(packGeometry);
  return { sent, transfer: buffersOf(sent) };
}

export const uncrateFine = (list: PackedGeometry[]): BufferGeometry[] => list.map(unpackGeometry);

import { MeshoptDecoder } from "meshoptimizer/decoder";
import { open } from "../mech/pack.ts";
import { type Slab, slab } from "../mech/slab.ts";
import type { Stage } from "../sim/stage.ts";
import { SNAP } from "./plots.ts";
import type { Slabs } from "./slabs.ts";
import { buildGround } from "./stagebuild.ts";

const KINDS = { Int8Array, Uint8Array, Uint16Array, Float32Array };
type Part = [from: number, length: number];
export const TEXEL = 4;

export interface RockHead extends Omit<Slab, "index" | "attributes">, Omit<Slabs, "shape" | "ground" | "site"> {
  vertices: number;
  corners: number;
  cells: number;
  index: Part;
  site: Part;
  attributes: { name: string; kind: keyof typeof KINDS; size: number; normalized: boolean; snapped: boolean; part: Part }[];
}

export async function openRock(stage: Stage, file: Uint8Array): Promise<Slabs> {
  const { head: { vertices, corners, cells, index, site, attributes, at, radius, hosts, plots }, body } = await open<RockHead>(file);
  const cut = ([from, length]: Part): Uint8Array => body.subarray(from, from + length);
  const order = new Uint32Array(corners);
  MeshoptDecoder.decodeIndexSequence(new Uint8Array(order.buffer), corners, 4, cut(index));
  const opened = attributes.map(({ name, kind, size, normalized, snapped, part }): Slab["attributes"][number] => {
    const array = new KINDS[kind](vertices * size);
    MeshoptDecoder.decodeVertexBuffer(new Uint8Array(array.buffer), vertices, size * array.BYTES_PER_ELEMENT, cut(part));
    if (snapped) for (let i = 0, steps = new Int32Array(array.buffer); i < steps.length; i++) array[i] = steps[i]! / SNAP;
    return [name, array, size, normalized];
  });
  const map = new Uint8Array(cells * TEXEL);
  MeshoptDecoder.decodeVertexBuffer(map, cells, TEXEL, cut(site));
  return { shape: { index: order, attributes: opened, at, radius }, ground: slab(buildGround(stage)), hosts, plots, site: map };
}

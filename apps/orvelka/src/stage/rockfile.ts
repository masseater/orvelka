import { MeshoptDecoder } from "meshoptimizer/decoder";
import { open, packGeometry, type PackedGeometry } from "#/mech/index.ts";
import type { Stage } from "#/tuning/index.ts";
import type { Mosaic } from "./brittle.ts";
import type { Bulk } from "./bulk.ts";
import { SNAP } from "./plots.ts";
import { buildGround } from "./scenery.ts";
import type { Slabs } from "./slabs.ts";

const KINDS = { Int8Array, Uint8Array, Uint16Array, Float32Array };
type Part = [from: number, length: number];
export const TEXEL = 4;

export interface Pressed extends Omit<PackedGeometry, "index" | "attributes"> {
  vertices: number;
  corners: number;
  index: Part;
  attributes: {
    name: string;
    kind: keyof typeof KINDS;
    size: number;
    normalized: boolean;
    snapped: boolean;
    part: Part;
  }[];
}
export interface RockHead extends Omit<Slabs, "shape" | "ground" | "brittle" | "site" | "bulk"> {
  shape: Pressed;
  brittle: Mosaic<Pressed>;
  cells: number;
  site: Part;
  bulk: Omit<Bulk, "cells"> & { many: number; cells: Part };
}

export async function openRock(stage: Stage, file: Uint8Array): Promise<Slabs> {
  const {
    head: { shape, brittle, cells, site, hosts, plots, bulk },
    body,
  } = await open<RockHead>(file);
  const cut = ([from, length]: Part): Uint8Array => body.subarray(from, from + length);
  const sequence = (part: Part, count: number): Uint32Array<ArrayBuffer> => {
    const order = new Uint32Array(count);
    MeshoptDecoder.decodeIndexSequence(new Uint8Array(order.buffer), count, 4, cut(part));
    return order;
  };
  const opened = ({
    vertices,
    corners,
    index,
    attributes,
    at,
    radius,
  }: Pressed): PackedGeometry => {
    return {
      index: sequence(index, corners),
      at,
      radius,
      attributes: attributes.map(({ name, kind, size, normalized, snapped, part }) => {
        const array = new KINDS[kind](vertices * size);
        MeshoptDecoder.decodeVertexBuffer(
          new Uint8Array(array.buffer),
          vertices,
          size * array.BYTES_PER_ELEMENT,
          cut(part),
        );
        if (snapped)
          for (let i = 0, steps = new Int32Array(array.buffer); i < steps.length; i++)
            array[i] = steps[i]! / SNAP;
        return [name, array, size, normalized];
      }),
    };
  };
  const map = new Uint8Array(cells * TEXEL);
  MeshoptDecoder.decodeVertexBuffer(map, cells, TEXEL, cut(site));
  return {
    shape: opened(shape),
    ground: packGeometry(buildGround(stage)),
    brittle: { ...brittle, shape: opened(brittle.shape) },
    hosts,
    plots,
    site: map,
    bulk: { heaps: bulk.heaps, cells: sequence(bulk.cells, bulk.many) },
  };
}

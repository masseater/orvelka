import { MeshoptEncoder } from "meshoptimizer";
import type { TypedArray } from "three/webgpu";
import { Chest } from "#/chest.ts";
import type { PackedGeometry } from "#/mech/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { SNAP } from "./plots.ts";
import { TEXEL, type Pressed, type RockHead } from "./rockfile.ts";
import { cut, slabsOf } from "./slabs.ts";

const bytesOf = (a: TypedArray): Uint8Array => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);

function stepsOf(array: TypedArray): Int32Array | null {
  if (!(array instanceof Float32Array)) return null;
  const steps = Int32Array.from(array, (v) => v * SNAP);
  return array.every((v, i) => v * SNAP === steps[i]) ? steps : null;
}

export const ROCKS = STAGES.filter((s) => !s.training).map((s) => s.id);

export async function saveRock(i: number): Promise<Uint8Array> {
  await MeshoptEncoder.ready;
  const stage = STAGES.find((s) => s.id === ROCKS[i]!)!;
  const { shape, brittle, hosts, plots, site, bulk } = slabsOf(cut(stage));
  const chest = new Chest<RockHead>();
  const pressed = (bytes: Uint8Array, count: number): [number, number] =>
    chest.put(MeshoptEncoder.encodeVertexBufferLevel(bytes, count, bytes.length / count, 3, 1));
  const sequence = (order: TypedArray): [number, number] =>
    chest.put(MeshoptEncoder.encodeIndexSequence(bytesOf(order), order.length, 4));
  const press = ({ index, attributes, at, radius }: PackedGeometry): Pressed => {
    const vertices = attributes[0]![1].length / attributes[0]![2];
    return {
      vertices,
      corners: index.length,
      at,
      radius,
      index: sequence(index),
      attributes: attributes.map(([name, array, size, normalized]) => {
        const steps = stepsOf(array);
        return {
          name,
          kind: array.constructor.name as Pressed["attributes"][number]["kind"],
          size,
          normalized,
          snapped: !!steps,
          part: pressed(bytesOf(steps ?? array), vertices),
        };
      }),
    };
  };
  const cells = site.length / TEXEL;
  return chest.file({
    shape: press(shape),
    brittle: { ...brittle, shape: press(brittle.shape) },
    cells,
    site: pressed(site, cells),
    hosts,
    plots,
    bulk: { heaps: bulk.heaps, many: bulk.cells.length, cells: sequence(bulk.cells) },
  });
}

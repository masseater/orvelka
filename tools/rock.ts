import { MeshoptEncoder } from "meshoptimizer";
import type { TypedArray } from "three/webgpu";
import { STAGES } from "../src/sim/stage.ts";
import { SNAP } from "../src/view/plots.ts";
import { type RockHead, TEXEL } from "../src/view/rockfile.ts";
import { cut, slabsOf } from "../src/view/slabs.ts";
import { Chest } from "./chest.ts";

const bytesOf = (a: TypedArray): Uint8Array => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);

function stepsOf(array: TypedArray): Int32Array | null {
  if (!(array instanceof Float32Array)) return null;
  const steps = Int32Array.from(array, (v) => v * SNAP);
  return array.every((v, i) => v * SNAP === steps[i]) ? steps : null;
}

export const ROCKS = STAGES.map((s) => s.id);

export async function saveRock(i: number): Promise<Uint8Array> {
  await MeshoptEncoder.ready;
  const { shape: { index, attributes, at, radius }, hosts, plots, site } = slabsOf(cut(STAGES[i]!));
  const chest = new Chest<RockHead>();
  const vertices = attributes[0]![1].length / attributes[0]![2], cells = site.length / TEXEL;
  const pressed = (bytes: Uint8Array, count: number): [number, number] => chest.put(MeshoptEncoder.encodeVertexBufferLevel(bytes, count, bytes.length / count, 3, 1));
  return chest.file({
    vertices, corners: index.length, cells, at, radius, hosts, plots,
    site: pressed(site, cells),
    index: chest.put(MeshoptEncoder.encodeIndexSequence(bytesOf(index), index.length, 4)),
    attributes: attributes.map(([name, array, size, normalized]) => {
      const steps = stepsOf(array);
      return { name, kind: array.constructor.name as RockHead["attributes"][number]["kind"], size, normalized, snapped: !!steps, part: pressed(bytesOf(steps ?? array), vertices) };
    }),
  });
}

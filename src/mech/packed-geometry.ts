import { BufferAttribute, BufferGeometry, Sphere, Vector3, type TypedArray } from "three/webgpu";

export interface PackedGeometry {
  index: TypedArray;
  attributes: [name: string, array: TypedArray, size: number, normalized: boolean][];
  at: [number, number, number];
  radius: number;
}

export const packGeometry = (g: BufferGeometry): PackedGeometry => {
  g.computeBoundingSphere();
  const { center: c, radius } = g.boundingSphere!;
  return {
    index: g.index!.array,
    attributes: Object.entries(g.attributes).map(([name, a]) => [
      name,
      a.array as TypedArray,
      a.itemSize,
      a.normalized,
    ]),
    at: [c.x, c.y, c.z],
    radius,
  };
};

export const unpackGeometry = ({
  index,
  attributes,
  at,
  radius,
}: PackedGeometry): BufferGeometry => {
  const g = new BufferGeometry().setIndex(new BufferAttribute(index, 1));
  for (const [name, array, size, normalized] of attributes)
    g.setAttribute(name, new BufferAttribute(array, size, normalized));
  g.boundingSphere = new Sphere(new Vector3(...at), radius);
  return g;
};

export const buffersOf = (list: readonly PackedGeometry[]): ArrayBuffer[] =>
  list
    .flatMap((x) => [x.index, ...x.attributes.map(([, a]) => a)])
    .map((a) => a.buffer as ArrayBuffer);

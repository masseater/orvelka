import { BufferAttribute, BufferGeometry, Sphere, type TypedArray, Vector3 } from "three/webgpu";

export interface Slab {
  index: TypedArray;
  attributes: [name: string, array: TypedArray, size: number, normalized: boolean][];
  at: [number, number, number];
  radius: number;
}

export const slab = (g: BufferGeometry): Slab => {
  g.computeBoundingSphere();
  const { center: c, radius } = g.boundingSphere!;
  return { index: g.index!.array, attributes: Object.entries(g.attributes).map(([name, a]) => [name, a.array as TypedArray, a.itemSize, a.normalized]), at: [c.x, c.y, c.z], radius };
};

export const block = ({ index, attributes, at, radius }: Slab): BufferGeometry => {
  const g = new BufferGeometry().setIndex(new BufferAttribute(index, 1));
  for (const [name, array, size, normalized] of attributes) g.setAttribute(name, new BufferAttribute(array, size, normalized));
  g.boundingSphere = new Sphere(new Vector3(...at), radius);
  return g;
};

export const buffersOf = (list: readonly Slab[]): ArrayBuffer[] => list.flatMap((x) => [x.index, ...x.attributes.map(([, a]) => a)]).map((a) => a.buffer as ArrayBuffer);

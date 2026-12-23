import { BufferAttribute, BufferGeometry, Sphere, type TypedArray, Vector3 } from "three/webgpu";
import type { Stage } from "../sim/stage.ts";
import type { Span } from "./glass.ts";
import { buildGround, buildStage } from "./stagebuild.ts";

interface Slab {
  index: TypedArray;
  attributes: [name: string, array: TypedArray, size: number][];
  at: [number, number, number];
  radius: number;
}
interface Of<T> {
  near: T;
  far: T;
  ground: T;
}
interface Hosts {
  hosts: Span[];
}
export type Rock = Of<BufferGeometry> & Hosts;
export type Slabs = Of<Slab> & Hosts;

const each = <A, B>(from: Of<A>, f: (a: A) => B): Of<B> => ({ near: f(from.near), far: f(from.far), ground: f(from.ground) });

export const cut = (stage: Stage): Rock => ({ ...buildStage(stage), ground: buildGround(stage) });

const slab = (g: BufferGeometry): Slab => {
  g.computeBoundingSphere();
  const { center: c, radius } = g.boundingSphere!;
  return { index: g.index!.array, attributes: Object.entries(g.attributes).map(([name, a]) => [name, a.array as TypedArray, a.itemSize]), at: [c.x, c.y, c.z], radius };
};

const block = ({ index, attributes, at, radius }: Slab): BufferGeometry => {
  const g = new BufferGeometry().setIndex(new BufferAttribute(index, 1));
  for (const [name, array, size] of attributes) g.setAttribute(name, new BufferAttribute(array, size));
  g.boundingSphere = new Sphere(new Vector3(...at), radius);
  return g;
};

export const pack = (rock: Rock): Slabs => ({ ...each(rock, slab), hosts: rock.hosts });

export const unpack = (slabs: Slabs): Rock => ({ ...each(slabs, block), hosts: slabs.hosts });

export const buffers = (s: Slabs): ArrayBuffer[] => [s.near, s.far, s.ground].flatMap((x) => [x.index, ...x.attributes.map(([, a]) => a)]).map((a) => a.buffer as ArrayBuffer);

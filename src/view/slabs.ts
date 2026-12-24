import type { BufferGeometry } from "three/webgpu";
import { type Slab, block, buffersOf, slab } from "../mech/slab.ts";
import type { Stage } from "../sim/stage.ts";
import type { Span } from "./glass.ts";
import { buildGround, buildStage } from "./stagebuild.ts";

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

export const pack = (rock: Rock): Slabs => ({ ...each(rock, slab), hosts: rock.hosts });

export const unpack = (slabs: Slabs): Rock => ({ ...each(slabs, block), hosts: slabs.hosts });

export const buffers = (s: Slabs): ArrayBuffer[] => buffersOf([s.near, s.far, s.ground]);

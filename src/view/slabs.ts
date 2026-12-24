import type { BufferGeometry } from "three/webgpu";
import { type Slab, block, buffersOf, slab } from "../mech/slab.ts";
import type { Stage } from "../sim/stage.ts";
import type { Span } from "./glass.ts";
import { GRAIN, divide, lean, thin } from "./plots.ts";
import { buildGround, buildStage } from "./stagebuild.ts";

interface Of<T> {
  near: T;
  low: T;
  far: T;
  ground: T;
}
interface Spans {
  hosts: Span[];
  plots: { near: Span[]; low: Span[]; far: Span[] };
}
export type Rock = Of<BufferGeometry> & Spans;
export type Slabs = Of<Slab> & Spans;

const HORIZON = 900;

const each = <A, B>(from: Of<A>, f: (a: A) => B): Of<B> => ({ near: f(from.near), low: f(from.low), far: f(from.far), ground: f(from.ground) });

export function cut(stage: Stage): Rock {
  const { near, far, hosts } = buildStage(stage);
  const inner = divide(near, hosts, stage.half);
  const outer = divide(far, [], HORIZON);
  const [low, horizon] = [thin(near, inner.plots, GRAIN.low), thin(far, outer.plots, GRAIN.far)];
  return { near: lean(near), low: lean(low.shape), far: lean(horizon.shape), ground: buildGround(stage), hosts: inner.hosts, plots: { near: inner.plots, low: low.plots, far: horizon.plots } };
}

export const pack = ({ hosts, plots, ...rock }: Rock): Slabs => ({ ...each(rock, slab), hosts, plots });

export const unpack = ({ hosts, plots, ...slabs }: Slabs): Rock => ({ ...each(slabs, block), hosts, plots });

export const buffers = (s: Slabs): ArrayBuffer[] => buffersOf([s.near, s.low, s.far, s.ground]);

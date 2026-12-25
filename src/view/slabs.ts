import type { BufferGeometry } from "three/webgpu";
import { type Slab, block, buffersOf, slab } from "../mech/slab.ts";
import type { Stage } from "../sim/stage.ts";
import { type Mosaic, buildBrittle } from "./brittle.ts";
import { type Span, share } from "./glass.ts";
import { GRAIN, type Lots, divide, join, lean, thin } from "./plots.ts";
import { survey } from "./site.ts";
import { buildGround, buildStage, huesOf } from "./stagebuild.ts";

interface Of<T> {
  shape: T;
  ground: T;
  brittle: Mosaic<T>;
}
interface Plain {
  hosts: Span[];
  plots: Lots;
  site: Uint8Array;
}
export type Rock = Of<BufferGeometry> & Plain & { near: BufferGeometry };
export type Slabs = Of<Slab> & Plain;

const HORIZON = 900;

const stand = (rock: Of<BufferGeometry> & Plain): Rock => ({ ...rock, near: share(rock.shape, 0, rock.plots.near.reduce((n, p) => n + p.count, 0)) });

export function cut(stage: Stage): Rock {
  const { near, far, hosts } = buildStage(stage);
  const inner = divide(near, hosts, stage.half);
  const outer = divide(far, [], HORIZON);
  const [low, horizon] = [thin(near, inner.plots, GRAIN.low), thin(far, outer.plots, GRAIN.far)];
  const { shape, starts } = join([near, low.shape, horizon.shape].map(lean));
  const [, second, third] = starts as [number, number, number];
  const after = (plots: Span[], n: number): Span[] => plots.map((p) => ({ ...p, start: p.start + n }));
  const brittle = buildBrittle(stage);
  return stand({ shape, ground: buildGround(stage), brittle: { ...brittle, shape: lean(brittle.shape) }, hosts: inner.hosts, plots: { near: inner.plots, low: after(low.plots, second), far: after(horizon.plots, third) }, site: survey(stage, huesOf(stage)) });
}

export const slabsOf = ({ shape, ground, brittle, hosts, plots, site }: Rock): Slabs => ({ shape: slab(shape), ground: slab(ground), brittle: { ...brittle, shape: slab(brittle.shape) }, hosts, plots, site });

export const rockFrom = ({ shape, ground, brittle, hosts, plots, site }: Slabs): Rock => stand({ shape: block(shape), ground: block(ground), brittle: { ...brittle, shape: block(brittle.shape) }, hosts, plots, site });

export const buffers = (s: Slabs): ArrayBuffer[] => [...buffersOf([s.shape, s.ground, s.brittle.shape]), s.site.buffer as ArrayBuffer];

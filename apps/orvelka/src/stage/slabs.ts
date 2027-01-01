import type { BufferGeometry } from "three/webgpu";
import { buffersOf, packGeometry, unpackGeometry, type PackedGeometry } from "#/mech/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { buildBrittle, type Mosaic } from "./brittle.ts";
import { bulkOf, type Bulk } from "./bulk.ts";
import { share } from "./glass.ts";
import { huesOf } from "./looks.ts";
import { GRAIN, divide, join, lean, thin, type Lots } from "./plots.ts";
import type { Span } from "./quilt.ts";
import { buildGround, buildStage } from "./scenery.ts";
import { survey } from "./site.ts";

interface Of<T> {
  shape: T;
  ground: T;
  brittle: Mosaic<T>;
}
interface Plain {
  hosts: Span[];
  plots: Lots;
  site: Uint8Array;
  bulk: Bulk;
}
export type Rock = Of<BufferGeometry> & Plain & { near: BufferGeometry };
export type Slabs = Of<PackedGeometry> & Plain;

const HORIZON = 900;

const nearOf = (shape: BufferGeometry, { near }: Lots): BufferGeometry =>
  share(
    shape,
    0,
    near.reduce((n, p) => n + p.count, 0),
  );

const stand = (rock: Of<BufferGeometry> & Plain): Rock => ({
  ...rock,
  near: nearOf(rock.shape, rock.plots),
});

export function cut(stage: Stage): Rock {
  const { near, far, hosts } = buildStage(stage);
  const inner = divide(near, hosts, stage.half);
  const outer = divide(far, [], HORIZON);
  const [low, horizon] = [thin(near, inner.plots, GRAIN.low), thin(far, outer.plots, GRAIN.far)];
  const { shape, starts } = join([near, low.shape, horizon.shape].map(lean));
  const [, second, third] = starts as [number, number, number];
  const after = (plots: Span[], n: number): Span[] =>
    plots.map((p) => ({ ...p, start: p.start + n }));
  const plots = {
    near: inner.plots,
    low: after(low.plots, second),
    far: after(horizon.plots, third),
  };
  const mosaic = buildBrittle(stage);
  const brittle = { ...mosaic, shape: lean(mosaic.shape) };
  return stand({
    shape,
    ground: buildGround(stage),
    brittle,
    hosts: inner.hosts,
    plots,
    site: survey(stage, huesOf(stage)),
    bulk: bulkOf(stage, nearOf(shape, plots), brittle),
  });
}

export const slabsOf = ({ shape, ground, brittle, hosts, plots, site, bulk }: Rock): Slabs => ({
  shape: packGeometry(shape),
  ground: packGeometry(ground),
  brittle: { ...brittle, shape: packGeometry(brittle.shape) },
  hosts,
  plots,
  site,
  bulk,
});

export const rockFrom = ({ shape, ground, brittle, hosts, plots, site, bulk }: Slabs): Rock =>
  stand({
    shape: unpackGeometry(shape),
    ground: unpackGeometry(ground),
    brittle: { ...brittle, shape: unpackGeometry(brittle.shape) },
    hosts,
    plots,
    site,
    bulk,
  });

export const buffers = (s: Slabs): ArrayBuffer[] => [
  ...buffersOf([s.shape, s.ground, s.brittle.shape]),
  s.site.buffer as ArrayBuffer,
  s.bulk.cells.buffer as ArrayBuffer,
];

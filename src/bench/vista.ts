import { PerspectiveCamera, type WebGPURenderer } from "three/webgpu";
import { createPipeline, finishDraws } from "#/render/index.ts";
import { createArena, quarry } from "#/stage/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { expose, halve, spread, whet, type Plate } from "./darkroom.ts";

const [WIDE, TALL] = [960, 540];
const TIMES = 4;
const WHET = 0.35;

interface Post {
  from: readonly [number, number, number];
  to: readonly [number, number, number];
  open: number;
}

const POSTS: Record<string, Post> = {
  saltpan: { from: [-62, 16, 146], to: [150, 34, 4], open: 44 },
  drydock: { from: [200, 26, -60], to: [0, 36, 10], open: 50 },
  whalefall: { from: [210, 20, -80], to: [40, 38, 4], open: 44 },
  grid: { from: [165, 44, 210], to: [-60, 26, -150], open: 48 },
};

export async function vista(renderer: WebGPURenderer, stage: number): Promise<Plate> {
  const set = STAGES[stage]!;
  const edge = set.half * 0.72;
  const { from, to, open } = POSTS[set.id] ?? {
    from: [edge, 32, edge] as const,
    to: [0, 22, 0] as const,
    open: 46,
  };
  await quarry(set);
  const arena = createArena(renderer, set);
  await finishDraws(renderer);
  const camera = new PerspectiveCamera(open, WIDE / TALL, 0.5, 6000);
  camera.position.set(...from);
  camera.lookAt(...to);
  const pipe = createPipeline(renderer, arena, camera, "high");
  const [wide, tall] = [2 * WIDE, 2 * TALL];
  const plate = await expose(renderer, wide, tall, TIMES, (i) => {
    camera.setViewOffset(wide, tall, spread(i, 2) - 0.5, spread(i, 3) - 0.5, wide, tall);
    pipe.render();
  });
  pipe.dispose();
  arena.dispose();
  return whet(halve(plate), WHET);
}

import { type CanvasTarget, InstancedMesh, type Light, type Mesh, type Object3D, type WebGPURenderer } from "three/webgpu";
import type { ViewPipeline } from "./pipeline.ts";
import { Plots } from "./plots.ts";

export interface Angle {
  target: CanvasTarget | null;
  pipe: ViewPipeline;
}

const GLIMPSE = 3;

function bare<T>(scene: Object3D, run: () => T): T {
  const undo: (() => void)[] = [];
  const open = (o: Object3D, under: boolean): void => {
    if ((o as Light).isLight) return;
    const { visible, frustumCulled } = o;
    undo.push(() => Object.assign(o, { visible, frustumCulled }));
    o.visible = true;
    o.frustumCulled = false;
    if (o instanceof Plots) {
      o.autoUpdate = false;
      undo.push(() => (o.autoUpdate = true));
    }
    let hidden = under || !visible;
    if (o instanceof InstancedMesh && !o.count) {
      hidden = true;
      undo.push(() => (o.count = 0));
      o.count = 1;
    }
    const { geometry } = o as Partial<Mesh>;
    if (hidden && geometry) {
      const { start, count } = geometry.drawRange;
      undo.push(() => geometry.setDrawRange(start, count));
      geometry.setDrawRange(start, Math.min(GLIMPSE, count));
    }
    for (const c of o.children) open(c, hidden);
  };
  open(scene, false);
  const out = run();
  for (const f of undo.reverse()) f();
  return out;
}

export async function prepare(scene: Object3D, pipes: readonly ViewPipeline[]): Promise<void> {
  await Promise.all(bare(scene, () => pipes.map((p) => p.prepare())));
}

export async function rehearse(renderer: WebGPURenderer, scene: Object3D, angles: readonly Angle[]): Promise<void> {
  await prepare(scene, angles.map((a) => a.pipe));
  bare(scene, () => angles.forEach(({ target, pipe }) => {
    if (target) renderer.setCanvasTarget(target);
    pipe.warm();
  }));
  const { device, gl } = renderer.backend as { device?: GPUDevice; gl?: WebGL2RenderingContext };
  gl?.finish();
  await device?.queue.onSubmittedWorkDone();
}

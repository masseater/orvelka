import { type CanvasTarget, type DirectionalLight, type Group, InstancedMesh, type Light, type Mesh, type Object3D, type WebGPURenderer } from "three/webgpu";
import { drawAhead, finishDraws } from "./ahead.ts";
import type { ViewPipeline } from "./pipeline.ts";
import { RANKS, Sight } from "./rig.ts";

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

function parade(scene: Object3D, look: () => void): void {
  const undo: (() => void)[] = [];
  const sights: Sight[] = [];
  for (const o of scene.children) {
    const { visible, frustumCulled } = o;
    const sight = o.children.find((c): c is Sight => c instanceof Sight && c.autoUpdate);
    if (sight) sights.push(sight);
    else if (!("geometry" in o) && !(o as Group).isGroup) continue;
    undo.push(() => Object.assign(o, { visible, frustumCulled }));
    Object.assign(o, { visible: !!sight, frustumCulled: false });
  }
  for (const g of new Set(sights.flatMap((s) => s.shapes))) {
    const { start, count } = g.drawRange;
    undo.push(() => g.setDrawRange(start, count));
    g.setDrawRange(start, GLIMPSE);
  }
  for (let rank = RANKS - 1; rank >= 0; rank--) {
    for (const s of sights) s.pin(rank);
    look();
  }
  for (const s of sights) s.autoUpdate = true;
  for (const f of undo.reverse()) f();
}

export async function prepare(scene: Object3D, pipes: readonly ViewPipeline[]): Promise<void> {
  await Promise.all(bare(scene, () => pipes.map((p) => p.prepare())));
}

export async function rehearse(renderer: WebGPURenderer, scene: Object3D, angles: readonly Angle[]): Promise<void> {
  drawAhead(renderer, () => {
    for (const { shadow } of scene.children as DirectionalLight[]) if (shadow) shadow.needsUpdate = true;
    bare(scene, () => angles.forEach(({ target, pipe }) => {
      if (target) renderer.setCanvasTarget(target);
      pipe.warm();
    }));
  });
  await finishDraws(renderer);
  parade(scene, () => angles[0]!.pipe.glance());
  const { device, gl } = renderer.backend as { device?: GPUDevice; gl?: WebGL2RenderingContext };
  gl?.finish();
  await device?.queue.onSubmittedWorkDone();
}

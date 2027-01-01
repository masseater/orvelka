import {
  InstancedMesh,
  type CanvasTarget,
  type DirectionalLight,
  type Group,
  type Light,
  type Mesh,
  type Object3D,
  type WebGPURenderer,
} from "three/webgpu";
import { RANKS, Sight } from "#/motion/index.ts";
import { drawAhead, finishDraws, sketch, type ViewPipeline } from "#/render/index.ts";

export interface Angle {
  target: CanvasTarget | null;
  pipe: ViewPipeline;
}

const GLIMPSE = 3;

const idle = (o: Object3D): o is InstancedMesh => o instanceof InstancedMesh && !o.count;

function bare<T>(
  scene: Object3D,
  run: () => T,
  shown: (o: Object3D, hidden: boolean) => boolean = () => true,
): T {
  const undo: (() => void)[] = [];
  const open = (o: Object3D, under: boolean): void => {
    if ((o as Light).isLight) return;
    const { visible, frustumCulled } = o;
    undo.push(() => Object.assign(o, { visible, frustumCulled }));
    o.visible = true;
    o.frustumCulled = false;
    const hidden = under || !visible || idle(o);
    if (idle(o)) {
      undo.push(() => (o.count = 0));
      o.count = 1;
    }
    if (!shown(o, hidden)) {
      const { mask } = o.layers;
      undo.push(() => (o.layers.mask = mask));
      o.layers.mask = 0;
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
    if (sight) {
      sights.push(sight);
      undo.push(sight.hold());
    } else if (!("geometry" in o) && !(o as Group).isGroup) continue;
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
  for (const f of undo.reverse()) f();
}

function unseen(o: Object3D, under = false): Mesh[] {
  const hidden = under || !o.visible || idle(o);
  return [
    ...(hidden && "geometry" in o ? [o as Mesh] : []),
    ...o.children.flatMap((c) => unseen(c, hidden)),
  ];
}

const nextFrame = (): Promise<unknown> => new Promise(requestAnimationFrame);

function relight(scene: Object3D): void {
  for (const { shadow } of scene.children as DirectionalLight[])
    if (shadow) shadow.needsUpdate = true;
}

async function drained(renderer: WebGPURenderer): Promise<void> {
  const { device, gl } = renderer.backend as { device?: GPUDevice; gl?: WebGL2RenderingContext };
  gl?.finish();
  await device?.queue.onSubmittedWorkDone();
}

export async function reveal(
  renderer: WebGPURenderer,
  scene: Object3D,
  pipe: ViewPipeline,
): Promise<void> {
  drawAhead(renderer, () => {
    relight(scene);
    bare(
      scene,
      () => pipe.render(),
      (_, hidden) => !hidden,
    );
  });
  await finishDraws(renderer);
  await drained(renderer);
}

export async function stock(
  renderer: WebGPURenderer,
  scene: Object3D,
  pipe: ViewPipeline,
  live: () => boolean,
): Promise<boolean> {
  const kinds = [...Map.groupBy(unseen(scene), (o) => o.material).values()];
  const waits: Promise<unknown>[] = [];
  const drew = async (look: () => void): Promise<boolean> => {
    await nextFrame();
    if (!live()) return false;
    waits.push(...sketch(renderer, look));
    return true;
  };
  if (!(await drew(() => pipe.warm()))) return false;
  for (const kind of kinds)
    if (
      !(await drew(() =>
        bare(
          scene,
          () => pipe.glance(),
          (o) => kind.includes(o as Mesh),
        ),
      ))
    )
      return false;
  do {
    await Promise.all(waits.splice(0));
    if (
      !(await drew(() => {
        bare(scene, () => pipe.glance());
        parade(scene, () => pipe.glance());
      }))
    )
      return false;
  } while (waits.length);
  return true;
}

export async function prepare(scene: Object3D, pipes: readonly ViewPipeline[]): Promise<void> {
  await Promise.all(bare(scene, () => pipes.map((p) => p.prepare())));
}

export async function rehearse(
  renderer: WebGPURenderer,
  scene: Object3D,
  angles: readonly Angle[],
): Promise<void> {
  drawAhead(renderer, () => {
    relight(scene);
    bare(scene, () =>
      angles.forEach(({ target, pipe }) => {
        if (target) renderer.setCanvasTarget(target);
        pipe.warm();
      }),
    );
  });
  await finishDraws(renderer);
  parade(scene, () => angles[0]!.pipe.glance());
  await drained(renderer);
}

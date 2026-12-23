import type { BufferGeometry, Material, Object3D, Skeleton } from "three/webgpu";

export function release(root: Object3D, keep: (g: BufferGeometry) => boolean = () => false): void {
  root.traverse((o) => {
    const m = o as Object3D & { geometry?: BufferGeometry; material?: Material | Material[]; skeleton?: Skeleton; dispose?(): void };
    m.skeleton?.dispose();
    m.dispose?.();
    if (m.geometry && !keep(m.geometry)) m.geometry.dispose();
    for (const x of [m.material ?? []].flat()) x.dispose();
  });
}

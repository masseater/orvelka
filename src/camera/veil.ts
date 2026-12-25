import { Vector3, type PerspectiveCamera } from "three/webgpu";
import { clamp } from "#/math.ts";

export interface Figure {
  at: Vector3;
  tall: number;
}

const [mine, theirs] = [new Vector3(), new Vector3()];

const seen = (to: Vector3, { at, tall }: Figure, camera: PerspectiveCamera): Vector3 =>
  to
    .copy(at)
    .setY(at.y + tall / 2)
    .applyMatrix4(camera.matrixWorldInverse);

const ramp = (x: number, from: number, to: number): number => {
  const t = clamp((x - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

export function veilOf(camera: PerspectiveCamera, own: Figure, other: Figure): number {
  const me = seen(mine, own, camera);
  const it = seen(theirs, other, camera);
  const lead = it.z - me.z;
  if (lead <= 0) return 0;
  const ahead = Math.max(1, -it.z);
  const share = (other.tall * camera.projectionMatrix.elements[5]!) / (2 * ahead);
  const aside = Math.abs(it.x - (me.x * it.z) / me.z) / (other.tall * 0.35);
  return Math.max(
    0.8 * ramp(share, 0.6, 0.95) * ramp(lead, 4, 12),
    0.55 * ramp(aside, 1.25, 0.35) * ramp(lead, 3, 10),
    ramp(ahead, 16, 7) * ramp(lead, 2, 8),
  );
}

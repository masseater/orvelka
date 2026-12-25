import { PerspectiveCamera, Vector3 } from "three/webgpu";

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface Crop {
  wide: number;
  tall: number;
  zoom: number;
  left: number;
  top: number;
}

const OPEN = 60;
const HALF = Math.tan((OPEN * Math.PI) / 360);
const DEEP = 40;

export class Viewfinder {
  readonly camera = new PerspectiveCamera(OPEN, 1);

  stand(at: Vector3, away: number, tilt: number): void {
    const { camera } = this;
    camera.near = Math.max(1, away - DEEP);
    camera.far = away + DEEP;
    camera.position
      .copy(at)
      .add(new Vector3(0, Math.sin(tilt), Math.cos(tilt)).multiplyScalar(away));
    camera.lookAt(at);
    camera.updateMatrixWorld(true);
  }

  boxOf(points: readonly (readonly [number, number, number])[]): Box {
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const p of points) {
      const { x, y, z } = new Vector3(...p).applyMatrix4(this.camera.matrixWorldInverse);
      box.left = Math.min(box.left, x / -z);
      box.right = Math.max(box.right, x / -z);
      box.top = Math.min(box.top, y / z);
      box.bottom = Math.max(box.bottom, y / z);
    }
    return box;
  }

  crop({ wide, tall, zoom, left, top }: Crop, x = 0, y = 0): void {
    const whole = 2 * HALF * zoom;
    const [across, down] = [whole / 2 + left * zoom + x, whole / 2 + top * zoom + y];
    this.camera.setViewOffset(whole, whole, across, down, wide, tall);
  }
}

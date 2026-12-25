import {
  Frustum,
  Matrix4,
  Mesh,
  Sphere,
  Vector3,
  type BufferGeometry,
  type Camera,
  type Material,
} from "three/webgpu";

export interface Span {
  host: number;
  start: number;
  count: number;
  at: [number, number, number];
  r: number;
}

const WORD = Uint32Array.BYTES_PER_ELEMENT;
const FACE = 3;
const UNMOVED = { id: -1, version: 0 };
const BATCHED = {
  isBatchedMesh: true,
  _matricesTexture: UNMOVED,
  _indirectTexture: UNMOVED,
  _colorsTexture: null,
};

export interface Patch {
  start: number;
  count: number;
  ball: Sphere;
}
export const patchOf = ({ start, count, at, r }: Span): Patch => ({
  start,
  count,
  ball: new Sphere(new Vector3(...at), r),
});

export class Quilt extends Mesh {
  private readonly pick: (camera: Camera) => readonly Patch[];
  readonly _multiDrawBytesPerElement = WORD;
  readonly _multiDrawStarts: Int32Array;
  readonly _multiDrawCounts: Int32Array;
  readonly _mergedDrawStarts: Int32Array;
  readonly _mergedDrawCounts: Int32Array;
  readonly _mergedDrawInstanceCounts: Int32Array;
  _multiDrawCount = 0;
  _mergedDrawCount = 0;
  private readonly sight = new Frustum();
  private readonly lens = new Matrix4();

  constructor(
    shape: BufferGeometry,
    material: Material,
    most: number,
    pick: (camera: Camera) => readonly Patch[],
  ) {
    super(shape, material);
    this.pick = pick;
    Object.assign(this, BATCHED);
    this._multiDrawStarts = this._mergedDrawStarts = new Int32Array(most);
    this._multiDrawCounts = this._mergedDrawCounts = new Int32Array(most);
    this._mergedDrawInstanceCounts = new Int32Array(most).fill(1);
    this.frustumCulled = false;
    this.receiveShadow = true;
  }

  override onBeforeRender(_renderer: unknown, _scene: unknown, camera: Camera): void {
    const [starts, counts] = [this._multiDrawStarts, this._multiDrawCounts];
    this.sight.setFromProjectionMatrix(
      this.lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      camera.coordinateSystem,
      camera.reversedDepth,
    );
    let n = 0;
    for (const { start, count, ball } of this.pick(camera)) {
      if (!this.sight.intersectsSphere(ball)) continue;
      starts[n] = start * WORD;
      counts[n++] = count;
    }
    if (!n) {
      starts[0] = 0;
      counts[n++] = FACE;
    }
    this._multiDrawCount = this._mergedDrawCount = n;
  }

  override updateMatrixWorld(): void {}
}

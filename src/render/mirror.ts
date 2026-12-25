import {
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  clamp,
  max,
  mix,
  normalize,
  pass,
  positionView,
  positionWorld,
  reflect,
  screenUV,
  texture,
  uniform,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import {
  DepthTexture,
  Matrix4,
  PerspectiveCamera,
  RenderTarget,
  Vector2,
  Vector4,
  WebGPUCoordinateSystem,
  type Node,
  type NodeFrame,
  type Object3D,
  type Scene,
  type TextureNode,
  type WebGPURenderer,
} from "three/webgpu";
import { fit } from "./density.ts";
import { f1, f2, f3, f4, type F2, type F4 } from "./node.ts";

export type Pool = readonly [left: number, back: number, right: number, front: number];
export type Pane = readonly [left: number, low: number, right: number, high: number];
export type Aside = () => () => void;

export const held =
  <T extends object, K extends keyof T>(on: T, key: K, to: T[K]): Aside =>
  () => {
    const was = on[key];
    on[key] = to;
    return () => void (on[key] = was);
  };
export const hidden = (o: Object3D): Aside => held(o, "visible", false);

const LOWEST = 0.004;
const CLOSEST = 0.5;
const HALF = 0.5;
const SPARE = 0.07;
const WHOLE: Pane = [-1, -1, 1, 1];

const flip = new Matrix4().makeScale(1, -1, 1);
const sight = new Matrix4();
const water = new Vector4();
const corner = new Vector4();
const cut = new Vector4();
const ring = Array.from({ length: 4 }, () => new Vector4());

function spanOf([left, back, right, front]: Pool): Pane | null {
  ring.forEach((c, i) =>
    c.set(i === 1 || i === 2 ? right : left, 0, i > 1 ? front : back, 1).applyMatrix4(sight),
  );
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  const meet = ({ x, y, w }: Vector4): void => {
    x0 = Math.min(x0, x / w);
    x1 = Math.max(x1, x / w);
    y0 = Math.min(y0, y / w);
    y1 = Math.max(y1, y / w);
  };
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4]!;
    if (a.w > CLOSEST) meet(a);
    if (a.w > CLOSEST !== b.w > CLOSEST) meet(cut.lerpVectors(a, b, (CLOSEST - a.w) / (b.w - a.w)));
  });
  return x0 >= 1 || x1 <= -1 || y0 >= 1 || y1 <= -1 ? null : [x0, y0, x1, y1];
}

export function poolsSeen(pools: readonly Pool[], eye: PerspectiveCamera): Pane | null {
  sight.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
  const spans = pools.map(spanOf).filter((s) => !!s);
  if (!spans.length) return null;
  const most = (n: number): number => Math.min(1, Math.max(...spans.map((s) => s[n]!)));
  const least = (n: number): number => Math.max(-1, Math.min(...spans.map((s) => s[n]!)));
  return [least(0), least(1), most(2), most(3)];
}

export function lookUnder(
  eye: PerspectiveCamera,
  under: PerspectiveCamera,
  [left, low, right, high]: Pane = WHOLE,
): number {
  const { matrixWorld, matrixWorldInverse, projectionMatrix, projectionMatrixInverse } = under;
  Object.assign(under, {
    near: eye.near,
    far: eye.far,
    coordinateSystem: eye.coordinateSystem,
    matrixWorldAutoUpdate: false,
  });
  matrixWorld.multiplyMatrices(flip, eye.matrixWorld).multiply(flip);
  matrixWorldInverse.copy(matrixWorld).invert();
  const p = projectionMatrix.copy(eye.projectionMatrix).elements as unknown as number[];
  const [wide, tall] = [(right - left) / 2, (high - low) / 2];
  p[0]! /= wide;
  p[5]! /= tall;
  p[8] = (p[8]! + (left + right) / 2) / wide;
  p[9] = ((low + high) / 2 - p[9]!) / tall;
  const m = matrixWorld.elements;
  water.set(m[1]!, m[5]!, m[9]!, m[13]!);
  corner.set(
    (Math.sign(water.x) + p[8]!) / p[0]!,
    (Math.sign(water.y) + p[9]!) / p[5]!,
    -1,
    (1 + p[10]!) / p[14]!,
  );
  const steepest = water.dot(corner);
  const above = -water.w;
  if (steepest <= 0 || above < CLOSEST) return 0;
  const half = eye.coordinateSystem === WebGPUCoordinateSystem ? 0 : 1;
  water.multiplyScalar((1 + half) / steepest);
  p[2] = water.x;
  p[6] = water.y;
  p[10] = water.z + half;
  p[14] = water.w;
  projectionMatrixInverse.copy(projectionMatrix).invert();
  return steepest / above;
}

export class Mirror {
  readonly pools: readonly Pool[];
  readonly asides: Aside[] = [];
  private readonly blank = new RenderTarget(1, 1, { depthTexture: new DepthTexture(1, 1) });
  private readonly seen = texture(this.blank.texture) as unknown as TextureNode;
  private readonly deep = texture(this.blank.depthTexture!) as unknown as TextureNode;
  private readonly lens = uniform(0);

  constructor(pools: readonly Pool[]) {
    this.pools = pools;
  }

  get shown(): Node<"bool"> {
    return this.lens.greaterThan(0);
  }

  along(lean: F2): F4 {
    const ray = f3(normalize(positionWorld.sub(cameraPosition)).toVar());
    const calm = f3(vec3(ray.x, ray.y.negate(), ray.z));
    const bent = reflect(ray, normalize(vec3(lean.x, 1, lean.y)));
    const beyond = clamp(
      f1((this.deep.sample(vec2(screenUV.x, screenUV.y.oneMinus())) as unknown as F4).x)
        .mul(this.lens)
        .mul(positionView.z.negate()),
      0,
      1,
    );
    const way = f3(mix(calm, bent, beyond));
    const down = vec3(way.x, max(way.y, LOWEST).negate(), way.z);
    const on = f4(cameraProjectionMatrix.mul(vec4(cameraViewMatrix.mul(vec4(down, 0)).xyz, 0)));
    return f4(this.seen.sample(f2(on.xy.div(on.w).mul(0.5).add(0.5))));
  }

  still(): void {
    this.show(this.blank, 0);
  }

  without(run: () => void): void {
    const back = this.asides.map((aside) => aside());
    try {
      run();
    } finally {
      for (const undo of back.reverse()) undo();
    }
  }

  show({ texture: seen, depthTexture }: RenderTarget, lens: number): void {
    this.lens.value = lens;
    this.seen.value = seen;
    this.deep.value = depthTexture!;
  }

  dispose(): void {
    this.blank.dispose();
  }
}

export class Reflection {
  readonly pass: ReturnType<typeof pass>;
  private readonly mirror: Mirror;
  private readonly under = new PerspectiveCamera();
  private readonly size = new Vector2();

  constructor(scene: Scene, mirror: Mirror) {
    this.mirror = mirror;
    this.pass = pass(scene, this.under, { samples: 0 });
    this.pass.setResolutionScale(HALF);
  }

  private run(renderer: WebGPURenderer): void {
    this.pass.updateBefore({ renderer } as unknown as NodeFrame);
  }

  warm(renderer: WebGPURenderer): void {
    this.mirror.still();
    this.run(renderer);
  }

  draw(renderer: WebGPURenderer, eye: PerspectiveCamera): void {
    const { mirror, under, size } = this;
    mirror.still();
    if (eye.coordinateSystem !== renderer.coordinateSystem) {
      eye.coordinateSystem = renderer.coordinateSystem;
      eye.updateProjectionMatrix();
    }
    eye.updateMatrixWorld();
    const seen = poolsSeen(mirror.pools, eye);
    if (!seen) return;
    const [wide, tall] = renderer.getDrawingBufferSize(size).multiplyScalar(HALF).floor();
    const [left, low, right, high] = seen.map((v, i) => {
      const [across, out] = [i % 2 ? tall! : wide!, i < 2 ? -1 : 1];
      const at = (v * 0.5 + 0.5) * across + out * SPARE * tall!;
      return Math.min(across, Math.max(0, out * Math.ceil(out * at)));
    }) as unknown as Pane;
    const lens = lookUnder(eye, under, [
      (2 * left) / wide! - 1,
      1 - (2 * high) / tall!,
      (2 * right) / wide! - 1,
      1 - (2 * low) / tall!,
    ]);
    if (!lens) return;
    fit(under, high - low);
    this.pass.setViewport(left / HALF, low / HALF, (right - left) / HALF, (high - low) / HALF);
    mirror.without(() => this.run(renderer));
    mirror.show(this.pass.renderTarget, lens);
  }
}

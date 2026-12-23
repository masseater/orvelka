import { DirectionalLight, type DirectionalLightShadow, Matrix4, type Node, type NodeBuilder, Object3D, ShadowBaseNode, Vector3 } from "three/webgpu";
import { Fn, min, shadow } from "three/tsl";
import type { SkyLook } from "./sky.ts";

export const MOVES = 1;
export const STANDS = 2;

const UP = new Vector3(0, 1, 0);
const LONG = 760;

class Caster extends Object3D {
  readonly target = new Object3D();
  castShadow = true;

  constructor(readonly shadow: DirectionalLightShadow, layer: number, bias: number, normalBias: number, radius: number) {
    super();
    shadow.camera.layers.set(layer);
    shadow.camera.near = 1;
    shadow.camera.far = LONG * 2;
    shadow.bias = bias;
    shadow.normalBias = normalBias;
    shadow.radius = radius;
    this.add(this.target);
  }

  span(r: number): void {
    const c = this.shadow.camera;
    c.left = c.bottom = -r;
    c.right = c.top = r;
    c.updateProjectionMatrix();
  }
}

class Both extends ShadowBaseNode {
  constructor(light: DirectionalLight, private readonly casts: Node<"float">[]) {
    super(light);
  }

  override setup(builder: NodeBuilder): Node {
    return Fn(() => {
      this.setupShadowPosition(builder);
      return min(this.casts[0]!, this.casts[1]!);
    })() as unknown as Node;
  }

  override updateBefore(): undefined {}
}

export class Sun {
  readonly light: DirectionalLight;
  private readonly still: Caster;
  private readonly live: Caster;
  private readonly from: Vector3;
  private readonly frame = new Matrix4();
  private readonly back = new Matrix4();
  private readonly p = new Vector3();
  private reach = 0;

  constructor(look: SkyLook, half: number, size: number) {
    this.light = new DirectionalLight(look.sun, look.sunPower);
    this.from = new Vector3(...look.sunDir).normalize();
    this.light.position.copy(this.from).multiplyScalar(LONG);
    this.light.castShadow = true;
    this.still = new Caster(this.light.shadow.clone(), STANDS, -0.0006, 0.24, 1.9);
    this.live = new Caster(this.light.shadow.clone(), MOVES, -0.00012, 0.08, 2.1);
    this.frame.lookAt(this.from, new Vector3(), UP);
    this.back.copy(this.frame).invert();
    this.still.position.copy(this.light.position);
    this.still.target.position.copy(this.from).multiplyScalar(-LONG);
    this.still.span(half);
    this.still.shadow.autoUpdate = false;
    this.light.add(this.light.target);
    this.light.target.position.copy(this.from).multiplyScalar(-LONG);
    this.size(size);
    this.aim(0, 0, 0, half);
    const of = (c: Caster): Node<"float"> => shadow(c as unknown as DirectionalLight, c.shadow) as unknown as Node<"float">;
    (this.light.shadow as unknown as { shadowNode: Node }).shadowNode = new Both(this.light, [of(this.still), of(this.live)]);
  }

  get parts(): Object3D[] {
    return [this.light, this.still, this.live];
  }

  size(size: number): void {
    this.still.shadow.mapSize.set(size, size);
    this.still.shadow.needsUpdate = true;
    this.live.shadow.mapSize.set(size, size);
    this.reach = 0;
  }

  aim(x: number, y: number, z: number, r: number): void {
    if (r !== this.reach) this.live.span((this.reach = r));
    const texel = (r * 2) / this.live.shadow.mapSize.width;
    this.p.set(x, y, z).applyMatrix4(this.back);
    this.p.x = Math.round(this.p.x / texel) * texel;
    this.p.y = Math.round(this.p.y / texel) * texel;
    this.p.z = 0;
    this.p.applyMatrix4(this.frame);
    this.live.position.copy(this.p).addScaledVector(this.from, LONG);
    this.live.target.position.copy(this.from).multiplyScalar(-LONG);
  }

  dispose(): void {
    this.still.shadow.dispose();
    this.live.shadow.dispose();
  }
}

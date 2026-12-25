import {
  cameraPosition,
  cameraProjectionMatrix,
  cameraWorldMatrix,
  clamp,
  cos,
  cross,
  dot,
  max,
  min,
  normalize,
  positionGeometry,
  positionView,
  positionWorld,
  screenUV,
  sin,
  smoothstep,
  varying,
  vec2,
  vec3,
  vec4,
  viewportTexture,
} from "three/tsl";
import { FrontSide, type Mesh, type Vector3 } from "three/webgpu";
import { ease, mix } from "#/motion/index.ts";
import { Batch, elapse, f1, f2, f3, power, type F1, type F3, type F4 } from "#/render/index.ts";

const AROUND = 72;
const TUBE = 12;
const CROWD = 28;
const BEND = 0.8;
const MOST = 0.075;
const SPLIT = 0.035;
const SHEEN = 0.14;
const CLOSE = 3;

function tube(): { position: number[]; index: number[] } {
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= AROUND; i++) {
    const a = (i / AROUND) * Math.PI * 2;
    for (let j = 0; j <= TUBE; j++) {
      position.push(Math.cos(a), Math.sin(a), (j / TUBE) * Math.PI * 2);
      if (!i || !j) continue;
      const n = i * (TUBE + 1) + j;
      const back = n - TUBE - 1;
      index.push(back - 1, n - 1, n, back - 1, n, back);
    }
  }
  return { position, index };
}

type Span = readonly [from: number, to: number];

export interface Ripple {
  at: Vector3;
  way: Vector3;
  dir: Vector3;
  r: Span;
  wide: Span;
  force: number;
  life: number;
  delay?: number;
}

export class Ripples {
  readonly mesh: Mesh;
  private readonly batch: Batch;
  private readonly list: (Required<Ripple> & { age: number })[] = [];

  constructor(order: number) {
    const { position, index } = tube();
    const b = new Batch(CROWD, 3, position, index, order);
    const [A, B, C] = [b.row(0), b.row(1), b.row(2)];
    const p = positionGeometry;
    const dir = f3(B.xyz);
    const side = f3(normalize(cross(vec3(0.0013, 1, 0.0007), dir)));
    const out = f3(side.mul(p.x).add(cross(dir, side).mul(p.y)));
    const [c, s] = [cos(p.z), sin(p.z)];
    const m = b.material;
    m.side = FrontSide;
    m.positionNode = f3(A.xyz.add(out.mul(A.w.add(B.w.mul(c)))).add(dir.mul(B.w.mul(C.y).mul(s))));
    const face = f3(normalize(varying(out.mul(c).mul(C.y).add(dir.mul(s)), "vRipple")));
    const force = f1(varying(C.x, "vRippleForce"));
    const facing = f1(clamp(dot(face, normalize(cameraPosition.sub(positionWorld))), 0, 1));
    const axis = (i: number): F3 =>
      f3((cameraWorldMatrix as unknown as { element(i: number): F4 }).element(i).xyz);
    const lens = cameraProjectionMatrix as unknown as { element(i: number): F4 };
    const lean = f2(
      vec2(
        dot(face, axis(0)).mul(lens.element(0).x),
        dot(face, axis(1)).mul(lens.element(1).y).negate(),
      ),
    );
    const reach = min(
      varying(B.w, "vRippleWide").mul(BEND).div(max(positionView.z.negate(), CLOSE)),
      MOST,
    );
    const bend = f2(lean.mul(facing).mul(force).mul(reach));
    const seen = viewportTexture();
    const look = (k: number): F3 =>
      f3(seen.sample(clamp(screenUV.add(bend.mul(k)), 0.001, 0.999)).rgb);
    const k = f1(smoothstep(0, 0.34, facing).mul(min(force.mul(3), 1)));
    const sheen = f1(
      power(f1(facing.oneMinus()), 3)
        .mul(smoothstep(0, 0.1, facing))
        .mul(SHEEN),
    );
    m.outputNode = vec4(
      vec3(look(1 - SPLIT).r, look(1).g, look(1 + SPLIT).b)
        .mul(k)
        .add((sheen as F1).mul(force)),
      k,
    ) as unknown as F4;
    this.batch = b;
    this.mesh = b.mesh;
  }

  add(o: Ripple): void {
    this.list.push({ delay: 0, ...o, at: o.at.clone(), age: 0 });
  }

  tick(): void {
    elapse(this.list, () => {});
  }

  draw(alpha: number): void {
    this.batch.begin();
    for (const { at, way, dir, r, wide, force, life, age } of this.list) {
      if (!age) continue;
      const t = age + alpha - 1;
      const u = t / life;
      const far = 1 - (1 - u) ** 1.7;
      this.batch.put(
        [at.x + way.x * t, at.y + way.y * t, at.z + way.z * t, mix(r[0], r[1], far)],
        [dir.x, dir.y, dir.z, mix(wide[0], wide[1], far)],
        [force * ease(Math.min(1, t / 2 + 0.3)) * (1 - u) ** 0.8, 1.35, 0, 0],
      );
    }
    this.batch.end();
  }

  clear(): void {
    this.list.length = 0;
  }
}

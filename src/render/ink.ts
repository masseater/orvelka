import {
  Fn,
  abs,
  cameraProjectionMatrix,
  clamp,
  float,
  length,
  max,
  min,
  mix,
  positionGeometry,
  round,
  screenSize,
  screenUV,
  smoothstep,
  vec2,
  vec3,
  vec4,
  viewportDepthTexture,
} from "three/tsl";
import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  WebGPUCoordinateSystem,
  type Node,
  type NodeBuilder,
  type OrthographicCamera,
} from "three/webgpu";
import type { Air } from "./air.ts";
import { shining } from "./batch.ts";
import { f1, f2, type F1, type F2, type F4 } from "./node.ts";

const INK = [0.012, 0.006, 0.02] as const;
const WAYS = [
  [1, 0],
  [0, 1],
  [Math.SQRT1_2, Math.SQRT1_2],
  [Math.SQRT1_2, -Math.SQRT1_2],
] as const;
const PEN = { fine: 1.3, broad: 2.3, near: 32, far: 13 };
const RIM = { from: 0.012, to: 0.03 };
const FOLD = { from: 0.75, to: 1.15, near: 32, far: 12, dark: 0.7 };
const REACH = { near: 12, far: 2.6, least: 0.2 };
const DEEP = 60;

export function inkLines(air: Air | null = null): Mesh {
  const m = shining();
  m.depthTest = false;
  m.vertexNode = vec4(positionGeometry.xy, 0, 1) as unknown as Node<"vec4">;
  const seen = viewportDepthTexture() as unknown as { sample(at: F2): F4 };
  m.outputNode = Fn((builder: NodeBuilder) => {
    const upright = builder.renderer.coordinateSystem === WebGPUCoordinateSystem;
    const flat = !!(builder.camera as OrthographicCamera).isOrthographicCamera;
    const lens = cameraProjectionMatrix as unknown as { element(i: number): F4 };
    const [across, up, deep] = [lens.element(0).x, lens.element(1).y, lens.element(2).z];
    const start = lens.element(3).z;
    const nearness = (at: F2): F1 => {
      const d = seen.sample(at).x;
      const ndc = upright ? d : d.mul(2).sub(1);
      return f1(flat ? ndc.sub(start).div(deep) : ndc.add(deep).div(start));
    };
    const size = f2(screenSize);
    const k = f1(clamp(size.y.div(1080), 0.7, 3));
    const here = f1(nearness(f2(screenUV)).toVar());
    const pixel = f1(up.mul(size.y).mul(0.5));
    const ring = (r: number) => {
      const step = f1(k.mul(r));
      const [rim, fold, front] = [float(0).toVar(), float(0).toVar(), here.toVar()];
      for (const [x, y] of WAYS) {
        const texels = round(vec2(x, y).mul(max(step, 0.75))).toVar();
        const off = texels.div(size);
        const [a, b] = [
          f1(nearness(f2(screenUV.add(off))).toVar()),
          f1(nearness(f2(screenUV.sub(off))).toVar()),
        ];
        const bend = f1(a.add(b).sub(here.mul(2)).toVar());
        const top = f1(max(a, b, here).toVar());
        const scale = f1((flat ? pixel : pixel.div(top)).div(length(texels)).toVar());
        const slope = a.sub(b).mul(0.5).mul(scale);
        rim.assign(max(rim, flat ? bend.div(DEEP) : bend.div(top)));
        fold.assign(max(fold, abs(bend).mul(scale).div(slope.mul(slope).add(1))));
        front.assign(max(front, top));
      }
      return { rim: f1(rim), fold: f1(fold), front: f1(front) };
    };
    const [fine, broad] = [ring(PEN.fine), ring(PEN.broad)];
    const dense = (o: { front: F1 }): F1 => f1((flat ? pixel : pixel.mul(o.front)).div(k));
    const edge = (o: { rim: F1 }): F1 => f1(smoothstep(RIM.from, RIM.to, o.rim));
    const bold = smoothstep(PEN.far, PEN.near, dense(broad));
    const outline = max(edge(fine), edge(broad).mul(bold));
    const crease = smoothstep(FOLD.from, FOLD.to, min(fine.fold.mul(1.6), broad.fold))
      .mul(smoothstep(FOLD.far, FOLD.near, dense(fine)))
      .mul(FOLD.dark);
    const lean = length(
      vec3(screenUV.x.sub(0.5).mul(2).div(across), screenUV.y.sub(0.5).mul(2).div(up), 1),
    );
    const clear = air ? air.dim(f1(lean.div(fine.front))).oneMinus() : float(1);
    const spare = min(screenUV, screenUV.oneMinus()).mul(size).div(k);
    const framed = smoothstep(PEN.broad, PEN.broad + 0.5, min(spare.x, spare.y));
    const alpha = f1(
      max(outline, crease)
        .mul(framed)
        .mul(mix(float(1), float(REACH.least), smoothstep(REACH.near, REACH.far, dense(fine))))
        .mul(clear),
    );
    return vec4(vec3(...INK).mul(alpha), alpha);
  })() as unknown as Node<"vec4">;
  const shape = new BufferGeometry().setAttribute(
    "position",
    new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
  );
  const mesh = new Mesh(shape, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = -2;
  mesh.name = "ink";
  return mesh;
}

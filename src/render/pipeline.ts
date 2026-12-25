import { bloom } from "three/examples/jsm/tsl/display/BloomNode.js";
import { fxaa } from "three/examples/jsm/tsl/display/FXAANode.js";
import {
  clamp,
  dot,
  float,
  max,
  mix,
  pass,
  screenUV,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import {
  NoColorSpace,
  RenderPipeline,
  RenderTarget,
  Vector2,
  type Node,
  type NodeFrame,
  type PerspectiveCamera,
  type Scene,
  type TextureNode,
  type WebGPURenderer,
} from "three/webgpu";
import { Bloom } from "./bloom.ts";
import type { Marks } from "./contour.ts";
import { fit } from "./density.ts";
import type { Insert } from "./inset.ts";
import { GLINT, GLOW, glareOf, grade, occlude, shaded, withNormals } from "./look.ts";
import { Reflection, type Mirror } from "./mirror.ts";
import { f1, f3, f4, type F1, type F2, type F3 } from "./node.ts";
import { crisp, luma, smooth } from "./smooth.ts";

const RESTORE = 5 / 3;

export type Quality = "low" | "mid" | "high";

interface Sheet {
  seen: TextureNode;
  draw(): void;
}
interface Show {
  rough: Sheet;
  even: Sheet;
  near: RenderPipeline;
  far: RenderPipeline;
}

export interface ViewPipeline {
  render(): void;
  warm(): void;
  glance(): void;
  hold(): void;
  insert(): void;
  prepare(): Promise<void>;
  scale: number;
  hurt: { value: number };
  flare: { value: number };
  dispose(): void;
}

export interface Setting {
  scene: Scene;
  mirror?: Mirror;
}

export function createPipeline(
  renderer: WebGPURenderer,
  { scene, mirror }: Setting,
  camera: PerspectiveCamera,
  quality: Quality,
  marks: Marks | null = null,
  cut: Insert | null = null,
): ViewPipeline {
  const hurt = uniform(0);
  const flare = uniform(1);
  const scenePass = pass(scene, camera, { samples: 0 });
  const useAo = quality !== "low";
  const glass = mirror?.pools.length && useAo ? new Reflection(scene, mirror) : null;
  const passes = glass ? [scenePass, glass.pass] : [scenePass];
  const held: { dispose(): void }[] = [...passes];
  if (useAo || marks) for (const p of passes) withNormals(p);
  const color = scenePass.getTextureNode("output");
  const ids = (): TextureNode => scenePass.getTextureNode("normal") as unknown as TextureNode;
  const mist = f4(
    marks ? marks.blend(color as unknown as TextureNode, ids()).toVar() : vec4(color.rgb, 0),
  );
  let lit = f3(mist.xyz);
  if (useAo) {
    const gtao = occlude(scenePass, camera, quality === "high");
    held.push(gtao);
    lit = shaded(lit, f1(max(gtao.getTextureNode().r, mist.w)));
  }
  const modern = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend === true;
  const blaze = glareOf(scenePass, marks && GLINT.played);
  const glow = modern
    ? new Bloom(blaze, ...GLOW)
    : bloom(vec4(blaze(uv() as unknown as F2), 1) as unknown as Node<"vec4">, ...GLOW);
  const figure = grade(renderer, f3(lit.add(vec3(glow.rgb).mul(flare))));
  const c = marks
    ? marks.draw(figure, ids(), scenePass.getViewZNode().negate() as unknown as F1)
    : figure;
  const d = screenUV.sub(vec2(0.5, 0.5));
  const v = smoothstep(0.32, 0.86, dot(d, d).mul(2).sqrt());
  const edge = smoothstep(0.62, 1.05, dot(d, d).mul(2).sqrt()).mul(clamp(hurt, 0, 1));
  const framed = (f: F3): F3 =>
    f3(mix(f.mul(float(1).sub(v.mul(0.2))), vec3(0.62, 0.1, 0.16), edge.mul(0.6)));
  const lost = uniform(0);
  const size = new Vector2();
  const paint = (of: Node<"vec4">): RenderPipeline => {
    const p = new RenderPipeline(renderer, of);
    p.outputColorTransform = false;
    held.push(p);
    return p;
  };
  const blank = (): RenderTarget => {
    const t = new RenderTarget(1, 1, { depthBuffer: false, colorSpace: NoColorSpace });
    held.push(t);
    return t;
  };
  const onto = (target: RenderTarget, p: RenderPipeline): void => {
    const to = renderer.getRenderTarget();
    target.setSize(size.x, size.y);
    renderer.setRenderTarget(target);
    p.render();
    renderer.setRenderTarget(to);
  };
  const sheet = (of: F3): Sheet => {
    const shut = f3(clamp(of, 0, 1).toVar());
    const [target, p] = [blank(), paint(vec4(shut, luma(shut)))];
    return { seen: texture(target.texture) as unknown as TextureNode, draw: () => onto(target, p) };
  };
  const show = (of: F3, finish: (f: F3) => F3): Show => {
    const rough = sheet(of);
    const calm = (): F3 =>
      modern ? smooth(rough.seen) : f3((fxaa(rough.seen) as unknown as Node<"vec4">).rgb);
    const even = sheet(calm());
    return {
      rough,
      even,
      near: paint(vec4(finish(calm()), 1)),
      far: paint(vec4(finish(crisp(even.seen, f1(lost))), 1)),
    };
  };
  const main = show(c, framed);
  const still = blank();
  held.push(glow);
  let within: Show | null = null;
  if (cut) {
    const seen = texture(still.texture) as unknown as TextureNode;
    const joined = f3(cut.compose(figure, ids(), seen).rgb);
    within = show(joined, (f) =>
      f3(
        mix(
          (seen.sample(screenUV) as unknown as Node<"vec4">).rgb,
          f,
          clamp((cut.mute as unknown as F1).mul(20), 0, 1),
        ),
      ),
    );
  }
  const reflect = (): void => {
    if (glass) glass.draw(renderer, camera);
    else mirror?.still();
  };
  const lay = ({ rough, even, near, far }: Show): RenderPipeline => {
    fit(camera, renderer.getDrawingBufferSize(size).y);
    rough.draw();
    if (!lost.value) return near;
    even.draw();
    return far;
  };
  const hold = (): void => {
    reflect();
    const end = lay(main);
    onto(still, end);
    end.render();
  };
  const ready = (s: Show, finish = (p: RenderPipeline): void => p.render()): void => {
    lay(s);
    s.even.draw();
    finish(s.far);
    finish(s.near);
  };
  return {
    get scale() {
      return 1 - lost.value / RESTORE;
    },
    set scale(to: number) {
      lost.value = (1 - to) * RESTORE;
    },
    render() {
      reflect();
      lay(main).render();
    },
    warm() {
      glass?.warm(renderer);
      if (within) {
        ready(main, (p) => onto(still, p));
        ready(within);
        (renderer as WebGPURenderer & { updateFrame(): void }).updateFrame();
      }
      ready(main);
    },
    glance: () => scenePass.updateBefore({ renderer } as unknown as NodeFrame),
    hold,
    insert: () => within && lay(within).render(),
    prepare: () => scenePass.compileAsync(renderer),
    hurt: hurt as unknown as { value: number },
    flare: flare as unknown as { value: number },
    dispose: () => held.forEach((h) => h.dispose()),
  };
}

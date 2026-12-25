import { bloom } from "three/examples/jsm/tsl/display/BloomNode.js";
import { fxaa } from "three/examples/jsm/tsl/display/FXAANode.js";
import { ao } from "three/examples/jsm/tsl/display/GTAONode.js";
import {
  clamp,
  dot,
  float,
  luminance,
  max,
  min,
  mix,
  mrt,
  output,
  pass,
  renderOutput,
  sample,
  screenUV,
  smoothstep,
  texture,
  uniform,
  unpackRGBToNormal,
  uv,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import {
  BlendMode,
  MaterialBlending,
  NearestFilter,
  NoColorSpace,
  RenderPipeline,
  RenderTarget,
  UnsignedByteType,
  Vector2,
  type Node,
  type NodeFrame,
  type PerspectiveCamera,
  type Scene,
  type TextureNode,
  type WebGPURenderer,
} from "three/webgpu";
import { Bloom } from "./bloom.ts";
import { isMachine, plainNormal, type Marks } from "./contour.ts";
import { fit } from "./density.ts";
import type { Insert } from "./inset.ts";
import { Reflection, type Mirror } from "./mirror.ts";
import { f1, f3, f4, type F1, type F2, type F3 } from "./node.ts";
import { crisp, luma, smooth } from "./smooth.ts";

const GLARE = 6;
const GLINT = 2.5;
const BRIGHT = 1.9;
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
  const scenePass = pass(scene, camera, { samples: 0 });
  const useAo = quality !== "low";
  const glass = mirror?.pools.length && useAo ? new Reflection(scene, mirror) : null;
  const passes = glass ? [scenePass, glass.pass] : [scenePass];
  const held: { dispose(): void }[] = [...passes];
  if (useAo || marks) {
    const targets = mrt({ output, normal: plainNormal() });
    (targets as unknown as { setBlendMode(n: string, b: unknown): void }).setBlendMode(
      "normal",
      new BlendMode(MaterialBlending),
    );
    for (const p of passes) {
      p.setMRT(targets);
      const t = p.getTexture("normal");
      t.type = UnsignedByteType;
      t.minFilter = t.magFilter = NearestFilter;
    }
  }
  const color = scenePass.getTextureNode("output");
  const ids = (): TextureNode => scenePass.getTextureNode("normal") as unknown as TextureNode;
  const mist = f4(
    marks ? marks.blend(color as unknown as TextureNode, ids()).toVar() : vec4(color.rgb, 0),
  );
  let lit = mist.xyz as unknown as Node<"vec3">;
  if (useAo) {
    const facing = scenePass.getTextureNode("normal");
    const gtao = ao(
      scenePass.getTextureNode("depth"),
      sample((at: Node<"vec2">) =>
        unpackRGBToNormal(facing.sample(at).rgb),
      ) as unknown as Node<"vec3">,
      camera,
    );
    gtao.resolutionScale = quality === "high" ? 0.75 : 0.5;
    gtao.radius.value = 3.2;
    gtao.thickness.value = 2;
    gtao.distanceExponent.value = 1.4;
    gtao.scale.value = 1.25;
    if (gtao.samples) gtao.samples.value = quality === "high" ? 12 : 8;
    held.push(gtao);
    const shade = max(gtao.getTextureNode().r, mist.w);
    lit = lit.mul(mix(vec3(0.34, 0.29, 0.36), vec3(1, 1, 1), shade)) as unknown as Node<"vec3">;
  }
  const modern = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend === true;
  const blaze = (at: F2): F3 => {
    const read = (name: string): Node<"vec4"> =>
      texture(scenePass.getTexture(name)).sample(at) as unknown as Node<"vec4">;
    const glare = f3(min(read("output").rgb, GLARE).toVar());
    const peak = f1(max(glare.r, max(glare.g, glare.b)).toVar());
    const vivid = smoothstep(
      0.3,
      0.65,
      peak.sub(min(glare.r, min(glare.g, glare.b))).div(max(peak, 0.01)),
    );
    const roof = marks
      ? mix(float(GLARE), mix(float(GLINT), float(GLARE), vivid), isMachine(f1(read("normal").a)))
      : float(GLARE);
    return f3(glare.mul(min(1, roof.div(max(peak, 0.01)))));
  };
  const glow = modern
    ? new Bloom(blaze, 0.42, 0.55, BRIGHT)
    : bloom(vec4(blaze(uv() as unknown as F2), 1) as unknown as Node<"vec4">, 0.42, 0.55, BRIGHT);
  let c: Node<"vec3"> = lit.add(vec3(glow.rgb)) as unknown as Node<"vec3">;
  const toned = renderOutput(vec4(c, 1), renderer.toneMapping, renderer.outputColorSpace);
  c = toned.rgb as unknown as Node<"vec3">;
  const l = luminance(c);
  c = mix(vec3(l), c, float(1.2)) as unknown as Node<"vec3">;
  c = mix(c, c.mul(c).mul(vec3(3).sub(c.mul(2))), 0.42) as unknown as Node<"vec3">;
  c = c.mul(
    mix(vec3(0.97, 0.94, 1.04), vec3(1.01, 1.0, 0.985), smoothstep(0.08, 0.7, l)),
  ) as unknown as Node<"vec3">;
  const figure = c as unknown as F3;
  if (marks)
    c = marks.draw(c as unknown as F3, ids(), scenePass.getViewZNode().negate() as unknown as F1);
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
  const main = show(f3(c), framed);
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
    dispose: () => held.forEach((h) => h.dispose()),
  };
}

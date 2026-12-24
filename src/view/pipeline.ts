import { BlendMode, type Camera, MaterialBlending, NearestFilter, NoColorSpace, type Node, RenderPipeline, RenderTarget, type Scene, type TextureNode, UnsignedByteType, Vector2, type WebGPURenderer } from "three/webgpu";
import { clamp, convertToTexture, dot, float, luminance, max, min, mix, mrt, output, pass, sample, screenUV, smoothstep, texture, uniform, unpackRGBToNormal, vec2, vec3, vec4 } from "three/tsl";
import { ao } from "three/examples/jsm/tsl/display/GTAONode.js";
import { bloom } from "three/examples/jsm/tsl/display/BloomNode.js";
import { fxaa } from "three/examples/jsm/tsl/display/FXAANode.js";
import { renderOutput } from "three/tsl";
import { type Marks, isMachine, plainNormal } from "./contour.ts";
import { fit } from "./density.ts";
import type { Insert } from "./insert.ts";
import { type F1, type F3, f1, f3 } from "./node.ts";
import { crisp, luma, smooth } from "./smooth.ts";

const GLARE = 6;
const GLINT = 2.5;
const BRIGHT = 1.9;
const RESTORE = 5 / 3;

export type Quality = "low" | "mid" | "high";

interface Ends {
  near: RenderPipeline;
  far: RenderPipeline;
}

export interface ViewPipeline {
  render(): void;
  warm(): void;
  hold(): void;
  insert(): void;
  prepare(): Promise<void>;
  scale: number;
  hurt: { value: number };
  dispose(): void;
}

export function createPipeline(renderer: WebGPURenderer, scene: Scene, camera: Camera, quality: Quality, marks: Marks | null = null, cut: Insert | null = null): ViewPipeline {
  const hurt = uniform(0);
  const scenePass = pass(scene, camera, { samples: 0 });
  const held: { dispose(): void }[] = [scenePass];
  const useAo = quality !== "low";
  if (useAo || marks) {
    const targets = mrt({ output, normal: plainNormal() });
    (targets as unknown as { setBlendMode(n: string, b: unknown): void }).setBlendMode("normal", new BlendMode(MaterialBlending));
    scenePass.setMRT(targets);
    const t = scenePass.getTexture("normal");
    t.type = UnsignedByteType;
    t.minFilter = t.magFilter = NearestFilter;
  }
  const color = scenePass.getTextureNode("output");
  let lit: Node<"vec3"> = color.rgb as unknown as Node<"vec3">;
  if (useAo) {
    const facing = scenePass.getTextureNode("normal");
    const gtao = ao(scenePass.getTextureNode("depth"), sample((at: Node<"vec2">) => unpackRGBToNormal(facing.sample(at).rgb)) as unknown as Node<"vec3">, camera);
    gtao.resolutionScale = quality === "high" ? 0.75 : 0.5;
    gtao.radius.value = 3.2;
    gtao.thickness.value = 2;
    gtao.distanceExponent.value = 1.4;
    gtao.scale.value = 1.25;
    if (gtao.samples) gtao.samples.value = quality === "high" ? 12 : 8;
    held.push(gtao);
    const shade = gtao.getTextureNode().r;
    lit = lit.mul(mix(vec3(0.34, 0.29, 0.36), vec3(1, 1, 1), shade)) as unknown as Node<"vec3">;
  }
  const glare = min(color.rgb, GLARE);
  const peak = max(glare.r, max(glare.g, glare.b)).toVar();
  const vivid = smoothstep(0.3, 0.65, peak.sub(min(glare.r, min(glare.g, glare.b))).div(max(peak, 0.01)));
  const roof = marks ? mix(float(GLARE), mix(float(GLINT), float(GLARE), vivid), isMachine(scenePass.getTextureNode("normal").a as unknown as F1)) : float(GLARE);
  const glow = bloom(vec4(glare.mul(min(1, roof.div(max(peak, 0.01)))), 1) as unknown as Node<"vec4">, 0.42, 0.55, BRIGHT);
  let c: Node<"vec3"> = lit.add(vec3(glow.rgb)) as unknown as Node<"vec3">;
  const toned = renderOutput(vec4(c, 1), renderer.toneMapping, renderer.outputColorSpace);
  c = toned.rgb as unknown as Node<"vec3">;
  const l = luminance(c);
  c = mix(vec3(l), c, float(1.2)) as unknown as Node<"vec3">;
  c = mix(c, c.mul(c).mul(vec3(3).sub(c.mul(2))), 0.42) as unknown as Node<"vec3">;
  c = c.mul(mix(vec3(0.97, 0.94, 1.04), vec3(1.01, 1.0, 0.985), smoothstep(0.08, 0.7, l))) as unknown as Node<"vec3">;
  const figure = c as unknown as F3;
  if (marks) c = marks.draw(c as unknown as F3, scenePass.getTextureNode("normal") as unknown as TextureNode, scenePass.getViewZNode().negate() as unknown as F1);
  const d = screenUV.sub(vec2(0.5, 0.5));
  const v = smoothstep(0.32, 0.86, dot(d, d).mul(2).sqrt());
  const edge = smoothstep(0.62, 1.05, dot(d, d).mul(2).sqrt()).mul(clamp(hurt, 0, 1));
  const framed = (f: F3): F3 => f3(mix(f.mul(float(1).sub(v.mul(0.2))), vec3(0.62, 0.1, 0.16), edge.mul(0.6)));
  const gathers = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend === true;
  const lost = uniform(0);
  const drawn = (of: F3): TextureNode => {
    const shut = f3(clamp(of, 0, 1).toVar());
    const t = convertToTexture(vec4(shut, luma(shut)), null, null, { type: UnsignedByteType }) as unknown as TextureNode & (typeof held)[number];
    held.push(t);
    return t;
  };
  const shown = (rough: TextureNode, finish: (f: F3) => F3): Ends => {
    const even = (): F3 => (gathers ? smooth(rough) : f3((fxaa(rough) as unknown as Node<"vec4">).rgb));
    const [near, far] = [even(), crisp(drawn(even()), f1(lost))].map((f) => {
      const p = new RenderPipeline(renderer, vec4(finish(f), 1));
      p.outputColorTransform = false;
      held.push(p);
      return p;
    });
    return { near: near!, far: far! };
  };
  const main = shown(drawn(f3(c)), framed);
  const still = new RenderTarget(1, 1, { depthBuffer: false, colorSpace: NoColorSpace });
  const size = new Vector2();
  held.push(glow, still);
  let within: Ends | null = null;
  if (cut) {
    const seen = texture(still.texture) as unknown as TextureNode;
    const joined = drawn(f3(cut.compose(figure, scenePass.getTextureNode("normal") as unknown as TextureNode, seen).rgb));
    within = shown(joined, (f) => f3(mix((seen.sample(screenUV) as unknown as Node<"vec4">).rgb, f, clamp((cut.mute as unknown as F1).mul(20), 0, 1))));
  }
  const draw = (e: Ends): void => {
    fit(camera, renderer.getDrawingBufferSize(size).y);
    (lost.value ? e.far : e.near).render();
  };
  const hold = (): void => {
    renderer.getDrawingBufferSize(size);
    still.setSize(size.x, size.y);
    const to = renderer.getRenderTarget();
    renderer.setRenderTarget(still);
    draw(main);
    renderer.setRenderTarget(to);
    draw(main);
  };
  return {
    get scale() {
      return 1 - lost.value / RESTORE;
    },
    set scale(to: number) {
      lost.value = (1 - to) * RESTORE;
    },
    render: () => draw(main),
    warm() {
      if (within) {
        hold();
        within.far.render();
        within.near.render();
        (renderer as WebGPURenderer & { updateFrame(): void }).updateFrame();
      }
      main.far.render();
      main.near.render();
    },
    hold,
    insert: () => within && draw(within),
    prepare: () => scenePass.compileAsync(renderer), hurt: hurt as unknown as { value: number }, dispose: () => held.forEach((h) => h.dispose()),
  };
}

import { type Camera, type Node, RenderPipeline, type Scene, type WebGPURenderer } from "three/webgpu";
import { BlendMode, MaterialBlending } from "three/webgpu";
import { clamp, convertToTexture, dot, float, luminance, min, mix, mrt, normalView, output, pass, screenUV, smoothstep, uniform, vec2, vec3, vec4 } from "three/tsl";
import { ao } from "three/examples/jsm/tsl/display/GTAONode.js";
import { bloom } from "three/examples/jsm/tsl/display/BloomNode.js";
import { fxaa } from "three/examples/jsm/tsl/display/FXAANode.js";
import { renderOutput } from "three/tsl";

const GLARE = 6;

export type Quality = "low" | "mid" | "high";

export interface ViewPipeline {
  render(): void;
  resize(): void;
  hurt: { value: number };
  dispose(): void;
}

export function createPipeline(renderer: WebGPURenderer, scene: Scene, camera: Camera, quality: Quality): ViewPipeline {
  const hurt = uniform(0);
  const scenePass = pass(scene, camera, { samples: 0 });
  const held: { dispose(): void }[] = [scenePass];
  const useAo = quality !== "low";
  if (useAo) {
    const targets = mrt({ output, normal: normalView });
    (targets as unknown as { setBlendMode(n: string, b: unknown): void }).setBlendMode("normal", new BlendMode(MaterialBlending));
    scenePass.setMRT(targets);
  }
  const color = scenePass.getTextureNode("output");
  let lit: Node<"vec3"> = color.rgb as unknown as Node<"vec3">;
  if (useAo) {
    const gtao = ao(scenePass.getTextureNode("depth"), scenePass.getTextureNode("normal"), camera);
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
  const glow = bloom(vec4(min(color.rgb, GLARE), 1) as unknown as Node<"vec4">, 0.42, 0.55, 1.05);
  let c: Node<"vec3"> = lit.add(vec3(glow.rgb)) as unknown as Node<"vec3">;
  const toned = renderOutput(vec4(c, 1), renderer.toneMapping, renderer.outputColorSpace);
  c = toned.rgb as unknown as Node<"vec3">;
  const l = luminance(c);
  c = mix(vec3(l), c, float(1.2)) as unknown as Node<"vec3">;
  c = mix(c, c.mul(c).mul(vec3(3).sub(c.mul(2))), 0.42) as unknown as Node<"vec3">;
  c = c.mul(mix(vec3(0.97, 0.94, 1.04), vec3(1.01, 1.0, 0.985), smoothstep(0.08, 0.7, l))) as unknown as Node<"vec3">;
  const flat = convertToTexture(vec4(clamp(c, 0, 1), 1));
  held.push(glow, flat as unknown as { dispose(): void });
  const aa = fxaa(flat) as unknown as Node<"vec4">;
  const d = screenUV.sub(vec2(0.5, 0.5));
  const v = smoothstep(0.32, 0.86, dot(d, d).mul(2).sqrt());
  const edge = smoothstep(0.62, 1.05, dot(d, d).mul(2).sqrt()).mul(clamp(hurt, 0, 1));
  const out = mix(aa.rgb.mul(float(1).sub(v.mul(0.2))), vec3(0.62, 0.1, 0.16), edge.mul(0.6));
  const pipe = new RenderPipeline(renderer, vec4(out, 1));
  pipe.outputColorTransform = false;
  held.push(pipe);
  return { render: () => pipe.render(), resize: () => {}, hurt: hurt as unknown as { value: number }, dispose: () => held.forEach((h) => h.dispose()) };
}

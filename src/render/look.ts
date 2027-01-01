import { ao } from "three/examples/jsm/tsl/display/GTAONode.js";
import {
  float,
  luminance,
  max,
  min,
  mix,
  mrt,
  output,
  renderOutput,
  sample,
  smoothstep,
  texture,
  unpackRGBToNormal,
  vec3,
  vec4,
  type pass,
} from "three/tsl";
import {
  BlendMode,
  MaterialBlending,
  NearestFilter,
  UnsignedByteType,
  type Camera,
  type Node,
  type WebGPURenderer,
} from "three/webgpu";
import { isMachine, plainNormal } from "./contour.ts";
import { f1, f3, type F1, type F2, type F3 } from "./node.ts";

const GLARE = 6;
const BRIGHT = 1.9;
export const GLINT = { played: 2.5, still: BRIGHT };
export const GLOW = [0.42, 0.55, BRIGHT] as const;

type Pass = ReturnType<typeof pass>;

export function withNormals(seen: Pass): void {
  const targets = mrt({ output, normal: plainNormal() });
  (targets as unknown as { setBlendMode(n: string, b: unknown): void }).setBlendMode(
    "normal",
    new BlendMode(MaterialBlending),
  );
  seen.setMRT(targets);
  const t = seen.getTexture("normal");
  t.type = UnsignedByteType;
  t.minFilter = t.magFilter = NearestFilter;
}

export function occlude(seen: Pass, camera: Camera, fine: boolean): ReturnType<typeof ao> {
  const facing = seen.getTextureNode("normal");
  const gtao = ao(
    seen.getTextureNode("depth"),
    sample((at: Node<"vec2">) =>
      unpackRGBToNormal(facing.sample(at).rgb),
    ) as unknown as Node<"vec3">,
    camera,
  );
  gtao.resolutionScale = fine ? 0.75 : 0.5;
  gtao.radius.value = 3.2;
  gtao.thickness.value = 2;
  gtao.distanceExponent.value = 1.4;
  gtao.scale.value = 1.25;
  if (gtao.samples) gtao.samples.value = fine ? 12 : 8;
  return gtao;
}

export const shaded = (lit: F3, open: F1): F3 =>
  f3(lit.mul(mix(vec3(0.5, 0.42, 0.58), vec3(1, 1, 1), smoothstep(0.44, 0.58, open))));

export const glareOf =
  (seen: Pass, glint: number | null) =>
  (at: F2): F3 => {
    const read = (name: string): Node<"vec4"> =>
      texture(seen.getTexture(name)).sample(at) as unknown as Node<"vec4">;
    const glare = f3(min(read("output").rgb, GLARE).toVar());
    const peak = f1(max(glare.r, max(glare.g, glare.b)).toVar());
    const vivid = smoothstep(
      0.3,
      0.65,
      peak.sub(min(glare.r, min(glare.g, glare.b))).div(max(peak, 0.01)),
    );
    const roof =
      glint === null
        ? float(GLARE)
        : mix(
            float(GLARE),
            mix(float(glint), float(GLARE), vivid),
            isMachine(f1(read("normal").a)),
          );
    return f3(glare.mul(min(1, roof.div(max(peak, 0.01)))));
  };

export function grade(renderer: WebGPURenderer, light: F3): F3 {
  const toned = f3(
    renderOutput(vec4(light, 1), renderer.toneMapping, renderer.outputColorSpace).rgb,
  );
  const l = luminance(toned);
  const rich = f3(mix(vec3(l), toned, float(1.2)));
  const firm = f3(mix(rich, rich.mul(rich).mul(vec3(3).sub(rich.mul(2))), 0.42));
  return f3(
    firm.mul(mix(vec3(0.97, 0.94, 1.04), vec3(1.01, 1.0, 0.985), smoothstep(0.08, 0.7, l))),
  );
}

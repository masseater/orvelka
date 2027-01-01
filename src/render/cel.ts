import {
  abs,
  clamp,
  diffuseColor,
  dot,
  float,
  fract,
  fwidth,
  max,
  mix,
  normalView,
  normalize,
  positionViewDirection,
  smoothstep,
  vec3,
} from "three/tsl";
import {
  LightingModel,
  NodeMaterial,
  type AnalyticLightNode,
  type Light,
  type LightingModelDirectInput,
  type LightingModelReflectedLight,
  type NodeBuilder,
} from "three/webgpu";
import { f1, f3, type F1, type F2, type F3 } from "./node.ts";

const CRISP = { least: 0.004, most: 0.09, still: 0.03 };
const TURN = { lit: 0.16, hatched: 0.02, open: 0.5 };
const SHADE = [0.25, 0.225, 0.37] as const;
const HATCHED = 0.62;
const SUNLIT = 0.92;
const GLINT = { from: 0.955, power: 1.5 };

export const cutAt = (x: F1, at: number | F1): F1 => {
  const w = clamp(fwidth(x).mul(0.75), CRISP.least, CRISP.most);
  const edge = typeof at === "number" ? float(at) : at;
  return f1(smoothstep(edge.sub(w), edge.add(w), x));
};
export const cutStill: typeof cutAt = (x, at) => {
  const edge = typeof at === "number" ? float(at) : at;
  return f1(smoothstep(edge.sub(CRISP.still), edge.add(CRISP.still), x));
};

const deepened = (c: F3): F3 => {
  const l = dot(c, vec3(0.3, 0.55, 0.15));
  return f3(max(mix(vec3(l), c, 1.22), 0));
};

const hatch = (at: F2, pitch: number, thick: F1): F1 => {
  const run = f1(at.x.mul(0.8).add(at.y.mul(0.6)).div(pitch));
  const line = f1(abs(fract(run).sub(0.5)).mul(2));
  const w = f1(fwidth(run).mul(1.5));
  const drawn = smoothstep(thick.sub(w), thick.add(w), line).oneMinus();
  return f1(mix(drawn, thick, smoothstep(0.35, 0.8, w)));
};

export interface Cel {
  open: F1;
  gloss: F1;
  metal: F1;
  at: F2;
}

class CelModel extends LightingModel {
  private readonly of: Cel;

  constructor(of: Cel) {
    super();
    this.of = of;
  }

  override direct(
    { lightDirection, lightColor, lightNode, reflectedLight }: LightingModelDirectInput,
    _builder: NodeBuilder,
  ): void {
    const { of } = this;
    const base = f3(diffuseColor.rgb);
    const { directDiffuse, directSpecular } = reflectedLight as unknown as Record<
      keyof LightingModelReflectedLight,
      F3 & { addAssign(v: unknown): void }
    >;
    const node = lightNode as unknown as AnalyticLightNode<Light> & {
      baseColorNode: F3 | null;
      shadowNode: F1 | null;
    };
    const way = f3(lightDirection);
    const facing = f1(dot(normalView, way));
    if (!(node.light as unknown as { isDirectionalLight?: boolean }).isDirectionalLight) {
      directDiffuse.addAssign(
        f3(lightColor).mul(base).mul(cutStill(facing, TURN.lit)).div(Math.PI),
      );
      return;
    }
    const sun = f3(node.baseColorNode ?? lightColor);
    const open =
      node.baseColorNode && node.shadowNode ? cutAt(f1(node.shadowNode), 0.5) : f1(float(1));
    const key = f1(facing.sub(of.open.oneMinus().mul(0.9)).toVar());
    const lit = f1(cutAt(key, TURN.lit).mul(open).toVar());
    const half = f1(cutAt(key, TURN.hatched).mul(open).mul(lit.oneMinus()));
    const strokes = hatch(of.at, 0.26, f1(float(HATCHED)));
    const dim = f3(deepened(base).mul(vec3(...SHADE)));
    const under = f3(mix(dim, base.mul(SUNLIT), max(lit, half.mul(strokes.oneMinus()).mul(0.55))));
    directDiffuse.addAssign(sun.mul(under).div(Math.PI));
    const middle = normalize(way.add(positionViewDirection));
    const shine = cutAt(
      f1(dot(normalView, middle)),
      f1(mix(float(0.995), float(GLINT.from), of.metal)),
    );
    directSpecular.addAssign(
      sun
        .mul(mix(vec3(0.5), base.add(0.25), of.metal))
        .mul(shine)
        .mul(lit)
        .mul(of.gloss)
        .mul(GLINT.power / Math.PI),
    );
  }

  override indirect(builder: NodeBuilder): void {
    const { irradiance, reflectedLight } = builder.context as unknown as {
      irradiance: F3;
      reflectedLight: { indirectDiffuse: { addAssign(v: unknown): void } };
    };
    reflectedLight.indirectDiffuse.addAssign(irradiance.mul(f3(diffuseColor.rgb)).div(Math.PI));
  }
}

export class CelMaterial extends NodeMaterial {
  cel: Cel | null = null;
  emissiveNode: F3 | null = null;

  constructor() {
    super();
    this.lights = true;
  }

  override setupLightingModel(): LightingModel {
    return new CelModel(this.cel!);
  }
}

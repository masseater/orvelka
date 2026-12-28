import {
  cameraPosition,
  dot,
  exp,
  max,
  min,
  mix,
  normalize,
  output,
  positionWorld,
  pow,
  smoothstep,
  uniform,
  vec3,
  vec4,
} from "three/tsl";
import { Color, Vector3, type Node, type NodeBuilder, type NodeMaterial } from "three/webgpu";
import { clamp } from "#/math.ts";
import { gain } from "#/vec.ts";
import { either3, f1, f3, type F1, type F3, type F4 } from "./node.ts";
import { TEAM } from "./teams.ts";

export interface SkyLook {
  zenith: number;
  mid: number;
  haze: number;
  lee?: number;
  ground: number;
  sun: number;
  sunPower: number;
  sunDir: [number, number, number];
  ambient: number;
  half: number;
  clouds?: { lit: number; shade: number; under: number };
}

export type V = [number, number, number];

export const lin = (hex: number): V => {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
};

const vec = (v: V): Vector3 => new Vector3(...v);
const HALF = Math.sqrt(Math.LN2);
const VEIL = { least: 0.62, more: 0.3, from: 600, over: 900 };

export const sunward = (facing: F1): F1 => f1(pow(facing.mul(0.5).add(0.5).max(0), 1.6));

export class Air {
  readonly dir: V;
  readonly sun;
  readonly light;
  readonly sky;
  readonly bounce;
  private readonly haze;
  private readonly lee;
  readonly thick: number;

  constructor(look: SkyLook) {
    const d = new Vector3(...look.sunDir).normalize();
    const [mid, haze, ground] = [lin(look.mid), lin(look.haze), lin(look.ground)];
    const thinned = (c: V): Vector3 =>
      vec([0, 1, 2].map((i) => c[i]! + (mid[i]! - c[i]!) * 0.35) as V);
    this.dir = [d.x, d.y, d.z];
    this.sun = uniform(d);
    this.light = uniform(vec(gain(lin(look.sun), look.sunPower / Math.PI)));
    this.sky = uniform(
      vec(
        [0, 1, 2].map(
          (i) => (mid[i]! * 0.6 + haze[i]! * 0.4) * 0.5 + (mid[i]! * look.ambient) / Math.PI,
        ) as V,
      ),
    );
    this.bounce = uniform(vec(gain(ground, 0.22)));
    this.haze = uniform(thinned(haze));
    this.lee = uniform(thinned(lin(look.lee ?? look.haze)));
    this.thick = HALF / look.half;
  }

  fade(at: F3): F1 {
    return this.dim(f1(cameraPosition.distance(at)));
  }

  dim(far: F1): F1 {
    const d = f1(far.mul(this.thick));
    const beyond = exp(max(far.sub(VEIL.from), 0).div(-VEIL.over)).oneMinus();
    return f1(min(d.mul(d).negate().exp().oneMinus(), beyond.mul(VEIL.more).add(VEIL.least)));
  }

  veil(at: F3): F3 {
    const way = normalize(at.sub(cameraPosition));
    return f3(mix(f3(this.lee), f3(this.haze), sunward(f1(dot(way, this.sun)))));
  }

  tones(c: V): { dim: V; sun: V } {
    const [sun, sky, under] = [this.light.value, this.sky.value, this.bounce.value];
    return {
      dim: [
        c[0] * (sky.x * 0.8 + under.x * 0.3),
        c[1] * (sky.y * 0.8 + under.y * 0.3),
        c[2] * (sky.z * 0.8 + under.z * 0.3),
      ],
      sun: [c[0] * sun.x, c[1] * sun.y, c[2] * sun.z],
    };
  }

  facing(face: number, lit: number): number {
    return lit * (0.34 + 0.66 * clamp(0.5 + 0.62 * face, 0, 1));
  }

  fog(): Node<"vec4"> {
    return vec4(
      mix(output.xyz, this.veil(f3(positionWorld)), this.fade(f3(positionWorld))),
      output.w,
    ) as unknown as Node<"vec4">;
  }
}

export const HAZY = 0.4;
export function pierce(m: NodeMaterial, share: number | F1): void {
  const thick = m.setupFog.bind(m) as (b: NodeBuilder, out: Node) => Node;
  m.setupFog = ((b: NodeBuilder, out: Node) =>
    mix(out as F4, thick(b, out) as F4, share)) as unknown as typeof m.setupFog;
}

export class Sides {
  private readonly first = uniform(new Vector3());
  private readonly second = uniform(new Vector3());
  private shots: readonly V[] = [];

  constructor() {
    this.face(0);
  }

  face(team: number): void {
    const [own, foe] = TEAM.map((t) => lin(t.shot)) as [V, V];
    this.shots = team === 0 ? [own, foe] : [foe, own];
    this.first.value.set(...this.shots[0]!);
    this.second.value.set(...this.shots[1]!);
  }

  rgb(team: number): V {
    return this.shots[team]!;
  }

  tone(team: number, k = 1, white = 0): V {
    return [-1 - team, k, white];
  }

  read(c: F3): F3 {
    const team = either3(c.x.greaterThan(-1.5), this.first, this.second);
    return either3(c.x.lessThan(0), mix(team, vec3(1, 0.94, 0.82), c.z).mul(c.y), c);
  }
}

export function flame(t: F1): F3 {
  const p = t.mul(t).mul(t).mul(9);
  const glow = smoothstep(0.2, 0.52, t);
  return f3(
    vec3(
      p.add(glow.mul(0.82)),
      p
        .mul(0.6)
        .mul(smoothstep(0.15, 0.75, t))
        .add(glow.mul(0.2)),
      p
        .mul(0.3)
        .mul(smoothstep(0.45, 1, t))
        .add(glow.mul(0.012)),
    ),
  );
}

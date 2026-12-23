import { Color, Vector3 } from "three/webgpu";
import { cameraPosition, dot, exp, float, mix, smoothstep, uniform, vec3 } from "three/tsl";
import { type F1, type F3, either3, f1, f3 } from "./node.ts";
import type { SkyLook } from "./sky.ts";

export type V = [number, number, number];

export const lin = (hex: number): V => {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
};

const vec = (v: V): Vector3 => new Vector3(...v);
const gain = (v: V, k: number): V => [v[0] * k, v[1] * k, v[2] * k];

export class Air {
  readonly dir: V;
  readonly sun;
  readonly light;
  readonly sky;
  readonly bounce;
  readonly haze;
  readonly thick: number;

  constructor(look: SkyLook) {
    const d = new Vector3(...look.sunDir).normalize();
    const [mid, haze, ground] = [lin(look.mid), lin(look.haze), lin(look.ground)];
    this.dir = [d.x, d.y, d.z];
    this.sun = uniform(d);
    this.light = uniform(vec(gain(lin(look.sun), look.sunPower / Math.PI)));
    this.sky = uniform(vec([0, 1, 2].map((i) => (mid[i]! * 0.6 + haze[i]! * 0.4) * 0.5 + (mid[i]! * look.ambient) / Math.PI) as V));
    this.bounce = uniform(vec(gain(ground, 0.22)));
    this.haze = uniform(vec([0, 1, 2].map((i) => haze[i]! + (mid[i]! - haze[i]!) * 0.35) as V));
    this.thick = 1.15 / look.fogFar;
  }

  fade(at: F3): F1 {
    const d = f1(cameraPosition.distance(at)).mul(this.thick);
    return f1(float(1).sub(exp(d.mul(d).negate())));
  }
}

const OWN = lin(0xff8a0c);
const FOE = lin(0xe8124a);

export class Sides {
  private readonly first = uniform(vec(OWN));
  private readonly second = uniform(vec(FOE));
  private own = 0;

  face(team: number): void {
    this.own = team;
    this.first.value.set(...(team === 0 ? OWN : FOE));
    this.second.value.set(...(team === 0 ? FOE : OWN));
  }

  rgb(team: number): V {
    return team === this.own ? OWN : FOE;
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
  return f3(vec3(
    p.add(glow.mul(0.82)),
    p.mul(0.6).mul(smoothstep(0.15, 0.75, t)).add(glow.mul(0.2)),
    p.mul(0.3).mul(smoothstep(0.45, 1, t)).add(glow.mul(0.012)),
  ));
}

export const share = (a: F3, b: F3): F1 => f1(dot(a, b));

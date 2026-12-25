import {
  Break,
  Fn,
  If,
  Loop,
  cameraPosition,
  float,
  length,
  log2,
  max,
  mix,
  normalize,
  positionWorld,
  texture,
  uniform,
  vec2,
  vec4,
} from "three/tsl";
import type { BufferGeometry, Texture } from "three/webgpu";
import { Mirror, f1, f2, f4, type F1, type F2, type F4 } from "#/render/index.ts";
import { PLANE, charted } from "./chart.ts";
import { SIZE, type Soil } from "./loam.ts";
import { poolsOf } from "./shore.ts";
import { SITE } from "./site.ts";

export function raisedFirst(ground: BufferGeometry): number {
  const index = ground.index!.array;
  const heights = ground.attributes["position"]!;
  const [raised, flat]: [number[], number[]] = [[], []];
  for (let i = 0; i < index.length; i += 3) {
    const face = [index[i]!, index[i + 1]!, index[i + 2]!];
    (face.some((v) => heights.getY(v) > 0) ? raised : flat).push(...face);
  }
  index.set([...raised, ...flat]);
  return raised.length;
}

const LAYERS = [
  { tile: 131, turn: 0.4, way: [0.7, 0.45] },
  { tile: 83, turn: 2.1, way: [-0.5, 0.6] },
] as const;
const SMOOTHED = 4;
const STEEP = 0.2;
const DRY = 0.02;

const PACES = 11;
const MIRRORED = 0.5;

export class Water {
  readonly mirror: Mirror;
  private readonly clock = uniform(0);
  private readonly maps: Record<"loam" | "chart", Texture>;

  constructor(maps: Record<"loam" | "chart", Texture>, soil: Soil, site: Uint8Array) {
    this.maps = maps;
    this.mirror = new Mirror(poolsOf(site, soil));
  }

  drift(seconds: number): void {
    this.clock.value = seconds;
  }

  ripples(at: F2, grain: F2, wet: F1, gust: F1): F2 {
    return f2(
      Fn(() => {
        const slope = vec2(0, 0).toVar();
        const wide = f1(max(grain.x, grain.y).toVar());
        If(wet.greaterThan(DRY), () => {
          for (const { tile, turn, way } of LAYERS) {
            const [c, s] = [Math.cos(turn), Math.sin(turn)];
            const p = f2(at.add(vec2(...way).mul(this.clock)).div(tile));
            const spot = vec2(p.x.mul(c).sub(p.y.mul(s)), p.x.mul(s).add(p.y.mul(c)));
            const level = max(log2(wide.mul(SIZE / tile)), SMOOTHED);
            const n = f2(
              f4(texture(this.maps.loam, spot, level))
                .xy.mul(2)
                .sub(1)
                .toVar(),
            );
            slope.addAssign(vec2(n.x.mul(c).add(n.y.mul(s)), n.y.mul(c).sub(n.x.mul(s))));
          }
          slope.mulAssign(mix(float(0.8), float(1.8), gust).mul(STEEP));
        });
        return slope;
      })(),
    );
  }

  private standing(at: F2, sway: F1): F4 {
    const { chart } = this.maps;
    const seen = vec4(0, 0, 0, 0).toVar();
    const eye = normalize(positionWorld.sub(cameraPosition)).toVar();
    const flat = length(eye.xz).toVar();
    const way = eye.xz.div(flat).toVar();
    const climb = eye.y.negate().div(flat).mul(sway).toVar();
    const gone = float(1.5).toVar();
    Loop(PACES, () => {
      const there = f2(at.add(way.mul(gone)));
      const s = charted(chart, there, PLANE.heights).level(0).toVar();
      If(s.x.mul(SITE.tall).greaterThan(climb.mul(gone).add(0.4)), () => {
        const hue = f4(charted(chart, there, PLANE.hues).level(0));
        seen.assign(vec4(hue.rgb.mul(hue.rgb).mul(MIRRORED), hue.a.mul(0.86)));
        Break();
      });
      gone.addAssign(max(s.y.mul(SITE.gap), 2));
    });
    return f4(seen);
  }

  seen(at: F2, wet: F1, sway: F1, ripple: F2): F4 {
    const { mirror } = this;
    return f4(
      Fn(() => {
        const seen = vec4(0, 0, 0, 0).toVar();
        const stand = (): void => void seen.assign(this.standing(at, sway));
        If(wet.greaterThan(DRY), () => {
          if (!mirror.pools.length) stand();
          else If(mirror.shown, () => void seen.assign(mirror.along(ripple))).Else(stand);
        });
        return seen;
      })(),
    );
  }
}

import {
  Break,
  Fn,
  If,
  Loop,
  cameraPosition,
  float,
  length,
  max,
  min,
  mix,
  normalWorldGeometry,
  normalize,
  positionWorld,
  smoothstep,
  texture,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapNearestFilter,
  NodeMaterial,
  type Node,
  type Texture,
} from "three/webgpu";
import { f1, f2, f3, f4, type F1, type F2, type F3, type F4 } from "#/render/index.ts";
import type { Daylight } from "./daylight.ts";
import { docks, wharf } from "./dockfloor.ts";
import { worn } from "./ground.ts";
import { base, tint, type Field, type Lay, type SoilLook } from "./lay.ts";
import { TILE, type Soil } from "./loam.ts";
import { saltworks } from "./saltworks.ts";
import { SITE } from "./site.ts";

const TURN = [0.8, 0.6] as const;
const FINER = 7.3;
const HEIGHTS = 2;

export class Chart extends DataArrayTexture {
  private sent = false;

  constructor(site: Uint8Array) {
    super(site as Uint8Array<ArrayBuffer>, SITE.cells, SITE.cells, SITE.layers);
    this.minFilter = LinearMipmapNearestFilter;
    this.magFilter = LinearFilter;
    this.generateMipmaps = true;
    this.anisotropy = 4;
    this.needsUpdate = true;
    this.onUpdate = () => void (this.sent = true);
  }

  resend(): void {
    if (this.sent) this.addLayerUpdate(HEIGHTS);
    this.needsUpdate = true;
  }
}

const PACES = 11;
const MIRRORED = 0.5;
const placeOf = (at: F2): F2 => f2(min(max(at.div(SITE.side).add(0.5), 0), 1));
type Layered = { depth(n: number): F4 & { level(n: number): F4 } };

const standing = (map: Texture, at: F2, wet: F1, sway: F1): F4 =>
  f4(
    Fn(() => {
      const seen = vec4(0, 0, 0, 0).toVar();
      If(wet.greaterThan(0.02), () => {
        const eye = normalize(positionWorld.sub(cameraPosition)).toVar();
        const flat = length(eye.xz).toVar();
        const way = eye.xz.div(flat).toVar();
        const climb = eye.y.negate().div(flat).mul(sway).toVar();
        const gone = float(1.5).toVar();
        Loop(PACES, () => {
          const s = (texture(map, placeOf(f2(at.add(way.mul(gone))))) as unknown as Layered)
            .depth(2)
            .level(0)
            .toVar();
          If(s.x.mul(SITE.tall).greaterThan(climb.mul(gone).add(0.4)), () => {
            const hue = (texture(map, placeOf(f2(at.add(way.mul(gone))))) as unknown as Layered)
              .depth(3)
              .level(0).rgb;
            seen.assign(vec4(hue.mul(hue).mul(MIRRORED), 0.86));
            Break();
          });
          gone.addAssign(max(s.y.mul(SITE.gap), 2));
        });
      });
      return seen;
    })(),
  );

const pooled = (hex: number, col: F3, wide: F4, fine: F4): Lay => {
  const flat = smoothstep(1.4, 0.2, positionWorld.y);
  const level = wide.w.add(fine.z.sub(0.5).mul(0.012));
  const pool = f1(smoothstep(0.655, 0.662, level).mul(flat));
  const damp = f3(col.mul(float(1).sub(smoothstep(0.6, 0.655, level).mul(flat).mul(0.14))));
  return {
    color: f3(mix(damp, tint(hex), pool.mul(0.86))),
    rough: f1(mix(float(0.94), float(0.56), pool)),
    plates: f1(pool.oneMinus()),
  };
};

const across = (n: F1): F1 => f1(n.sub(0.5).mul(2 * SITE.reach));

const laid = (o: SoilLook, g: Field, deck: F4 | null): Lay =>
  o.kind === "crust"
    ? saltworks(o, g)
    : o.kind === "slab"
      ? deck
        ? wharf(o, g, across(f1(deck.z)))
        : docks(o, g)
      : pooled(o.pool, base(o, g), g.wide, g.fine);

export function soilMaterial(
  maps: Record<"loam" | "chart", Texture>,
  o: SoilLook,
  day: Daylight,
  whole?: Node<"bool">,
): NodeMaterial {
  const at = f2(positionWorld.xz);
  const away = f1(cameraPosition.distance(positionWorld));
  const tile = TILE[o.kind as Soil];
  const [c, s] = TURN;
  const wide = f4(texture(maps.loam, at.div(tile)));
  const fine = f4(
    texture(
      maps.loam,
      vec2(at.x.mul(c).sub(at.y.mul(s)), at.x.mul(s).add(at.y.mul(c))).mul(FINER / tile),
    ),
  );
  const near = f1(smoothstep(190, 40, away));
  const tone = f1(wide.z.add(fine.z.sub(0.5).mul(near).mul(0.4)));
  const read = (layer: number): F4 =>
    (texture(maps.chart, placeOf(at)) as unknown as Layered).depth(layer);
  const [shape, lie] = [read(0), read(1)];
  const shore = f1(
    shape.x
      .sub(0.5)
      .mul(2 * SITE.reach)
      .add(wide.z.sub(0.5).mul(1.8))
      .add(fine.z.sub(0.5).mul(near).mul(1.1)),
  );
  const deck = whole ? read(2) : null;
  const { color, rough, plates, lean, mirror, sway } = laid(
    o,
    { at, away, near, wide, fine, tone, shape, lie, shore },
    deck,
  );
  const crowded = f1(deck ? deck.w : lie.z);
  const slope = (n: F4): F2 => f2(n.xy.mul(2).sub(1));
  const a = slope(wide),
    b = slope(fine);
  const tilt = f2(
    a
      .add(vec2(b.x.mul(c).add(b.y.mul(s)), b.y.mul(c).sub(b.x.mul(s))).mul(near.mul(0.5)))
      .mul(o.relief)
      .mul(plates),
  );
  const all = lean ? f2(tilt.add(lean)) : tilt;
  const normal = f3(normalize(normalWorldGeometry.add(vec3(all.x, 0, all.y))));
  const m = new NodeMaterial();
  if (whole) m.maskNode = whole;
  return worn(
    m,
    day.on({
      color: f3(color.mul(crowded.mul(crowded).mul(0.42).oneMinus())),
      rough,
      normal,
      ...(mirror && sway && { metal: mirror, before: standing(maps.chart, at, mirror, sway) }),
    }),
    normal,
  );
}

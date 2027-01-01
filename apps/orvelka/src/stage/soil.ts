import {
  cameraPosition,
  float,
  fwidth,
  normalWorldGeometry,
  normalize,
  positionWorld,
  smoothstep,
  texture,
  vec2,
  vec3,
} from "three/tsl";
import { NodeMaterial, type Node, type Texture } from "three/webgpu";
import { either, f1, f2, f3, f4, type F1, type F2, type F4 } from "#/render/index.ts";
import { PLANE, charted } from "./chart.ts";
import type { Daylight } from "./daylight.ts";
import { docks, wharf } from "./dockfloor.ts";
import { worn } from "./ground.ts";
import type { Field, Lay, SoilLook } from "./lay.ts";
import { TILE, type Soil } from "./loam.ts";
import { mudflat } from "./mudflat.ts";
import { saltworks } from "./saltworks.ts";
import { SITE } from "./site.ts";
import type { Water } from "./water.ts";

const TURN = [0.8, 0.6] as const;
const FINER = 7.3;
const CLEARER = 1.35;

const across = (n: F1): F1 => f1(n.sub(0.5).mul(2 * SITE.reach));

const laid = (o: SoilLook, g: Field, deck: F4 | null): Lay =>
  o.kind === "crust"
    ? saltworks(o, g)
    : o.kind === "slab"
      ? deck
        ? wharf(o, g, across(f1(deck.z)))
        : docks(o, g)
      : mudflat(o, g);

export function soilMaterial(
  maps: Record<"loam" | "chart", Texture>,
  o: SoilLook,
  day: Daylight,
  water: Water,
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
  const [shape, lie] = [charted(maps.chart, at, PLANE.shape), charted(maps.chart, at, PLANE.lie)];
  const shore = f1(
    shape.x
      .sub(0.5)
      .mul(2 * SITE.reach)
      .add(wide.z.sub(0.5).mul(1.8))
      .add(fine.z.sub(0.5).mul(near).mul(1.1)),
  );
  const deck = whole ? charted(maps.chart, at, PLANE.heights) : null;
  const grain = f2(fwidth(at));
  const ripples = (wet: F1, gust: F1): F2 => water.ripples(at, grain, wet, gust);
  const { color, rough, plates, lean, mirror, sway, ripple } = laid(
    o,
    { at, away, near, wide, fine, tone, shape, lie, shore, ripples },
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
      ...(mirror &&
        sway &&
        ripple && {
          metal: f1(mirror.mul(either(water.mirror.shown, float(CLEARER), float(1)))),
          before: water.seen(at, mirror, sway, ripple),
        }),
    }),
    normal,
  );
}

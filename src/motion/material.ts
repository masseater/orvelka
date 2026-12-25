import {
  abs,
  attribute,
  clamp,
  dFdx,
  dFdy,
  dot,
  float,
  length,
  max,
  min,
  mix,
  normalGeometry,
  normalView,
  normalViewGeometry,
  normalWorld,
  normalize,
  positionGeometry,
  positionView,
  positionViewDirection,
  positionWorld,
  pow,
  smoothstep,
  step,
  texture,
  uniform,
  vec3,
} from "three/tsl";
import {
  Color,
  MeshPhysicalNodeMaterial,
  Vector3,
  type BufferGeometry,
  type Node,
  type Texture,
} from "three/webgpu";
import type { Sheet } from "#/mech/index.ts";
import { grainTexture } from "#/render/index.ts";
import { decalTexture } from "./decals.ts";

export interface MechUniforms {
  heat: { value: number };
  flash: { value: number };
  tint: { value: import("three").Color };
  burst: { value: number };
  side: { value: import("three").Color };
  damage: { value: number };
  dust: { value: number };
  alt: { value: Vector3 };
  wash: { value: Vector3 };
  keep: { value: number };
  swap: { value: number };
  ink: { value: number };
  wound: { value: Vector3 };
}

export const prismatic = (g: BufferGeometry): boolean => {
  const paint = g.getAttribute("aColor");
  for (let i = 0; i < paint.count; i++) if (paint.getW(i) > 0) return true;
  return false;
};

export function mechMaterial(
  sheet: Sheet | null = null,
  lamp = 1,
  glassy = false,
): { material: MeshPhysicalNodeMaterial; uniforms: MechUniforms } {
  const m = new MeshPhysicalNodeMaterial();
  const heat = uniform(0.15);
  const flash = uniform(0);
  const burst = uniform(0);
  const damage = uniform(0);
  const dust = uniform(1);
  const tint = uniform(new Color(0xffb03a));
  const side = uniform(new Color(0.2, 0.2, 0.19));
  const alt = uniform(new Vector3(1, 1, 1));
  const wash = uniform(new Vector3(1, 1, 1));
  const keep = uniform(0);
  const swap = uniform(0);
  const ink = uniform(0);
  const wound = uniform(new Vector3());
  const paintIn = attribute("aColor", "vec4") as unknown as Node<"vec4">;
  const own = paintIn.xyz as unknown as Node<"vec3">;
  const surf = attribute("aSurf", "vec4") as unknown as Node<"vec4">;
  const look = attribute("aLook", "vec4") as unknown as Node<"vec4">;
  const prism = step(0.2, paintIn.w);
  const cut = <T extends Node>(plain: T, gem: () => Node): T =>
    (glassy
      ? mix(plain as unknown as Node<"vec3">, gem() as Node<"vec3">, prism)
      : plain) as unknown as T;
  const luma = vec3(0.3, 0.55, 0.15);
  const top = max(own.x, max(own.y, own.z));
  const sat = top.sub(min(own.x, min(own.y, own.z))).div(max(top, 0.001));
  const spun = mix((wash as unknown as Node<"vec3">).mul(dot(own, luma).add(0.02)), own, keep);
  const other = mix(own.mul(alt as unknown as Node<"vec3">), spun, smoothstep(0.4, 0.62, sat));
  const glow = surf.z.mul(lamp);
  const base = mix(
    own,
    other,
    swap.mul(float(1).sub(clamp(glow, 0, 1))),
  ) as unknown as Node<"vec3">;
  const p = positionGeometry;
  const rough = surf.x;
  const metal = surf.y;
  const tone = surf.w;
  const ao = cut(look.x as unknown as Node<"float">, () => float(1));
  const ridge = look.y;
  const paint = float(1).sub(metal);

  const n = abs(normalGeometry);
  const alongX = step(max(n.y, n.z), n.x);
  const alongY = step(n.z, n.y).mul(float(1).sub(alongX));
  const lay = (v: Node<"vec3">): Node<"vec2"> =>
    mix(mix(v.xy, v.xz, alongY), v.zy, alongX) as unknown as Node<"vec2">;
  const uvp = lay(p);
  const gx = lay(dFdx(p) as unknown as Node<"vec3">);
  const gy = lay(dFdy(p) as unknown as Node<"vec3">);
  const tex = grainTexture();
  const at = (k: number, shift: number): Node<"vec4"> =>
    (
      texture(tex, uvp.mul(k).add(shift)) as unknown as {
        grad(a: unknown, b: unknown): Node<"vec4">;
      }
    ).grad(gx.mul(k), gy.mul(k));
  const wide = at(0.085, 0.31);
  const near = at(0.31, 0);
  const cloud = wide.x;
  const grain = near.y;
  const flake = near.w.mul(0.62).add(wide.w.mul(0.38));

  const crease = smoothstep(0.62, 0.16, ao);
  const down = clamp(float(1).sub(p.y.div(9)), 0, 1).mul(dust);
  const hard = smoothstep(0.75, 0.69, rough).mul(
    mix(float(0.18), float(1), smoothstep(0.03, 0.16, dot(own, luma))),
  );
  const chip = smoothstep(0.665, 0.69, flake.add(damage.mul(0.14)).add(down.mul(0.05)))
    .mul(ridge)
    .mul(smoothstep(0.2, 0.05, metal))
    .mul(hard);
  const scratch = near.z
    .mul(smoothstep(0.42, 0.7, wide.w.add(damage.mul(0.25))))
    .mul(paint)
    .mul(mix(float(0.16), float(0.75), damage))
    .mul(hard);
  const low = clamp(float(1).sub(p.y.div(4.6)), 0, 1).mul(dust);
  const film = low
    .mul(low)
    .mul(smoothstep(0.2, 0.85, cloud.mul(0.6).add(flake.mul(0.4))))
    .mul(0.26)
    .add(
      smoothstep(0.72, 0.98, normalGeometry.y)
        .mul(smoothstep(0.45, 0.8, cloud))
        .mul(dust)
        .mul(0.1),
    );
  const soot = smoothstep(0.66, 0.36, cloud).mul(damage).mul(0.55);

  let c: Node<"vec3"> = base
    .mul(mix(float(0.93), float(1.05), tone))
    .mul(mix(float(0.965), float(1.035), cloud)) as unknown as Node<"vec3">;
  const stuck = texture(decalTexture(sheet) as Texture, look.zw) as unknown as Node<"vec4">;
  const worn = step(0.0005, look.z).mul(float(1).sub(smoothstep(0.675, 0.7, flake).mul(0.45)));
  c = c
    .mul(float(1).sub(stuck.w.mul(worn)))
    .add(stuck.xyz.mul(worn).mul(mix(float(0.93), float(1.05), tone))) as unknown as Node<"vec3">;
  c = mix(c, c.mul(1.12).add(0.035), ridge.mul(paint).mul(0.55)) as unknown as Node<"vec3">;
  c = c.mul(clamp(normalWorld.y, -0.6, 1).mul(0.17).add(0.95)) as unknown as Node<"vec3">;
  c = c.mul(mix(vec3(1, 1, 1), vec3(0.34, 0.29, 0.28), crease)) as unknown as Node<"vec3">;
  c = c.mul(
    mix(
      vec3(1, 1, 1),
      vec3(0.8, 0.74, 0.68),
      smoothstep(0.95, 0.5, ao)
        .mul(smoothstep(0.35, 0.75, flake))
        .mul(0.6)
        .mul(dust),
    ),
  ) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.55, 0.46, 0.36), film) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.05, 0.045, 0.045), soot) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.3, 0.29, 0.285), max(chip.mul(0.8), scratch)) as unknown as Node<"vec3">;

  const lit = clamp(glow, 0, 1);
  if (glassy) {
    const ray = positionViewDirection.negate();
    const once = normalize(ray.sub(normalViewGeometry.mul(1.4)));
    const through = once.mul(dot(once, ray)).mul(2).sub(ray);
    const lens = normalize(through.sub(ray).add(normalViewGeometry.mul(0.06)));
    m.normalNode = normalize(mix(normalView, lens, prism)) as unknown as Node<"vec3">;
  }
  m.aoNode = ao;
  m.roughnessNode = cut(
    clamp(
      rough
        .add(cloud.sub(0.5).mul(0.14))
        .add(grain.sub(0.5).mul(mix(float(0.05), float(0.16), metal)))
        .add(film.mul(0.9))
        .add(crease.mul(0.2))
        .add(soot.mul(0.5)),
      0.14,
      1,
    ),
    () => rough.add(grain.mul(0.05)),
  );
  m.metalnessNode = clamp(max(metal, max(chip.mul(0.8), scratch.mul(0.5))).sub(film), 0, 1);
  m.clearcoatNode = smoothstep(0.62, 0.42, rough)
    .mul(cut(paint, () => float(1)))
    .mul(float(1).sub(max(film.mul(2.4), max(chip, soot))))
    .mul(float(1).sub(crease))
    .mul(cut(float(0.75), () => float(1)));
  m.clearcoatRoughnessNode = cut(
    clamp(cloud.sub(0.5).mul(0.16).add(0.24).add(grain.mul(0.06)), 0.05, 0.6),
    () => float(0.08),
  );

  const facing = clamp(dot(normalView, positionViewDirection), 0, 1);
  const away = length(positionView);
  const afar = smoothstep(80, 190, away);
  const dark = smoothstep(0.03, 0.4, dot(base, luma));
  const lift = mix(float(0.05), mix(float(0.55), float(0.18), dark), smoothstep(46, 135, away));
  const pale = smoothstep(0.12, 0.45, dot(base, luma)).mul(ink);
  const edge = smoothstep(0.62, 0.2, facing)
    .mul(mix(float(0.35), float(0.92), smoothstep(45, 120, away)))
    .mul(pale);
  m.colorNode = mix(
    mix(c, vec3(0.045, 0.012, 0.04), edge),
    vec3(0.02, 0.02, 0.02),
    lit,
  ) as unknown as Node<"vec3">;
  const heatPart = smoothstep(1.5, 1.6, glow);
  const eyePart = lit.sub(heatPart);
  const hot = mix(vec3(0.9, 0.16, 0.02), vec3(1.4, 0.95, 0.5), heat).mul(heat.mul(5).add(0.12));
  let shine = cut(base, () => {
    const front = clamp(dot(normalViewGeometry, positionViewDirection), 0, 1);
    return mix(vec3(0.5, 0.17, 0.02), vec3(0.72, 0.42, 0.14), smoothstep(0.5, 0.92, front)).add(
      vec3(0.55, 0.42, 0.24).mul(pow(front, 28)),
    );
  })
    .mul(eyePart)
    .mul(3.2)
    .add(hot.mul(heatPart));
  if (glassy)
    shine = shine.add(
      mix(base.mul(0.05), vec3(1.35, 0.62, 0.16), look.x.mul(look.x))
        .mul(prism)
        .mul(float(1).sub(lit)),
    );
  const struck = vec3(1, 0.86, 0.62)
    .mul(flash)
    .mul(
      mix(float(0.06), float(0.34), smoothstep(0.35, 0.95, facing)).mul(
        smoothstep(6.5, 1, length(positionWorld.sub(wound))),
      ),
    );
  const blaze = vec3(tint as unknown as Node<"vec3">)
    .mul(pow(float(1).sub(facing), 3))
    .mul(burst)
    .mul(1.5);
  const raise = c
    .mul(lift)
    .mul(ao)
    .mul(float(1).sub(lit))
    .mul(paint)
    .mul(float(1).sub(max(edge, pale.mul(0.7))));
  const rim = vec3(side as unknown as Node<"vec3">)
    .mul(
      pow(float(1).sub(facing), mix(float(3), float(1.9), afar))
        .mul(mix(float(0.6), float(1.35), afar))
        .mul(float(1).sub(pale)),
    )
    .mul(clamp(normalWorld.y.mul(0.6).add(0.6), 0, 1))
    .mul(ao);
  const sheen = vec3(0.62, 0.8, 1)
    .mul(pow(clamp(dot(normalView, normalize(vec3(-0.45, 0.72, 0.53))), 0, 1), 2.4))
    .mul(mix(float(0.12), float(0), max(dark, smoothstep(45, 95, away))))
    .mul(float(1).sub(lit))
    .mul(ao);
  m.emissiveNode = shine
    .add(struck)
    .add(blaze)
    .add(raise)
    .add(rim)
    .add(sheen) as unknown as Node<"vec3">;
  return {
    material: m,
    uniforms: {
      heat,
      flash,
      tint,
      burst,
      damage,
      dust,
      side,
      alt,
      wash,
      keep,
      swap,
      ink,
      wound,
    } as unknown as MechUniforms,
  };
}

import { BackSide, Color, GreaterDepth, MeshBasicNodeMaterial, MeshPhysicalNodeMaterial, type Node, type Texture, Vector3 } from "three/webgpu";
import {
  abs, attribute, cameraPosition, clamp, dFdx, dFdy, dot, float, length, max, min, mix, modelWorldMatrixInverse, normalGeometry, normalLocal, normalView, normalWorld, normalize, positionGeometry, positionLocal, positionView, positionViewDirection, positionWorld, pow, screenCoordinate, smoothstep, step, texture, uniform, vec2, vec3, vec4,
} from "three/tsl";
import type { Sheet } from "../mech/sheet.ts";
import { decalTexture } from "./decals.ts";
import { grainTexture } from "./grain.ts";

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
  trace: { value: Color };
}

export function mechMaterial(sheet: Sheet | null = null, lamp = 1): { material: MeshPhysicalNodeMaterial; uniforms: MechUniforms } {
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
  const trace = uniform(new Color(0x1c0a1b));
  const paintIn = attribute("aColor", "vec4") as unknown as Node<"vec4">;
  const own = paintIn.xyz as unknown as Node<"vec3">;
  const kind = paintIn.w.mul(8);
  const like = (k: number): Node<"float"> => step(abs(kind.sub(k)), 0.4) as unknown as Node<"float">;
  const surf = attribute("aSurf", "vec4") as unknown as Node<"vec4">;
  const look = attribute("aLook", "vec4") as unknown as Node<"vec4">;
  const luma = vec3(0.3, 0.55, 0.15);
  const top = max(own.x, max(own.y, own.z));
  const sat = top.sub(min(own.x, min(own.y, own.z))).div(max(top, 0.001));
  const spun = mix((wash as unknown as Node<"vec3">).mul(dot(own, luma).add(0.02)), own, keep);
  const other = mix(own.mul(alt as unknown as Node<"vec3">), spun, smoothstep(0.4, 0.62, sat));
  const glow = surf.z.mul(lamp);
  const base = mix(own, other, swap.mul(float(1).sub(clamp(glow, 0, 1)))) as unknown as Node<"vec3">;
  const p = positionGeometry;
  const rough = surf.x;
  const metal = surf.y;
  const tone = surf.w;
  const ao = look.x;
  const ridge = look.y;
  const paint = float(1).sub(metal);

  const n = abs(normalGeometry);
  const alongX = step(max(n.y, n.z), n.x);
  const alongY = step(n.z, n.y).mul(float(1).sub(alongX));
  const lay = (v: Node<"vec3">): Node<"vec2"> => mix(mix(v.xy, v.xz, alongY), v.zy, alongX) as unknown as Node<"vec2">;
  const uvp = lay(p);
  const gx = lay(dFdx(p) as unknown as Node<"vec3">);
  const gy = lay(dFdy(p) as unknown as Node<"vec3">);
  const tex = grainTexture();
  const at = (k: number, shift: number): Node<"vec4"> => (texture(tex, uvp.mul(k).add(shift)) as unknown as { grad(a: unknown, b: unknown): Node<"vec4"> }).grad(gx.mul(k), gy.mul(k));
  const wide = at(0.085, 0.31);
  const near = at(0.31, 0);
  const cloud = wide.x;
  const grain = near.y;
  const flake = near.w.mul(0.62).add(wide.w.mul(0.38));

  const deck = like(1);
  const cloth = like(2);
  const cast = like(3);
  const wood = max(deck, like(4));
  const sheath = like(5);
  const run = uvp.x.div(0.17);
  const plank = run.floor();
  const hash = (v: Node<"float">): Node<"float"> => v.mul(12.9898).sin().mul(43758.5453).fract() as unknown as Node<"float">;
  const wide1 = abs(gx.x).add(abs(gy.x)).div(0.17);
  const butt = uvp.y.div(2.3).add(hash(plank));
  const wide2 = abs(gx.y).add(abs(gy.y)).div(2.3);
  const seam = max(smoothstep(float(0.86).sub(wide1.mul(1.4)), 0.88, abs(run.fract().sub(0.5)).mul(2)), smoothstep(float(0.985).sub(wide2.mul(1.4)), 0.986, abs(butt.fract().sub(0.5)).mul(2))).mul(clamp(float(1.25).sub(wide1.mul(1.2)), 0, 1)).mul(deck);
  const fibre = (texture(tex, uvp.mul(vec2(1.9, 0.16)).add(plank.mul(0.137))) as unknown as { grad(a: unknown, b: unknown): Node<"vec4"> }).grad(gx.mul(vec2(1.9, 0.16)), gy.mul(vec2(1.9, 0.16)));
  const board = mix(float(0.78), float(1.16), hash(plank.add(butt.floor().mul(7)))).mul(mix(float(0.72), float(1.2), fibre.x)).mul(mix(float(1), float(0.16), seam));
  const weave = wide.x.mul(0.5).add(fibre.y.mul(0.5));

  const tier = uvp.y.div(0.42);
  const leaf = uvp.x.div(1.15).add(tier.floor().mul(0.5));
  const lot = hash(leaf.floor().add(tier.floor().mul(17)));
  const wide3 = abs(gx.x).add(abs(gy.x)).div(1.15);
  const wide4 = abs(gx.y).add(abs(gy.y)).div(0.42);
  const lap = max(smoothstep(float(0.968).sub(wide3.mul(1.4)), 0.98, abs(leaf.fract().sub(0.5)).mul(2)), smoothstep(float(0.93).sub(wide4.mul(1.4)), 0.96, abs(tier.fract().sub(0.5)).mul(2))).mul(clamp(float(1.2).sub(wide4.mul(1.6)), 0, 1)).mul(sheath);
  const streak = (texture(tex, uvp.mul(vec2(0.55, 0.07)).add(0.4)) as unknown as { grad(a: unknown, b: unknown): Node<"vec4"> }).grad(gx.mul(vec2(0.55, 0.07)), gy.mul(vec2(0.55, 0.07)));
  const patina = smoothstep(0.5, 0.72, cloud.mul(0.44).add(streak.x.mul(0.44)).add(lot.mul(0.08)).add(float(1).sub(ao).mul(0.12))).mul(sheath);

  const crease = smoothstep(0.62, 0.16, ao);
  const down = clamp(float(1).sub(p.y.div(9)), 0, 1).mul(dust);
  const chip = smoothstep(0.665, 0.69, flake.add(damage.mul(0.14)).add(down.mul(0.05))).mul(ridge).mul(smoothstep(0.2, 0.05, metal)).mul(float(1).sub(max(wood, cloth)));
  const scratch = near.z.mul(smoothstep(0.42, 0.7, wide.w.add(damage.mul(0.25)))).mul(paint).mul(mix(float(0.16), float(0.75), damage)).mul(float(1).sub(max(wood, cloth)));
  const low = clamp(float(1).sub(p.y.div(4.6)), 0, 1).mul(dust);
  const film = low.mul(low).mul(smoothstep(0.2, 0.85, cloud.mul(0.6).add(flake.mul(0.4)))).mul(0.26).add(smoothstep(0.72, 0.98, normalGeometry.y).mul(smoothstep(0.45, 0.8, cloud)).mul(dust).mul(0.1));
  const soot = smoothstep(0.66, 0.36, cloud).mul(damage).mul(0.55);

  let c: Node<"vec3"> = base.mul(mix(float(0.93), float(1.05), tone)).mul(mix(float(0.965), float(1.035), cloud)) as unknown as Node<"vec3">;
  c = c.mul(mix(float(1), board, wood)).mul(mix(float(1), mix(float(0.9), float(1.07), weave), cloth)).mul(mix(float(1), mix(float(0.8), float(1.12), near.w), cast)) as unknown as Node<"vec3">;
  c = c.mul(mix(float(1), mix(float(0.8), float(1.12), lot).mul(mix(float(1.04), float(0.86), smoothstep(0.35, 0.75, flake))), sheath)) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.21, 0.43, 0.36).mul(mix(float(0.8), float(1.15), near.w)), patina.mul(0.72)).mul(float(1).sub(lap.mul(0.26))) as unknown as Node<"vec3">;
  const stuck = texture(decalTexture(sheet) as Texture, look.zw) as unknown as Node<"vec4">;
  const worn = step(0.0005, look.z).mul(float(1).sub(smoothstep(0.675, 0.7, flake).mul(0.75)));
  c = c.mul(float(1).sub(stuck.w.mul(worn))).add(stuck.xyz.mul(worn).mul(mix(float(0.93), float(1.05), tone))) as unknown as Node<"vec3">;
  c = mix(c, c.mul(1.12).add(0.035), ridge.mul(paint).mul(0.55)) as unknown as Node<"vec3">;
  c = c.mul(clamp(normalWorld.y, -0.6, 1).mul(0.17).add(0.95)) as unknown as Node<"vec3">;
  c = c.mul(mix(vec3(1, 1, 1), vec3(0.34, 0.29, 0.28), crease)) as unknown as Node<"vec3">;
  c = c.mul(mix(vec3(1, 1, 1), vec3(0.8, 0.74, 0.68), smoothstep(0.95, 0.5, ao).mul(smoothstep(0.35, 0.75, flake)).mul(0.6).mul(dust))) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.55, 0.46, 0.36), film) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.05, 0.045, 0.045), soot) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.3, 0.29, 0.285), max(chip.mul(0.8), scratch)) as unknown as Node<"vec3">;

  const lit = clamp(glow, 0, 1);
  const buckle = vec3(lot.sub(0.5), hash(leaf.floor().mul(3).add(tier.floor().mul(29))).sub(0.5), 0).mul(sheath.mul(0.17)).mul(clamp(float(1.4).sub(wide4.mul(1.6)), 0, 1));
  m.normalNode = normalize(normalView.add(buckle)) as unknown as Node<"vec3">;
  m.aoNode = ao as unknown as Node<"float">;
  m.roughnessNode = clamp(rough.add(cloud.sub(0.5).mul(0.14)).add(grain.sub(0.5).mul(mix(float(0.05), float(0.16), metal))).add(film.mul(0.9)).add(crease.mul(0.2)).add(soot.mul(0.5)).add(cast.mul(near.w.sub(0.4)).mul(0.5)).add(wood.mul(seam).mul(0.3)).add(patina.mul(0.42)).add(lap.mul(0.2)), 0.14, 1);
  m.metalnessNode = clamp(max(metal, max(chip.mul(0.8), scratch.mul(0.5))).sub(film).sub(patina.mul(0.8)), 0, 1);
  m.clearcoatNode = smoothstep(0.62, 0.42, rough).mul(paint).mul(float(1).sub(max(film.mul(2.4), max(chip, soot)))).mul(float(1).sub(crease)).mul(0.75);
  m.clearcoatRoughnessNode = clamp(cloud.sub(0.5).mul(0.16).add(0.24).add(grain.mul(0.06)), 0.1, 0.6);

  const facing = clamp(dot(normalView, positionViewDirection), 0, 1);
  const away = length(positionView);
  const afar = smoothstep(80, 190, away);
  const dark = smoothstep(0.03, 0.4, dot(base, luma));
  const lift = mix(float(0.05), mix(float(0.55), float(0.18), dark), smoothstep(46, 135, away));
  const pale = smoothstep(0.12, 0.45, dot(base, luma)).mul(ink);
  const edge = smoothstep(0.62, 0.2, facing).mul(mix(float(0.35), float(0.92), smoothstep(45, 120, away))).mul(pale);
  m.colorNode = mix(mix(c, vec3(0.045, 0.012, 0.04), edge), vec3(0.02, 0.02, 0.02), lit) as unknown as Node<"vec3">;
  const heatPart = smoothstep(1.5, 1.6, glow);
  const eyePart = lit.sub(heatPart);
  const hot = mix(vec3(0.9, 0.16, 0.02), vec3(1.4, 0.95, 0.5), heat).mul(heat.mul(5).add(0.12));
  const shine = base.mul(eyePart).mul(3.2).add(hot.mul(heatPart));
  const struck = vec3(1, 0.86, 0.62).mul(flash).mul(mix(float(0.06), float(0.34), smoothstep(0.35, 0.95, facing)).mul(smoothstep(6.5, 1, length(positionWorld.sub(wound)))));
  const blaze = vec3(tint as unknown as Node<"vec3">).mul(pow(float(1).sub(facing), 3)).mul(burst).mul(1.5);
  const raise = c.mul(lift).mul(ao).mul(float(1).sub(lit)).mul(paint).mul(float(1).sub(max(edge, pale.mul(0.7))));
  const rim = vec3(side as unknown as Node<"vec3">).mul(pow(float(1).sub(facing), mix(float(3), float(1.9), afar)).mul(mix(float(0.6), float(1.35), afar)).mul(float(1).sub(pale))).mul(clamp(normalWorld.y.mul(0.6).add(0.6), 0, 1)).mul(ao);
  m.emissiveNode = shine.add(struck).add(blaze).add(raise).add(rim) as unknown as Node<"vec3">;
  return { material: m, uniforms: { heat, flash, tint, burst, damage, dust, side, alt, wash, keep, swap, ink, wound, trace } as unknown as MechUniforms };
}

export function outlineMaterial(foe: { value: Color }): MeshBasicNodeMaterial {
  const m = new MeshBasicNodeMaterial({ side: BackSide, fog: false });
  m.colorNode = mix(vec3(...new Color(0x1c0a1b).toArray()), foe as unknown as Node<"vec3">, smoothstep(70, 170, length(positionWorld.sub(cameraPosition))).mul(0.62)) as unknown as Node<"vec3">;
  const away = positionLocal.sub(modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz);
  const far = length(away);
  m.positionNode = positionLocal.add(normalLocal.mul(clamp(far.mul(0.0017), 0.04, 0.3))).add(away.div(far).mul(5));
  return m;
}

export function ghostMaterial(): MeshBasicNodeMaterial {
  const m = new MeshBasicNodeMaterial({ color: 0xff6a92, fog: false, depthWrite: false, depthFunc: GreaterDepth });
  const grid = screenCoordinate.xy.floor();
  m.maskNode = grid.x.add(grid.y).mod(2).lessThan(1) as unknown as Node<"bool">;
  return m;
}

import { BackSide, Color, GreaterDepth, MeshBasicNodeMaterial, MeshPhysicalNodeMaterial, type Node, type Texture, Vector3 } from "three/webgpu";
import {
  abs, attribute, cameraPosition, clamp, dFdx, dFdy, dot, float, length, max, min, mix, modelWorldMatrixInverse, normalGeometry, normalLocal, normalView, normalViewGeometry, normalWorld, normalize, positionGeometry, positionLocal, positionView, positionViewDirection, positionWorld, pow, screenCoordinate, smoothstep, step, texture, uniform, vec2, vec3, vec4,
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
  const kind = paintIn.w.mul(16);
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
  const prism = like(9);
  const ao = mix(look.x, float(1), prism);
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
  const concrete = like(6);
  const stone = like(7);
  const works = like(8);
  const leather = like(10);
  const anod = like(11);
  const bone = like(12);
  const tyre = like(13);
  const quilt = like(14);
  const tape = like(15);
  const soft = max(tyre, max(quilt, tape));
  const laid = max(max(sheath, works), max(concrete, stone));
  const only = (list: readonly (readonly [Node<"float">, number])[], rest: number): Node<"float"> => list.reduce((sum, [on, v]) => sum.add(on.mul(v - rest)) as unknown as Node<"float">, float(rest) as unknown as Node<"float">);
  const hash = (v: Node<"float">): Node<"float"> => v.mul(12.9898).sin().mul(43758.5453).fract() as unknown as Node<"float">;
  const wide1 = only([[wood, 0.17], [sheath, 0.42], [concrete, 1.15], [stone, 0.66]], 1);
  const wide2 = only([[wood, 2.3], [sheath, 1.15], [concrete, 1.9], [stone, 1.25]], 1);
  const tier = mix(uvp.x, uvp.y, laid).div(wide1);
  const plank = tier.floor();
  const leaf = mix(uvp.y, uvp.x, laid).div(wide2).add(hash(plank).mul(wood)).add(plank.mul(0.5).mul(max(sheath, stone)));
  const lot = hash(leaf.floor().add(plank.mul(17)));
  const blur1 = mix(abs(gx.x).add(abs(gy.x)), abs(gx.y).add(abs(gy.y)), laid).div(wide1);
  const blur2 = mix(abs(gx.y).add(abs(gy.y)), abs(gx.x).add(abs(gy.x)), laid).div(wide2);
  const line1 = only([[deck, 0.86], [sheath, 0.93], [concrete, 0.972], [stone, 0.9]], 2);
  const line2 = only([[deck, 0.985], [sheath, 0.968], [concrete, 0.984], [stone, 0.948]], 2);
  const off1 = abs(tier.fract().sub(0.5)).mul(2);
  const off2 = abs(leaf.fract().sub(0.5)).mul(2);
  const seam = max(smoothstep(line1.sub(blur1.mul(1.4)), line1.add(0.022), off1), smoothstep(line2.sub(blur2.mul(1.4)), line2.add(0.008), off2)).mul(clamp(float(1.25).sub(blur1.mul(1.4)), 0, 1));
  const comb = mix(vec2(1.9, 0.16), vec2(0.55, 0.07), laid);
  const fibre = (texture(tex, uvp.mul(comb).add(mix(plank.mul(0.137), float(0.4), laid))) as unknown as { grad(a: unknown, b: unknown): Node<"vec4"> }).grad(gx.mul(comb), gy.mul(comb));
  const board = mix(float(0.78), float(1.16), lot).mul(mix(float(0.72), float(1.2), fibre.x)).mul(mix(float(1), float(0.16), seam));
  const weave = wide.x.mul(0.5).add(fibre.y.mul(0.5));

  const patina = smoothstep(0.5, 0.72, cloud.mul(0.44).add(fibre.x.mul(0.44)).add(lot.mul(0.08)).add(float(1).sub(ao).mul(0.12))).mul(sheath);
  const hole = smoothstep(0.045, 0.028, length(vec2(off2.sub(0.5).mul(wide2), off1.sub(0.5).mul(wide1)).mul(0.5))).mul(clamp(float(1.3).sub(blur1.mul(16)), 0, 1));
  const run = smoothstep(0.5, 0.8, fibre.x.mul(0.62).add(cloud.mul(0.38)));
  const cement = mix(float(0.95), float(1.03), lot).mul(float(1).sub(run.mul(0.34))).mul(float(1).sub(hole.mul(0.5))).mul(float(1).sub(seam.mul(0.24))).mul(mix(float(0.86), float(1.1), near.y)).mul(mix(float(1.05), float(0.9), smoothstep(0.4, 0.7, flake)));
  const block = mix(float(0.86), float(1.07), lot).mul(float(1).sub(seam.mul(0.42))).mul(mix(float(0.92), float(1.05), near.w)).mul(float(1).sub(run.mul(0.16)));
  const reach = p.y.add(cloud.sub(0.5).mul(1.1)).add(fibre.x.sub(0.5).mul(0.9)).add(near.w.sub(0.5).mul(0.35));
  const tide = smoothstep(0.95, 0.5, reach).mul(concrete);
  const salt = smoothstep(0.7, 1.0, reach).mul(smoothstep(1.5, 1.05, reach)).mul(smoothstep(0.42, 0.62, near.w)).mul(concrete);
  const rust = smoothstep(0.6, 0.82, fibre.x.mul(0.7).add(cloud.mul(0.3))).mul(smoothstep(0.995, 0.8, ao)).mul(works);

  const crease = smoothstep(0.62, 0.16, ao);
  const down = clamp(float(1).sub(p.y.div(9)), 0, 1).mul(dust);
  const hard = float(1).sub(max(max(soft, max(wood, leather)), max(max(cloth, bone), max(concrete, stone)))).mul(smoothstep(0.75, 0.69, rough)).mul(mix(float(0.18), float(1), smoothstep(0.03, 0.16, dot(own, luma))));
  const chip = smoothstep(0.665, 0.69, flake.add(damage.mul(0.14)).add(down.mul(0.05))).mul(ridge).mul(smoothstep(0.2, 0.05, metal)).mul(hard);
  const scratch = near.z.mul(smoothstep(0.42, 0.7, wide.w.add(damage.mul(0.25)))).mul(paint).mul(mix(float(0.16), float(0.75), damage)).mul(hard);
  const low = clamp(float(1).sub(p.y.div(4.6)), 0, 1).mul(dust);
  const film = low.mul(low).mul(smoothstep(0.2, 0.85, cloud.mul(0.6).add(flake.mul(0.4)))).mul(0.26).add(smoothstep(0.72, 0.98, normalGeometry.y).mul(smoothstep(0.45, 0.8, cloud)).mul(dust).mul(0.1));
  const soot = smoothstep(0.66, 0.36, cloud).mul(damage).mul(0.55);

  let c: Node<"vec3"> = base.mul(mix(float(0.93), float(1.05), tone)).mul(mix(float(0.965), float(1.035), cloud)) as unknown as Node<"vec3">;
  c = c.mul(mix(float(1), board, wood)).mul(mix(float(1), mix(float(0.9), float(1.07), weave), cloth)).mul(mix(float(1), mix(float(0.8), float(1.12), near.w), cast)).mul(mix(float(1), cement, concrete)).mul(mix(float(1), block, stone)) as unknown as Node<"vec3">;
  c = c.mul(mix(float(1), mix(float(0.8), float(1.12), lot).mul(mix(float(1.04), float(0.86), smoothstep(0.35, 0.75, flake))), sheath)) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.21, 0.43, 0.36).mul(mix(float(0.8), float(1.15), near.w)), patina.mul(0.72)).mul(float(1).sub(seam.mul(sheath).mul(0.26))) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.05, 0.056, 0.036).mul(mix(float(0.5), float(1.7), near.w)), tide.mul(0.86)) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.62, 0.6, 0.54), salt.mul(0.5)) as unknown as Node<"vec3">;
  c = mix(c.mul(float(1).sub(run.mul(works).mul(0.1))), vec3(0.2, 0.075, 0.03), rust.mul(0.42)) as unknown as Node<"vec3">;
  const stuck = texture(decalTexture(sheet) as Texture, look.zw) as unknown as Node<"vec4">;
  const worn = step(0.0005, look.z).mul(float(1).sub(smoothstep(0.675, 0.7, flake).mul(0.45)));
  c = c.mul(float(1).sub(stuck.w.mul(worn))).add(stuck.xyz.mul(worn).mul(mix(float(0.93), float(1.05), tone))) as unknown as Node<"vec3">;
  c = mix(c, c.mul(1.12).add(0.035), ridge.mul(paint).mul(float(1).sub(leather)).mul(0.55)) as unknown as Node<"vec3">;
  c = c.mul(mix(float(1), mix(float(0.72), float(1.22), near.w).mul(mix(float(0.86), float(1.1), grain)).mul(float(1).sub(ridge.mul(0.42))), leather)) as unknown as Node<"vec3">;
  c = c.mul(mix(float(1), mix(float(0.9), float(1.08), fibre.x).mul(ridge.mul(0.16).add(1)), anod)) as unknown as Node<"vec3">;
  const aged = clamp(smoothstep(0.98, 0.55, ao).mul(0.75).add(smoothstep(0.5, 0.78, fibre.x.mul(0.6).add(cloud.mul(0.4))).mul(0.55)), 0, 1);
  const pore = smoothstep(0.62, 0.74, near.w).mul(smoothstep(0.35, 0.65, wide.w)).mul(clamp(float(1.3).sub(abs(gx.x).add(abs(gy.x)).mul(26)), 0, 1));
  c = c.mul(mix(vec3(1, 1, 1), mix(vec3(1.03, 1.03, 1.03), vec3(0.86, 0.74, 0.56), aged).mul(float(1).sub(pore.mul(0.3))), bone)) as unknown as Node<"vec3">;
  const mesh = uvp.mul(mix(float(7.4), float(13), tape));
  const thin = abs(gx.x).add(abs(gx.y)).add(abs(gy.x)).add(abs(gy.y)).mul(mix(float(7.4), float(13), tape));
  const cell = abs(mesh.add(vec2(mesh.y, mesh.x.negate()).mul(tape)).fract().sub(0.5)).mul(2) as unknown as Node<"vec2">;
  const thread = smoothstep(float(0.8).sub(thin.mul(0.4)), float(0.98), max(cell.x, cell.y)).mul(clamp(float(1.25).sub(thin.mul(1.3)), 0, 1));
  const chalk = ridge.mul(smoothstep(0.3, 0.62, flake)).mul(0.6).add(smoothstep(0.58, 0.8, near.w.mul(0.55).add(cloud.mul(0.45))).mul(0.4));
  c = c.mul(mix(float(1), mix(float(0.72), float(1.3), near.w), tyre)).add(vec3(0.075, 0.073, 0.07).mul(chalk.mul(tyre))) as unknown as Node<"vec3">;
  c = c.mul(mix(float(1), float(1).add(thread.mul(0.13)).mul(mix(float(0.9), float(1.08), cloud)).mul(float(1).add(ridge.mul(0.1))), quilt)) as unknown as Node<"vec3">;
  c = c.mul(mix(float(1), float(1.1).sub(thread.mul(0.42)), tape)) as unknown as Node<"vec3">;
  c = c.mul(clamp(normalWorld.y, -0.6, 1).mul(0.17).add(0.95)) as unknown as Node<"vec3">;
  c = c.mul(mix(vec3(1, 1, 1), vec3(0.34, 0.29, 0.28), crease)) as unknown as Node<"vec3">;
  c = c.mul(mix(vec3(1, 1, 1), vec3(0.8, 0.74, 0.68), smoothstep(0.95, 0.5, ao).mul(smoothstep(0.35, 0.75, flake)).mul(0.6).mul(dust))) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.55, 0.46, 0.36), film) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.05, 0.045, 0.045), soot) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.3, 0.29, 0.285), max(chip.mul(0.8), scratch)) as unknown as Node<"vec3">;

  const lit = clamp(glow, 0, 1);
  const buckle = vec3(lot.sub(0.5), hash(leaf.floor().mul(3).add(plank.mul(29))).sub(0.5), 0).mul(only([[sheath, 0.17], [stone, 0.07]], 0)).mul(clamp(float(1.4).sub(blur1.mul(1.6)), 0, 1));
  const ray = positionViewDirection.negate();
  const once = normalize(ray.sub(normalViewGeometry.mul(1.4)));
  const through = once.mul(dot(once, ray)).mul(2).sub(ray);
  const lens = normalize(through.sub(ray).add(normalViewGeometry.mul(0.06)));
  m.normalNode = normalize(mix(normalView.add(buckle), lens, prism)) as unknown as Node<"vec3">;
  m.aoNode = ao as unknown as Node<"float">;
  m.roughnessNode = mix(clamp(rough.add(cloud.sub(0.5).mul(mix(float(0.14), float(0.05), anod))).add(grain.sub(0.5).mul(mix(float(0.05), float(0.16), metal))).add(film.mul(0.9)).add(crease.mul(0.2)).add(soot.mul(0.5)).add(cast.mul(near.w.sub(0.4)).mul(0.5)).add(max(wood, laid).mul(seam).mul(0.24)).add(leather.mul(near.w.sub(0.5)).mul(0.36)).add(tyre.mul(near.w.sub(0.55)).mul(0.4)).add(patina.mul(0.42)).sub(tide.mul(0.34)).add(rust.mul(0.3)), 0.14, 1), rough.add(grain.mul(0.05)), prism);
  m.metalnessNode = clamp(max(metal, max(chip.mul(0.8), scratch.mul(0.5))).sub(film).sub(patina.mul(0.8)), 0, 1);
  m.clearcoatNode = smoothstep(0.62, 0.42, rough).mul(max(paint, prism)).mul(float(1).sub(max(film.mul(2.4), max(chip, soot)))).mul(float(1).sub(crease)).mul(mix(float(0.75), float(1), prism));
  m.clearcoatRoughnessNode = mix(clamp(cloud.sub(0.5).mul(0.16).add(0.24).add(grain.mul(0.06)), 0.1, 0.6), float(0.08), prism);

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
  const front = clamp(dot(normalViewGeometry, positionViewDirection), 0, 1);
  const core = mix(vec3(0.5, 0.17, 0.02), vec3(0.72, 0.42, 0.14), smoothstep(0.5, 0.92, front)).add(vec3(0.55, 0.42, 0.24).mul(pow(front, 28)));
  const shine = mix(base, core, prism).mul(eyePart).mul(3.2).add(hot.mul(heatPart)).add(mix(base.mul(0.05), vec3(1.35, 0.62, 0.16), look.x.mul(look.x)).mul(prism).mul(float(1).sub(lit)));
  const struck = vec3(1, 0.86, 0.62).mul(flash).mul(mix(float(0.06), float(0.34), smoothstep(0.35, 0.95, facing)).mul(smoothstep(6.5, 1, length(positionWorld.sub(wound)))));
  const blaze = vec3(tint as unknown as Node<"vec3">).mul(pow(float(1).sub(facing), 3)).mul(burst).mul(1.5);
  const raise = c.mul(lift).mul(ao).mul(float(1).sub(lit)).mul(paint).mul(float(1).sub(max(edge, pale.mul(0.7))));
  const rim = vec3(side as unknown as Node<"vec3">).mul(pow(float(1).sub(facing), mix(float(3), float(1.9), afar)).mul(mix(float(0.6), float(1.35), afar)).mul(float(1).sub(pale))).mul(clamp(normalWorld.y.mul(0.6).add(0.6), 0, 1)).mul(ao);
  const mirror = own.mul(tape).mul(pow(facing, 3)).mul(ao).mul(0.16);
  const fuzz = c.mul(quilt).mul(pow(float(1).sub(facing), 3)).mul(ao).mul(0.35);
  m.emissiveNode = shine.add(mirror).add(fuzz).add(struck).add(blaze).add(raise).add(rim) as unknown as Node<"vec3">;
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

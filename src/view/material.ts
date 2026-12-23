import { BackSide, Color, GreaterDepth, MeshBasicNodeMaterial, MeshStandardNodeMaterial, type Node, Vector3 } from "three/webgpu";
import {
  modelWorldMatrixInverse, normalGeometry, normalLocal, positionLocal, vec4, abs, attribute, cameraPosition, clamp, cross, dFdx, dFdy, dot, float, length, max, min, mix, normalize, positionView, sign, mx_noise_float, normalView, normalWorld, positionGeometry, positionViewDirection, positionWorld, pow, screenCoordinate, smoothstep, uniform, vec3,
} from "three/tsl";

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

export function mechMaterial(): { material: MeshStandardNodeMaterial; uniforms: MechUniforms } {
  const m = new MeshStandardNodeMaterial();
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
  const own = attribute("aColor", "vec3") as unknown as Node<"vec3">;
  const surf = attribute("aSurf", "vec4") as unknown as Node<"vec4">;
  const wear = attribute("aWear", "vec2") as unknown as Node<"vec2">;
  const top = max(own.x, max(own.y, own.z));
  const sat = top.sub(min(own.x, min(own.y, own.z))).div(max(top, 0.001));
  const spun = mix((wash as unknown as Node<"vec3">).mul(dot(own, vec3(0.3, 0.55, 0.15)).add(0.02)), own, keep);
  const other = mix(own.mul(alt as unknown as Node<"vec3">), spun, smoothstep(0.4, 0.62, sat));
  const base = mix(own, other, swap.mul(float(1).sub(clamp(surf.z, 0, 1)))) as unknown as Node<"vec3">;
  const p = positionGeometry;
  const rough = surf.x;
  const metal = surf.y;
  const glow = surf.z;
  const rnd = surf.w;
  const grain = mx_noise_float(p.mul(1.7)).mul(0.5).add(0.5);
  const fine = mx_noise_float(p.mul(5.5)).mul(0.5).add(0.5);
  const speck = mx_noise_float(p.mul(23)).mul(0.5).add(0.5);
  const streak = mx_noise_float(vec3(p.x.mul(5), p.y.mul(0.55), p.z.mul(5))).mul(0.5).add(0.5);
  const paint = float(1).sub(metal);
  const chip = smoothstep(0.58, 0.63, fine.mul(0.6).add(speck.mul(0.4)).add(damage.mul(0.16))).mul(wear.x).mul(paint);
  const scrawl = mx_noise_float(vec3(p.x.mul(0.5).add(p.y.mul(0.34)), p.y.mul(2.1).sub(p.x.mul(1.3)), p.z.mul(0.7).add(p.y.mul(0.5))));
  const scratch = smoothstep(0.03, 0.008, abs(scrawl)).mul(smoothstep(0.52, 0.62, mx_noise_float(p.mul(0.62).add(7)).mul(0.5).add(0.5).add(damage.mul(0.2)))).mul(paint).mul(dust);
  const shade = mix(float(0.8), float(1.08), rnd).mul(mix(float(0.94), float(1.04), grain));
  const grime = clamp(smoothstep(0.55, 0.95, streak).mul(0.16).add(wear.y.mul(0.72)), 0, 0.85);
  const low = clamp(float(1).sub(p.y.div(5.5)), 0, 1);
  const silt = low.mul(low).mul(mix(float(0.2), float(1), grain)).mul(0.15).mul(dust);
  const leg = smoothstep(2.9, 2.4, abs(p.x)).mul(dust);
  const tide = p.y.sub(1.5).add(grain.sub(0.5).mul(2.6)).add(fine.sub(0.5).mul(0.9));
  const crust = smoothstep(1.4, -1.1, tide).mul(leg).mul(mix(float(0.12), float(0.4), smoothstep(0.2, 0.85, fine.mul(0.5).add(grain.mul(0.5)))));
  const dusted = smoothstep(0.5, 0.95, normalGeometry.y).mul(smoothstep(0.42, 0.72, grain.mul(0.6).add(fine.mul(0.4)))).mul(paint).mul(dust).mul(0.5);
  const damp = smoothstep(1.0, 0, abs(tide.sub(1.5))).mul(leg).mul(0.26);
  const run = mx_noise_float(vec3(p.x.mul(7.5), p.y.mul(0.42), p.z.mul(7.5))).mul(0.5).add(0.5);
  const rust = smoothstep(0.5, 0.66, run).mul(smoothstep(0.1, 0.5, wear.y.add(grain.mul(0.42)))).mul(paint).mul(clamp(float(1).sub(abs(normalWorld.y)), 0, 1)).mul(0.8);
  const soot = smoothstep(0.62, 0.3, grain).mul(damage).mul(0.6);
  let c: Node<"vec3"> = base.mul(shade).mul(wear.x.mul(paint).mul(0.16).add(1)) as unknown as Node<"vec3">;
  c = c.mul(clamp(normalWorld.y, -0.5, 1).mul(0.46).add(0.96)) as unknown as Node<"vec3">;
  c = c.mul(mix(vec3(1, 1, 1), vec3(0.22, 0.19, 0.18), grime)) as unknown as Node<"vec3">;
  c = mix(c, c.mul(vec3(0.62, 0.36, 0.2)).add(vec3(0.05, 0.016, 0.004)), rust) as unknown as Node<"vec3">;
  c = c.mul(float(1).sub(damp)) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.44, 0.36, 0.26), silt) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.62, 0.54, 0.47), dusted) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.6, 0.52, 0.45), crust) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.05, 0.045, 0.045), soot) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.24, 0.23, 0.225), max(chip.mul(0.75), scratch.mul(0.7))) as unknown as Node<"vec3">;
  const lit = clamp(glow, 0, 1);
  m.roughnessNode = clamp(rough.sub(paint.mul(0.07)).add(grain.sub(0.5).mul(0.16)).add(silt.mul(0.5)).add(crust.mul(0.5)).sub(chip.mul(0.2)), 0.12, 1);
  const close = smoothstep(75, 22, length(positionView));
  const cast = smoothstep(0.62, 0.78, rough).mul(paint);
  const brushed = smoothstep(0.6, 0.85, metal);
  const hair = mx_noise_float(vec3(p.x.mul(38), p.y.mul(1.4), p.z.mul(38)));
  const relief = speck.mul(cast).mul(0.006).add(hair.mul(brushed).mul(0.0014)).add(fine.mul(float(1).sub(cast)).mul(float(1).sub(brushed)).mul(0.004)).mul(close);
  const sx = dFdx(positionView);
  const sy = dFdy(positionView);
  const e1 = cross(sy, normalView);
  const e2 = cross(normalView, sx);
  const det = dot(sx, e1);
  m.normalNode = normalize(abs(det).mul(normalView).sub(sign(det).mul(dFdx(relief).mul(e1).add(dFdy(relief).mul(e2))))) as unknown as Node<"vec3">;
  m.metalnessNode = clamp(max(metal, max(chip.mul(0.85), scratch.mul(0.6))).sub(silt).sub(crust), 0, 1);
  const facing = clamp(dot(normalView, positionViewDirection), 0, 1);
  const lift = mix(float(0.1), mix(float(0.62), float(0.2), smoothstep(0.03, 0.4, dot(base, vec3(0.3, 0.55, 0.15)))), smoothstep(40, 130, length(positionView)));
  const afar = smoothstep(80, 190, length(positionView));
  const pale = smoothstep(0.12, 0.45, dot(base, vec3(0.3, 0.55, 0.15))).mul(ink);
  const edge = smoothstep(0.62, 0.2, facing).mul(mix(float(0.35), float(0.92), smoothstep(45, 120, length(positionView)))).mul(pale);
  m.colorNode = mix(mix(c, vec3(0.045, 0.012, 0.04), edge), vec3(0.02, 0.02, 0.02), lit) as unknown as Node<"vec3">;
  const rim = pow(float(1).sub(facing), 3);
  const heatPart = smoothstep(1.5, 1.6, glow);
  const eyePart = lit.sub(heatPart);
  const hot = mix(vec3(0.9, 0.16, 0.02), vec3(1.4, 0.95, 0.5), heat).mul(heat.mul(5).add(0.12));
  m.emissiveNode = base.mul(eyePart).mul(3.2).add(hot.mul(heatPart)).add(vec3(1, 0.86, 0.62).mul(flash).mul(mix(float(0.06), float(0.34), smoothstep(0.35, 0.95, facing)).mul(smoothstep(6.5, 1, length(positionWorld.sub(wound)))))).add(vec3(tint as unknown as Node<"vec3">).mul(rim).mul(burst).mul(1.5)).add(c.mul(lift).mul(float(1).sub(lit)).mul(paint).mul(float(1).sub(max(edge, pale.mul(0.7))))).add(vec3(side as unknown as Node<"vec3">).mul(pow(float(1).sub(facing), mix(float(2.6), float(1.9), afar)).mul(mix(float(1), float(1.35), afar)).mul(float(1).sub(pale))).mul(clamp(normalWorld.y.mul(0.6).add(0.6), 0, 1))) as unknown as Node<"vec3">;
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

import { Color, MeshStandardNodeMaterial, type Node } from "three/webgpu";
import {
  attribute, clamp, float, max, mix, mx_noise_float, normalView, positionGeometry, positionViewDirection, pow, smoothstep, uniform, vec3, dot,
} from "three/tsl";

export interface MechUniforms {
  heat: { value: number };
  flash: { value: number };
  tint: { value: import("three").Color };
  burst: { value: number };
  damage: { value: number };
  dust: { value: number };
}

export function mechMaterial(): { material: MeshStandardNodeMaterial; uniforms: MechUniforms } {
  const m = new MeshStandardNodeMaterial();
  const heat = uniform(0.15);
  const flash = uniform(0);
  const burst = uniform(0);
  const damage = uniform(0);
  const dust = uniform(1);
  const tint = uniform(new Color(0xffb03a));
  const base = attribute("aColor", "vec3") as unknown as Node<"vec3">;
  const surf = attribute("aSurf", "vec4") as unknown as Node<"vec4">;
  const wear = attribute("aWear", "vec2") as unknown as Node<"vec2">;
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
  const chip = smoothstep(0.66, 0.7, fine.mul(0.6).add(speck.mul(0.4)).add(damage.mul(0.16))).mul(wear.x).mul(paint);
  const shade = mix(float(0.93), float(1.05), rnd).mul(mix(float(0.94), float(1.04), grain));
  const grime = clamp(smoothstep(0.55, 0.95, streak).mul(0.16).add(wear.y.mul(0.72)), 0, 0.85);
  const low = clamp(float(1).sub(p.y.div(5.5)), 0, 1);
  const silt = low.mul(low).mul(mix(float(0.55), float(1), smoothstep(0.35, 0.65, fine))).mul(0.42).mul(dust);
  const soot = smoothstep(0.62, 0.3, grain).mul(damage).mul(0.6);
  let c: Node<"vec3"> = base.mul(shade).mul(wear.x.mul(paint).mul(0.16).add(1)) as unknown as Node<"vec3">;
  c = c.mul(mix(vec3(1, 1, 1), vec3(0.22, 0.19, 0.18), grime)) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.62, 0.55, 0.43), silt) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.05, 0.045, 0.045), soot) as unknown as Node<"vec3">;
  c = mix(c, vec3(0.24, 0.23, 0.225), chip.mul(0.75)) as unknown as Node<"vec3">;
  const lit = clamp(glow, 0, 1);
  m.colorNode = mix(c, vec3(0.02, 0.02, 0.02), lit) as unknown as Node<"vec3">;
  m.roughnessNode = clamp(rough.add(grain.sub(0.5).mul(0.16)).add(silt.mul(0.5)).sub(chip.mul(0.2)), 0.12, 1);
  m.metalnessNode = clamp(max(metal, chip.mul(0.85)).sub(silt), 0, 1);
  const facing = clamp(dot(normalView, positionViewDirection), 0, 1);
  const rim = pow(float(1).sub(facing), 3);
  const heatPart = smoothstep(1.5, 1.6, glow);
  const eyePart = lit.sub(heatPart);
  const hot = mix(vec3(0.9, 0.16, 0.02), vec3(1.4, 0.95, 0.5), heat).mul(heat.mul(5).add(0.12));
  m.emissiveNode = base.mul(eyePart).mul(3.2).add(hot.mul(heatPart)).add(vec3(1, 0.95, 0.88).mul(flash).mul(0.55)).add(vec3(tint as unknown as Node<"vec3">).mul(rim).mul(burst).mul(1.5)) as unknown as Node<"vec3">;
  return { material: m, uniforms: { heat, flash, tint, burst, damage, dust } as unknown as MechUniforms };
}

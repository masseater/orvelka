import { BackSide, Color, GreaterDepth, MeshBasicNodeMaterial, MeshStandardNodeMaterial, type Node, Vector3 } from "three/webgpu";
import {
  modelWorldMatrixInverse, normalGeometry, normalLocal, positionLocal, vec4, abs, attribute, bool, cameraPosition, clamp, cross, dFdx, dFdy, dot, float, fract, length, max, min, mix, normalize, positionView, sign, mx_noise_float, mx_worley_noise_vec2, normalView, normalWorld, positionGeometry, positionViewDirection, positionWorld, pow, screenCoordinate, sin, smoothstep, uniform, vec2, vec3,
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

export function propMaterial(dustColor: [number, number, number]): { material: MeshStandardNodeMaterial; focus: { value: Vector3 } } {
  const focus = uniform(new Vector3(0, -900, 0));
  const m = new MeshStandardNodeMaterial();
  const base = attribute("aColor", "vec3") as unknown as Node<"vec3">;
  const surf = attribute("aSurf", "vec4") as unknown as Node<"vec4">;
  const wear = attribute("aWear", "vec2") as unknown as Node<"vec2">;
  const p = positionWorld;
  const broad = mx_noise_float(p.mul(0.09)).mul(0.5).add(0.5);
  const grain = mx_noise_float(p.mul(0.7)).mul(0.5).add(0.5);
  const streak = mx_noise_float(vec3(p.x.mul(0.9), p.y.mul(0.07), p.z.mul(0.9))).mul(0.5).add(0.5);
  const up = clamp(normalWorld.y, 0, 1);
  const chip = smoothstep(0.55, 0.66, grain).mul(wear.x);
  let c: Node<"vec3"> = base.mul(mix(float(0.8), float(1.12), surf.w)).mul(mix(float(0.78), float(1.14), broad)) as unknown as Node<"vec3">;
  c = c.mul(mix(vec3(1, 1, 1), vec3(0.34, 0.26, 0.2), clamp(wear.y.mul(0.9).add(smoothstep(0.52, 0.86, streak).mul(float(1).sub(up)).mul(0.55)), 0, 0.9))) as unknown as Node<"vec3">;
  c = mix(c, c.mul(1.5).add(0.03), chip) as unknown as Node<"vec3">;
  const settle = clamp(smoothstep(0.35, 0.95, up).mul(mix(float(0.35), float(0.9), broad)).add(smoothstep(4.5, 0, p.y).mul(0.55).mul(mix(float(0.5), float(1), grain))), 0, 0.88);
  c = mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 0.84).mul(0.9) as unknown as Node<"vec3">;
  m.colorNode = mix(c, vec3(...dustColor), settle);
  m.roughnessNode = clamp(surf.x.add(settle.mul(0.4)), 0.2, 1);
  m.metalnessNode = surf.y.mul(float(1).sub(settle));
  m.emissiveNode = base.mul(clamp(surf.z, 0, 1)).mul(2);
  const rel = p.sub(cameraPosition);
  const hole = (spot: typeof focus, small: number, wide: number): Node<"float"> => {
    const to = spot.sub(cameraPosition);
    const span = length(to);
    const ray = to.div(max(span, 0.01));
    const along = dot(rel, ray);
    const off = length(rel.sub(ray.mul(along)));
    const open = mix(float(small), float(wide), clamp(along.div(span), 0, 1));
    return smoothstep(open.mul(2.1), open.mul(0.5), off).mul(0.76).mul(smoothstep(span.sub(3), span.sub(9), along)) as unknown as Node<"float">;
  };
  const above = smoothstep(focus.y.sub(9.5), focus.y.sub(7.5), p.y);
  const veil = hole(focus, 5, 12).mul(above);
  const grid = screenCoordinate.xy.floor();
  const dither = fract(fract(grid.x.mul(0.06711056).add(grid.y.mul(0.00583715))).mul(52.9829189));
  const close = smoothstep(34, 24, length(rel));
  m.maskNode = dither.greaterThan(max(veil, close).mul(1.02).sub(0.01)) as unknown as Node<"bool">;
  m.maskShadowNode = bool(true) as unknown as Node<"bool">;
  return { material: m, focus: focus as unknown as { value: Vector3 } };
}

export function soilMaterial(o: { soil: [number, number, number][]; crack: number; crackScale: number; ripple: number; pool: number; poolTint: [number, number, number]; pave: number; strand: number }): MeshStandardNodeMaterial {
  const m = new MeshStandardNodeMaterial();
  const p = positionWorld.xz;
  const [a, b, c] = o.soil as [[number, number, number], [number, number, number], [number, number, number]];
  const broad = mx_noise_float(vec3(p.x.mul(0.011), 0.5, p.y.mul(0.011))).mul(0.5).add(0.5);
  const mid = mx_noise_float(vec3(p.x.mul(0.07), 3.5, p.y.mul(0.07))).mul(0.5).add(0.5);
  const fine = mx_noise_float(vec3(p.x.mul(0.9), 7.5, p.y.mul(0.9))).mul(0.5).add(0.5);
  const near = smoothstep(420, 60, cameraPosition.distance(positionWorld));
  let col = mix(vec3(...a), vec3(...b), smoothstep(0.35, 0.75, broad.mul(0.6).add(mid.mul(0.4))));
  col = mix(col, vec3(...c), smoothstep(0.55, 0.8, mid.mul(0.7).add(fine.mul(0.3))).mul(0.6));
  col = col.mul(mix(float(0.9), float(1.08), fine));
  if (o.crack > 0) {
    const warp = p.add(vec2(mid.mul(14), fine.mul(3)));
    const cell = mx_worley_noise_vec2(warp.mul(o.crackScale));
    const line = smoothstep(0.075, 0.0, cell.y.sub(cell.x)).mul(o.crack).mul(near);
    const lip = smoothstep(0.2, 0.07, cell.y.sub(cell.x)).mul(o.crack).mul(0.35).mul(near);
    col = mix(col, vec3(...c), lip).mul(float(1).sub(line.mul(0.72)));
  }
  if (o.ripple > 0) {
    const w = sin(p.x.mul(0.9).add(p.y.mul(0.35)).add(mid.mul(16)).add(broad.mul(30))).mul(0.5).add(0.5);
    col = col.mul(float(1).sub(w.mul(0.13 * o.ripple).mul(near)));
  }
  if (o.strand > 0) {
    const level = broad.mul(9).add(mid.mul(0.9)).add(fine.mul(0.12)).fract();
    const line = smoothstep(0.0, 0.1, level).mul(smoothstep(0.34, 0.12, level)).mul(smoothstep(0.3, 0.55, mid));
    const rust = smoothstep(0.56, 0.72, mx_noise_float(vec3(p.x.mul(0.024), 21.5, p.y.mul(0.024))).mul(0.5).add(0.5).add(fine.sub(0.5).mul(0.12)));
    col = mix(col, col.mul(vec3(0.78, 0.42, 0.3)), rust.mul(0.8 * o.strand));
    col = mix(col, vec3(...c).mul(1.08), line.mul(0.75 * o.strand));
  }
  const slab = p.div(46).add(vec2(broad.mul(0.5), mid.mul(0.12)));
  const plot = fract(sin(dot(slab.floor(), vec2(12.9898, 78.233))).mul(43758.5453));
  col = col.mul(mix(float(0.86), float(1.1), plot));
  const road = (c0: number, amp: number, f: number, ph: number, u: Node<"float">, v: Node<"float">): Node<"float"> => abs(u.sub(sin(v.mul(f).add(ph)).mul(amp)).sub(c0)) as unknown as Node<"float">;
  const r1 = road(-32, 26, 0.013, 0.6, p.x as unknown as Node<"float">, p.y as unknown as Node<"float">);
  const r2 = road(46, 30, 0.011, 2.2, p.y as unknown as Node<"float">, p.x as unknown as Node<"float">);
  const rut = (r: Node<"float">, v: Node<"float">): Node<"float"> => smoothstep(0.62, 0.34, abs(abs(r).sub(1.9))).mul(mix(float(0.55), float(1), smoothstep(-0.2, 0.4, sin(v.mul(7))))) as unknown as Node<"float">;
  const ruts = max(rut(r1, p.y as unknown as Node<"float">), rut(r2, p.x as unknown as Node<"float">)).mul(near).mul(smoothstep(0.25, 0.5, mid));
  const lane = max(smoothstep(6.5, 3.5, r1), smoothstep(6.5, 3.5, r2)).mul(mix(float(0.5), float(1), fine));
  col = mix(col, col.mul(0.84), lane);
  col = mix(col, col.mul(0.62), ruts);
  const joint = p.div(12).fract().sub(0.5).abs();
  const seam = smoothstep(0.488, 0.497, max(joint.x, joint.y)).mul(o.pave).mul(near);
  const tile = fract(sin(dot(p.div(12).floor(), vec2(41.3, 17.7))).mul(9631.7));
  col = mix(col, col.mul(mix(float(0.84), float(1.1), tile)), o.pave).mul(float(1).sub(seam.mul(0.6)));
  const close = smoothstep(120, 25, cameraPosition.distance(positionWorld));
  const grit = mx_noise_float(vec3(p.x.mul(3.1), 1.5, p.y.mul(3.1)));
  const stone = mx_worley_noise_vec2(p.mul(0.62));
  const pebble = smoothstep(0.045, 0.02, stone.x).mul(smoothstep(0.35, 0.6, mid)).mul(1 - o.pave * 0.7).mul(close);
  col = mix(col, vec3(...b).mul(0.75), pebble.mul(0.45));
  col = col.mul(grit.mul(0.16).mul(close).add(1));
  const height = grit.mul(0.05).mul(close).add(fine.mul(0.17 * (1 - o.pave * 0.75)).mul(near)).add(pebble.mul(0.16)).sub(ruts.mul(0.2)).sub(seam.mul(0.12));
  const wet = mx_noise_float(vec3(p.x.mul(0.017), 11.5, p.y.mul(0.017))).mul(0.5).add(0.5).add(mid.sub(0.5).mul(0.16)).add(fine.sub(0.5).mul(0.02));
  const flat = smoothstep(1.4, 0.2, positionWorld.y);
  const shore = smoothstep(0.6, 0.66, wet).mul(flat);
  const pool = smoothstep(0.655, 0.675, wet).mul(flat);
  col = col.mul(float(1).sub(shore.mul(0.3 * o.pool)));
  col = mix(col, vec3(...o.poolTint), pool.mul(o.pool));
  m.colorNode = mix(vec3(dot(col, vec3(0.3, 0.55, 0.15))), col, 0.76) as unknown as Node<"vec3">;
  m.roughnessNode = mix(mix(float(0.98), float(0.82), mid), float(0.06), pool);
  m.metalnessNode = float(0);
  const bump = height.mul(float(1).sub(pool));
  const sx = dFdx(positionView);
  const sy = dFdy(positionView);
  const e1 = cross(sy, normalView);
  const e2 = cross(normalView, sx);
  const det = dot(sx, e1);
  m.normalNode = normalize(abs(det).mul(normalView).sub(sign(det).mul(dFdx(bump).mul(e1).add(dFdy(bump).mul(e2))))) as unknown as Node<"vec3">;
  return m;
}

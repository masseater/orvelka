import { MeshStandardNodeMaterial, type Node, type Texture, Vector3 } from "three/webgpu";
import {
  abs, attribute, bool, cameraPosition, cameraViewMatrix, clamp, dFdx, dFdy, dot, float, floor, fract, fwidth, length, max, mix, normalize, normalWorld, normalWorldGeometry, positionWorld, screenCoordinate, sin, smoothstep, step, texture, uniform, vec2, vec3,
} from "three/tsl";
import type { V } from "./air.ts";
import { grainTexture } from "./grain.ts";
import { type Soil, TILE, joints } from "./loam.ts";
import { type F1, type F2, type F3, type F4, f1, f2, f3 } from "./node.ts";

const LUMA = [0.3, 0.55, 0.15] as const;

export const leak = (shade: V) => (lit: Node): Node => mix(vec3(...shade), vec3(1, 1, 1), lit as F1) as unknown as Node;

const faced = (p: F3, n: F3): { at: F2; gx: F2; gy: F2 } => {
  const a = abs(n);
  const x = step(max(a.y, a.z), a.x);
  const y = step(a.z, a.y).mul(float(1).sub(x));
  const lay = (v: F3): F2 => f2(mix(mix(v.xy, v.xz, y), v.zy, x));
  return { at: lay(p), gx: lay(f3(dFdx(p))), gy: lay(f3(dFdy(p))) };
};

export function propMaterial(dust: V, shade: V): { material: MeshStandardNodeMaterial; focus: { value: Vector3 }; melt: { value: number } } {
  const focus = uniform(new Vector3(0, -900, 0));
  const melt = uniform(1);
  const m = new MeshStandardNodeMaterial();
  const base = attribute("aColor", "vec3") as unknown as F3;
  const surf = attribute("aSurf", "vec4") as unknown as F4;
  const wear = attribute("aWear", "vec2") as unknown as F2;
  const p = positionWorld;
  const lie = faced(f3(p), f3(normalWorldGeometry));
  const grain = grainTexture();
  const read = (kx: number, ky: number): F4 => {
    const k = vec2(kx, ky);
    return (texture(grain, lie.at.mul(k)) as unknown as { grad(a: unknown, b: unknown): F4 }).grad(lie.gx.mul(k), lie.gy.mul(k));
  };
  const wide = read(0.013, 0.013);
  const near = read(0.09, 0.09);
  const run = read(0.071, 0.0052).x;
  const up = clamp(normalWorld.y, 0, 1);
  const broad = smoothstep(0.25, 0.75, wide.x);
  const chip = smoothstep(0.6, 0.66, near.w).mul(wear.x);
  let c = f3(base.mul(mix(float(0.93), float(1.05), surf.w)).mul(mix(float(0.9), float(1.08), broad)));
  c = f3(c.mul(mix(vec3(1, 1, 1), vec3(0.62, 0.55, 0.5), clamp(wear.y.mul(0.8).add(smoothstep(0.56, 0.8, run).mul(float(1).sub(up)).mul(0.45)), 0, 0.85))));
  c = f3(mix(c, c.mul(1.3).add(0.03), chip));
  const settle = clamp(smoothstep(0.35, 0.95, up).mul(mix(float(0.55), float(0.92), broad)).add(smoothstep(5, 0, p.y).mul(0.5).mul(mix(float(0.6), float(1), near.x))), 0, 0.9);
  c = f3(mix(vec3(dot(c, vec3(...LUMA))), c, 0.88));
  const body = f3(mix(c, vec3(...dust), settle.mul(0.94).add(0.06)));
  m.colorNode = body;
  m.roughnessNode = clamp(surf.x.add(settle.mul(0.4)), 0.35, 1);
  m.metalnessNode = surf.y.mul(float(1).sub(settle)).mul(0.7);
  m.emissiveNode = f3(base.mul(clamp(surf.z, 0, 1)).mul(2).add(body.mul(vec3(...shade)).mul(0.12)));
  m.receivedShadowNode = leak(shade) as unknown as typeof m.receivedShadowNode;
  const rel = p.sub(cameraPosition);
  const hole = (spot: typeof focus, small: number, open: number): F1 => {
    const to = spot.sub(cameraPosition);
    const span = length(to);
    const ray = to.div(max(span, 0.01));
    const along = dot(rel, ray);
    const off = length(rel.sub(ray.mul(along)));
    const ring = mix(float(small), float(open), clamp(along.div(span), 0, 1));
    return f1(smoothstep(ring.mul(2.1), ring.mul(0.5), off).mul(0.76).mul(smoothstep(span.sub(3), span.sub(9), along)));
  };
  const above = smoothstep(focus.y.sub(9.5), focus.y.sub(7.5), p.y);
  const veil = hole(focus, 5, 12).mul(above);
  const grid = screenCoordinate.xy.floor();
  const dither = fract(fract(grid.x.mul(0.06711056).add(grid.y.mul(0.00583715))).mul(52.9829189));
  const close = smoothstep(34, 24, length(rel));
  m.maskNode = dither.greaterThan(max(veil, close).mul(melt).mul(1.02).sub(0.01)) as unknown as Node<"bool">;
  m.maskShadowNode = bool(true) as unknown as Node<"bool">;
  return { material: m, focus: focus as unknown as { value: Vector3 }, melt: melt as unknown as { value: number } };
}

export interface SoilLook {
  kind: Soil;
  low: V;
  high: V;
  patch: V;
  pool: V;
  relief: number;
  slab?: number;
}

const TURN = [0.8, 0.6] as const;
const FINER = 7.3;

export function soilMaterial(map: Texture, o: SoilLook, shade: V): MeshStandardNodeMaterial {
  const m = new MeshStandardNodeMaterial();
  const at = f2(positionWorld.xz);
  const away = cameraPosition.distance(positionWorld);
  const tile = TILE[o.kind];
  const [c, s] = TURN;
  const wide = texture(map, at.div(tile)) as unknown as F4;
  const fine = texture(map, vec2(at.x.mul(c).sub(at.y.mul(s)), at.x.mul(s).add(at.y.mul(c))).mul(FINER / tile)) as unknown as F4;
  const near = smoothstep(190, 40, away);
  const tone = wide.z.add(fine.z.sub(0.5).mul(near).mul(0.4));
  let col = f3(mix(vec3(...o.low), vec3(...o.high), smoothstep(0.22, 0.78, tone)));
  col = f3(mix(col, vec3(...o.patch), smoothstep(0.4, 0.28, wide.w.add(tone.sub(0.5).mul(0.08))).mul(0.55)));
  const road = (off: number, amp: number, f: number, ph: number, u: F1, v: F1): F1 => f1(abs(u.sub(sin(v.mul(f).add(ph)).mul(amp)).sub(off)));
  const r1 = road(-32, 26, 0.013, 0.6, f1(at.x), f1(at.y));
  const r2 = road(46, 30, 0.011, 2.2, f1(at.y), f1(at.x));
  const lane = max(smoothstep(7.5, 4, r1), smoothstep(7.5, 4, r2));
  const rut = (r: F1): F1 => f1(smoothstep(0.7, 0.3, abs(abs(r).sub(1.9))));
  const ruts = max(rut(r1), rut(r2)).mul(near);
  col = f3(col.mul(float(1).sub(lane.mul(0.05)).sub(ruts.mul(0.08))));
  if (o.slab) {
    const plot = fract(sin(dot(floor(at.div(12)), vec2(41.3, 17.7))).mul(9631.7));
    const seam = joints(at, 12, 0.14, f1(max(fwidth(at.x), fwidth(at.y)).mul(0.9)));
    col = f3(col.mul(mix(float(1 - o.slab), float(1 + o.slab * 0.6), plot)).mul(float(1).sub(seam.mul(smoothstep(330, 60, away)).mul(0.26))));
  }
  const flat = smoothstep(1.4, 0.2, positionWorld.y);
  const shore = smoothstep(0.6, 0.655, wide.w.add(fine.z.sub(0.5).mul(0.012))).mul(flat);
  const pool = smoothstep(0.655, 0.662, wide.w.add(fine.z.sub(0.5).mul(0.012))).mul(flat);
  col = f3(col.mul(float(1).sub(shore.mul(0.14))));
  m.colorNode = mix(col, vec3(...o.pool), pool.mul(0.86));
  m.roughnessNode = mix(float(0.94), float(0.56), pool);
  m.metalnessNode = float(0);
  const slope = (n: F4): F2 => f2(n.xy.mul(2).sub(1));
  const a = slope(wide), b = slope(fine);
  const lean = a.add(vec2(b.x.mul(c).add(b.y.mul(s)), b.y.mul(c).sub(b.x.mul(s))).mul(near.mul(0.5))).mul(o.relief).mul(float(1).sub(pool));
  const n = normalize(normalWorldGeometry.add(vec3(lean.x, 0, lean.y)));
  m.normalNode = normalize(cameraViewMatrix.transformDirection(n)) as unknown as Node<"vec3">;
  m.receivedShadowNode = leak(shade) as unknown as typeof m.receivedShadowNode;
  return m;
}

import { HalfFloatType, LinearFilter, LinearMipmapLinearFilter, NearestFilter, NoBlending, type Node, NodeMaterial, QuadMesh, RenderTarget, RepeatWrapping, type Texture, UnsignedByteType, type WebGPURenderer } from "three/webgpu";
import { Fn, abs, cos, dot, exp, float, floor, fract, hash, ivec2, length, max, min, mix, mod, screenCoordinate, sin, smoothstep, sqrt, textureLoad, vec2, vec3, vec4 } from "three/tsl";
import { type F1, type F2, type F4, f1, f2 } from "./node.ts";

export type Soil = "crust" | "slab" | "silt";

const SIZE = 2048;
export const TILE: Record<Soil, number> = { crust: 512, slab: 504, silt: 512 };

const TAU = Math.PI * 2;
const seedOf = (p: F2, n: number, salt: number): F1 => {
  const q = mod(p, float(n));
  return f1(q.x.add(q.y.mul(n)).add(salt * 7919 + 3));
};
const spot = (p: F2, n: number, salt: number): F2 => f2(vec2(hash(seedOf(p, n, salt)), hash(seedOf(p, n, salt + 1))));

const wave = (at: F2, n: number, salt: number): F1 => {
  const p = f2(at.mul(n));
  const i = f2(floor(p)), f = f2(fract(p));
  const u = f2(f.mul(f).mul(f).mul(f.mul(f.mul(6).sub(15)).add(10)));
  const corner = (x: number, y: number): F1 => {
    const a = hash(seedOf(f2(i.add(vec2(x, y))), n, salt)).mul(TAU);
    return f1(dot(vec2(cos(a), sin(a)), f.sub(vec2(x, y))));
  };
  return f1(mix(mix(corner(0, 0), corner(1, 0), u.x), mix(corner(0, 1), corner(1, 1), u.x), u.y).mul(1.42));
};

const drift = (at: F2, n: number, octaves: number, salt: number, fade = 0.5): F1 => {
  let sum: F1 = f1(float(0));
  let total = 0;
  for (let k = 0; k < octaves; k++) {
    const w = fade ** k;
    sum = f1(sum.add(wave(at, n << k, salt + k * 5).mul(w)));
    total += w;
  }
  return f1(sum.div(total));
};

const AROUND = [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => [x, y] as const));
const WIDE = [-2, -1, 0, 1, 2].flatMap((y) => [-2, -1, 0, 1, 2].map((x) => [x, y] as const)).filter(([x, y]) => Math.abs(x) + Math.abs(y) < 4);

const plates = (at: F2, n: number, salt: number): F1 => {
  const p = f2(at.mul(n));
  const i = f2(floor(p)), f = f2(fract(p));
  const best = vec3(9, 0, 0).toVar();
  const home = vec2(0, 0).toVar();
  for (const [x, y] of AROUND) {
    const o = vec2(x, y);
    const r = o.add(spot(f2(i.add(o)), n, salt).mul(0.86).add(0.07)).sub(f).toVar();
    const d = dot(r, r);
    const near = d.lessThan(best.x).toVar();
    home.assign(near.select(o, home));
    best.assign(near.select(vec3(d, r), best));
  }
  const edge = float(9).toVar();
  for (const [x, y] of WIDE) {
    const o = home.add(vec2(x, y));
    const r = o.add(spot(f2(i.add(o)), n, salt).mul(0.86).add(0.07)).sub(f).toVar();
    const way = r.sub(best.yz).toVar();
    const l = dot(way, way).toVar();
    edge.assign(min(edge, l.greaterThan(0.0001).select(dot(best.yz.add(r).mul(0.5), way.div(sqrt(max(l, 0.0001)))), float(9))));
  }
  return f1(edge);
};

const bump = (d: F1, wide: number): F1 => f1(exp(d.div(wide).mul(d.div(wide)).negate()));

const layers: Record<Soil, (at: F2) => F4> = {
  crust(at) {
    const warp = f2(vec2(drift(at, 24, 3, 101), drift(at, 24, 3, 151)));
    const big = plates(f2(at.add(warp.mul(0.006))), 34, 7);
    const small = plates(f2(at.add(warp.mul(0.003))), 170, 31);
    const broad = drift(at, 4, 4, 11).toVar();
    const mid = drift(at, 22, 4, 41).toVar();
    const fine = drift(at, 190, 3, 61);
    const own = mid.mul(0.5).add(0.7);
    const ridge = bump(f1(big.mul(512 / 34)), 0.7).mul(own);
    const web = bump(f1(small.mul(512 / 170)), 0.34).mul(smoothstep(-0.25, 0.4, mid));
    const height = ridge.mul(0.5).add(web.mul(0.14)).add(mid.mul(0.5)).add(fine.mul(0.16));
    const tone = broad.mul(0.62).add(mid.mul(0.24)).add(fine.mul(0.12)).add(0.5).add(ridge.mul(0.2)).add(web.mul(0.08));
    const pool = drift(at, 3, 4, 77, 0.42).mul(0.5).add(0.5).add(mid.mul(0.03));
    return vec4(height, tone, pool, ridge) as unknown as F4;
  },
  slab(at) {
    const broad = drift(at, 5, 4, 211).toVar();
    const mid = drift(at, 26, 4, 241).toVar();
    const fine = drift(at, 200, 3, 261).toVar();
    const crack = plates(f2(at.add(vec2(drift(at, 40, 3, 301), drift(at, 40, 3, 331)).mul(0.01))), 15, 271);
    const line = bump(f1(crack.mul(504 / 15)), 0.3).mul(smoothstep(0.05, 0.35, broad));
    const pit = smoothstep(0.34, 0.6, fine);
    const height = fine.mul(0.1).sub(pit.mul(0.08)).sub(line.mul(0.22)).add(mid.mul(0.2));
    const tone = broad.mul(0.4).add(mid.mul(0.3)).add(fine.mul(0.18)).add(0.5).sub(line.mul(0.34));
    const pool = drift(at, 4, 4, 281, 0.45).mul(0.5).add(0.5).add(mid.mul(0.04));
    return vec4(height, tone, pool, line) as unknown as F4;
  },
  silt(at) {
    const broad = drift(at, 4, 4, 411).toVar();
    const mid = drift(at, 18, 4, 441).toVar();
    const fine = drift(at, 190, 3, 461);
    const phase = at.x.mul(150).add(at.y.mul(64)).mul(TAU).add(mid.mul(26)).add(broad.mul(40));
    const comb = sin(phase).add(sin(phase.mul(2).add(1.1)).mul(0.22)).mul(0.5).add(0.5);
    const calm = smoothstep(-0.35, 0.25, drift(at, 11, 3, 481));
    const level = broad.mul(3.4).add(mid.mul(0.5)).fract();
    const strand = smoothstep(0, 0.16, level).mul(smoothstep(0.5, 0.16, level)).mul(smoothstep(-0.2, 0.3, mid));
    const height = comb.mul(0.17).mul(calm).add(mid.mul(1.1)).add(fine.mul(0.1)).add(strand.mul(0.16));
    const tone = broad.mul(0.5).add(mid.mul(0.24)).add(fine.mul(0.1)).add(0.46).add(strand.mul(0.24)).add(comb.sub(0.5).mul(calm).mul(0.05));
    const pool = drift(at, 3, 4, 477, 0.42).mul(0.5).add(0.5).add(mid.mul(0.03));
    return vec4(height, tone, pool, strand) as unknown as F4;
  },
};

const made = new WeakMap<WebGPURenderer, Map<Soil, Texture>>();

export function loam(renderer: WebGPURenderer, soil: Soil): Texture {
  const had = made.get(renderer) ?? new Map<Soil, Texture>();
  made.set(renderer, had);
  const old = had.get(soil);
  if (old) return old;
  const draw = (target: RenderTarget, node: Node<"vec4">): void => {
    const m = new NodeMaterial();
    m.fragmentNode = node;
    m.blending = NoBlending;
    m.depthTest = m.depthWrite = false;
    const was = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    new QuadMesh(m).render(renderer);
    renderer.setRenderTarget(was);
    m.dispose();
  };
  const rough = new RenderTarget(SIZE, SIZE, { type: HalfFloatType, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter });
  draw(rough, Fn(() => layers[soil](f2(screenCoordinate.xy.div(SIZE))))() as unknown as Node<"vec4">);
  const map = new RenderTarget(SIZE, SIZE, { type: UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, anisotropy: 8 });
  const read = (x: number, y: number): Node<"vec4"> => textureLoad(rough.texture, ivec2(screenCoordinate.xy).add(ivec2(x + SIZE, y + SIZE)).mod(ivec2(SIZE, SIZE))) as unknown as Node<"vec4">;
  const step = (2 * TILE[soil]) / SIZE;
  const here = read(0, 0);
  const slope = vec2(read(-1, 0).x.sub(read(1, 0).x), read(0, -1).x.sub(read(0, 1).x)).div(step);
  draw(map, vec4(slope.div(length(vec3(slope, 1))).mul(0.5).add(0.5), here.y.clamp(0, 1), here.z.clamp(0, 1)) as unknown as Node<"vec4">);
  rough.dispose();
  had.set(soil, map.texture);
  return map.texture;
}

export const joints = (p: F2, side: number, wide: number, blur: F1): F1 => {
  const q = abs(p.div(side).fract().sub(0.5)).mul(side);
  return f1(smoothstep(float(side / 2 - wide).sub(blur), float(side / 2 - wide * 0.4), max(q.x, q.y)));
};

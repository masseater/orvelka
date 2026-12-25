import { DataTexture, FloatType, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, NearestFilter, type Node, RGFormat, RenderTarget, RepeatWrapping, type Texture, UnsignedByteType, type WebGPURenderer } from "three/webgpu";
import { Fn, abs, cos, dot, exp, float, floor, hash, int, inverseSqrt, ivec2, length, max, min, mix, screenCoordinate, select, sin, smoothstep, texture, textureLoad, uint, vec2, vec3, vec4 } from "three/tsl";
import { TAU } from "../sim/math.ts";
import { bake } from "./bake.ts";
import { type F1, type F2, type F4, f1, f2, f4 } from "./node.ts";

export type Soil = "crust" | "slab" | "silt";

const SIZE = 2048;
const CALM = 1024;
export const TILE: Record<Soil, number> = { crust: 512, slab: 504, silt: 512 };

const JITTER = { least: 0.07, span: 0.86 };

type Cell = Node<"ivec2">;
interface Lattice {
  n: number;
  salt: number;
}
interface Wave extends Lattice {
  share: number;
}
type Drift = readonly Wave[];
type Dice = (l: Lattice, cell: Cell) => F2;

interface Recipe {
  calm: readonly Drift[];
  near: readonly Drift[];
  plates: readonly Lattice[];
  paint: (at: F2, calm: F4, near: readonly F1[], platesAt: (at: F2, l: Lattice) => F1) => F4;
}

const drift = (n: number, octaves: number, salt: number, fade = 0.5): Drift => {
  const shares = Array.from({ length: octaves }, (_, k) => fade ** k);
  const whole = shares.reduce((a, b) => a + b);
  return shares.map((w, k) => ({ n: n << k, salt: salt + k * 5, share: w / whole }));
};

const wave = (at: F2, w: Wave, slope: Dice): F1 => {
  const p = f2(at.mul(w.n)).toVar();
  const f = f2(p.fract()).toVar();
  const u = f2(f.mul(f).mul(f).mul(f.mul(f.mul(6).sub(15)).add(10))).toVar();
  const here = ivec2(p).toVar();
  const next = here.add(1).mod(w.n).toVar();
  const corner = (x: number, y: number): F1 => f1(dot(slope(w, ivec2(x ? next.x : here.x, y ? next.y : here.y) as unknown as Cell), f.sub(vec2(x, y))));
  return f1(mix(mix(corner(0, 0), corner(1, 0), u.x), mix(corner(0, 1), corner(1, 1), u.x), u.y).mul(1.42));
};

const sum = (at: F2, d: Drift, slope: Dice): F1 => f1(d.map((w) => wave(at, w, slope).mul(w.share)).reduce((a, b) => a.add(b) as never)).toVar() as F1;

const REACH = [-1, 0, 1, 2];
const AROUND = REACH.flatMap((y) => REACH.map((x) => [x, y] as const));

const plates = (at: F2, l: Lattice, spot: Dice): F1 => {
  const p = f2(at.mul(l.n)).toVar();
  const home = f2(floor(p.sub(0.5))).toVar();
  const f = f2(p.sub(home)).toVar();
  const base = ivec2(home).add(l.n).toVar();
  const best = vec3(9, 0, 0).toVar();
  const seen = AROUND.map(([x, y]) => {
    const way = spot(l, base.add(ivec2(x, y)).mod(l.n) as unknown as Cell).mul(JITTER.span).add(vec2(x, y).add(JITTER.least)).sub(f).toVar();
    const one = vec3(dot(way, way), way).toVar();
    best.assign(select(one.x.lessThan(best.x), one, best));
    return one;
  });
  const edge = float(9).toVar();
  for (const one of seen) {
    const across = one.yz.sub(best.yz).toVar();
    const far = dot(across, across).toVar();
    edge.assign(min(edge, select(far.greaterThan(0.0001), one.x.sub(best.x).mul(0.5).mul(inverseSqrt(max(far, 0.0001))), float(9))));
  }
  return f1(edge);
};

const bump = (d: F1, wide: number): F1 => f1(exp(d.div(wide).mul(d.div(wide)).negate()));

const BIG: Lattice = { n: 112, salt: 7 };
const SMALL: Lattice = { n: 300, salt: 31 };
const CRACK: Lattice = { n: 15, salt: 271 };

const recipes: Record<Soil, Recipe> = {
  crust: {
    calm: [drift(24, 3, 101), drift(24, 3, 151), drift(4, 4, 11), drift(3, 4, 77, 0.42)],
    near: [drift(22, 4, 41), drift(190, 3, 61)],
    plates: [BIG, SMALL],
    paint(at, calm, [mid, fine], platesAt) {
      const big = platesAt(f2(at.add(calm.xy.mul(0.0035))), BIG);
      const small = platesAt(f2(at.add(calm.xy.mul(0.002))), SMALL);
      const own = mid!.mul(0.5).add(0.7);
      const ridge = bump(f1(big.mul(512 / BIG.n)), 0.36).mul(own).toVar();
      const web = bump(f1(small.mul(512 / SMALL.n)), 0.24).mul(smoothstep(-0.25, 0.4, mid!)).toVar();
      const height = ridge.mul(0.26).add(web.mul(0.07)).add(mid!.mul(0.5)).add(fine!.mul(0.13));
      const tone = calm.z.mul(0.62).add(mid!.mul(0.24)).add(fine!.mul(0.12)).add(0.5).add(ridge.mul(0.2)).add(web.mul(0.08));
      const pool = calm.w.mul(0.5).add(0.5).add(mid!.mul(0.03));
      return f4(vec4(height, tone, pool, ridge));
    },
  },
  slab: {
    calm: [drift(40, 3, 301), drift(40, 3, 331), drift(5, 4, 211), drift(4, 4, 281, 0.45)],
    near: [drift(26, 4, 241), drift(200, 3, 261)],
    plates: [CRACK],
    paint(at, calm, [mid, fine], platesAt) {
      const crack = platesAt(f2(at.add(calm.xy.mul(0.01))), CRACK);
      const line = bump(f1(crack.mul(504 / CRACK.n)), 0.3).mul(smoothstep(0.05, 0.35, calm.z)).toVar();
      const pit = smoothstep(0.34, 0.6, fine!);
      const height = fine!.mul(0.1).sub(pit.mul(0.08)).sub(line.mul(0.22)).add(mid!.mul(0.2));
      const tone = calm.z.mul(0.4).add(mid!.mul(0.3)).add(fine!.mul(0.18)).add(0.5).sub(line.mul(0.34));
      const pool = calm.w.mul(0.5).add(0.5).add(mid!.mul(0.04));
      return f4(vec4(height, tone, pool, line));
    },
  },
  silt: {
    calm: [drift(4, 4, 411), drift(11, 3, 481), drift(3, 4, 477, 0.42)],
    near: [drift(18, 4, 441), drift(190, 3, 461)],
    plates: [],
    paint(at, calm, [mid, fine]) {
      const phase = at.x.mul(150).add(at.y.mul(64)).mul(TAU).add(mid!.mul(26)).add(calm.x.mul(40)).toVar();
      const comb = sin(phase).add(sin(phase.mul(2).add(1.1)).mul(0.22)).mul(0.5).add(0.5).toVar();
      const still = smoothstep(-0.35, 0.25, calm.y).toVar();
      const level = calm.x.mul(3.4).add(mid!.mul(0.5)).fract().toVar();
      const strand = smoothstep(0, 0.16, level).mul(smoothstep(0.5, 0.16, level)).mul(smoothstep(-0.2, 0.3, mid!)).toVar();
      const height = comb.mul(0.17).mul(still).add(mid!.mul(1.1)).add(fine!.mul(0.1)).add(strand.mul(0.16));
      const tone = calm.x.mul(0.5).add(mid!.mul(0.24)).add(fine!.mul(0.1)).add(0.46).add(strand.mul(0.24)).add(comb.sub(0.5).mul(still).mul(0.05));
      const pool = calm.z.mul(0.5).add(0.5).add(mid!.mul(0.03));
      return f4(vec4(height, tone, pool, strand));
    },
  },
};

const seedOf = ({ salt }: Lattice, k = 0): number => (salt + k) * 7919 + 3;

function chance(seed: number): number {
  const state = (Math.imul(seed, 747796405) + 2891336453) >>> 0;
  const word = Math.imul((state >>> ((state >>> 28) + 4)) ^ state, 277803737);
  return (((word >>> 22) ^ word) >>> 0) / 2 ** 32;
}

const ROW = 1024;
const TABLED = 200;

class Table {
  readonly map: DataTexture;
  private readonly from = new Map<Lattice, number>();

  constructor(waves: readonly Wave[], spots: readonly Lattice[]) {
    let size = 0;
    for (const l of [...waves, ...spots]) {
      this.from.set(l, size);
      size += l.n * l.n;
    }
    const rows = Math.ceil(size / ROW);
    const pairs = new Float32Array(rows * ROW * 2);
    const deal = (l: Lattice, face: (k: number, at: number) => void): void => {
      const first = this.from.get(l)!;
      for (let k = 0; k < l.n * l.n; k++) face(k, 2 * (first + k));
    };
    for (const l of waves) {
      deal(l, (k, at) => {
        const turn = chance(k + seedOf(l)) * TAU;
        pairs[at] = Math.cos(turn);
        pairs[at + 1] = Math.sin(turn);
      });
    }
    for (const l of spots) {
      deal(l, (k, at) => {
        pairs[at] = chance(k + seedOf(l));
        pairs[at + 1] = chance(k + seedOf(l, 1));
      });
    }
    this.map = new DataTexture(pairs, ROW, rows, RGFormat, FloatType);
    this.map.needsUpdate = true;
  }

  has(l: Lattice): boolean {
    return this.from.has(l);
  }

  readonly at: Dice = (l, cell) => {
    const k = int(cell.y.mul(l.n).add(cell.x).add(this.from.get(l)!)).toVar();
    return f2(textureLoad(this.map, ivec2(k.mod(ROW), k.div(ROW))).xy);
  };
}

const rolled: Dice = (l, cell) => {
  const turn = hash(uint(cell.y.mul(l.n).add(cell.x).add(seedOf(l)))).mul(TAU).toVar();
  return f2(vec2(cos(turn), sin(turn)));
};

const made = new WeakMap<WebGPURenderer, Map<Soil, Texture>>();

export function loam(renderer: WebGPURenderer, soil: Soil): Texture {
  const had = made.get(renderer) ?? new Map<Soil, Texture>();
  made.set(renderer, had);
  const old = had.get(soil);
  if (old) return old;
  const { calm, near, plates: spots, paint } = recipes[soil];
  const table = new Table([...calm, ...near].flat().filter((w) => w.n <= TABLED), spots);
  const slope: Dice = (l, cell) => (table.has(l) ? table.at : rolled)(l, cell);
  const still = new RenderTarget(CALM, CALM, { type: HalfFloatType, depthBuffer: false, wrapS: RepeatWrapping, wrapT: RepeatWrapping });
  bake(renderer, still, Fn(() => {
    const at = f2(screenCoordinate.xy.div(CALM)).toVar();
    const [x, y, z, w = float(0)] = calm.map((d) => sum(at, d, slope));
    return vec4(x!, y!, z!, w);
  })() as unknown as Node<"vec4">);
  const rough = new RenderTarget(SIZE, SIZE, { type: HalfFloatType, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter });
  bake(renderer, rough, Fn(() => {
    const at = f2(screenCoordinate.xy.div(SIZE)).toVar();
    return paint(at, f4(texture(still.texture, at, float(0))).toVar() as F4, near.map((d) => sum(at, d, slope)), (p, l) => plates(p, l, table.at));
  })() as unknown as Node<"vec4">, () => {
    still.dispose();
    table.map.dispose();
  });
  const map = new RenderTarget(SIZE, SIZE, { type: UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, anisotropy: 8 });
  const read = (x: number, y: number): Node<"vec4"> => textureLoad(rough.texture, ivec2(screenCoordinate.xy).add(ivec2(x + SIZE, y + SIZE)).mod(ivec2(SIZE, SIZE))) as unknown as Node<"vec4">;
  const step = (2 * TILE[soil]) / SIZE;
  const here = read(0, 0);
  const lean = vec2(read(-1, 0).x.sub(read(1, 0).x), read(0, -1).x.sub(read(0, 1).x)).div(step);
  bake(renderer, map, vec4(lean.div(length(vec3(lean, 1))).mul(0.5).add(0.5), here.y.clamp(0, 1), here.z.clamp(0, 1)) as unknown as Node<"vec4">, () => rough.dispose());
  had.set(soil, map.texture);
  return map.texture;
}

export const joints = (p: F2, side: number, wide: number, blur: F1): F1 => {
  const q = abs(p.div(side).fract().sub(0.5)).mul(side);
  return f1(smoothstep(float(side / 2 - wide).sub(blur), float(side / 2 - wide * 0.4), max(q.x, q.y)));
};

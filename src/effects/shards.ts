import {
  attribute,
  float,
  floor,
  fract,
  mix,
  positionGeometry,
  smoothstep,
  step,
  texture,
  vec2,
  vec3,
} from "three/tsl";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardNodeMaterial,
  Quaternion,
  Vector3,
} from "three/webgpu";
import { elapse, f1, f3, f4, grainTexture, type V } from "#/render/index.ts";

export interface ShardOptions {
  at: V;
  vel: V;
  size: number;
  color: V;
  life: number;
  floor: number;
  hot?: number;
  smoky?: boolean;
  delay?: number;
  kind?: number;
}

interface Shard extends Required<Omit<ShardOptions, "at" | "vel" | "size">> {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: V;
  turn: Euler;
  spin: V;
  age: number;
  kind: number;
  seed: number;
  rest: boolean;
}

type P2 = readonly [number, number];
type P3 = readonly [number, number, number];
type Skin = (face: readonly P3[], paint: number) => void;

function belts(rings: readonly (readonly P3[])[], lay: (a: P3, b: P3, c: P3, d: P3) => void): void {
  rings.slice(1).forEach((top, k) =>
    top.forEach((d, i) => {
      const [low, j] = [rings[k]!, (i + 1) % top.length];
      lay(low[i]!, low[j]!, top[j]!, d);
    }),
  );
}

function plate(put: Skin, rim: readonly P2[], deep: number, bow: number, ribs = 0): void {
  const lift = (x: number, y: number): number => bow * (0.5 - x * x) + 0.1 * bow * y;
  const ring = (k: number, h: number): P3[] =>
    rim.map(([x, y]) => [x * k, y * k, lift(x * k, y * k) + h]);
  const cap = (r: readonly P3[], paint: number): void => {
    const mid: P3 = [
      0,
      0,
      r.reduce((m, p) => m + p[2] - lift(p[0], p[1]), 0) / r.length + lift(0, 0),
    ];
    r.forEach((p, i) => put([mid, p, r[(i + 1) % r.length]!], paint));
  };
  const wall = (low: readonly P3[], top: readonly P3[], paint: number): void =>
    belts([low, top], (...face) => put(face, paint));
  const [low, edge, top] = [ring(0.95, -deep), ring(1, deep * 0.45), ring(0.9, deep)];
  cap(top, 1);
  wall(edge, top, 0.55);
  wall(low, edge, 0);
  cap(low.slice().reverse(), 0);
  for (let i = 0; i < ribs; i++)
    block(put, [(i - (ribs - 1) / 2) * 0.62, 0, lift(0, 0) - deep - 0.09], [0.06, 0.42, 0.12], 0);
}

function block(put: Skin, [x, y, z]: P3, [a, b, c]: P3, paint: number): void {
  const v = (i: number, j: number, k: number): P3 => [x + a * i, y + b * j, z + c * k];
  put([v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)], paint);
  put([v(-1, 1, -1), v(1, 1, -1), v(1, -1, -1), v(-1, -1, -1)], 0);
  put([v(1, -1, 1), v(1, -1, -1), v(1, 1, -1), v(1, 1, 1)], 0);
  put([v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1)], 0);
  put([v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1)], 0);
  put([v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1)], 0);
}

function tube(
  put: Skin,
  path: readonly (readonly [x: number, y: number, r: number])[],
  sides: number,
  paint = 0,
): void {
  const ring = path.map(([x, y, r]) =>
    Array.from({ length: sides }, (_, i): P3 => {
      const a = (i / sides) * Math.PI * 2;
      return [x, y + Math.cos(a) * r, Math.sin(a) * r];
    }),
  );
  belts(ring, (...face) => put(face, paint));
  put(ring[0]!.slice().reverse(), paint);
  put(ring[ring.length - 1]!, 0);
}

const RAW = 2;

function lump(
  put: Skin,
  rings: readonly (readonly [y: number, r: number, turn: number])[],
  sides: number,
): void {
  const ring = rings.map(([y, r, turn], k) =>
    Array.from({ length: sides }, (_, i): P3 => {
      const a = ((i + turn) / sides) * Math.PI * 2;
      const wide = r * (1 + 0.22 * Math.sin(i * 2.3 + k * 1.7));
      return [Math.cos(a) * wide, y + 0.12 * Math.sin(i * 1.9 + k), Math.sin(a) * wide * 0.8];
    }),
  );
  belts(ring, (a, b, c, d) => {
    put([a, d, c], RAW);
    put([a, c, b], RAW);
  });
  put(ring[0]!, RAW);
  put(ring[ring.length - 1]!.slice().reverse(), RAW);
}

const SHAPES: readonly ((put: Skin) => void)[] = [
  (put) =>
    plate(
      put,
      [
        [-1, -0.55],
        [-0.3, -0.72],
        [0.35, -0.68],
        [1, -0.3],
        [0.86, 0.12],
        [0.62, 0.66],
        [0.1, 0.5],
        [-0.3, 0.72],
        [-0.82, 0.5],
      ],
      0.07,
      0.34,
      2,
    ),
  (put) =>
    plate(
      put,
      [
        [-1, -0.2],
        [0.1, -0.34],
        [0.95, -0.12],
        [0.55, 0.12],
        [0.2, 0.3],
        [-0.5, 0.18],
      ],
      0.05,
      0.16,
    ),
  (put) =>
    tube(
      put,
      [
        [-1, -0.05, 0.12],
        [-0.62, -0.05, 0.12],
        [-0.6, -0.05, 0.19],
        [-0.36, -0.03, 0.19],
        [-0.34, -0.03, 0.11],
        [0.3, 0.05, 0.11],
        [0.9, 0.34, 0.1],
      ],
      7,
    ),
  (put) => {
    plate(
      put,
      [
        [-0.72, -0.6],
        [0.5, -0.66],
        [0.74, -0.4],
        [0.72, 0.42],
        [0.2, 0.66],
        [-0.7, 0.5],
      ],
      0.16,
      0.06,
    );
    block(put, [-0.1, -0.05, -0.34], [0.4, 0.34, 0.22], 0);
    block(put, [0.36, 0.1, -0.5], [0.1, 0.12, 0.24], 0);
  },
  (put) =>
    tube(
      put,
      [
        [-0.3, 0, 0.34],
        [-0.26, 0, 0.6],
        [-0.08, 0, 0.62],
        [-0.06, 0, 0.46],
        [0.08, 0, 0.46],
        [0.1, 0, 0.58],
        [0.26, 0, 0.56],
        [0.3, 0, 0.3],
      ],
      11,
    ),
  (put) =>
    tube(
      put,
      [
        [-1, 0, 0.33],
        [-0.9, 0, 0.33],
        [-0.86, 0, 0.27],
        [-0.78, 0, 0.27],
        [-0.74, 0, 0.32],
        [0.9, 0, 0.3],
      ],
      9,
      1,
    ),
  (put) =>
    lump(
      put,
      [
        [-0.7, 0.42, 0],
        [-0.2, 0.92, 0.3],
        [0.35, 0.8, 0.1],
        [0.75, 0.3, 0.4],
      ],
      6,
    ),
  (put) =>
    lump(
      put,
      [
        [-1.7, 0.1, 0],
        [-1, 0.36, 0.1],
        [0.8, 0.42, 0.2],
        [1.5, 0.14, 0.1],
      ],
      5,
    ),
  (put) => block((face) => put(face, RAW), [0, 0, 0], [1.9, 0.28, 0.07], 0),
];
export const CASE = 5;
export const LUMP = 6;
export const SPLINTER = 7;
export const BOARD = 8;
const PICK = [0, 0, 1, 1, 1, 2, 2, 3, 3, 4];

function shape(build: (put: Skin) => void): BufferGeometry {
  const pos: number[] = [];
  const paint: number[] = [];
  build((face, k) => {
    for (let i = 1; i < face.length - 1; i++)
      for (const p of [face[0]!, face[i]!, face[i + 1]!]) {
        pos.push(...p);
        paint.push(k);
      }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("aPaint", new BufferAttribute(new Float32Array(paint), 1));
  g.computeVertexNormals();
  return g;
}

const LIMIT = 80;
const COLD = 0.01;

export class Shards {
  readonly meshes: InstancedMesh[];
  private readonly glow: InstancedBufferAttribute[];
  private list: Shard[] = [];
  private seed = 5;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly p = new Vector3();
  private readonly s = new Vector3();
  private readonly c = new Color();

  constructor() {
    const material = new MeshStandardNodeMaterial();
    const own = f4(attribute("aShard", "vec4"));
    const paint = f1(attribute("aPaint", "float"));
    const seed = f1(floor(own.w));
    const hot = f1(fract(own.w));
    const p = positionGeometry;
    const grain = f4(
      texture(
        grainTexture(),
        vec2(
          p.x.add(p.z.mul(0.7)).mul(0.21).add(seed.mul(0.137)),
          p.y.sub(p.z.mul(0.7)).mul(0.21).add(seed.mul(0.271)),
        ),
      ),
    );
    const char = f1(smoothstep(0.46, 0.64, grain.x.mul(0.65).add(grain.w.mul(0.35))));
    const bare = f1(smoothstep(0.5, 0.6, grain.w));
    const raw = f1(step(1.5, paint));
    const coat = f1(mix(paint.mul(float(1).sub(char.mul(0.86))), float(1), raw));
    const metal = f3(mix(vec3(0.05, 0.042, 0.04), vec3(0.2, 0.18, 0.165), bare));
    material.colorNode = mix(metal, own.xyz, coat) as unknown as typeof material.colorNode;
    material.roughnessNode = mix(
      float(0.48),
      float(0.62),
      coat,
    ) as unknown as typeof material.roughnessNode;
    material.metalnessNode = float(1)
      .sub(coat)
      .mul(0.55) as unknown as typeof material.metalnessNode;
    material.emissiveNode = vec3(5, 1.1, 0.1).mul(
      f1(hot.mul(hot).mul(float(1).sub(coat.mul(0.8)))),
    ) as unknown as typeof material.emissiveNode;
    this.glow = [];
    this.meshes = SHAPES.map((o) => {
      const g = shape(o);
      const a = new InstancedBufferAttribute(new Float32Array(LIMIT * 4), 4);
      a.setUsage(DynamicDrawUsage);
      g.setAttribute("aShard", a);
      this.glow.push(a);
      const mesh = new InstancedMesh(g, material, LIMIT);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.count = 0;
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      return mesh;
    });
  }

  private dice(a = 1, b = -a): number {
    this.seed = (this.seed * 48271) % 2147483647;
    return b + (a - b) * (this.seed / 2147483647);
  }

  add(o: ShardOptions): void {
    if (this.list.length >= LIMIT * SHAPES.length) this.list.shift();
    const kind = o.kind ?? PICK[Math.floor(this.dice(PICK.length - 0.01, 0))]!;
    this.list.push({
      x: o.at[0],
      y: o.at[1],
      z: o.at[2],
      vx: o.vel[0],
      vy: o.vel[1],
      vz: o.vel[2],
      color: o.color,
      life: o.life,
      floor: o.floor,
      hot: o.hot ?? 0,
      smoky: o.smoky ?? false,
      delay: o.delay ?? 0,
      scale: [
        o.size * this.dice(1.25, 0.75),
        o.size * this.dice(1.15, 0.7),
        o.size * this.dice(1.25, 0.75),
      ],
      turn: new Euler(this.dice(3), this.dice(3), this.dice(3)),
      spin: [this.dice(0.42), this.dice(0.3), this.dice(0.42)],
      age: 0,
      kind,
      seed: Math.floor(this.dice(31.9, 0)),
      rest: false,
    });
  }

  tick(trail: (at: V, k: number, hot: number) => void): void {
    elapse(this.list, (s) => {
      s.hot *= 0.955;
      if (!s.rest) {
        s.vx *= 0.985;
        s.vz *= 0.985;
        s.vy = s.vy * 0.99 - 0.055;
        s.x += s.vx;
        s.y += s.vy;
        s.z += s.vz;
        s.turn.x += s.spin[0];
        s.turn.y += s.spin[1];
        s.turn.z += s.spin[2];
        const low = s.floor + s.scale[2] * 0.3;
        if (s.y < low && s.vy < 0) {
          s.y = low;
          if (s.vy > -0.24) {
            s.rest = true;
            s.turn.x = Math.round(s.turn.x / Math.PI) * Math.PI + Math.PI / 2;
            s.turn.y = 0;
          } else {
            s.vy *= -0.36;
            s.vx *= 0.58;
            s.vz *= 0.58;
            s.spin = [s.spin[0] * -0.6, s.spin[1] * 0.5, s.spin[2] * 0.6];
          }
        }
        if (s.smoky && s.age < 34 && s.age % 2 === 0) trail([s.x, s.y, s.z], 1 - s.age / 40, s.hot);
      }
    });
  }

  write(alpha: number): void {
    const count = this.meshes.map(() => 0);
    const back = 1 - alpha;
    for (const s of this.list) {
      if (s.delay > 0) continue;
      const i = count[s.kind]!;
      if (i >= LIMIT) continue;
      count[s.kind] = i + 1;
      const move = s.rest ? 0 : back;
      const k = Math.min(1, (s.life - s.age) / 14);
      this.m.compose(
        this.p.set(s.x - s.vx * move, s.y - s.vy * move, s.z - s.vz * move),
        this.q.setFromEuler(s.turn),
        this.s.set(s.scale[0] * k, s.scale[1] * k, s.scale[2] * k),
      );
      this.meshes[s.kind]!.setMatrixAt(i, this.m);
      this.c.setRGB(...s.color);
      this.glow[s.kind]!.setXYZW(
        i,
        this.c.r,
        this.c.g,
        this.c.b,
        s.seed + COLD + Math.min(0.98, s.hot),
      );
    }
    this.meshes.forEach((mesh, i) => {
      mesh.count = count[i]!;
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) return;
      mesh.instanceMatrix.needsUpdate = true;
      this.glow[i]!.needsUpdate = true;
    });
  }

  clear(): void {
    this.list.length = 0;
  }
}

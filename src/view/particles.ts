import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, NormalBlending, type Node, DoubleSide, Vector3,
} from "three/webgpu";
import {
  abs, atan, attribute, cameraPosition, cameraWorldMatrix, clamp, cos, cross, dot, float, floor, length, max as larger, mix, mrt, mx_noise_float, normalize, positionGeometry, pow, select, sin, smoothstep, time, uniform, uv, varying, vec3, vec4, vertexStage,
} from "three/tsl";

type V = [number, number, number];
type F = Node<"float">;
type V3 = Node<"vec3">;
const either3 = (c: unknown, a: unknown, b: unknown): V3 => select(c as Node<"bool">, a as V3, b as V3) as unknown as V3;
const either = (c: unknown, a: unknown, b: unknown): F => select(c as Node<"bool">, a as F, b as F) as unknown as F;
const power = (a: unknown, n: number): F => pow(a as F, n) as unknown as F;
const silent = () => mrt({ normal: vec4(0, 0, 0, 0) });

export const SPRITE = { smoke: 0, streak: 1, flash: 2, ring: 3, flake: 4, ground: 5 } as const;

export interface SpriteOptions {
  at: V;
  vel?: V;
  size: number;
  grow?: number;
  color: V;
  alpha?: number;
  life: number;
  drag?: number;
  fall?: number;
  spin?: number;
  stretch?: number;
  floor?: number;
  normal?: V;
}

interface Sprite {
  type: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  size: number; grow: number;
  r: number; g: number; b: number; a: number;
  age: number; life: number;
  drag: number; fall: number;
  rot: number; spin: number;
  stretch: number;
  floor: number;
  seed: number;
  nx: number; ny: number; nz: number;
}

export class Sprites {
  readonly mesh: Mesh;
  private list: Sprite[] = [];
  private data: Float32Array[];
  private attrs: InstancedBufferAttribute[];
  private geometry: InstancedBufferGeometry;
  readonly sun = uniform(new Vector3(0, 1, 0));
  private seed = 1;

  constructor(private readonly max: number, additive: boolean) {
    const g = new InstancedBufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.data = [0, 1, 2, 3].map(() => new Float32Array(max * 4));
    this.attrs = this.data.map((d) => {
      const a = new InstancedBufferAttribute(d, 4);
      a.setUsage(DynamicDrawUsage);
      return a;
    });
    ["iA", "iB", "iC", "iD"].forEach((n, i) => g.setAttribute(n, this.attrs[i]!));
    g.instanceCount = 0;
    this.geometry = g;
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, fog: false, blending: NormalBlending });
    const A = attribute("iA", "vec4") as unknown as Node<"vec4">;
    const B = attribute("iB", "vec4") as unknown as Node<"vec4">;
    const C = attribute("iC", "vec4") as unknown as Node<"vec4">;
    const D = attribute("iD", "vec4") as unknown as Node<"vec4">;
    const right = (cameraWorldMatrix as unknown as { element(i: number): Node<"vec4"> }).element(0).xyz;
    const up = (cameraWorldMatrix as unknown as { element(i: number): Node<"vec4"> }).element(1).xyz;
    const q = positionGeometry.xy;
    const cr = cos(C.y);
    const sr = sin(C.y);
    const rx = q.x.mul(cr).sub(q.y.mul(sr));
    const ry = q.x.mul(sr).add(q.y.mul(cr));
    const facing = right.mul(rx).add(up.mul(ry)).mul(A.w);
    const vl = larger(length(D.xyz), 0.0001);
    const axis = D.xyz.div(vl);
    const eye = normalize(cameraPosition.sub(A.xyz));
    const flank = normalize(cross(axis, eye).add(vec3(0.0001, 0, 0)));
    const streak = axis.mul(q.y.mul(larger(vl, A.w))).add(flank.mul(q.x.mul(A.w)));
    const t1 = normalize(cross(axis, either3(abs(axis.y).greaterThan(0.9), vec3(1, 0, 0), vec3(0, 1, 0))));
    const t2 = cross(axis, t1);
    const flat = t1.mul(rx).add(t2.mul(ry)).mul(A.w);
    const kind = floor(C.x.add(0.5));
    const isStreak = kind.equal(1);
    const isFlat = kind.equal(5);
    const place = A.xyz.add(either3(isStreak, streak, either3(isFlat, flat, facing)));
    m.positionNode = place;
    const c = varying(B, "vColor") as unknown as Node<"vec4">;
    const i = varying(C, "vInfo") as unknown as Node<"vec4">;
    const height = vertexStage(place.y.sub(D.w)) as unknown as Node<"float">;
    const p = uv().mul(2).sub(1);
    const r = length(p);
    const seed = i.w;
    const life = i.z;
    const k = floor(i.x.add(0.5));
    const swirl = mx_noise_float(vec3(p.mul(1.5).add(seed.mul(17)), life.mul(1.1).add(seed.mul(5)))).mul(0.5).add(0.5);
    const detail = mx_noise_float(vec3(p.mul(4.2).add(seed.mul(31)), life.mul(1.6))).mul(0.5).add(0.5);
    const body = clamp(float(1).sub(r).mul(1.9).add(swirl.mul(0.8)).add(detail.mul(0.4)).sub(0.72).sub(life.mul(0.55)), 0, 1);
    const smokeA = smoothstep(0.02, 0.5, body).mul(smoothstep(0, 0.12, life).mul(0.5).add(0.5));
    const relief = clamp(p.y.mul(0.42).add(p.x.mul(-0.2)).add(swirl.sub(0.5).mul(1.5)).add(0.55), 0.18, 1.15);
    const streakA = smoothstep(1, 0.1, abs(p.x)).mul(smoothstep(1, 0.2, abs(p.y)));
    const ang = atan(p.y, p.x);
    const spikes = power(abs(cos(ang.mul(3).add(seed.mul(9)))), 6).mul(0.6).add(0.4);
    const flashA = power(clamp(float(1).sub(r.div(spikes)), 0, 1), 1.4).add(power(clamp(float(1).sub(r.mul(1.4)), 0, 1), 2));
    const band = float(0.86).sub(life.mul(0.08));
    const ringA = smoothstep(float(0.2).mul(float(1).sub(life)).add(0.03), 0, abs(r.sub(band))).mul(mix(float(0.45), float(1), smoothstep(0.3, 0.6, mx_noise_float(vec3(ang.mul(2), seed.mul(9), life)).mul(0.5).add(0.5))));
    const turn = cos(life.mul(26).add(seed.mul(40)));
    const thin = p.x.div(abs(turn).mul(0.82).add(0.18));
    const skew = seed.mul(0.9).sub(0.3);
    const cut = larger(larger(abs(thin.add(p.y.mul(skew))).mul(float(1.05).add(seed.mul(0.9))), abs(p.y.sub(thin.mul(0.35))).mul(1.15)), abs(thin.sub(p.y.mul(0.7))).mul(1.1));
    const flakeA = smoothstep(0.78, 0.7, cut);
    const alpha = either(k.equal(0), smokeA, either(k.equal(1), streakA, either(k.equal(2), flashA, either(k.equal(4), flakeA, ringA))));
    const low = smoothstep(-0.2, 2.6, height);
    m.colorNode = c.rgb.mul(either(k.equal(0), relief, either(k.equal(4), turn.mul(0.5).add(0.95), float(1))));
    m.opacityNode = alpha.mul(c.a).mul(either(k.equal(0), low, float(1)));
    m.mrtNode = silent();
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = additive ? 6 : 5;
  }

  add(type: number, o: SpriteOptions): void {
    if (this.list.length >= this.max) this.list.shift();
    this.seed = (this.seed * 16807) % 2147483647;
    const s = this.seed / 2147483647;
    const v = o.vel ?? [0, 0, 0];
    const n = o.normal ?? [0, 1, 0];
    this.list.push({
      type, x: o.at[0], y: o.at[1], z: o.at[2], vx: v[0], vy: v[1], vz: v[2], size: o.size, grow: o.grow ?? 0, r: o.color[0], g: o.color[1], b: o.color[2], a: o.alpha ?? 1,
      age: 0, life: o.life, drag: o.drag ?? 0.94, fall: o.fall ?? 0, rot: s * 6.28, spin: (o.spin ?? 0.02) * (s > 0.5 ? 1 : -1), stretch: o.stretch ?? 0, floor: o.floor ?? -999, seed: s, nx: n[0], ny: n[1], nz: n[2],
    });
  }

  tick(): void {
    let n = 0;
    for (const s of this.list) {
      s.age++;
      if (s.age >= s.life) continue;
      s.vx *= s.drag; s.vy = s.vy * s.drag - s.fall; s.vz *= s.drag;
      s.x += s.vx; s.y += s.vy; s.z += s.vz;
      if (s.type === SPRITE.flake && s.y < s.floor + 0.2) {
        s.y = s.floor + 0.2;
        s.vy = Math.abs(s.vy) * 0.3;
        s.vx *= 0.6; s.vz *= 0.6; s.spin *= 0.5;
      }
      s.rot += s.spin;
      s.size += s.grow * (1 - s.age / s.life);
      this.list[n++] = s;
    }
    this.list.length = n;
  }

  write(alpha: number, eye: Vector3): void {
    if (this.mesh.renderOrder === 5) for (const s of this.list) (s as unknown as { d: number }).d = (s.x - eye.x) ** 2 + (s.y - eye.y) ** 2 + (s.z - eye.z) ** 2;
    const list = this.mesh.renderOrder === 5 ? this.list.slice().sort((a, b) => (b as unknown as { d: number }).d - (a as unknown as { d: number }).d) : this.list;
    const [a, b, c, d] = this.data as [Float32Array, Float32Array, Float32Array, Float32Array];
    list.forEach((s, i) => {
      const j = i * 4;
      const back = 1 - alpha;
      const t = (s.age - back) / s.life;
      const fade = s.type === SPRITE.smoke ? Math.min(1, (1 - t) * 1.6) : s.type === SPRITE.flake ? Math.min(1, (1 - t) * 5) : 1 - t * t;
      const near = Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z);
      a[j] = s.x - s.vx * back; a[j + 1] = s.y - s.vy * back; a[j + 2] = s.z - s.vz * back; a[j + 3] = Math.max(0.01, s.size);
      b[j] = s.r; b[j + 1] = s.g; b[j + 2] = s.b; b[j + 3] = s.a * fade * Math.min(1, Math.max(0, (near - 14 - s.size * 0.9) / 26));
      c[j] = s.type; c[j + 1] = s.rot; c[j + 2] = t; c[j + 3] = s.seed;
      const st = s.type === SPRITE.streak;
      d[j] = st ? s.vx * s.stretch : s.nx; d[j + 1] = st ? s.vy * s.stretch : s.ny; d[j + 2] = st ? s.vz * s.stretch : s.nz; d[j + 3] = s.floor;
    });
    for (const t of this.attrs) {
      t.clearUpdateRanges();
      t.addUpdateRange(0, Math.max(4, list.length * 4));
      t.needsUpdate = true;
    }
    this.geometry.instanceCount = list.length;
    this.mesh.visible = list.length > 0;
  }

  clear(): void {
    this.list.length = 0;
  }
}

export class Beams {
  readonly mesh: Mesh;
  private data: Float32Array[];
  private attrs: InstancedBufferAttribute[];
  private geometry: InstancedBufferGeometry;
  private n = 0;

  constructor(private max: number) {
    const rings = 7;
    const around = 12;
    const pos: number[] = [];
    const idx: number[] = [];
    const profile: [number, number][] = [[0, 0], [0.6, 0.18], [1, 0.6], [1, 1], [1, 1.4], [0.6, 1.82], [0, 2]];
    for (const [r, t] of profile) for (let i = 0; i <= around; i++) pos.push(Math.cos((i / around) * Math.PI * 2) * r, Math.sin((i / around) * Math.PI * 2) * r, t);
    for (let k = 0; k < rings - 1; k++) for (let i = 0; i < around; i++) {
      const p = k * (around + 1) + i;
      idx.push(p, p + 1, p + around + 1, p + 1, p + around + 2, p + around + 1);
    }
    const g = new InstancedBufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(idx);
    this.data = [0, 1, 2].map(() => new Float32Array(max * 4));
    this.attrs = this.data.map((d) => {
      const a = new InstancedBufferAttribute(d, 4);
      a.setUsage(DynamicDrawUsage);
      return a;
    });
    ["iA", "iB", "iC"].forEach((n, i) => g.setAttribute(n, this.attrs[i]!));
    g.instanceCount = 0;
    this.geometry = g;
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    const A = attribute("iA", "vec4") as unknown as Node<"vec4">;
    const B = attribute("iB", "vec4") as unknown as Node<"vec4">;
    const C = attribute("iC", "vec4") as unknown as Node<"vec4">;
    const span = B.xyz.sub(A.xyz);
    const len = larger(length(span), 0.001);
    const dir = span.div(len);
    const sx = normalize(cross(dir, either3(abs(dir.y).greaterThan(0.95), vec3(1, 0, 0), vec3(0, 1, 0))));
    const sy = cross(sx, dir);
    const g3 = positionGeometry;
    const kind = C.w;
    const along = g3.z.mul(0.5);
    const taper = either(kind.greaterThan(1.5), float(1), mix(float(0.28), float(1), smoothstep(0, 0.9, along)));
    const wob = either(kind.greaterThan(1.5).and(kind.lessThan(2.5)), sin(along.mul(len).mul(0.55).sub(time.mul(46))).mul(0.09).add(1), float(1));
    const rad = A.w.mul(taper).mul(wob);
    m.positionNode = A.xyz.add(dir.mul(along.mul(len))).add(sx.mul(g3.x).add(sy.mul(g3.y)).mul(rad));
    const out = normalize(sx.mul(g3.x).add(sy.mul(g3.y)).add(dir.mul(g3.z.sub(1).mul(0.25))));
    const vOut = varying(out, "vOut") as unknown as Node<"vec3">;
    const vEye = varying(cameraPosition.sub(m.positionNode as unknown as Node<"vec3">), "vEye") as unknown as Node<"vec3">;
    const tint = varying(C.xyz, "vTint") as unknown as Node<"vec3">;
    const strength = varying(B.w, "vPower") as unknown as Node<"float">;
    const vDist = varying(along.mul(len), "vDist") as unknown as Node<"float">;
    const face = abs(dot(normalize(vOut), normalize(vEye)));
    const flow = mx_noise_float(vec3(vDist.mul(0.12).sub(time.mul(9)), vOut.x.mul(1.6), vOut.y.mul(1.6))).mul(0.5).add(0.5);
    const hot = smoothstep(mix(float(0.55), float(0.4), flow), 0.98, face);
    const core = mix(tint, vec3(1, 0.97, 0.9), hot.mul(0.92));
    const rimmed = mix(vec3(0.09, 0.02, 0.06), core.mul(mix(float(1.25), float(3.6), hot)), smoothstep(0.2, 0.42, face));
    m.colorNode = rimmed.mul(strength);
    m.opacityNode = clamp(smoothstep(0.02, 0.2, face), 0, 1);
    m.mrtNode = silent();
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
  }

  begin(): void {
    this.n = 0;
  }

  put(a: V, b: V, radius: number, color: V, kind: number, power = 1): void {
    if (this.n >= this.max) return;
    const j = this.n++ * 4;
    const [p, q, c] = this.data as [Float32Array, Float32Array, Float32Array];
    p[j] = a[0]; p[j + 1] = a[1]; p[j + 2] = a[2]; p[j + 3] = radius;
    q[j] = b[0]; q[j + 1] = b[1]; q[j + 2] = b[2]; q[j + 3] = power;
    c[j] = color[0]; c[j + 1] = color[1]; c[j + 2] = color[2]; c[j + 3] = kind;
  }

  end(): void {
    for (const t of this.attrs) t.needsUpdate = true;
    this.geometry.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
  }
}

export class Jets {
  readonly mesh: Mesh;
  private data: Float32Array[];
  private attrs: InstancedBufferAttribute[];
  private geometry: InstancedBufferGeometry;
  private n = 0;

  constructor(private max: number) {
    const rings = 8;
    const around = 10;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let k = 0; k < rings; k++) for (let i = 0; i <= around; i++) pos.push(Math.cos((i / around) * Math.PI * 2), Math.sin((i / around) * Math.PI * 2), k / (rings - 1));
    for (let k = 0; k < rings - 1; k++) for (let i = 0; i < around; i++) {
      const p = k * (around + 1) + i;
      idx.push(p, p + 1, p + around + 1, p + 1, p + around + 2, p + around + 1);
    }
    const g = new InstancedBufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(idx);
    this.data = [0, 1, 2].map(() => new Float32Array(max * 4));
    this.attrs = this.data.map((d) => {
      const a = new InstancedBufferAttribute(d, 4);
      a.setUsage(DynamicDrawUsage);
      return a;
    });
    ["iA", "iB", "iC"].forEach((n, i) => g.setAttribute(n, this.attrs[i]!));
    g.instanceCount = 0;
    this.geometry = g;
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: DoubleSide, blending: NormalBlending });
    const A = attribute("iA", "vec4") as unknown as Node<"vec4">;
    const B = attribute("iB", "vec4") as unknown as Node<"vec4">;
    const C = attribute("iC", "vec4") as unknown as Node<"vec4">;
    const dir = B.xyz;
    const sx = normalize(cross(dir, either3(abs(dir.y).greaterThan(0.95), vec3(1, 0, 0), vec3(0, 1, 0))));
    const sy = cross(sx, dir);
    const g3 = positionGeometry;
    const t = g3.z;
    const flick = mx_noise_float(vec3(C.w.mul(13), time.mul(31), t.mul(2))).mul(0.22);
    const shape = mix(float(0.92), float(1.18), smoothstep(0, 0.2, t)).mul(power(float(1).sub(t), 0.62)).add(flick.mul(t));
    const at = A.xyz.add(dir.mul(t.mul(B.w).mul(flick.add(1)))).add(sx.mul(g3.x).add(sy.mul(g3.y)).mul(A.w).mul(shape));
    m.positionNode = at;
    const out = varying(normalize(sx.mul(g3.x).add(sy.mul(g3.y))), "vOut") as unknown as Node<"vec3">;
    const vEye = varying(cameraPosition.sub(at), "vEye") as unknown as Node<"vec3">;
    const vt = varying(t, "vT") as unknown as Node<"float">;
    const tint = varying(C.xyz, "vTint") as unknown as Node<"vec3">;
    const face = abs(dot(normalize(out), normalize(vEye)));
    const rings2 = smoothstep(0.35, 0.9, sin(vt.mul(17).sub(0.6)).mul(0.5).add(0.5)).mul(smoothstep(0.75, 0.1, vt));
    const core = power(face, 2.2).mul(float(1).sub(vt));
    const hot = clamp(core.mul(1.15).add(rings2.mul(0.35)), 0, 1);
    const mid = tint.mul(1.9).add(vec3(0.5, 0.42, 0.02));
    m.colorNode = mix(mix(tint, mid, smoothstep(0, 0.45, hot)), vec3(3.2, 2.7, 1.7), smoothstep(0.5, 0.9, hot));
    m.opacityNode = power(float(1).sub(vt), 0.8).mul(smoothstep(0.02, 0.4, face)).mul(0.96);
    m.mrtNode = silent();
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
  }

  begin(): void {
    this.n = 0;
  }

  put(at: Vector3, dir: Vector3, r: number, len: number, color: V, seed: number): void {
    if (this.n >= this.max || len < 0.05) return;
    const j = this.n++ * 4;
    const [p, q, c] = this.data as [Float32Array, Float32Array, Float32Array];
    p[j] = at.x; p[j + 1] = at.y; p[j + 2] = at.z; p[j + 3] = r;
    q[j] = dir.x; q[j + 1] = dir.y; q[j + 2] = dir.z; q[j + 3] = len;
    c[j] = color[0]; c[j + 1] = color[1]; c[j + 2] = color[2]; c[j + 3] = seed;
  }

  end(): void {
    for (const t of this.attrs) t.needsUpdate = true;
    this.geometry.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
  }
}

export interface Ribbon {
  pts: number[];
  color: V;
  alpha: number;
  sheet: boolean;
}

function eased(rows: readonly { a: V; b: V }[], fine: number): { a: V; b: V }[] {
  const at = (i: number): { a: V; b: V } => rows[Math.min(rows.length - 1, Math.max(0, i))]!;
  const blend = (p: V, q: V, r: V, s: V, t: number): V => [0, 1, 2].map((k) => {
    const [w, x, y, z] = [p[k]!, q[k]!, r[k]!, s[k]!];
    return x + 0.5 * t * (y - w + t * (2 * w - 5 * x + 4 * y - z + t * (3 * (x - y) + z - w)));
  }) as V;
  const out: { a: V; b: V }[] = [];
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < fine; j++) out.push({ a: blend(at(i - 1).a, at(i).a, at(i + 1).a, at(i + 2).a, j / fine), b: blend(at(i - 1).b, at(i).b, at(i + 1).b, at(i + 2).b, j / fine) });
  if (rows.length) out.push(at(rows.length - 1));
  return out;
}

export class Ribbons {
  readonly mesh: Mesh;
  private pos: Float32Array;
  private tan: Float32Array;
  private col: Float32Array;
  private attrs: BufferAttribute[];
  private idx: Uint32Array;
  private index: BufferAttribute;
  private geometry = new BufferGeometry();
  private nv = 0;
  private ni = 0;

  constructor(private max: number, additive: boolean) {
    this.pos = new Float32Array(max * 4);
    this.tan = new Float32Array(max * 4);
    this.col = new Float32Array(max * 4);
    this.idx = new Uint32Array(max * 3);
    const g = this.geometry;
    this.attrs = [new BufferAttribute(this.pos, 4), new BufferAttribute(this.tan, 4), new BufferAttribute(this.col, 4)];
    ["rA", "rB", "rC"].forEach((n, i) => {
      this.attrs[i]!.setUsage(DynamicDrawUsage);
      g.setAttribute(n, this.attrs[i]!);
    });
    g.setAttribute("position", new BufferAttribute(new Float32Array(max * 3), 3));
    this.index = new BufferAttribute(this.idx, 1);
    this.index.setUsage(DynamicDrawUsage);
    g.setIndex(this.index);
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, fog: false, blending: NormalBlending });
    const A = attribute("rA", "vec4") as unknown as Node<"vec4">;
    const B = attribute("rB", "vec4") as unknown as Node<"vec4">;
    const eye = cameraPosition.sub(A.xyz);
    const side = normalize(cross(B.xyz.add(vec3(0.00001, 0, 0)), eye));
    m.positionNode = A.xyz.add(side.mul(A.w).mul(B.w));
    const c = varying(attribute("rC", "vec4") as unknown as Node<"vec4">, "vC") as unknown as Node<"vec4">;
    const s = varying(B.w, "vS") as unknown as Node<"float">;
    const line = smoothstep(1, 0.25, abs(s));
    m.colorNode = c.rgb;
    m.opacityNode = c.a.mul(line);
    m.mrtNode = silent();
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = additive ? 6 : 4;
  }

  begin(): void {
    this.nv = 0;
    this.ni = 0;
  }

  private vert(x: number, y: number, z: number, w: number, tx: number, ty: number, tz: number, s: number, c: V, a: number): number {
    const i = this.nv++;
    const j = i * 4;
    this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z; this.pos[j + 3] = w;
    this.tan[j] = tx; this.tan[j + 1] = ty; this.tan[j + 2] = tz; this.tan[j + 3] = s;
    this.col[j] = c[0]; this.col[j + 1] = c[1]; this.col[j + 2] = c[2]; this.col[j + 3] = a;
    return i;
  }

  trail(pts: readonly { x: number; y: number; z: number }[], width: (t: number) => number, color: V, alpha: (t: number) => number): void {
    const n = pts.length;
    if (n < 2 || this.nv + n * 2 > this.max) return;
    for (let i = 0; i < n; i++) {
      const p = pts[i]!;
      const a = pts[Math.max(0, i - 1)]!;
      const b = pts[Math.min(n - 1, i + 1)]!;
      const t = i / (n - 1);
      const q = this.vert(p.x, p.y, p.z, width(t), b.x - a.x, b.y - a.y, b.z - a.z, 1, color, alpha(t));
      this.vert(p.x, p.y, p.z, width(t), b.x - a.x, b.y - a.y, b.z - a.z, -1, color, alpha(t));
      if (i) this.quad(q - 2, q - 1, q, q + 1);
    }
  }

  sheet(coarse: readonly { a: V; b: V }[], color: V, tip: V, alpha: (t: number) => number, fine = 1): void {
    const rows = fine > 1 ? eased(coarse, fine) : coarse;
    const n = rows.length;
    if (n < 2 || this.nv + n * 3 > this.max) return;
    for (let i = 0; i < n; i++) {
      const r = rows[i]!;
      const t = i / (n - 1);
      const k = alpha(t);
      const m = 0.62;
      const q = this.vert(r.a[0], r.a[1], r.a[2], 0, 0, 1, 0, 0, color, 0);
      this.vert(r.a[0] + (r.b[0] - r.a[0]) * m, r.a[1] + (r.b[1] - r.a[1]) * m, r.a[2] + (r.b[2] - r.a[2]) * m, 0, 0, 1, 0, 0, color, k * 0.85);
      this.vert(r.b[0], r.b[1], r.b[2], 0, 0, 1, 0, 0, tip, k);
      if (i) {
        this.quad(q - 3, q - 2, q, q + 1);
        this.quad(q - 2, q - 1, q + 1, q + 2);
      }
    }
  }

  private quad(a: number, b: number, c: number, d: number): void {
    const j = this.ni;
    if (j + 6 > this.idx.length) return;
    this.idx[j] = a; this.idx[j + 1] = b; this.idx[j + 2] = c; this.idx[j + 3] = b; this.idx[j + 4] = d; this.idx[j + 5] = c;
    this.ni += 6;
  }

  end(): void {
    for (const a of this.attrs) a.needsUpdate = true;
    this.index.needsUpdate = true;
    this.geometry.setDrawRange(0, this.ni);
    this.mesh.visible = this.ni > 0;
  }
}


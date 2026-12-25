import {
  abs,
  atan,
  cameraPosition,
  clamp,
  cos,
  cross,
  float,
  floor,
  fract,
  length,
  max,
  mix,
  normalize,
  smoothstep,
  texture,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import type { Mesh, Vector3 } from "three/webgpu";
import {
  billboard,
  either,
  either3,
  elapse,
  f1,
  f2,
  f3,
  f4,
  grainTexture,
  power,
  type Air,
  type Batch,
  type F1,
  type F4,
  type Sides,
  type V,
} from "#/render/index.ts";

export const GLOW = {
  orb: 0,
  streak: 1,
  star: 2,
  ring: 3,
  disc: 4,
  scar: 5,
  dent: 6,
  hoop: 7,
} as const;

const TEETH = 9;
const FLAT = new Set<number>([GLOW.disc, GLOW.scar]);
const TURNED = new Set<number>([GLOW.ring, GLOW.dent, GLOW.hoop]);

export interface GlowOptions {
  at: V;
  size: number;
  color: V;
  life: number;
  vel?: V;
  grow?: number;
  alpha?: number;
  hold?: number;
  drag?: number;
  fall?: number;
  spin?: number;
  stretch?: number;
  normal?: V;
  floor?: number;
  delay?: number;
  late?: number;
  front?: number;
  flown?: boolean;
}

interface Glow extends Required<Omit<GlowOptions, "at" | "vel" | "color" | "normal" | "spin">> {
  type: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  nx: number;
  ny: number;
  nz: number;
  color: V;
  age: number;
  roll: number;
  turn: number;
  seed: number;
}

export class Glows {
  private readonly limit: number;
  readonly mesh: Mesh;
  private readonly batch: Batch;
  private list: Glow[] = [];
  private seed = 3;

  constructor(limit: number, air: Air, sides: Sides, order: number) {
    this.limit = limit;
    const {
      batch: b,
      rows: [A, B, C, D],
      axes: [right, up],
      corner: q,
      spin: [cr, sr],
    } = billboard(limit, order);
    const kind = f1(floor(C.x.add(0.5)));
    const rx = q.x.mul(cr).sub(q.y.mul(sr));
    const ry = q.x.mul(sr).add(q.y.mul(cr));
    const facing = f3(right.mul(rx).add(up.mul(ry)).mul(A.w));
    const span = max(length(D.xyz), 0.0001);
    const axis = f3(D.xyz.div(span));
    const eye = normalize(cameraPosition.sub(A.xyz));
    const flank = f3(normalize(cross(axis, eye).add(vec3(0.0001, 0, 0))));
    const reach = max(span, A.w);
    const streak = f3(axis.mul(q.y.sub(1).mul(reach)).add(flank.mul(q.x.mul(A.w))));
    const t1 = f3(
      normalize(cross(axis, either3(abs(axis.y).greaterThan(0.9), vec3(1, 0, 0), vec3(0, 1, 0)))),
    );
    const t2 = f3(cross(axis, t1));
    const flat = f3(t1.mul(rx).add(t2.mul(ry)).mul(A.w));
    const at = f3(
      A.xyz.add(
        either3(
          kind.equal(1),
          streak,
          either3(kind.greaterThan(2.5), either3(D.w.greaterThan(1.5), facing, flat), facing),
        ),
      ),
    );
    const m = b.material;
    m.positionNode = at;
    const p = f2(q);
    const r = f1(length(p));
    const seed = C.w;
    const life = C.z;
    const angle = f1(atan(p.y, p.x));
    const grain = f4(texture(grainTexture(), vec2(p.mul(0.23).add(vec2(seed, seed.mul(3.7))))));
    const rag = f1(
      texture(
        grainTexture(),
        vec2(angle.div(Math.PI * 2).add(seed), life.mul(0.07).add(seed.mul(5.1))),
      ).x,
    );
    const orb = f1(
      power(clamp(float(1).sub(r), 0, 1), 2.2).add(
        power(clamp(float(1).sub(r.mul(2.1)), 0, 1), 1.5).mul(1.3),
      ),
    );
    const spark = f1(
      power(clamp(float(1).sub(abs(p.x)), 0, 1), 1.6)
        .mul(smoothstep(-1, 0.86, p.y))
        .mul(smoothstep(1, 0.9, p.y)),
    );
    const ray = (n: number, at: number, sharp: number): F1 =>
      power(abs(cos(angle.mul(n * 0.5).add(seed.mul(at)))), sharp);
    const spike = f1(
      ray(5, 9, 34)
        .mul(0.6)
        .add(ray(9, 23, 26).mul(0.42))
        .add(ray(13, 41, 14).mul(0.2))
        .add(rag.mul(0.24))
        .add(0.1),
    );
    const star = f1(
      power(clamp(float(1).sub(r.div(spike)), 0, 1), 1.2).add(
        power(clamp(float(1).sub(r.mul(2.2)), 0, 1), 1.8).mul(1.5),
      ),
    );
    const broad = either(kind.equal(GLOW.hoop), 0.1, 0.26);
    const thick = f1(mix(broad, float(0.05), power(life, 0.6)));
    const wall = f1(r.sub(float(0.9).sub(rag.mul(0.1))));
    const ring = f1(
      smoothstep(thick, 0, abs(wall)).mul(mix(float(0.35), float(1), smoothstep(0.35, 0.65, rag))),
    );
    const blot = f1(
      smoothstep(0.98, 0.35, r.add(rag.sub(0.5).mul(0.7)).add(grain.w.sub(0.5).mul(0.55))),
    );
    const tooth = f1(
      abs(
        fract(
          angle
            .div(Math.PI * 2)
            .mul(TEETH)
            .add(seed),
        ).sub(0.5),
      ).mul(2),
    );
    const jag = f1(mix(float(0.56), float(0.76).add(rag.mul(0.24)), power(tooth, 1.3)));
    const hollow = f1(mix(float(0.34), float(0.94), life));
    const dent = f1(
      smoothstep(0, 0.05, jag.sub(r)).mul(smoothstep(hollow.sub(0.06), hollow.add(0.04), r)),
    );
    const shape = either(
      kind.equal(0),
      orb,
      either(
        kind.equal(1),
        spark,
        either(
          kind.equal(2),
          star,
          either(kind.equal(GLOW.scar), blot, either(kind.equal(GLOW.dent), dent, ring)),
        ),
      ),
    );
    const tone = f3(varying(sides.read(f3(B.xyz)), "vTone"));
    const mist = f1(varying(air.fade(at), "vHaze"));
    const strength = f1(shape.mul(B.w).mul(float(1).sub(mist.mul(0.55))));
    const hold = f1(either(D.w.greaterThan(1.5), D.w.sub(2), D.w));
    const coal = f1(texture(grainTexture(), vec2(p.mul(2.6).add(vec2(seed.mul(2.3), seed)))).y);
    const ember = f1(
      smoothstep(0.7, 0.82, coal)
        .mul(smoothstep(0.75, 0.15, r))
        .mul(power(clamp(float(1).sub(life.mul(4)), 0, 1), 1.5)),
    );
    const colour = either3(kind.equal(5), tone.add(vec3(3.2, 0.7, 0.07).mul(ember)), tone);
    m.outputNode = vec4(colour.mul(strength), clamp(strength.mul(hold), 0, 1)) as unknown as F4;
    this.batch = b;
    this.mesh = b.mesh;
  }

  private dice(): number {
    this.seed = (this.seed * 48271) % 2147483647;
    return this.seed / 2147483647;
  }

  add(type: number, o: GlowOptions): void {
    if (this.list.length >= this.limit) this.list.shift();
    const v = o.vel ?? [0, 0, 0];
    const n = o.normal ?? [0, 1, 0];
    const s = this.dice();
    this.list.push({
      type,
      x: o.at[0],
      y: o.at[1],
      z: o.at[2],
      vx: v[0],
      vy: v[1],
      vz: v[2],
      nx: n[0],
      ny: n[1],
      nz: n[2],
      color: o.color,
      size: o.size,
      life: o.life,
      grow: o.grow ?? 0,
      alpha: o.alpha ?? 1,
      hold: (TURNED.has(type) && !o.normal ? 2 : 0) + (o.hold ?? (type === GLOW.scar ? 0.9 : 0.3)),
      drag: o.drag ?? 0.94,
      fall: o.fall ?? 0,
      stretch: o.stretch ?? 0,
      floor: o.floor ?? -999,
      delay: o.delay ?? 0,
      late: o.late ?? 1,
      front: o.front ?? 0,
      flown: o.flown ?? false,
      age: 0,
      roll: this.dice() * 6.28,
      turn: (o.spin ?? 0.02) * (s > 0.5 ? 1 : -1),
      seed: s,
    });
  }

  tick(): void {
    elapse(this.list, (s) => {
      s.vx *= s.drag;
      s.vy = s.vy * s.drag - s.fall;
      s.vz *= s.drag;
      s.x += s.vx;
      s.y += s.vy;
      s.z += s.vz;
      if (s.y < s.floor + 0.1 && s.vy < 0) {
        s.y = s.floor + 0.1;
        s.vy *= -0.42;
        s.vx *= 0.7;
        s.vz *= 0.7;
      }
      s.roll += s.turn;
      s.size += s.grow * (1 - s.age / s.life) ** s.late;
    });
  }

  write(alpha: number, eye: Vector3): void {
    const back = 1 - alpha;
    this.batch.begin();
    for (const s of this.list) {
      if (s.delay > 0) continue;
      const t = Math.max(0, s.age - back) / s.life;
      const line = s.type === GLOW.streak;
      const [x, y, z] = [s.x - s.vx * back, s.y - s.vy * back, s.z - s.vz * back];
      const far = Math.hypot(x - eye.x, y - eye.y, z - eye.z);
      const flat = FLAT.has(s.type);
      const near = flat ? 1 : Math.min(1, Math.max(0, (far - 14 - s.size * 0.9) / 26));
      if (near <= 0) continue;
      const fade =
        s.type === GLOW.scar ? Math.min(1, (1 - t) * 3) : line ? 1 - t ** 3 : (1 - t) ** 1.5;
      const pull = Math.min(s.front, far * 0.55) / Math.max(far, 0.01);
      const tail = s.flown ? Math.min(s.stretch, (s.age + alpha) / 2) : s.stretch;
      this.batch.put(
        [
          x + (eye.x - x) * pull,
          y + (eye.y - y) * pull,
          z + (eye.z - z) * pull,
          Math.max(line ? far * 0.0007 : 0.01, s.size * (1 - pull)),
        ],
        [s.color[0], s.color[1], s.color[2], s.alpha * fade * near],
        [s.type, s.roll, t, s.seed],
        line ? [s.vx * tail, s.vy * tail, s.vz * tail, s.hold] : [s.nx, s.ny, s.nz, s.hold],
      );
    }
    this.batch.end();
  }

  clear(): void {
    this.list.length = 0;
  }
}

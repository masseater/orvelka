import {
  abs,
  attribute,
  cameraPosition,
  clamp,
  dot,
  exp,
  float,
  length,
  mix,
  positionWorld,
  smoothstep,
  texture,
  uniform,
  uniformArray,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  Vector4,
  type MeshBasicNodeMaterial,
} from "three/webgpu";
import {
  f1,
  f3,
  grainTexture,
  lin,
  shining,
  type Air,
  type F1,
  type F3,
  type F4,
  type V,
} from "#/render/index.ts";
import { ST, groundAt, type World } from "#/sim/index.ts";
import { SYSTEM, type Stage } from "#/tuning/index.ts";

const CREW = 4;
const RINGS = 8;
const STEP = 8;
const TOP = 210;
const REACH = 88;
const HEART = 9;
const TOUCH = 0.12;
const PUSH = 0.06;
const BEAT = 15;
const LINE = { half: 0.85, up: 0.16, fin: 5.5 };
const RED = lin(0xff3c14);
const HOT: V = [2.7, 1.45, 0.85];
const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

interface Ring {
  at: V;
  age: number;
  life: number;
  force: number;
}

export interface Graze {
  slot: number;
  at: V;
  way: V;
  speed: number;
}

type Row = (
  x: number,
  z: number,
  low: number,
  nx: number,
  nz: number,
) => readonly (readonly [number, number, number, number])[];

function fence(stage: Stage, row: Row): BufferGeometry {
  const n = Math.round((stage.half * 2) / STEP);
  const pos: number[] = [];
  const edge: number[] = [];
  const idx: number[] = [];
  for (const [nx, nz] of SIDES) {
    for (let i = 0; i <= n; i++) {
      const q = -stage.half + (2 * stage.half * i) / n;
      const [x, z] = [nx ? nx * stage.half : q, nz ? nz * stage.half : q];
      const low = groundAt(stage, x, z, 2);
      const at = pos.length / 3;
      const points = row(x, z, low, nx, nz);
      for (const [a, b, c, k] of points) {
        pos.push(a, b, c);
        edge.push(nx, nz, low, k);
      }
      if (i)
        for (let j = 0; j < points.length; j += 2)
          idx.push(
            at + j - points.length,
            at + j - points.length + 1,
            at + j,
            at + j - points.length + 1,
            at + j + 1,
            at + j,
          );
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("edge", new BufferAttribute(new Float32Array(edge), 4));
  g.setIndex(idx);
  return g;
}

export class Verge {
  private readonly stage: Stage;
  readonly group = new Group();
  readonly grazes: Graze[] = [];
  private readonly wall: Mesh;
  private readonly clock = uniform(0);
  private readonly crew = Array.from({ length: CREW }, () => new Vector4());
  private readonly rings = Array.from({ length: RINGS }, () => new Vector4());
  private readonly force = Array.from({ length: RINGS }, () => new Vector4());
  private readonly lean = new Map<number, number>();
  private live: Ring[] = [];

  constructor(stage: Stage, air: Air) {
    this.stage = stage;
    this.wall = new Mesh(
      fence(stage, (x, z, low) => [
        [x, low - 1, z, 0],
        [x, TOP, z, 1],
      ]),
      this.curtain(air),
    );
    const line = new Mesh(
      fence(stage, (x, z, low, nx, nz) => [
        [x - nx * LINE.half, low + LINE.up, z - nz * LINE.half, -1],
        [x + nx * LINE.half, low + LINE.up, z + nz * LINE.half, 1],
        [x, low, z, 2],
        [x, low + LINE.fin, z, 3],
      ]),
      this.rope(air),
    );
    for (const m of [this.wall, line]) {
      m.frustumCulled = false;
      m.renderOrder = 1;
      this.group.add(m);
    }
  }

  private near(at: F3): F1 {
    const spots = uniformArray(this.crew, "vec4");
    let near = f1(float(0));
    for (let i = 0; i < CREW; i++) {
      const s = spots.element(i) as unknown as F4;
      near = f1(near.max(s.w.mul(clamp(float(1).sub(length(at.sub(s.xyz)).div(REACH)), 0, 1))));
    }
    return near;
  }

  private ripple(at: F3): F1 {
    const rings = uniformArray(this.rings, "vec4");
    const force = uniformArray(this.force, "vec4");
    let sum = f1(float(0));
    for (let i = 0; i < RINGS; i++) {
      const r = rings.element(i) as unknown as F4;
      const k = force.element(i) as unknown as F4;
      sum = f1(sum.add(smoothstep(k.y, 0, abs(length(at.sub(r.xyz)).sub(r.w))).mul(k.x)));
    }
    return sum;
  }

  private curtain(air: Air): MeshBasicNodeMaterial {
    const m = shining();
    const at = f3(positionWorld);
    const edge = attribute("edge", "vec4") as unknown as F4;
    const eye = f3(cameraPosition.sub(at));
    const far = f1(length(eye));
    const inside = f1(smoothstep(-3, 3, dot(eye, vec3(edge.x.negate(), 0, edge.y.negate()))));
    const run = f1(at.x.mul(abs(edge.y)).add(at.z.mul(abs(edge.x))));
    const high = f1(at.y.sub(edge.z));
    const grain = (u: unknown, v: unknown): F1 =>
      f1(texture(grainTexture(), vec2(u as F1, v as F1)).x);
    const t = f1(this.clock);
    const near = this.near(at);
    const pull = f1(near.mul(near));
    const press = f1(smoothstep(0.62, 1, near));
    const slant = f1(clamp(abs(dot(eye, vec3(edge.x, 0, edge.y))).div(far), 0.24, 1));
    const swell = grain(run.div(96), high.div(130).sub(t.mul(0.1)));
    const [a, b] = [
      grain(run.div(58).add(t.mul(0.021)), high.div(58).sub(t.mul(0.07))),
      grain(run.div(43).sub(t.mul(0.027)), high.div(43).sub(t.mul(0.115))),
    ];
    const web = f1(smoothstep(0.075, 0, abs(a.sub(b))));
    const wisp = f1(
      smoothstep(0.5, 0.82, grain(run.div(26), high.div(190).sub(t.mul(0.3)))).mul(
        exp(high.max(0).div(-30)),
      ),
    );
    const ring = this.ripple(at);
    const film = f1(
      pull
        .mul(swell.mul(0.42).add(0.1))
        .add(press.mul(swell.mul(0.55).add(0.22)))
        .mul(inside)
        .div(slant.pow(0.75)),
    );
    const lines = f1(
      pull
        .mul(web)
        .mul(0.8)
        .add(near.mul(wisp).mul(0.62))
        .mul(mix(0.3, 1, inside)),
    );
    const wave = f1(ring.mul(mix(0.5, 1, inside)));
    const clear = f1(smoothstep(12, 40, far).mul(float(1).sub(air.fade(at).mul(0.5))));
    const k = f1(clamp(film.add(lines).add(wave), 0, 0.92).mul(clear));
    const hot = f1(clamp(wave.mul(wave).add(pull.mul(web).mul(pull).mul(0.7)), 0, 1));
    m.outputNode = vec4(
      mix(vec3(...RED).mul(1.15), vec3(...HOT), hot).mul(k),
      k.mul(0.94),
    ) as unknown as F4;
    return m;
  }

  private rope(air: Air): MeshBasicNodeMaterial {
    const m = shining();
    m.polygonOffset = true;
    m.polygonOffsetFactor = -4;
    m.polygonOffsetUnits = -8;
    const at = f3(positionWorld);
    const edge = attribute("edge", "vec4") as unknown as F4;
    const run = f1(at.x.mul(abs(edge.y)).add(at.z.mul(abs(edge.x))));
    const near = this.near(at);
    const pulse = f1(texture(grainTexture(), vec2(run.div(120), f1(this.clock).mul(0.05))).x);
    const flat = f1(smoothstep(1, 0.45, abs(edge.w)));
    const fin = f1(float(3).sub(edge.w).clamp(0, 1));
    const on = f1(smoothstep(1.4, 1.6, edge.w));
    const glow = f1(
      mix(flat.mul(0.95), fin.mul(fin).mul(pulse.mul(0.35).add(0.3)).mul(near.mul(0.9).add(1)), on),
    );
    const k = f1(clamp(glow, 0, 0.95).mul(float(1).sub(air.fade(at).mul(0.45))));
    const core = f1(
      smoothstep(0.4, 0, abs(edge.w)).mul(near.mul(0.8).add(0.15)).mul(float(1).sub(on)),
    );
    m.outputNode = vec4(
      mix(vec3(...RED).mul(1.2), vec3(...HOT), core).mul(k),
      k.mul(0.96),
    ) as unknown as F4;
    return m;
  }

  private strike(at: V, force: number): void {
    this.live.push({ at, age: 0, life: 30 + 16 * force, force });
    if (this.live.length > RINGS) this.live.shift();
  }

  tick(w: World, own: ReadonlySet<number>): void {
    const { half } = this.stage;
    const limit = half - SYSTEM.body.radius - TOUCH;
    this.clock.value += 1 / 60;
    this.grazes.length = 0;
    this.crew.forEach((v) => v.set(0, 0, 0, 0));
    let close = this.live.length > 0;
    w.fighters.forEach((f, i) => {
      if (f.state === ST.dead || f.state === ST.enter) return;
      this.crew[i]!.set(f.x, f.y + HEART, f.z, own.has(f.slot) ? 1 : 0.62);
      if (Math.max(Math.abs(f.x), Math.abs(f.z)) > half - REACH) close = true;
      SIDES.forEach(([nx, nz], side) => {
        const key = f.slot * 4 + side;
        const into = f.vx * nx + f.vz * nz;
        const held = this.lean.get(key) ?? 0;
        if (f.x * nx + f.z * nz < limit || into < PUSH)
          return void this.lean.set(key, Math.max(0, held - 1));
        const at: V = [nx ? nx * half : f.x, f.y + HEART, nz ? nz * half : f.z];
        if (held === 0) {
          this.strike(at, Math.min(1, 0.45 + into / 4));
          this.grazes.push({ slot: f.slot, at, way: [-nx, 0, -nz], speed: into });
        } else if (w.frame % BEAT === 0) this.strike(at, 0.4);
        this.lean.set(key, BEAT);
      });
    });
    for (const r of this.live) r.age++;
    this.live = this.live.filter((r) => r.age < r.life);
    this.wall.visible = close;
  }

  frame(alpha: number): void {
    this.rings.forEach((v, i) => {
      const r = this.live[i];
      const k = this.force[i]!;
      if (!r) return void k.set(0, 1, 0, 0);
      const age = r.age + alpha;
      const fade = Math.max(0, 1 - age / r.life);
      v.set(...r.at, 3 + (26 + 34 * r.force) * (1 - 0.94 ** age));
      k.set(r.force * fade ** 1.4 * 1.15, 1.4 + 2.6 * r.force * (1 - fade) + 1.2 * r.force, 0, 0);
    });
  }

  clear(): void {
    this.live.length = 0;
    this.lean.clear();
  }
}

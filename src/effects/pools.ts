import {
  abs,
  atan,
  attribute,
  cameraPosition,
  clamp,
  dot,
  exp,
  float,
  fract,
  length,
  mix,
  normalize,
  positionWorld,
  smoothstep,
  texture,
  uniform,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { BufferAttribute, BufferGeometry, Mesh } from "three/webgpu";
import {
  f1,
  f2,
  f3,
  f4,
  grainTexture,
  power,
  shining,
  type Air,
  type F1,
  type F3,
  type F4,
  type Sides,
} from "#/render/index.ts";
import { groundAt, type Shot, type World } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";

const MOST = 16;
const RINGS = [0, 0.3, 0.55, 0.75, 0.88, 0.95, 1.01];
const SPOKES = 48;
const ROW = SPOKES + 1;
const VERTS = RINGS.length * ROW;
const DROPS = [
  [0.12, -0.18, 0],
  [-0.44, 0.3, 0.27],
  [0.5, 0.34, 0.52],
  [-0.2, -0.56, 0.71],
  [0.42, -0.42, 0.88],
] as const;
const WET = 16;
const DRY = 40;

export const brim = (s: { age: number; spec: { life: number } }): number =>
  Math.min(1 - (1 - Math.min(1, s.age / WET)) ** 3, Math.max(0, s.spec.life - s.age) / DRY);

export class Pools {
  readonly mesh: Mesh;
  private readonly slots: (number | null)[] = Array.from({ length: MOST }, () => null);
  private readonly clock = uniform(0);
  private readonly spot = new BufferAttribute(new Float32Array(MOST * VERTS * 3), 3);
  private readonly face = new BufferAttribute(new Float32Array(MOST * VERTS * 4), 4);
  private readonly span = new BufferAttribute(new Float32Array(MOST * VERTS * 2), 2);

  constructor(air: Air, sides: Sides, order: number) {
    const g = new BufferGeometry();
    g.setAttribute("position", this.spot);
    g.setAttribute("face", this.face);
    g.setAttribute("span", this.span);
    const index: number[] = [];
    for (let k = 0; k < MOST; k++)
      for (let r = 1; r < RINGS.length; r++)
        for (let i = 0; i < SPOKES; i++) {
          const a = k * VERTS + (r - 1) * ROW + i;
          index.push(a, a + ROW, a + 1, a + 1, a + ROW, a + ROW + 1);
        }
    g.setIndex(index);
    const m = shining();
    const F = f4(attribute("face", "vec4"));
    const S = f2(attribute("span", "vec2"));
    const p = f2(varying(F.xy, "vPoolAt"));
    const seed = f1(varying(F.w, "vPoolSeed"));
    const age = f1(varying(this.clock.sub(S.x), "vPoolAge"));
    const left = f1(varying(S.y.sub(this.clock.sub(S.x)), "vPoolLeft"));
    const r = f1(length(p));
    const noise = (u: number, sx: number, sy: number, shift: number): F1 =>
      f1(
        texture(
          grainTexture(),
          vec2(
            p.mul(u).add(vec2(age.mul(sx).add(seed), age.mul(sy).add(seed.mul(3.7).add(shift)))),
          ),
        ).x,
      );
    const slow = 0.00042;
    const [n1, n2] = [noise(0.3, slow, slow * 0.6, 0), noise(0.34, -slow * 0.8, slow * 0.5, 0.41)];
    const lace = f1(noise(0.62, slow * 0.5, -slow * 0.4, 0.2));
    const out = float(1).sub(clamp(age.div(WET), 0, 1));
    const grown = f1(
      float(1)
        .sub(out.mul(out).mul(out))
        .min(clamp(left.div(DRY), 0, 1)),
    );
    const rim = f1(r.add(lace.sub(0.5).mul(0.035)).div(grown.max(0.01)));
    const inside = f1(smoothstep(1, 0.975, rim).mul(smoothstep(0, 0.02, grown)));
    const eye = f3(normalize(cameraPosition.sub(positionWorld)));
    const [sx, , sz] = air.dir;
    let ripple: F1 = f1(float(0));
    for (const [x, y, at] of DROPS) {
      const t = fract(age.div(96).add(at).add(seed));
      const d = p.sub(vec2(x, y));
      const far = length(d);
      const off = far.sub(t.mul(0.62)).mul(26);
      const lit = dot(d.div(far.max(0.001)), vec2(sx, sz))
        .mul(0.6)
        .add(0.4);
      ripple = f1(
        ripple.add(
          exp(off.mul(off).negate())
            .mul(float(1).sub(t))
            .mul(smoothstep(0, 0.12, t))
            .mul(lit),
        ),
      );
    }
    const web = f1(
      power(clamp(float(1).sub(abs(n1.sub(n2)).mul(7)), 0, 1), 2.4).mul(smoothstep(1, 0.7, rim)),
    );
    const foam = f1(
      smoothstep(0.86, 0.985, rim).mul(smoothstep(0.34, 0.62, lace.add(rim.sub(0.92).mul(3)))),
    );
    const tone = f3(varying(sides.read(f3(vec3(F.z.negate().sub(1), 1, 0))), "vPoolSide"));
    const fresnel = f1(
      power(clamp(float(1).sub(eye.y), 0, 1), 5)
        .mul(0.9)
        .add(0.04),
    );
    const tint = f3(
      mix(vec3(0.012, 0.045, 0.06), tone.mul(0.5), smoothstep(0.1, 1, rim).mul(0.55).add(0.3)),
    );
    const swirl = f1(
      smoothstep(
        0.03,
        0,
        abs(
          fract(
            f1(atan(p.y, p.x))
              .div(Math.PI * 2)
              .mul(3)
              .add(r.mul(1.7))
              .sub(age.mul(0.004)),
          ).sub(0.5),
        ),
      )
        .mul(smoothstep(0.1, 0.4, r))
        .mul(smoothstep(0.95, 0.6, rim))
        .mul(0.35),
    );
    const white = f3(mix(f3(air.sky as unknown as F3).mul(1.4), vec3(1, 0.97, 0.9), 0.5));
    const cover = f1(float(0.64).add(fresnel.mul(0.4)).add(foam.mul(0.35)).clamp(0, 0.95));
    const lines = f1(web.mul(0.42).add(swirl));
    const shine = f3(
      f3(air.haze as unknown as F3)
        .mul(fresnel)
        .add(tone.mul(0.55).add(white.mul(0.35)).mul(lines))
        .add(white.mul(ripple.mul(0.8).add(foam.mul(0.7)))),
    );
    const mist = f1(varying(air.fade(f3(positionWorld)), "vPoolHaze"));
    const k = f1(inside.mul(float(1).sub(mist.mul(0.5))));
    m.outputNode = vec4(tint.mul(cover).add(shine).mul(k), cover.mul(k)) as unknown as F4;
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -4;
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    this.mesh.visible = false;
  }

  private pour(slot: number, s: Shot, w: World): void {
    const seed = (s.id * 0.6180339) % 1;
    const born = w.frame - s.age;
    const flow = (stage: Stage, x: number, z: number): number =>
      groundAt(stage, x, z, s.y + 3) + 0.2;
    RINGS.forEach((r, j) => {
      for (let i = 0; i < ROW; i++) {
        const a = (i / SPOKES) * Math.PI * 2;
        const [u, v] = [Math.cos(a) * r, Math.sin(a) * r];
        const [x, z] = [s.x + u * s.spec.radius, s.z + v * s.spec.radius];
        const n = slot * VERTS + j * ROW + i;
        this.spot.setXYZ(n, x, flow(w.stage, x, z), z);
        this.face.setXYZW(n, u, v, s.team, seed);
        this.span.setXY(n, born, s.spec.life);
      }
    });
    for (const a of [this.spot, this.face, this.span]) a.needsUpdate = true;
  }

  tick(w: World): void {
    const live = w.shots.filter((s) => s.spec.kind === "pool" && !s.dead);
    this.slots.forEach((id, i) => {
      if (id === null || live.some((s) => s.id === id)) return;
      this.slots[i] = null;
      for (let n = i * VERTS; n < (i + 1) * VERTS; n++) this.span.setXY(n, 0, 0);
      this.span.needsUpdate = true;
    });
    for (const s of live) {
      const held = this.slots.indexOf(s.id);
      if (held >= 0) {
        if (s.bearer >= 0) this.pour(held, s, w);
        continue;
      }
      const slot = this.slots.indexOf(null);
      if (slot < 0) break;
      this.slots[slot] = s.id;
      this.pour(slot, s, w);
    }
    this.mesh.visible = live.length > 0;
    this.mesh.geometry.setDrawRange(
      0,
      (this.slots.findLastIndex((id) => id !== null) + 1) * (RINGS.length - 1) * SPOKES * 6,
    );
  }

  frame(time: number): void {
    this.clock.value = time;
  }

  clear(): void {
    this.slots.fill(null);
    (this.span.array as Float32Array).fill(0);
    this.span.needsUpdate = true;
    this.mesh.visible = false;
  }
}

export function splash(
  kit: Kit,
  w: World,
  x: number,
  z: number,
  y: number,
  k: number,
  team: number,
): void {
  const { stage } = w;
  const c = kit.sides.tone(team, 1.3, 0.6);
  kit.marks.add(GLOW.disc, {
    at: [x, y + 0.5, z],
    size: 5 * k,
    grow: 1.5 * k,
    color: c,
    alpha: 0.95,
    life: 15,
    spin: 0,
    hold: 0.95,
  });
  kit.skirt([x, y, z], 15 * k, {
    stage,
    from: 3 * k,
    tall: 3.4 * k,
    alpha: 0.6,
    life: 32,
    tint: [0.74, 0.8, 0.82],
  });
  for (let ring = 0; ring < 2; ring++)
    for (let i = 0; i < 20; i++) {
      const a = ((i + kit.r(0.5)) / 20) * Math.PI * 2;
      const v = kit.r(1.25, 0.8) * (ring ? 1.25 : 0.8);
      const out = ring ? 0.35 : 0.8;
      kit.glows.add(GLOW.streak, {
        at: [x + Math.cos(a) * 3 * k, y + 0.5, z + Math.sin(a) * 3 * k],
        vel: [Math.cos(a) * v * out, v, Math.sin(a) * v * out],
        size: kit.r(0.34, 0.18),
        color: i % 3 ? c : [2.4, 2.5, 2.4],
        life: 34,
        fall: 0.055,
        drag: 0.98,
        stretch: 2.6,
        hold: 0.95,
        floor: y,
      });
    }
}

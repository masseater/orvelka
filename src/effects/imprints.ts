import {
  abs,
  atan,
  cameraFar,
  cameraNear,
  cameraPosition,
  clamp,
  cos,
  dot,
  float,
  length,
  max,
  min,
  mix,
  positionGeometry,
  positionView,
  positionWorld,
  sin,
  smoothstep,
  step,
  texture,
  varying,
  vec2,
  vec3,
  vec4,
  viewportLinearDepth,
} from "three/tsl";
import { BackSide, GreaterEqualDepth, type Mesh } from "three/webgpu";
import {
  Batch,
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
  type F1,
  type F2,
  type F4,
  type Sides,
  type V,
} from "#/render/index.ts";
import { groundAt, surfaceAt } from "#/sim/index.ts";
import type { Solid, Stage } from "#/tuning/index.ts";
import { hollow, ragged } from "./shapes.ts";

export interface ImprintOptions {
  at: V;
  size: number;
  color: V;
  life: number;
  grow?: number;
  alpha?: number;
  hold?: number;
  spin?: number;
}

interface Imprint {
  kind: number;
  at: V;
  size: number;
  color: V;
  life: number;
  grow: number;
  alpha: number;
  hold: number;
  level: boolean;
  age: number;
  delay: number;
  roll: number;
  turn: number;
  seed: number;
}

const [RING, SCAR] = [0, 1];
const STEEPEST = 0.36;
const REACH = 0.9;
const LEDGE = 1.5;
const CUBE = {
  position: [-1, -1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1],
  index: [
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 1, 2, 6, 1, 6, 5, 0, 4,
    7, 0, 7, 3,
  ],
} as const;

function rise(s: Solid, at: F2): F1[] {
  if (s.t !== "hill" && s.t !== "ramp") return [];
  const d = f2(at.sub(vec2(s.x, s.z)));
  if (s.t === "hill") {
    const q = clamp(float(1).sub(dot(d, d).div(s.r * s.r)), 0, 1);
    return [f1(q.mul(q).mul(s.h))];
  }
  const [c, n] = [Math.cos(s.yaw), Math.sin(s.yaw)];
  const across = d.x.mul(c).sub(d.y.mul(n));
  const along = d.x.mul(n).add(d.y.mul(c));
  const top = mix(float(s.h0), float(s.h1), along.div(2 * s.hz).add(0.5));
  return [f1(top.mul(step(abs(across), s.hx)).mul(step(abs(along), s.hz)))];
}

const slopes = (stage: Stage, at: F2): F1 =>
  stage.solids.flatMap((s) => rise(s, at)).reduce((a, b) => f1(max(a, b)), f1(float(0)));

export function meetsLedge(stage: Stage, [x, y, z]: V, r: number): boolean {
  return Array.from({ length: 9 }, (_, i) => {
    const [px, pz] = i
      ? [x + Math.cos((i * Math.PI) / 4) * r, z + Math.sin((i * Math.PI) / 4) * r]
      : [x, z];
    const g = groundAt(stage, px, pz, y + 1);
    return g - surfaceAt(stage, px, pz) > 0.5 && Math.abs(g - y) < LEDGE;
  }).some(Boolean);
}

export class Imprints {
  readonly mesh: Mesh;
  private readonly batch: Batch;
  private readonly stage: Stage;
  private readonly limit: number;
  private list: Imprint[] = [];
  private seed = 3;

  constructor(limit: number, air: Air, sides: Sides, stage: Stage, order: number) {
    this.limit = limit;
    this.stage = stage;
    const batch = new Batch(limit, 4, CUBE.position, CUBE.index, order);
    const [A, B, C, D] = [batch.row(0), batch.row(1), batch.row(2), batch.row(3)];
    const m = batch.material;
    m.side = BackSide;
    m.depthFunc = GreaterEqualDepth;
    m.positionNode = A.xyz.add(positionGeometry.mul(vec3(A.w, A.w.mul(STEEPEST).add(1), A.w)));
    const deep = f1(viewportLinearDepth)
      .mul(f1(cameraFar).sub(f1(cameraNear)))
      .add(f1(cameraNear));
    const hit = f3(
      cameraPosition.add(positionWorld.sub(cameraPosition).mul(deep.div(positionView.z.negate()))),
    );
    const from = f3(hit.sub(A.xyz));
    const [cr, sr] = [cos(C.y), sin(C.y)];
    const p = f2(
      vec2(from.x.mul(cr).add(from.z.mul(sr)), from.z.mul(cr).sub(from.x.mul(sr))).div(A.w),
    );
    const r = f1(length(p));
    const [life, seed] = [f1(C.z), f1(C.w)];
    const rag = ragged(f1(atan(p.y, p.x)), seed, life);
    const grain = f4(texture(grainTexture(), vec2(p.mul(0.23).add(vec2(seed, seed.mul(3.7))))));
    const coal = f1(texture(grainTexture(), vec2(p.mul(2.6).add(vec2(seed.mul(2.3), seed)))).y);
    const burnt = C.x.greaterThan(0.5);
    const blot = f1(
      smoothstep(0.98, 0.35, r.add(rag.sub(0.5).mul(0.7)).add(grain.w.sub(0.5).mul(0.55))),
    );
    const ember = f1(
      smoothstep(0.7, 0.82, coal)
        .mul(smoothstep(0.75, 0.15, r))
        .mul(power(clamp(float(1).sub(life.mul(4)), 0, 1), 1.5)),
    );
    const off = min(
      abs(hit.y.sub(slopes(stage, f2(hit.xz)))),
      either(D.x.greaterThan(0.5), abs(from.y), float(REACH)),
    );
    const mist = f1(varying(air.fade(f3(A.xyz)), "vPrintHaze"));
    const strength = f1(
      either(burnt, blot, hollow(r, rag, life))
        .mul(smoothstep(REACH, REACH * 0.4, off))
        .mul(B.w)
        .mul(float(1).sub(mist.mul(0.55))),
    );
    const tone = f3(varying(sides.read(f3(B.xyz)), "vPrintTone"));
    const colour = either3(burnt, tone.add(vec3(3.2, 0.7, 0.07).mul(ember)), tone);
    m.outputNode = vec4(colour.mul(strength), clamp(strength.mul(D.w), 0, 1)) as unknown as F4;
    this.batch = batch;
    this.mesh = batch.mesh;
  }

  private dice(): number {
    this.seed = (this.seed * 48271) % 2147483647;
    return this.seed / 2147483647;
  }

  private lay(kind: number, o: ImprintOptions, hold: number): void {
    if (this.list.length >= this.limit) this.list.shift();
    const grow = o.grow ?? 0;
    this.list.push({
      kind,
      at: o.at,
      size: o.size,
      color: o.color,
      life: o.life,
      grow,
      alpha: o.alpha ?? 1,
      hold,
      level: meetsLedge(this.stage, o.at, o.size + Math.max(0, grow * o.life) / 2),
      age: 0,
      delay: 0,
      roll: this.dice() * 6.28,
      turn: o.spin ?? 0,
      seed: this.dice(),
    });
  }

  ring(o: ImprintOptions): void {
    this.lay(RING, o, o.hold ?? 0.3);
  }

  scar(o: ImprintOptions): void {
    this.lay(SCAR, o, 0.9);
  }

  tick(): void {
    elapse(this.list, (s) => {
      s.roll += s.turn;
      s.size += s.grow * (1 - s.age / s.life);
    });
  }

  write(alpha: number): void {
    const back = 1 - alpha;
    this.batch.begin();
    for (const s of this.list) {
      const t = Math.max(0, s.age - back) / s.life;
      const fade = s.kind === SCAR ? Math.min(1, (1 - t) * 3) : (1 - t) ** 1.5;
      this.batch.put(
        [...s.at, Math.max(0.01, s.size)],
        [...s.color, s.alpha * fade],
        [s.kind, s.roll, t, s.seed],
        [s.level ? 1 : 0, 0, 0, s.hold],
      );
    }
    this.batch.end();
  }

  clear(): void {
    this.list.length = 0;
  }
}

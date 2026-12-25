import {
  abs,
  atan,
  cameraPosition,
  clamp,
  dot,
  float,
  fract,
  length,
  normalize,
  positionGeometry,
  positionWorld,
  smoothstep,
  texture,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import type { Mesh } from "three/webgpu";
import {
  Batch,
  f1,
  f3,
  f4,
  grainTexture,
  power,
  type Air,
  type F4,
  type Sides,
  type V,
} from "#/render/index.ts";
import { groundAt, type Shot } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";
import { widest } from "./omen.ts";

const TURN = 44;
const RISE = 22;
const CROWD = 6;

function globe(): { position: number[]; index: number[] } {
  const position: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= RISE; j++) {
    const e = (j / RISE - 0.5) * Math.PI;
    for (let i = 0; i <= TURN; i++) {
      const a = (i / TURN) * Math.PI * 2;
      position.push(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a));
      if (!i || !j) continue;
      const n = j * (TURN + 1) + i;
      index.push(n - TURN - 2, n - TURN - 1, n, n - TURN - 2, n, n - 1);
    }
  }
  return { position, index };
}

export class Shells {
  readonly mesh: Mesh;
  private readonly batch: Batch;

  constructor(air: Air, sides: Sides, order: number) {
    const { position, index } = globe();
    const b = new Batch(CROWD, 3, position, index, order);
    const [A, B, C] = [b.row(0), b.row(1), b.row(2)];
    const at = f3(A.xyz.add(positionGeometry.mul(A.w)));
    const m = b.material;
    m.positionNode = at;
    const tone = f4(varying(vec4(sides.read(f3(B.xyz)), B.w), "vShell"));
    const state = f4(varying(C, "vShellState"));
    const [age, torn, seed] = [state.x, state.y, state.z];
    const n = f3(normalize(varying(positionGeometry, "vShellWay")));
    const eye = f3(cameraPosition.sub(positionWorld));
    const facing = f1(abs(dot(n, normalize(eye))));
    const rim = power(f1(float(1).sub(facing)), 2.1);
    const spin = f1(atan(n.z, n.x).div(Math.PI * 2));
    const cloth = f1(
      texture(grainTexture(), vec2(spin.mul(3).add(seed), n.y.mul(0.9).sub(age.mul(0.012)))).x,
    );
    const line = f1(abs(fract(n.y.mul(4.5).add(cloth.mul(0.22)).sub(age.mul(0.19))).sub(0.5)));
    const band = f1(smoothstep(0.17, 0.03, line));
    const whole = f1(smoothstep(torn.sub(0.16), torn.add(0.1), cloth));
    const clear = f1(
      smoothstep(5, 26, length(eye)).mul(
        float(1).sub(varying(air.fade(at), "vShellHaze").mul(0.5)),
      ),
    );
    const body = f1(
      clamp(
        rim
          .mul(0.86)
          .add(band.mul(rim.mul(0.55).add(0.16)))
          .add(cloth.mul(0.1))
          .add(0.05),
        0,
        0.96,
      ),
    );
    const k = f1(body.mul(whole).mul(clear).mul(tone.w));
    const hot = f1(clamp(power(rim, 2.4).mul(0.85).add(band.mul(rim).mul(0.3)), 0, 0.9));
    m.outputNode = vec4(
      tone.xyz
        .mul(float(1).sub(hot))
        .add(vec3(2.6, 2.4, 2).mul(hot))
        .mul(k),
      k.mul(0.94),
    ) as unknown as F4;
    this.batch = b;
    this.mesh = b.mesh;
  }

  begin(): void {
    this.batch.begin();
  }

  put(
    [x, y, z]: V,
    r: number,
    color: V,
    alpha: number,
    age: number,
    torn: number,
    seed: number,
  ): void {
    this.batch.put([x, y, z, r], [color[0], color[1], color[2], alpha], [age, torn, seed, 0]);
  }

  end(): void {
    this.batch.end();
  }
}

export function pound(kit: Kit, stage: Stage, { x, y, z, spec, team, owner }: Shot): void {
  const at: V = [x, y, z];
  const reach = widest(spec);
  const g = groundAt(stage, x, z, y);
  const k = reach / 45;
  kit.lamps.flash(at, kit.sides.rgb(team), 1500 * k, 12);
  kit.glows.add(GLOW.star, {
    at,
    size: 15 * k ** 0.5,
    color: kit.sides.tone(team, 6, 0.6),
    life: 6,
    hold: 0.55,
    front: 9,
  });
  kit.glows.add(GLOW.orb, {
    at,
    size: 13,
    grow: 1.2,
    color: kit.sides.tone(team, 2.6, 0.4),
    life: 9,
    alpha: 0.8,
    hold: 0.4,
  });
  for (let i = 0; i < 26; i++) {
    const d = kit.around(0.8);
    const v = (reach / 15) * kit.r(1.05, 0.7);
    kit.glows.add(GLOW.streak, {
      at: [x + d[0] * 5, y + d[1] * 5, z + d[2] * 5],
      vel: [d[0] * v, Math.max(d[1], -0.1) * v, d[2] * v],
      size: 0.2,
      color: i % 3 ? kit.sides.tone(team, 1.6, 0.3) : [4, 3.4, 2.4],
      life: 14,
      drag: 0.97,
      stretch: 3.6,
      hold: 0.8,
    });
  }
  if (y - g < reach) {
    kit.skirt([x, g, z], reach, {
      stage,
      from: 5,
      tall: 2 + 3.4 * k,
      alpha: 0.78,
      life: 48,
      drag: 0.86,
    });
    kit.skirt([x, g, z], reach * 0.45, { stage, from: 3, tall: 2.4 * k, alpha: 0.6, life: 40 });
    kit.debris([x, g + 0.4, z], Math.round(14 * k), 1.1, g, { paint: kit.dust, size: 0.5 });
  }
  kit.quake(x, y, z, 1.8 * k, owner);
}

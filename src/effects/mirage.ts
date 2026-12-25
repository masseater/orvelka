import {
  cameraPosition,
  clamp,
  dot,
  float,
  fract,
  mix,
  normalWorld,
  normalize,
  positionWorld,
  sin,
  smoothstep,
  uniform,
  varying,
  vec3,
  vec4,
} from "three/tsl";
import { Bone, FrontSide, Matrix4, Vector3 } from "three/webgpu";
import { Jointed, Joints, joint, type MechRig } from "#/motion/index.ts";
import {
  f1,
  f3,
  lin,
  power,
  shining,
  type F1,
  type F3,
  type F4,
  type Sides,
  type V,
} from "#/render/index.ts";

const FEET = 9.5;
const KINDLE = 12;
const FADE = 15;
const ridge = (n: F1): F1 => f1(n.sub(0.5).abs().mul(2));

class Figure {
  protected readonly rig: MechRig;
  readonly mesh: Jointed;
  protected readonly bones: Bone[];
  protected readonly stance: Matrix4[];
  protected readonly show = uniform(0);
  protected readonly tint = uniform(new Vector3());
  protected readonly material = shining();
  protected readonly root = new Vector3();

  constructor(rig: MechRig, sides: Sides, paint: (edge: F1, tone: F3, show: F1) => F4) {
    this.rig = rig;
    const { bones, rest } = rig.mesh.joints;
    this.bones = bones.map(() => new Bone());
    this.stance = bones.map(() => new Matrix4());
    this.material.side = FrontSide;
    const facing = f1(
      clamp(dot(normalize(normalWorld), normalize(cameraPosition.sub(positionWorld))), 0, 1),
    );
    const tone = f3(varying(sides.read(f3(this.tint as unknown as F3)), "vFigureTone"));
    this.material.outputNode = paint(power(float(1).sub(facing), 2.4), tone, f1(this.show));
    this.mesh = new Jointed(
      rig.model.levels.at(-1)!,
      joint(this.material),
      new Joints(this.bones, rest),
    );
    this.mesh.renderOrder = 5;
    this.mesh.visible = false;
  }

  protected copy(): void {
    this.root.setFromMatrixPosition(this.rig.mesh.matrixWorld);
    this.rig.mesh.joints.bones.forEach((b, i) => this.stance[i]!.copy(b.matrixWorld));
  }

  protected stand(x: number, y: number, z: number): void {
    this.bones.forEach((b, i) => {
      const e = b.matrixWorld.copy(this.stance[i]!).elements;
      e[12]! += x - this.root.x;
      e[13]! += y - this.root.y;
      e[14]! += z - this.root.z;
    });
  }

  snuff(): void {
    this.mesh.visible = false;
  }
}

const COAT = 0.09;
const GOLD = [1, 0.6, 0.1] as const;

export class Mantle {
  private readonly rig: MechRig;
  readonly mesh: Jointed;
  private readonly show = uniform(0);
  private readonly sting = uniform(0);
  private readonly clock = uniform(0);
  private readonly spark = uniform(0);
  private readonly hue = uniform(new Vector3());

  constructor(rig: MechRig) {
    this.rig = rig;
    const m = shining();
    m.side = FrontSide;
    const facing = f1(
      clamp(dot(normalize(normalWorld), normalize(cameraPosition.sub(positionWorld))), 0, 1),
    );
    const edge = f1(float(1).sub(facing));
    const rim = f1(smoothstep(0.62, 0.94, edge));
    const t = f1(this.clock);
    const plate = f1(
      smoothstep(0.62, 0.9, ridge(f1(fract(positionWorld.y.mul(0.16).sub(t.mul(0.034)))))),
    );
    const spent = f1(this.sting);
    const away = f1(smoothstep(60, 130, cameraPosition.distance(positionWorld)));
    const body = f1(
      clamp(
        rim
          .mul(plate.mul(0.5).add(0.72))
          .add(away.mul(plate.mul(0.24).add(0.12)))
          .add(spent),
        0,
        1,
      ).mul(this.show),
    );
    const white = f1(clamp(power(rim, 3).mul(0.4).add(spent.mul(0.7)), 0, 0.95));
    const spark = f1(this.spark);
    const lit = f1(clamp(power(edge, 2.2).mul(1.7).mul(spark).add(power(spark, 4).mul(0.8)), 0, 1));
    const coat = f3(mix(vec3(...GOLD).mul(1.5), vec3(2.6, 2.3, 1.8), white).mul(body));
    const blaze = f3(
      mix(this.hue as unknown as F3, vec3(2.4, 2.3, 2.1), power(rim, 2).mul(0.6)).mul(lit),
    );
    m.outputNode = vec4(
      coat.mul(float(1).sub(lit)).add(blaze),
      body.mul(0.86).mul(float(1).sub(lit)).add(lit),
    ) as unknown as F4;
    this.mesh = new Jointed(rig.mesh.geometry, joint(m, COAT), rig.mesh.joints);
    this.mesh.renderOrder = 4;
    this.mesh.visible = false;
    rig.mesh.add(this.mesh);
  }

  strike(): void {
    this.sting.value = 1;
  }

  flare(hue: V, k: number): void {
    this.hue.value.set(...hue);
    this.spark.value = k;
  }

  tick(on: boolean): void {
    this.clock.value++;
    this.sting.value *= 0.72;
    this.show.value = Math.max(0, Math.min(1, this.show.value + (on ? 0.34 : -0.17)));
    this.spark.value = this.spark.value > 0.06 ? this.spark.value * 0.78 : 0;
    this.mesh.visible = this.show.value > 0 || this.spark.value > 0;
    this.mesh.geometry = this.rig.mesh.geometry;
  }

  clear(): void {
    this.show.value = this.spark.value = 0;
    this.mesh.visible = false;
  }
}

const lantern = () => ({ clock: uniform(0), sting: uniform(0), heart: uniform(new Vector3()) });

export class Mirage extends Figure {
  private readonly sides: Sides;
  id = -1;
  private hp = 0;
  private readonly lantern: ReturnType<typeof lantern>;

  constructor(rig: MechRig, sides: Sides) {
    const { clock, sting, heart } = lantern();
    super(rig, sides, (edge, tone, show) => {
      const at = f3(positionWorld);
      const h = f1(at.y.sub(heart.y).add(FEET));
      const t = f1(clock);
      const band = f1(smoothstep(0.12, 0.3, ridge(f1(fract(h.mul(1.35).sub(t.mul(0.021)))))));
      const sweep = power(
        clamp(
          float(1).sub(
            h
              .sub(fract(t.div(46)).mul(26))
              .abs()
              .mul(0.42),
          ),
          0,
          1,
        ),
        2,
      );
      const lamp = power(clamp(float(1).sub(at.distance(heart).mul(0.17)), 0, 1), 2);
      const kindled = f1(smoothstep(0, 1, show.mul(24).sub(at.distance(heart)).mul(0.4)));
      const shiver = f1(
        sin(t.mul(0.9).add(h.mul(2.1)))
          .mul(0.06)
          .add(0.94),
      );
      const body = f1(
        edge
          .mul(1.05)
          .add(band.mul(0.24))
          .add(0.09)
          .add(sweep.mul(0.55))
          .add(lamp.mul(0.5))
          .mul(shiver)
          .add(sting.mul(0.8)),
      );
      const white = clamp(
        edge.mul(0.4).add(sweep.mul(0.35)).add(lamp.mul(0.6)).add(sting.mul(0.7)),
        0,
        0.9,
      );
      const light = f3(mix(tone, vec3(1, 0.93, 0.78), white));
      return vec4(
        light.mul(body).mul(kindled).mul(1.08),
        clamp(body.mul(0.82), 0, 0.92).mul(kindled),
      ) as unknown as F4;
    });
    this.sides = sides;
    this.lantern = { clock, sting, heart };
  }

  cast(id: number, team: number, hp: number): void {
    this.id = id;
    this.hp = hp;
    this.tint.value.set(...this.sides.tone(team, 1));
    this.copy();
  }

  place(at: Vector3, age: number, left: number, hp: number, time: number): void {
    const { clock, sting, heart } = this.lantern;
    if (hp < this.hp) sting.value = 1;
    this.hp = hp;
    sting.value *= 0.88;
    this.stand(at.x, at.y - FEET, at.z);
    heart.value.copy(at);
    clock.value = time;
    this.show.value = Math.max(0, Math.min(1, age / KINDLE, left / KINDLE));
    this.mesh.visible = this.show.value > 0;
  }
}

const BANDS: readonly V[] = [lin(0xf0365c), lin(0xf6a800), lin(0x35c08e), lin(0x2a8fe0)];

export class Afterimage extends Figure {
  private age = FADE;
  private readonly prism: ReturnType<typeof uniform<"float", number>>;

  constructor(rig: MechRig, sides: Sides) {
    const prism = uniform(0);
    super(rig, sides, (edge, tone, show) => {
      const k = f1(edge.mul(0.75).add(0.3).mul(show));
      const h = f1(fract(positionWorld.y.mul(0.075)).mul(4));
      const stripe = BANDS.reduce<F3>(
        (c, b, i) => f3(mix(c, vec3(...b), smoothstep(i - 0.18, i + 0.18, h))),
        f3(vec3(...BANDS[3]!)),
      );
      const hue = f3(mix(tone, stripe, prism));
      return vec4(
        mix(hue, vec3(1, 1, 0.94), edge.mul(0.55))
          .mul(k)
          .mul(1.1),
        k.mul(0.9),
      ) as unknown as F4;
    });
    this.prism = prism;
  }

  cast(color: V | null, force = 1): void {
    this.age = Math.round(FADE * (1 - force));
    this.prism.value = color ? 0 : 1;
    if (color) this.tint.value.set(...color);
    this.copy();
    this.stand(this.root.x, this.root.y, this.root.z);
  }

  tick(): void {
    if (this.age >= FADE) return this.snuff();
    this.show.value = (1 - this.age++ / FADE) ** 1.4;
    this.mesh.visible = true;
  }

  clear(): void {
    this.age = FADE;
    this.snuff();
  }
}

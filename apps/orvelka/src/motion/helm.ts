import { Euler, Matrix4, Quaternion, Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { fold, share, type MechModel } from "#/mech/index.ts";
import { ease, settle } from "./keyframes.ts";

const DT = 1 / 60;
const CLEAR = 0.6;
const TURN = 14;
const LIST = 0.82;

export interface Hull {
  low: number;
  top: number;
  wide: number;
  bow: number;
  stern: number;
  tip: Vector3;
}
export interface Course {
  turn: number;
  climb: number;
  speed: number;
  since: number;
}
interface Spring {
  x: number;
  v: number;
}
interface Joint {
  quaternion: Quaternion;
  position: Vector3;
}

const HULLS = new Map<string, Hull>();
export function hullOf(model: MechModel): Hull {
  const had = HULLS.get(model.id);
  if (had) return had;
  const home: Record<string, Vector3> = {};
  const bones: Record<string, Joint> = {};
  const world: Record<string, Matrix4> = {};
  for (const { name, parent, at } of model.bones) {
    home[name] = new Vector3(...at).add(parent ? home[parent]! : new Vector3());
    bones[name] = { quaternion: new Quaternion(), position: new Vector3(...at) };
  }
  fold(model, 1, bones);
  for (const { name, parent } of model.bones) {
    const { position, quaternion } = bones[name]!;
    world[name] = new Matrix4().compose(position, quaternion, new Vector3(1, 1, 1));
    if (parent) world[name].premultiply(world[parent]!);
  }
  const pos = model.solid.getAttribute("position");
  const hull: Hull = { low: 1e9, top: -1e9, wide: 0, bow: -1e9, stern: 1e9, tip: new Vector3() };
  const v = new Vector3();
  for (const p of model.parts)
    for (let k = p.from; k < p.to; k++) {
      v.fromBufferAttribute(pos, k).sub(home[p.bone]!).applyMatrix4(world[p.bone]!);
      hull.low = Math.min(hull.low, v.y);
      hull.top = Math.max(hull.top, v.y);
      if (Math.abs(v.x) > hull.wide) hull.tip.set((hull.wide = Math.abs(v.x)), v.y, v.z);
      hull.bow = Math.max(hull.bow, v.z);
      hull.stern = Math.min(hull.stern, v.z);
    }
  HULLS.set(model.id, hull);
  return hull;
}

const chase = (s: Spring, to: number, w: number, z: number): void => {
  const [x, v] = settle(s.x - to, s.v, w, z);
  s.x = to + x;
  s.v = v;
};

export class Helm {
  private readonly heavy: number;
  readonly hull: Hull;
  private readonly list: Spring = { x: 0, v: 0 };
  private readonly trim: Spring = { x: 0, v: 0 };
  private readonly slip: Spring = { x: 0, v: 0 };
  private readonly heave: Spring = { x: 0, v: 0 };
  private climb = 0;
  private t = 0;

  constructor(model: MechModel, heavy: number) {
    this.heavy = heavy;
    this.hull = hullOf(model);
  }

  get lean(): number {
    return this.list.x;
  }

  reset(): void {
    for (const s of [this.list, this.trim, this.slip, this.heave]) s.x = s.v = 0;
    this.climb = 0;
  }

  lock(): void {
    this.trim.v += 2.6;
    this.heave.v -= 9;
  }

  tick({ turn, climb, speed, since }: Course): void {
    const { heavy } = this;
    this.t += DT;
    this.heave.v -= clamp(climb - this.climb, -1, 1) * 11;
    this.climb = climb;
    chase(this.list, clamp(-turn * TURN, -LIST, LIST), 9 * heavy, 0.6);
    chase(this.slip, clamp(turn * 3.4, -0.22, 0.22), 8 * heavy, 0.85);
    chase(
      this.trim,
      clamp(-Math.atan2(climb, Math.max(1.2, speed)), -0.5, 0.6) -
        0.2 * (1 - ease((since - 6) / 18)),
      8.5 * heavy,
      0.58,
    );
    chase(this.heave, 0, 9.5 * heavy, 0.5);
  }

  pose(root: Joint, k: number, floor: number, jolt: number): void {
    const {
      t,
      hull: { low, top, wide, bow, stern },
    } = this;
    const near = clamp(1 + floor / 12, 0, 1);
    const sea = 0.7 + 0.6 * near;
    const q = new Quaternion().setFromEuler(
      new Euler(
        this.trim.x -
          jolt * 0.34 +
          sea * (0.018 * Math.sin(t * 3.3) + 0.008 * Math.sin(t * 7.1 + 1)),
        this.slip.x,
        this.list.x + sea * (0.03 * Math.sin(t * 2.1 + 0.6) + 0.012 * Math.sin(t * 5.3)),
        "YXZ",
      ),
    );
    const hub = new Vector3(0, (low + top) / 2, 0);
    const p = hub.clone().sub(hub.applyQuaternion(q));
    p.y +=
      clamp(this.heave.x, -1.6, 1.6) +
      sea * (0.2 * Math.sin(t * 2.7) + 0.08 * Math.sin(t * 6.1 + 2));
    p.z -= jolt * 1.8;
    let least = 1e9;
    for (const x of [-wide, wide])
      for (const z of [stern, bow])
        least = Math.min(least, new Vector3(x, low, z).applyQuaternion(q).y + p.y);
    p.y += Math.max(0, floor + CLEAR - least);
    const s = share(k);
    root.quaternion.slerp(q, s);
    root.position.lerp(p, s);
  }
}

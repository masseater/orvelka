import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { STRIDE } from "./contact.ts";
import type { Dress } from "./dress.ts";
import { mix } from "./keyframes.ts";
import type { Kit } from "./kit.ts";
import { SIDE, type Side } from "./leg.ts";
import type { Hands } from "./perform.ts";
import type { Pose } from "./pose.ts";
import type { Prey } from "./prey.ts";

const MUZZLE = 0.35;
const TUCKED = -0.72;
const STRETCHED = 0.92;
const PINCH = 2.2;
const FLAT = new Vector3(1, 0, 1);

interface Barrel {
  side: Side | null;
  far: number;
  bone: string;
  at: Vector3;
}

export class Jab {
  k = 0;
  readonly yaw: Record<Side, number | null> = { R: null, L: null };
  private readonly kit: Kit;
  private readonly dress: Dress;
  private readonly prey: Prey;
  private readonly barrels: Record<string, Barrel> = {};
  private muzzle = "";

  constructor(kit: Kit, parts: { dress: Dress; prey: Prey }) {
    this.kit = kit;
    this.dress = parts.dress;
    this.prey = parts.prey;
    for (const [name, m] of Object.entries(kit.rig.model.muzzles))
      this.barrels[name] = this.barrel(m);
  }

  hitch(hands: Hands, jumped: boolean): void {
    if (hands.jab) this.muzzle = hands.jab.muzzle;
    this.k = jumped ? 0 : this.k + clamp((hands.jab?.k ?? 0) - this.k, -0.4, 0.5);
  }

  poke(p: Pose): void {
    const { yaw, k } = this;
    const { body, grown } = this.kit;
    const { foe, deep } = this.prey;
    yaw.R = yaw.L = null;
    const guns = this.muzzle.split("+").flatMap((m) => this.barrels[m] ?? []);
    const [gun] = guns;
    if (k < 0.01 || !foe || !gun) return;
    const { side } = gun;
    const goal = body.local(foe);
    const roads = guns.map((g) => {
      const at = goal.clone();
      if (g.side && guns.length > 1) at.x += SIDE[g.side] * PINCH;
      return at
        .sub(g.side ? body.spot(`shoulder${g.side}`) : body.spot(g.bone, g.at.clone()))
        .multiply(FLAT);
    });
    const way = roads.reduce((v, r) => v.add(r), new Vector3()).divideScalar(roads.length);
    const far = way.length() - deep - MUZZLE - (side && grown ? grown.jut(side) : 0);
    way.normalize();
    const step = (by: number): void => {
      p.px += way.x * by * k;
      p.pz += way.z * by * k;
      body.torso(p, this.dress.thud);
    };
    if (!side) return step(clamp(far, -2, STRIDE));
    const upper = body.rest[`elbow${side}`]!.length();
    const room = far - gun.far;
    const by = clamp(
      room > upper * STRETCHED ? room - upper * STRETCHED : Math.min(0, room - upper * TUCKED),
      -3,
      STRIDE,
    );
    step(by);
    const at =
      -Math.asin(clamp((room - by) / upper, TUCKED, STRETCHED)) -
      (p.pitch + p.waistX + p.chestX) * 0.9;
    for (const [n, g] of guns.entries()) {
      if (!g.side) continue;
      const [x, e] = g.side === "R" ? (["rx", "re"] as const) : (["lx", "le"] as const);
      const sum = p[x] + p[e];
      p[x] = mix(p[x], at, k);
      p[e] = mix(p[e], sum - at, k);
      yaw[g.side] = Math.atan2(roads[n]!.x, roads[n]!.z);
    }
  }

  private barrel(m: { bone: string; at: readonly number[] }): Barrel {
    const at = new Vector3(m.at[0], m.at[1], m.at[2]);
    const sum = at.clone();
    const { bones } = this.kit.rig.model;
    for (
      let b = bones.find((q) => q.name === m.bone);
      b;
      b = bones.find((q) => q.name === b!.parent)
    ) {
      const side = b.name === "elbowR" ? "R" : b.name === "elbowL" ? "L" : null;
      if (side) return { side, far: Math.hypot(sum.y, sum.z), bone: m.bone, at };
      sum.add(this.kit.body.rest[b.name]!);
    }
    return { side: null, far: 0, bone: m.bone, at };
  }
}

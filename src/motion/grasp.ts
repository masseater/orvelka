import { Matrix4, Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { ST, type Fighter } from "#/sim/index.ts";
import type { Clearance } from "./clearance.ts";
import type { Touch } from "./contact.ts";
import type { Hilt } from "./hilt.ts";
import { ease, settle } from "./keyframes.ts";
import type { Kit } from "./kit.ts";
import { chain, type Side } from "./leg.ts";
import { carryHold, type Deed, type Grip, type Hands } from "./perform.ts";
import type { HoldName, Pose } from "./pose.ts";
import { BRUNT } from "./springs.ts";

const BOTH = ["L", "R"] as const;
const PARTS = ["h", "d", "e"] as const;
const AXES = ["x", "y", "z"] as const;
const PRESS = 0.32;
const REGRIP = 14;
const SCRAPE = 0.1;
const DRAW = 6;
const UP = new Vector3(0, 1, 0);
const DETOUR: Record<Side, Vector3> = {
  R: new Vector3(-0.6, 0.35, 0.7),
  L: new Vector3(0.6, 0.35, 0.7),
};

interface Hold {
  on: number;
  now: Grip;
  was: Grip;
  goal: Grip | null;
  gap: Grip;
  rush: Grip;
}

const grip = (): Grip => ({ h: new Vector3(), d: new Vector3(), e: new Vector3() });
const hold = (): Hold => ({
  on: 0,
  now: grip(),
  was: grip(),
  goal: null,
  gap: grip(),
  rush: grip(),
});
const copyGrip = (a: Grip, b: Grip): void => {
  for (const k of PARTS) a[k].copy(b[k]);
};

export class Grasp {
  private readonly kit: Kit;
  private readonly hilt: Hilt;
  private readonly left: () => number;
  private readonly holds: Record<Side, Hold> = { L: hold(), R: hold() };
  private readonly mark = { at: new Vector3(), k: 0 };
  private two = 0;
  private both = 0;
  private gripped = true;
  private miss = 0;
  private wait = 0;
  private easy = 1;

  constructor(kit: Kit, hilt: Hilt, clear: Clearance) {
    this.kit = kit;
    this.hilt = hilt;
    this.left = clear.gauge([
      ["elbowL", "chest"],
      ["elbowL", "head"],
      ["elbowL", "pelvis"],
      ["elbowL", "hipL"],
      ["elbowL", "skirtFL"],
      ["elbowL", "skirtFR"],
      ["shoulderL", "chest"],
      ["elbowL", "elbowR"],
    ]);
  }

  tick(
    f: Fighter,
    hands: Hands,
    deed: Deed | null,
    o: { cut: boolean; jumped: boolean; frozen: boolean; limp: number; give: number },
  ): void {
    const { style, rig } = this.kit;
    const { wield } = style;
    if (!wield) return;
    const bare = wield.always && f.mode === 1 && !f.meleeKey && !hands.R;
    const resting = wield.always && !bare && !deed?.loose && o.limp < 0.75 && f.state !== ST.down;
    const both =
      hands.two > 0
        ? hands.two
        : resting &&
            !deed &&
            rig.model.id === "harpoon" &&
            (f.state === ST.guard || f.state === ST.guardHit || f.state === ST.land)
          ? 1
          : 0;
    this.both = both;
    this.wait = Math.max(0, this.wait - 1);
    if (!both) [this.gripped, this.miss] = [true, 0];
    else if (this.gripped && this.miss > 3) {
      this.gripped = false;
      this.wait = REGRIP;
    } else if (!this.wait && this.miss < -7) this.gripped = true;
    if (!o.frozen) this.two += ((this.gripped ? both : 0) - this.two) * 0.3;
    if (hands.mark) this.mark.at.copy(hands.mark.at);
    this.mark.k += ((hands.mark?.k ?? 0) - this.mark.k) * (hands.mark ? 0.7 : 0.3);
    const goals: Record<Side, Grip | null> = {
      R: hands.R ?? (resting ? this.carry(f) : null),
      L: hands.L,
    };
    for (const s of BOTH) {
      const goal = goals[s];
      const h = this.holds[s];
      const fresh = o.jumped || (!h.goal && h.on <= 0.2);
      h.on = o.jumped ? (goal ? 1 : 0) : clamp(h.on + (goal ? 0.2 : -0.16), 0, 1);
      if (!goal) {
        h.goal = null;
        continue;
      }
      for (const k of PARTS) {
        const leap =
          !!h.goal && !hands.firm && h.goal[k].distanceTo(goal[k]) > (k === "h" ? 2 : 0.45);
        if (fresh) {
          h.gap[k].set(0, 0, 0);
          h.rush[k].set(0, 0, 0);
        } else if (o.cut || leap || !h.goal) {
          h.rush[k]
            .copy(h.now[k])
            .sub(h.was[k])
            .multiplyScalar(24)
            .clampLength(0, k === "h" ? 70 : 14);
          h.gap[k].copy(h.now[k]).sub(goal[k]);
        }
        if (o.frozen) h.gap[k].multiplyScalar(BRUNT);
        else {
          const w0 = (hands.firm ? 34 : deed ? 25 : 15) * style.heavy * o.give;
          for (const a of AXES)
            [h.gap[k][a], h.rush[k][a]] = settle(h.gap[k][a], h.rush[k][a], w0, 0.82);
        }
      }
      copyGrip(h.was, h.now);
      for (const k of PARTS) h.now[k].copy(goal[k]).add(h.gap[k]);
      const thin = 0.75 - h.now.d.length();
      if (thin > 0) h.now.d.add(DETOUR[s].clone().multiplyScalar(thin * 1.3));
      h.now.d.normalize();
      h.goal = goal;
    }
  }

  private carry(f: Fighter): Grip {
    const { state } = f;
    let name: HoldName = "trail";
    const still = this.kit.style.chassis && (state === ST.step || state === ST.stepEnd);
    if (state === ST.ground || state === ST.enter || still) name = "rest";
    else if (state === ST.guard || state === ST.guardHit) name = "guard";
    else if (
      state === ST.land ||
      state === ST.stagger ||
      state === ST.slide ||
      state === ST.recoil ||
      state === ST.getUp
    )
      name = "side";
    else if (state === ST.rise || state === ST.fall || state === ST.burst) name = "lift";
    else if (state === ST.act && f.grounded) name = "side";
    else if (state === ST.dash && this.kit.style.surf && f.grounded && f.stateFrame < DRAW)
      name = "side";
    return carryHold(this.kit.style, name);
  }

  wield(p: Pose, touches: readonly Touch[], floor: number): void {
    const { body, rig, style } = this.kit;
    const { rest } = body;
    const chest = new Vector3().setFromMatrixPosition(chain(rig.bones["chest"]!, new Matrix4()));
    for (const s of BOTH) {
      const { on, now } = this.holds[s];
      const tool = rest[s === "R" ? "blade" : "pole"];
      if (on <= 0.02 || !tool) continue;
      const at = now.h.clone().add(chest);
      const plans = touches.flatMap(({ plan, at: mark, k }) =>
        plan[s] ? [{ plan: plan[s], mark, k }] : [],
      );
      for (const { plan, mark, k } of plans)
        at.addScaledVector(this.hilt.to(plan, s, mark).sub(plan.h).sub(chest), k);
      let way = now.d;
      if (s === "R") {
        const { grasp } = style;
        way = this.toward(at, now.d);
        if (grasp !== undefined)
          this.easy = body.comfort(body.leash(at, way, grasp, 1).addScaledVector(way, grasp));
        const free = at.clone();
        at.copy(body.leash(at, way, grasp ?? 0, grasp === undefined ? 0 : ease(this.two)));
        const off = free.sub(at);
        way = plans.length
          ? plans.reduce((d, { plan, k }) => this.hilt.across(plan, off.clone(), d, k), now.d)
          : this.toward(at, now.d);
      }
      const [co, si] = s === "R" ? [Math.cos(p.twirl), Math.sin(p.twirl)] : [1, 0];
      const d = way.clone().multiplyScalar(co).addScaledVector(now.e, si);
      const e = now.e.clone().multiplyScalar(-co).addScaledVector(way, si);
      body.wield(s, tool, at, this.skim(at, d.normalize(), s, floor), e, ease(on));
    }
  }

  clasp(checked = false): void {
    if (
      (!this.both && this.two <= 0.02) ||
      this.kit.style.grasp === undefined ||
      this.holds.R.on <= 0.5 ||
      this.holds.L.on >= 0.1
    )
      return;
    const real = chain(this.kit.rig.bones["blade"]!, new Matrix4());
    const d = new Vector3(0, 0, 1).transformDirection(real);
    const edge = new Vector3(0, 1, 0).transformDirection(real);
    const tool = this.kit.body.rest["blade"]!.clone();
    tool.x *= -1;
    const at = new Vector3(0, 0, this.kit.style.grasp).applyMatrix4(real);
    const go = this.kit.body.moved("L", () =>
      this.kit.body.wield("L", tool, at, d, edge.multiplyScalar(0.2), 1),
    );
    const most = ease(this.two);
    if (!checked) return go(most);
    const root = this.kit.rig.bones["shoulderL"]!;
    const deep = (k: number): number => {
      go(k);
      root.updateMatrixWorld(true);
      return this.left();
    };
    const full = deep(1);
    this.miss =
      full > PRESS || this.easy < (this.gripped ? 0.3 : 0.6)
        ? Math.max(1, this.miss + 1)
        : Math.min(-1, this.miss - 1);
    if (most > 0.98 ? full < PRESS : deep(most) < PRESS) return;
    let [lo, hi] = [0, most];
    for (let n = 0; n < 4; n++) {
      const k = (lo + hi) / 2;
      if (deep(k) < PRESS) lo = k;
      else hi = k;
    }
    go(lo);
  }

  private toward(at: Vector3, d: Vector3): Vector3 {
    const { k } = this.mark;
    if (k < 0.01) return d;
    const root = this.kit.rig.bones["root"]!;
    const to = this.mark.at.clone();
    if (Number.isNaN(to.y))
      to.y = root.position.y + at.y + (d.y / Math.max(0.2, d.z)) * (to.z - at.z);
    to.sub(root.position).applyQuaternion(root.quaternion.clone().invert()).sub(at);
    return d.clone().lerp(to.normalize(), k).normalize();
  }

  private skim(at: Vector3, d: Vector3, side: Side, floor: number): Vector3 {
    const { quaternion, position } = this.kit.rig.bones["root"]!;
    const up = UP.clone().applyQuaternion(quaternion.clone().invert());
    const high = at.dot(up) + position.y - floor - SCRAPE;
    const [butt, tip] = this.kit.body.span[side];
    const slope = d.dot(up);
    const want = clamp(
      Math.max(-high / tip, butt < -1 ? Math.min(slope, high / -butt) : slope),
      -0.96,
      0.96,
    );
    if (Math.abs(want - slope) < 1e-4) return d;
    const flat = d.clone().addScaledVector(up, -slope);
    if (flat.lengthSq() < 1e-4) return d;
    return flat.setLength(Math.sqrt(1 - want * want)).addScaledVector(up, want);
  }
}

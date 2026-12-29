import { Quaternion, Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { Kick } from "./body.ts";
import type { Dress } from "./dress.ts";
import type { Hilt } from "./hilt.ts";
import { settle } from "./keyframes.ts";
import type { Kit } from "./kit.ts";
import { SIDE, type Side } from "./leg.ts";
import type { Tool } from "./melee-kit.ts";
import type { Deed, Grip, Hands, Meet } from "./perform.ts";
import type { Pose } from "./pose.ts";
import type { Prey } from "./prey.ts";

const BOTH = ["L", "R"] as const;
const JOINT: Record<Tool, string> = {
  blade: "shoulderR",
  pole: "shoulderL",
  fistR: "shoulderR",
  fistL: "shoulderL",
  legR: "hipR",
  legL: "hipL",
  head: "head",
  body: "shoulderL",
  barL: "bars",
  barR: "bars",
  cannonL: "chest",
  cannonR: "chest",
};
const STOP: Record<Tool, number> = {
  blade: 0,
  pole: 0,
  fistR: 1.4,
  fistL: 1.4,
  legR: 1.7,
  legL: 1.7,
  head: 1.6,
  body: 1.7,
  barL: 7.2,
  barR: 7.2,
  cannonL: 4.2,
  cannonR: 4.2,
};
const TRUNK: ReadonlySet<Tool> = new Set<Tool>([
  "head",
  "body",
  "barL",
  "barR",
  "cannonL",
  "cannonR",
]);
const FIST: Partial<Record<Tool, Side>> = { fistR: "R", fistL: "L" };
export const STRIDE = 4.2;
const STEP = { out: 1.3, back: 0.35 } as const;
const LOOSEN = 24;
const FELT = 0.01;
const FLAT = new Vector3(1, 0, 1);
const RAM = [1.75, 0.45] as const;
const RETREAT = -4;
const TAUT = 0.998;
const CARRY = 9;
const LIFT = 1.4;

export interface Touch {
  tool: Tool;
  goal: Vector3;
  least: number;
  k: number;
  at: Vector3;
  plan: Partial<Record<Side, Grip | undefined>>;
  way?: Vector3 | undefined;
}

export class Contact {
  private readonly kit: Kit;
  private readonly dress: Dress;
  private readonly hilt: Hilt;
  private readonly prey: Prey;
  private readonly span: number;
  private meet: Meet = { tool: "blade", at: new Vector3(), k: 0 };
  private past: Meet = { tool: "blade", at: new Vector3(), k: 0 };
  private bout = "";
  private landed = false;
  private readonly taut: Record<Side, Quaternion[]> = { L: [], R: [] };
  private readonly slack: Record<Side, { turns: Quaternion[]; k: number; v: number }> = {
    L: { turns: [], k: 0, v: 0 },
    R: { turns: [], k: 0, v: 0 },
  };
  private readonly step = new Vector3();

  constructor(kit: Kit, parts: { dress: Dress; hilt: Hilt; prey: Prey }) {
    this.kit = kit;
    this.dress = parts.dress;
    this.hilt = parts.hilt;
    this.prey = parts.prey;
    const { shoulderR, elbowR, wristR } = kit.body.rest as Record<
      "shoulderR" | "elbowR" | "wristR",
      Vector3
    >;
    this.span = (Math.abs(shoulderR.x) + elbowR.length() + wristR.length()) * 0.95;
  }

  orbit(deed: Deed | null, near: number): number {
    const { foe, deep } = this.prey;
    if (!deed?.orbit || !foe) return 0;
    const gun = this.kit.grown?.long("R") ?? 0;
    return (
      deed.orbit *
      clamp(
        Math.hypot(foe.x, foe.z) + near - this.span - gun - this.stop("fistR") - deep,
        gun ? -4 : 0,
        5,
      )
    );
  }

  hitch(hands: Hands, bout: string, jumped: boolean): void {
    if (bout !== this.bout) this.landed = false;
    if (bout !== this.bout && this.meet.k > Math.max(FELT, this.past.k)) {
      [this.meet, this.past] = [this.past, this.meet];
      this.meet.k = 0;
      const fist = FIST[this.past.tool];
      if (fist) {
        this.slack[fist] = { turns: this.taut[fist], k: 1, v: 0 };
        this.past.k = 0;
      }
    }
    this.bout = bout;
    const { meet, past } = this;
    if (hands.meet)
      Object.assign(meet, { R: undefined, L: undefined, way: undefined }, hands.meet, {
        k: meet.k,
      });
    meet.k = jumped ? 0 : meet.k + clamp((hands.meet?.k ?? 0) - meet.k, -0.3, 0.7);
    past.k = jumped ? 0 : Math.max(0, past.k - 0.3);
    for (const m of BOTH) {
      const pull = this.slack[m];
      [pull.k, pull.v] = jumped
        ? [0, 0]
        : settle(pull.k, pull.v, LOOSEN * this.kit.style.heavy, 0.9);
    }
    if (jumped) this.step.set(0, 0, 0);
  }

  pressed(tool: Tool): number {
    return this.meet.tool === tool ? this.meet.k : 0;
  }

  close(p: Pose, held: number): Touch[] {
    const { step } = this;
    const { body } = this.kit;
    const want = new Vector3();
    const touches = [this.past, this.meet].flatMap((m) => {
      if (m.k < FELT) return [];
      const { goal, lack, least } = m.way ? this.carry(m, m.way) : this.reach(m);
      if (m === this.meet) want.set(lack.x, clamp(lack.y, -LIFT, LIFT), lack.z);
      const { tool, k, at, way } = m;
      return [{ tool, goal, least, k, plan: { R: m.R, L: m.L }, at, way }];
    });
    this.landed ||= held > 1;
    const rate =
      want.length() > step.length() ? (this.landed ? 0 : STEP.out) : held > 1 ? 0 : STEP.back;
    step.add(want.sub(step).clampLength(0, rate));
    if (step.lengthSq() > 1e-6) {
      p.px += step.x;
      p.py += step.y;
      p.pz += step.z;
      body.torso(p, this.dress.thud);
    }
    for (const { tool, goal, least, at, way } of touches) {
      const from = body.spot(JOINT[tool]);
      if (FIST[tool]) this.deepen(goal, from, body.local(at).multiply(FLAT).normalize(), least);
      else if (way) goal.sub(from).clampLength(least, Infinity).add(from);
    }
    return touches;
  }

  kicks(touches: readonly Touch[]): Partial<Record<Side, Kick>> {
    const kicks: Partial<Record<Side, Kick>> = {};
    for (const { tool, goal, k } of touches)
      if (tool === "legR" || tool === "legL") kicks[tool === "legR" ? "R" : "L"] = { goal, k };
    return kicks;
  }

  punch(touches: readonly Touch[]): void {
    const { body, grown } = this.kit;
    for (const m of BOTH)
      if (this.slack[m].k > FELT) body.pull(m, this.slack[m].turns, this.slack[m].k);
    for (const { tool, goal, k } of touches) {
      const s = FIST[tool];
      if (!s) continue;
      const o: Side = s === "R" ? "L" : "R";
      this.taut[s] = body.pulled(s, () => {
        if (!this.strikeWith(s, goal, k)) body.meet(s, goal, k);
        else if (grown?.head(o))
          this.strikeWith(o, goal.clone().add(new Vector3(SIDE[o] * 1.6, 0, 0)), k);
      });
    }
  }

  private reach({ tool, k, at, ...plans }: Meet): { goal: Vector3; lack: Vector3; least: number } {
    const { body, grown } = this.kit;
    const from = body.spot(JOINT[tool]);
    const side: Side =
      tool === "pole" || tool === "fistL" || tool === "legL" || tool === "body" ? "L" : "R";
    const head = tool === "fistR" || tool === "fistL" ? grown?.head(side) : null;
    const { upper, fore } = this.arm(side, head);
    const bent = (a: number): number =>
      Math.sqrt(upper * upper + fore * fore + 2 * upper * fore * Math.cos(a));
    const plan = plans[side];
    const goal = plan ? this.hilt.to(plan, side, at) : body.local(at);
    if (!plan)
      goal.addScaledVector(
        goal.clone().multiply(FLAT).normalize(),
        -this.stop(tool) - this.prey.deep,
      );
    const leg = tool === "legR" || tool === "legL";
    const reach = TRUNK.has(tool)
      ? 0
      : leg
        ? body.legOf[side].far * 0.985
        : head?.bend
          ? bent(RAM[1])
          : (upper + fore) * 0.98;
    const least = head
      ? head.bend
        ? bent(RAM[0])
        : reach
      : leg
        ? reach * 0.72
        : plan
          ? 0
          : bent(1.3);
    const lack = goal.clone().sub(from);
    const far = lack.length();
    const by = (reach ? far - clamp(far, least, reach) : far * Math.sign(lack.z)) * k;
    lack.multiplyScalar(
      (clamp(by, reach ? RETREAT : -1, STRIDE) / Math.max(0.01, far)) *
        (reach ? 1 : Math.sign(lack.z)),
    );
    return { goal, lack, least };
  }

  private carry(
    { tool, k, at }: Meet,
    along: Vector3,
  ): { goal: Vector3; lack: Vector3; least: number } {
    const { body } = this.kit;
    const way = body.aligned(along);
    const least = body.legOf[tool === "legL" ? "L" : "R"].far * TAUT;
    const goal = body.local(at).addScaledVector(way, -this.stop(tool) - this.prey.deep);
    const lack = goal.clone().addScaledVector(way, -least).sub(body.spot(JOINT[tool]));
    return { goal, lack: lack.clampLength(0, CARRY).multiplyScalar(k), least };
  }

  private stop(tool: Tool): number {
    const { grown } = this.kit;
    const s: Side | null =
      tool === "fistR" ? "R" : tool === "fistL" || tool === "body" ? "L" : null;
    return STOP[tool] + (s && grown ? grown.extra(s) : 0);
  }

  private deepen(goal: Vector3, from: Vector3, way: Vector3, least: number): void {
    const arm = goal.clone().sub(from);
    const along = arm.dot(way);
    const need = Math.sqrt(Math.max(0, least * least - arm.lengthSq() + along * along));
    if (along < need) goal.addScaledVector(way, need - along);
  }

  private arm(
    side: Side,
    head?: { bone: string; at: Vector3 } | null,
  ): { upper: number; fore: number } {
    const r = this.kit.body.rest;
    const hand = r[`wrist${side}`]!.length();
    if (!head) return { upper: r[`elbow${side}`]!.length(), fore: hand };
    const tool = Math.hypot(r[head.bone]!.y + head.at.y, r[head.bone]!.z + head.at.z);
    return {
      upper: r[`elbow${side}`]!.length(),
      fore: tool + (this.kit.rig.bones[head.bone]!.parent!.name === `elbow${side}` ? 0 : hand),
    };
  }

  private strikeWith(side: Side, goal: Vector3, k: number): boolean {
    const { body, grown } = this.kit;
    const head = grown?.head(side);
    if (!head) return false;
    if (head.bend) body.ram(side, body.rest[head.bone]!.clone().add(head.at), goal, k);
    else body.point(side, head.bone, head.at, goal, k);
    return true;
  }
}

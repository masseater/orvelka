import { Quaternion, Vector3 } from "three/webgpu";
import { clamp, wrap } from "#/math.ts";
import { stageOf, type Fighter, type SimEvent, type World } from "#/sim/index.ts";
import { actOf } from "./action-poses.ts";
import { settle } from "./keyframes.ts";
import type { Kit } from "./kit.ts";
import type { Side } from "./leg.ts";
import type { Deed } from "./perform.ts";

const BOTH = ["L", "R"] as const;
const DT = 1 / 60;
const REACH = 16;
const TURRET = 0.36;
const KICKED = 7.5;
const BACKFIRE = 3;
const ARCH = { aim: 0.2, toss: 0.6 };
const UP = new Vector3(0, 1, 0);

export interface Aim {
  R: number;
  L: number;
  trunk: number;
  body: number;
  lead: number;
  arch: number;
  toss: number;
  y: number;
  p: number;
  fan: number;
}

export const fired = (e: SimEvent, f: Fighter): boolean =>
  e.t === "shoot" &&
  e.a === f.slot &&
  e.v === 0 &&
  Math.hypot(e.x - f.x, e.y - f.y - 8, e.z - f.z) < REACH;

export class Recoil {
  jolt = 0;
  readonly aim: Aim = {
    R: 0,
    L: 0,
    trunk: 0,
    body: 0,
    lead: 0,
    arch: 0,
    toss: 0,
    y: 0,
    p: 0,
    fan: 0,
  };
  readonly knock: Record<Side, number> = { R: 0, L: 0 };
  private readonly kit: Kit;
  private joltV = 0;
  private due = 0;
  private astern = false;
  private held = false;
  private readonly knockV: Record<Side, number> = { R: 0, L: 0 };
  private turret = 0;

  constructor(kit: Kit) {
    this.kit = kit;
  }

  get lean(): number {
    return this.astern ? 0 : this.jolt;
  }

  get twist(): number {
    const { L, R } = this.aim;
    return this.held || this.kit.style.wield?.always ? 0 : this.lean * (L - R);
  }

  tick(
    w: World,
    f: Fighter,
    deed: Deed | null,
    { sight, folded, still }: { sight: { y: number; p: number }; folded: number; still: boolean },
  ): void {
    const { aim: a } = this;
    const { rig, style } = this.kit;
    const on = deed?.aim;
    const up = sight.p + (deed?.climb ?? 0);
    for (const k of BOTH)
      a[k] += ((on === k || on === "both" ? deed!.aimK : 0) - a[k]) * (on ? 0.4 : 0.2);
    a.lead = a.trunk < 0.05 ? (deed?.lead ?? 0) : a.lead + ((deed?.lead ?? a.lead) - a.lead) * 0.35;
    a.trunk += ((deed?.trunk ?? 0) - a.trunk) * (deed?.trunk ? 0.4 : 0.2);
    a.arch += ((on ? ARCH.aim : ARCH.toss) - a.arch) * 0.3;
    a.toss += (+!on - a.toss) * 0.3;
    a.body += ((on === "body" ? deed!.trunk : 0) - a.body) * (on ? 0.4 : 0.2);
    if (deed?.trunk) [a.y, a.p] = [sight.y, up];
    else if (deed) [a.y, a.p] = [a.y + wrap(sight.y - a.y) * 0.5, a.p + (up - a.p) * 0.5];
    a.fan += ((deed?.fan ?? 0) - a.fan) * 0.5;
    const move = `${rig.model.id}.${f.meleeKey}`;
    this.astern &&= !!f.meleeKey;
    this.held = !!f.action?.spawns?.some(({ shot }) => shot.kind === "laser");
    if (deed?.kick && w.events.some((e) => e.t === "hit" && e.b === f.slot && e.s === move)) {
      this.due = deed.kick * KICKED;
      this.astern = false;
    }
    if (w.events.some((e) => e.t === "backfire" && e.a === f.slot)) {
      this.due = BACKFIRE * KICKED;
      this.astern = true;
    }
    if (still) return;
    this.joltV += this.due;
    this.due = 0;
    const swing =
      rig.bones["weightA"] && folded === 1 && f.action?.spawns
        ? clamp(sight.y, -TURRET, TURRET)
        : 0;
    this.turret += (swing - this.turret) * 0.2;
    const kick =
      (deed
        ? deed.kick
        : folded && f.action && !f.meleeKey
          ? actOf(f.action.id, f.action.weapon).kick
          : 0) ?? 0;
    const volley = (f.meleeKey ? stageOf(f) : f.action)?.spawns?.length ?? 1;
    if (kick)
      for (const e of w.events)
        if (fired(e, f)) {
          const hit = (kick * KICKED) / Math.sqrt(volley);
          this.joltV += style.twin ? hit * 0.4 : hit;
          if (style.twin)
            this.knockV[
              (e.x - f.x) * Math.cos(f.yaw) > (e.z - f.z) * Math.sin(f.yaw) ? "L" : "R"
            ] += kick * 10;
        }
    const w0 = 15 * style.heavy;
    this.joltV += (-w0 * w0 * this.jolt - 2 * 0.55 * w0 * this.joltV) * DT;
    this.jolt = clamp(this.jolt + this.joltV * DT, -0.2, 0.6);
    for (const s of BOTH) {
      const [x, v] = style.twin ? settle(this.knock[s], this.knockV[s], 25, 0.62) : [this.jolt, 0];
      this.knock[s] = clamp(x, -0.2, 0.6);
      this.knockV[s] = v;
    }
  }

  deck(k: number): void {
    const b = this.kit.rig.bones;
    const turn = new Quaternion().setFromAxisAngle(UP, this.turret * k);
    b["waist"]!.quaternion.multiply(turn);
    b["rail"]!.quaternion.multiply(turn.invert());
    b["gun"]!.position.y += this.knock.R * k;
    b["gunL"]!.position.y += this.knock.L * k;
  }
}

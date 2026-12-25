import { Euler, Matrix4, Quaternion, Vector3, type Bone } from "three/webgpu";
import { clamp, wrap } from "#/math.ts";
import { fold } from "#/mech/index.ts";
import {
  ST,
  aimedAt,
  alive,
  bySlot,
  climbOf,
  groundAt,
  heartOf,
  legsOf,
  meleeOf,
  rouseIn,
  spec,
  stageOf,
  surfaceAt,
  type Fighter,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import { SYSTEM, leapStep, rebounds, type ActionDef } from "#/tuning/index.ts";
import { actOf } from "./action-poses.ts";
import { Body, type Base, type Kick } from "./body.ts";
import { Clearance } from "./clearance.ts";
import { Davits } from "./davits.ts";
import { Drape } from "./drape.ts";
import { Dress } from "./dress.ts";
import { Feet, type FootMark, type Footing, type Rest } from "./feet.ts";
import { Flight } from "./flight.ts";
import { Floats } from "./floats.ts";
import { Helm } from "./helm.ts";
import { ease, mix, settle, spring } from "./keyframes.ts";
import { Lead, type Reacher } from "./lead.ts";
import { SIDE, chain, type Side } from "./leg.ts";
import type { Strike, Tool } from "./melee-kit.ts";
import { MIGHT } from "./melee-poses.ts";
import {
  carryHold,
  perform,
  turned,
  type Deed,
  type Grip,
  type Hands,
  type Meet,
} from "./perform.ts";
import {
  CHANNELS,
  armL,
  armR,
  zero,
  type Channel,
  type HoldName,
  type Part,
  type Pose,
  type Style,
} from "./pose.ts";
import { add, type Blow, type Ctx, type Entry, type Palm, type Plan, type Way } from "./posing.ts";
import type { MechRig } from "./rig.ts";
import { present, type Playing } from "./shows.ts";
import { stance } from "./state-poses.ts";
import { styleOf } from "./styles.ts";
import { airtime, fateOf } from "./thrown.ts";
import { Winch, barWay } from "./winch.ts";

const BOTH = ["L", "R"] as const;
const DT = 1 / 60;
const PALM = 1.25;
const FIELDS = 8;
const WALK = 0.46;
const ROLLBACK = 8;
const REACH = 16;

const set = (...list: Channel[]): ReadonlySet<Channel> => new Set(list);
const ARMS = set(
  "rx",
  "ry",
  "rz",
  "re",
  "rt",
  "rw",
  "rwy",
  "rg",
  "rf",
  "lx",
  "ly",
  "lz",
  "le",
  "lt",
  "lw",
  "lwy",
  "lg",
  "lf",
  "hold",
  "grip",
);
const SOFT = set("sail", "sailL", "sailUp", "sailBack", "skirt", "heat", "pack");
const HIPS = set(
  "py",
  "pz",
  "px",
  "pitch",
  "roll",
  "yaw",
  "tumble",
  "cart",
  "spin",
  "screw",
  "sink",
);
const LENGTH = set("py", "pz", "px", "Lx", "Lz", "Rx", "Rz");
const ROUND = set("tumble", "spin", "screw", "twirl", "cart");
const PACES = [
  ["flap", 0.42],
  ["arms", 0.66],
  ["stiff", 0.84],
  ["stiff", 0.74],
] as const;
const PLACE = Object.fromEntries(CHANNELS.map((c, i) => [c, i])) as Record<Channel, number>;
const RULES = CHANNELS.map((c) => ({
  c,
  round: ROUND.has(c),
  far: LENGTH.has(c) ? 1.4 : ROUND.has(c) ? 2.4 : 0.42,
  pace: SOFT.has(c) ? 0 : ARMS.has(c) ? 1 : HIPS.has(c) ? 2 : 3,
}));

interface Shot extends Base {
  bones: Float32Array;
  heat: number;
}
interface Aim {
  R: number;
  L: number;
  y: number;
  p: number;
  fan: number;
}
interface Hold {
  on: number;
  now: Grip;
  was: Grip;
  goal: Grip | null;
  gap: Grip;
  rush: Grip;
}

interface Touch {
  tool: Tool;
  goal: Vector3;
  least: number;
  k: number;
  at: Vector3;
  plan: Partial<Record<Side, Grip | undefined>>;
}
interface Dock {
  bone: Bone;
  at: Vector3;
  way: Quaternion;
  size: number;
}
interface Barrel {
  side: Side | null;
  far: number;
  bone: string;
  at: Vector3;
}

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
const DEEP = 2.3;
const HEART = 9;
const SINK = 1.5;
const EDGE = 0.68;
const HEAD = 0.9;
const SKEW = 0.3;
const SABRE = 11;
const CATCH = 7;
const STRIDE = 4.2;
const STEP = { out: 1.3, back: 0.35 } as const;
const MUZZLE = 0.35;
const TUCKED = -0.72;
const STRETCHED = 0.92;
const SWOOP = 6;
const ALIGHT = 0.14;
const BLINK = 2;
const LOOSEN = 24;
const FELT = 0.01;
const UP = new Vector3(0, 1, 0);
const FLAT = new Vector3(1, 0, 1);
const FALLEN = 0.5;
const PRESS = 0.32;
const BRUNT = 0.55;
const REGRIP = 14;
const SCRAPE = 0.1;
const TURRET = 0.36;
const SLUNG = new Quaternion()
  .setFromAxisAngle(UP, -Math.PI / 2)
  .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2));
const PEG = { size: 1.2, at: -0.85 };
const SLING = { at: [-1.5, 1.6, -2.9], turn: [0.1, Math.PI, 0.5] } as const;
const NIL = 0.0001;
const RAM = [1.75, 0.45] as const;
const PINCH = 2.2;
const RETREAT = -4;
const KEEL = 2;
const EMPTY: Part = {
  ...armR([-0.24, 0.26, 0.5]),
  ...armL([-0.24, 0.26, 0.5]),
  rg: -0.9,
  lg: -0.9,
};
const DETOUR: Record<Side, Vector3> = {
  R: new Vector3(-0.6, 0.35, 0.7),
  L: new Vector3(0.6, 0.35, 0.7),
};

export const fired = (e: SimEvent, f: Fighter): boolean =>
  e.t === "shoot" &&
  e.a === f.slot &&
  e.v === 0 &&
  Math.hypot(e.x - f.x, e.y - f.y - 8, e.z - f.z) < REACH;

const grip = (): Grip => ({ h: new Vector3(), d: new Vector3(), e: new Vector3() });
const PARTS = ["h", "d", "e"] as const;
const AXES = ["x", "y", "z"] as const;
const copyGrip = (a: Grip, b: Grip): void => {
  for (const k of PARTS) a[k].copy(b[k]);
};

function dockOf(bones: Record<string, Bone>): Dock | null {
  if (bones["keel"]) return { bone: bones["keel"], at: new Vector3(), way: SLUNG, size: 1 };
  if (!bones["barFR"]) return null;
  const { way, face } = barWay("barFR");
  return {
    bone: bones["barFR"],
    at: way.clone().multiplyScalar(PEG.at),
    way: new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(face, way.clone().cross(face), way),
    ),
    size: PEG.size,
  };
}

export type Heed = "whole" | "half" | "none";

export class Motion {
  readonly rig: MechRig;
  readonly style: Style;
  readonly body: Body;
  readonly p: Pose = { ...zero(), gun: 1 };
  was: Shot;
  now: Shot;
  marks: FootMark[] = [];
  scrape = 0;
  deed: Deed | null = null;
  before: Deed | null = null;
  show: Playing | null = null;
  heed: Heed = "whole";
  foot: Footing = "plant";
  folded = 0;
  readonly helm: Helm | null;
  readonly lead: Lead | null;
  readonly floats: Floats | null;
  readonly davits: Davits | null;
  readonly winch: Winch | null;
  readonly grown: Reacher | null;
  private readonly list: Bone[];
  private readonly dress: Dress;
  private readonly clear: Clearance;
  private readonly drape: Drape;
  private readonly left: () => number;
  private readonly feet: Feet;
  readonly flight = new Flight();
  private lag = 0;
  private near = 0;
  private readonly span: number;
  private at = { x: 0, y: 0, z: 0 };
  private readonly gap = new Float64Array(CHANNELS.length);
  private readonly rush = new Float64Array(CHANNELS.length);
  private readonly shove = new Float64Array(CHANNELS.length);
  private readonly aimed = new Float64Array(CHANNELS.length);
  private readonly prior = new Float64Array(CHANNELS.length);
  private readonly holds: Record<Side, Hold>;
  private two = 0;
  private both = 0;
  private gripped = true;
  private miss = 0;
  private wait = 0;
  private easy = 1;
  private firm = false;
  private lay = 0;
  private limp = 0;
  private readonly mark = { at: new Vector3(), k: 0 };
  private meet: Meet = { tool: "blade", at: new Vector3(), k: 0 };
  private past: Meet = { tool: "blade", at: new Vector3(), k: 0 };
  private bout = "";
  private readonly taut: Record<Side, Quaternion[]> = { L: [], R: [] };
  private readonly slack: Record<Side, { turns: Quaternion[]; k: number; v: number }> = {
    L: { turns: [], k: 0, v: 0 },
    R: { turns: [], k: 0, v: 0 },
  };
  private readonly step = new Vector3();
  private readonly jab = {
    muzzle: "",
    k: 0,
    yaw: { R: null, L: null } as Record<Side, number | null>,
  };
  private readonly barrels: Record<string, Barrel> = {};
  private swoop = 0;
  private sole = 1;
  private swung: Strike | null = null;
  private linked: Strike | null = null;
  private spent = 99;
  private readonly edge: Record<Side, number>;
  private readonly bare: Readonly<Record<Side, boolean>>;
  private readonly palm: Record<Side, Palm> = {
    L: { k: 0, out: 0, fore: 0 },
    R: { k: 0, out: 0, fore: 0 },
  };
  private readonly staff: boolean;
  private foe: Vector3 | null = null;
  private deep = DEEP;
  private readonly heart = new Vector3(0, HEART + SINK, 0);
  private pace = 0;
  private aim: Aim = { R: 0, L: 0, y: 0, p: 0, fan: 0 };
  private jolt = 0;
  private joltV = 0;
  private readonly knock: Record<Side, number> = { R: 0, L: 0 };
  private readonly knockV: Record<Side, number> = { R: 0, L: 0 };
  private turret = 0;
  private head = { x: 0, y: 0, k: 0, vx: 0, vy: 0 };
  private free: Record<Side, number> = { L: 1, R: 1 };
  private stow = 0;
  private readonly dock: Dock | null;
  private clutch = 0;
  private bound = 99;
  private key = "";
  private state = -1;
  private stateFrame = 0;
  private halted = 0;
  private held = 0;
  private posed = false;
  private landed = false;
  private since = 9;
  private caught = { af: -1, key: "", by: 0 };
  private ground = 0;
  private hitNow = false;
  private entry: Entry = {
    state: 0,
    fall: 0,
    speed: 0,
    tumble: 0,
    spin: 0,
    screw: 0,
    grounded: true,
    at: 0,
    air: 0,
    fate: "blown",
    sunk: false,
  };
  private hurt: Fighter["reaction"] = "";
  awake = 0;
  blow: Blow = { ahead: -1, across: 0, up: 0, k: 1 };
  private level = 0;
  private yaw = 0;
  private yawV = 0;
  private faced = 0;
  private way = 0;
  private curl = 0;
  private grounded = true;
  private born = false;
  private idle: boolean;

  constructor(rig: MechRig, seed = 0) {
    this.rig = rig;
    this.idle = seed % 2 === 1;
    this.style = styleOf(rig.model.id, rig.model.bones);
    this.body = new Body(rig, this.style);
    this.helm = rig.model.craft ? new Helm(rig.model, this.style.heavy) : null;
    this.lead = rig.bones["weightA"] ? new Lead(this.body) : null;
    this.floats = rig.bones["floatL"] ? new Floats(this.body) : null;
    this.davits = rig.bones["davitL"] ? new Davits(this.body) : null;
    this.winch = rig.bones["barrel"] ? new Winch(this.body) : null;
    this.dock = dockOf(rig.bones);
    this.grown = this.lead ?? this.floats;
    this.list = rig.model.bones.map((b) => rig.bones[b.name]!);
    this.dress = new Dress(this.body, seed);
    this.feet = new Feet(this.body.legOf.L.far * 0.93, this.style.stride);
    this.clear = new Clearance(rig.model, rig.bones);
    this.drape = new Drape(rig.model, rig.bones);
    this.left = this.clear.gauge([
      ["elbowL", "chest"],
      ["elbowL", "head"],
      ["elbowL", "pelvis"],
      ["elbowL", "hipL"],
      ["elbowL", "skirtFL"],
      ["elbowL", "skirtFR"],
      ["shoulderL", "chest"],
      ["elbowL", "elbowR"],
    ]);
    const { blade, gunL } = rig.model.muzzles;
    this.staff = this.body.butt < -4;
    for (const [name, m] of Object.entries(rig.model.muzzles)) this.barrels[name] = this.barrel(m);
    const { shoulderR, elbowR, wristR } = this.body.rest as Record<
      "shoulderR" | "elbowR" | "wristR",
      Vector3
    >;
    this.span = (Math.abs(shoulderR.x) + elbowR.length() + wristR.length()) * 0.95;
    this.edge = {
      R:
        ((blade?.at[2] ?? 0) + (rig.model.id === "halyard" ? SABRE : 0)) *
        (this.staff ? HEAD : EDGE),
      L: (gunL?.at[2] ?? 0) * EDGE,
    };
    const holding = (...names: string[]): boolean => names.some((n) => n in this.body.rest);
    this.bare = {
      L: !holding("gunL", "pole", "floatL"),
      R: !holding("gun", "floatR") && (!!this.style.swap || !holding("blade")),
    };
    const hold = (): Hold => ({
      on: 0,
      now: grip(),
      was: grip(),
      goal: null,
      gap: grip(),
      rush: grip(),
    });
    this.holds = { L: hold(), R: hold() };
    const shot = (): Shot => ({
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      heat: 0,
      bones: new Float32Array(this.list.length * FIELDS),
    });
    this.was = shot();
    this.now = shot();
    this.capture();
    this.was.bones.set(this.now.bones);
  }

  private barrel(m: { bone: string; at: readonly number[] }): Barrel {
    const at = new Vector3(m.at[0], m.at[1], m.at[2]);
    const sum = at.clone();
    const { bones } = this.rig.model;
    for (
      let b = bones.find((q) => q.name === m.bone);
      b;
      b = bones.find((q) => q.name === b!.parent)
    ) {
      const side = b.name === "elbowR" ? "R" : b.name === "elbowL" ? "L" : null;
      if (side) return { side, far: Math.hypot(sum.y, sum.z), bone: m.bone, at };
      sum.add(this.body.rest[b.name]!);
    }
    return { side: null, far: 0, bone: m.bone, at };
  }

  get cur(): Pose {
    return this.p;
  }

  get slung(): number {
    return Math.max(this.stow, this.clutch);
  }

  kick(c: Channel, v: number): void {
    this.shove[PLACE[c]]! += v;
  }

  struck(ahead: number, across: number, k: number, melee: boolean): void {
    this.blow = { ...this.blow, ahead, across, k: Math.min(1.4, k * (melee ? 1.25 : 0.9)) };
    this.hitNow = true;
  }

  mirror(o: Motion): void {
    for (const k of ["was", "now"] as const) {
      const { bones, ...rest } = o[k];
      Object.assign(this[k], rest);
      this[k].bones.set(bones);
    }
    Object.assign(this.p, o.p);
    this.before = o.before;
    this.deed = o.deed;
  }

  reset(): void {
    this.born = false;
  }

  base(alpha: number): Base {
    const { was: a, now: b } = this;
    return {
      x: mix(a.x, b.x, alpha),
      y: mix(a.y, b.y, alpha),
      z: mix(a.z, b.z, alpha),
      yaw: mix(a.yaw, b.yaw, alpha),
    };
  }

  tick(w: World, f: Fighter, other?: (slot: number) => Motion | undefined): void {
    const s = this.style;
    [this.was, this.now] = [this.now, this.was];
    const { was, now } = this;
    this.marks = [];
    const beyond =
      Math.hypot(f.x - this.at.x, f.y - this.at.y, f.z - this.at.z) -
      Math.max(this.pace, Math.hypot(f.vx, f.vy, f.vz));
    Object.assign(this.at, { x: f.x, y: f.y, z: f.z });
    this.pace = Math.hypot(f.vx, f.vy, f.vz);
    const jumped = !this.born || beyond > 9;
    if (beyond > 3) this.feet.s.fresh = true;
    const still = f.hitstop > 0;
    this.halted = still ? this.halted + 1 : f.stateFrame > 8 ? 0 : this.halted;
    this.held = still ? this.held + 1 : 0;
    if (jumped) this.start(f);
    const before = this.yaw;
    this.flight.tick(w, f, jumped, turned(this.rig.model.id, f));
    if (f.grip?.how === "swing" || (f.meleePhase === 1 && stageOf(f)?.path?.spin))
      this.yaw += wrap(f.yaw - this.faced);
    this.faced = f.yaw;
    this.steer(f, still);
    this.linger(f, jumped);
    const back = this.lag / Math.max(0.01, Math.hypot(f.vx, f.vz));
    const [ox, oz] = [
      Math.sin(this.yaw) * this.near - f.vx * back,
      Math.cos(this.yaw) * this.near - f.vz * back,
    ];
    Object.assign(now, { x: f.x + ox, y: f.y, z: f.z + oz, yaw: this.yaw });
    if (jumped) Object.assign(was, { x: now.x, y: now.y, z: now.z, yaw: this.yaw });
    const under = groundAt(w.stage, now.x, now.z, f.y + 2) - now.y;
    this.ground = jumped ? under : Math.min(under, this.ground + 2 + Math.abs(f.vy));
    const floor = f.grounded ? under : this.ground;
    const sn = Math.sin(this.yaw);
    const cs = Math.cos(this.yaw);
    const { vx, vz } = (f.grip && bySlot(w, f.grippedBy)) || f;
    const ahead = vx * sn + vz * cs;
    const side = vx * cs - vz * sn;
    const speed = Math.hypot(vx, vz);
    if (!still) this.bank(f, speed);
    this.embark(f, wrap(this.yaw - before), speed, still);
    if (spec(f).skip && w.events.some((e) => e.t === "skip" && e.a === f.slot)) this.bound = 0;
    else if (!still) this.bound++;
    const hurting =
      f.state === ST.stagger ||
      f.state === ST.stun ||
      f.state === ST.knock ||
      f.state === ST.recoil ||
      f.state === ST.guardHit;
    if (still)
      this.caught = {
        af: f.moveFrame,
        key: `${f.state}${f.meleeKey}${f.meleeStage}${f.action?.id ?? ""}`,
        by: Math.min(0.55, this.halted * 0.09),
      };
    const creep =
      this.caught.af === f.moveFrame &&
      this.caught.key === `${f.state}${f.meleeKey}${f.meleeStage}${f.action?.id ?? ""}`
        ? this.caught.by
        : 0;
    this.feel(w, f);
    const bounced =
      f.state === ST.knock &&
      this.state === ST.knock &&
      rebounds(this.hurt) &&
      !rebounds(f.reaction) &&
      f.stateFrame > 1;
    const enters =
      bounced ||
      f.state !== this.state ||
      (f.stateFrame < this.stateFrame &&
        (f.stateFrame <= 1 || this.stateFrame - f.stateFrame > ROLLBACK));
    const air = f.state === ST.knock ? airtime(f, Math.max(0, -floor)) : 0;
    if (enters) this.enter(f, still, air, bounced);
    else if (this.hitNow) this.entry.fate = fateOf(f, this.blow);
    this.hurt = f.reaction;
    this.awake = rouseIn(f) > 0 ? 0 : this.awake + (still ? 0 : 1);
    const target = w.fighters.find((o) => o.slot === aimedAt(f));
    const ctx: Ctx = {
      f,
      s,
      way: this.heading(f, target),
      legs: legsOf(spec(f), f.mode),
      climb: climbOf(spec(f), f.mode),
      size: this.body.scale,
      bare: this.bare,
      t: this.dress.t,
      stateFrame: hurting
        ? Math.max(f.stateFrame, Math.min(3, this.halted * 0.75))
        : f.stateFrame + creep,
      ahead,
      side,
      speed,
      walk: WALK,
      veer: speed > 0.5 ? wrap(Math.atan2(f.vx, f.vz) - this.yaw) : 0,
      curl: this.curl,
      drop: Math.max(0, -floor),
      phase: this.feet.s.phase,
      blow: this.blow,
      from: this.entry,
      bound: this.bound,
      air,
      awake: this.awake,
    };
    const sight = this.sight(w, f, target && alive(target) ? target : undefined);
    if (
      !f.meleeKey ||
      !f.hitsLanded ||
      (this.flight.riding && f.moveFrame < (stageOf(f)?.start ?? 0))
    )
      this.level = sight.p;
    const goal = zero();
    this.link(f, enters);
    const plan = stance(goal, ctx);
    const hands: Hands = { R: null, L: null, two: 0, firm: false };
    const { id } = this.rig.model;
    const prey = this.prey(
      f,
      target && alive(target) ? target : null,
      target && other?.(target.slot),
    );
    if (!this.flight.riding || jumped) this.sole = f.grounded;
    else if (!still) this.sole = clamp(f.grounded, this.sole - ALIGHT, this.sole + ALIGHT);
    const deed = this.show
      ? present(goal, hands, s, id, this.show)
      : f.state === ST.morph
        ? null
        : perform(goal, hands, {
            f,
            s,
            id,
            t: f.moveFrame + creep,
            scale: this.body.scale,
            sole: this.sole,
            aimY: sight.y,
            aimP: f.meleeKey ? this.level : sight.p,
            jolt: this.jolt,
            speed,
            ahead,
            across: side,
            curl: this.curl,
            flow: this.flight.riding ? this.flight.seen(this.yaw) : null,
            swoop: this.dive(f, target && alive(target) ? target : undefined, floor),
            linked: this.linked,
            ...prey,
          });
    this.before = this.deed;
    this.deed = deed;
    if (jumped) this.lead?.reset();
    this.lead?.tick(f, deed ?? {}, prey.mark, still);
    this.floats?.tick(w, f, deed ?? {}, { ahead, heat: this.p.heat }, still, jumped);
    this.davits?.tick(
      w,
      f,
      { show: this.show, limp: plan.limp, mark: prey.mark, ahead, heat: this.p.heat },
      still,
      jumped,
    );
    this.winch?.tick(w, f, deed?.reel, still, jumped);
    for (const n of this.floats?.docked ?? []) this.kick(n === "R" ? "rz" : "lz", -7);
    for (const n of this.floats?.left ?? []) this.kick(n === "R" ? "rz" : "lz", 9);
    const touched = f.grounded === 1 && !this.grounded && !jumped;
    if (touched) {
      this.lead?.thud(this.dress.fall);
      if (f.state === ST.land) this.kick("py", -45 * this.dress.fall);
    }
    this.near = jumped ? 0 : this.near + (this.orbit(deed) - this.near) * 0.5;
    this.extras(w, f, goal, deed, plan);
    const key = `${f.state}|${deed?.key ?? ""}`;
    const cut = key !== this.key || enters || this.hitNow;
    Object.assign(this, { hitNow: false, key, state: f.state, stateFrame: f.stateFrame });
    const frozen = still && !hurting && f.state !== ST.down;
    this.posed = frozen && this.held > 2;
    if (cut) this.since = (touched && f.state === ST.land) || f.state === ST.step ? 3 : 0;
    else if (!still) this.since++;
    const drive = deed ?? plan;
    this.join(goal, {
      cut,
      jumped,
      frozen,
      firm: hands.firm,
      whirl: deed?.whirl ?? false,
      stiff: drive.stiff * s.heavy,
      arms: drive.arms * s.heavy,
      flap: deed?.flap ?? 9,
    });
    this.hitch(hands, deed?.key ?? "", jumped);
    this.firm = hands.firm;
    this.lay = jumped
      ? +(f.state === ST.down)
      : clamp(this.lay + (f.state === ST.down && f.stateFrame > 3 ? 0.075 : -0.11), 0, 1);
    this.limp = plan.limp;
    for (const m of BOTH) {
      const { k, ...at } = plan.palm?.[m] ?? { k: 0 };
      Object.assign(
        this.palm[m],
        { k: jumped ? k : this.palm[m].k + clamp(k - this.palm[m].k, -0.2, 0.25) },
        at,
      );
    }
    this.grasp(f, hands, deed, { cut, jumped, frozen, limp: plan.limp });
    if (!still) this.dress.drag(f.vy, ahead, side);
    this.recoil(w, f, deed, sight, still);
    this.stand(w, f, goal, deed?.foot ?? plan.foot, plan, deed, jumped, floor);
    this.build(
      f,
      floor,
      sight,
      this.show ? 0 : deed ? Math.max(plan.look, 0.9) : plan.look,
      deed?.sunk ?? 0,
      still,
      jumped,
    );
    this.grounded = f.grounded === 1;
    this.born = true;
    now.heat = clamp(this.p.heat, 0, 1);
    this.capture();
    if (jumped) {
      was.bones.set(now.bones);
      was.heat = now.heat;
    }
  }

  private embark(f: Fighter, turn: number, speed: number, still: boolean): void {
    const { helm } = this;
    const k = helm ? f.fold / SYSTEM.morph.foldFrames : 0;
    if (helm && !still) {
      if (!this.folded) helm.reset();
      if (k === 1 && this.folded < 1) helm.lock();
      helm.tick({ turn, climb: f.vy, speed, since: f.state === ST.morph ? f.stateFrame : 99 });
    }
    this.folded = k;
  }

  private linger(f: Fighter, jumped: boolean): void {
    const s = f.meleePhase === 1 ? meleeOf(f)?.stages[f.meleeStage] : undefined;
    if (jumped) this.lag = 0;
    else if (s?.path?.way === "through" && f.hitsLanded > 0 && f.moveFrame >= s.start)
      this.lag = Math.hypot(f.vx, f.vz) * (1 - ease((f.moveFrame - s.start) / CATCH));
    else this.lag *= 0.6;
  }

  private orbit(deed: Deed | null): number {
    if (!deed?.orbit || !this.foe) return 0;
    const gun = this.grown?.long("R") ?? 0;
    return (
      deed.orbit *
      clamp(
        Math.hypot(this.foe.x, this.foe.z) +
          this.near -
          this.span -
          gun -
          this.stop("fistR") -
          this.deep,
        gun ? -4 : 0,
        5,
      )
    );
  }

  private stop(tool: Tool): number {
    const s: Side | null =
      tool === "fistR" ? "R" : tool === "fistL" || tool === "body" ? "L" : null;
    return STOP[tool] + (s && this.grown ? this.grown.extra(s) : 0);
  }

  private arm(
    side: Side,
    head?: { bone: string; at: Vector3 } | null,
  ): { upper: number; fore: number } {
    const r = this.body.rest;
    const hand = r[`wrist${side}`]!.length();
    if (!head) return { upper: r[`elbow${side}`]!.length(), fore: hand };
    const tool = Math.hypot(r[head.bone]!.y + head.at.y, r[head.bone]!.z + head.at.z);
    return {
      upper: r[`elbow${side}`]!.length(),
      fore: tool + (this.rig.bones[head.bone]!.parent!.name === `elbow${side}` ? 0 : hand),
    };
  }

  private strikeWith(side: Side, goal: Vector3, k: number): boolean {
    const head = this.grown?.head(side);
    if (!head) return false;
    if (head.bend) this.body.ram(side, this.body.rest[head.bone]!.clone().add(head.at), goal, k);
    else this.body.point(side, head.bone, head.at, goal, k);
    return true;
  }

  private start(f: Fighter): void {
    this.yaw = f.yaw;
    this.yawV = 0;
    this.faced = f.yaw;
    this.way = Math.atan2(f.vx, f.vz);
    this.curl = 0;
    for (const x of [this.gap, this.rush, this.shove]) x.fill(0);
    this.feet.s.fresh = true;
    this.state = -1;
    this.dress.reset();
  }

  private feel(w: World, f: Fighter): void {
    const e = w.events.findLast((x) => x.t === "hit" && x.a === f.slot);
    if (!e) return;
    const by = w.fighters.find((o) => o.slot === e.b);
    const thrown = (f.state === ST.knock || f.state === ST.stagger) && Math.hypot(f.vx, f.vz) > 0.2;
    const [x, z] = thrown || !by ? [f.vx, f.vz] : [f.x - by.x, f.z - by.z];
    const far = Math.hypot(x, z) || 1;
    const [s, c] = [Math.sin(f.yaw) / far, Math.cos(f.yaw) / far];
    this.blow = {
      ahead: x * s + z * c,
      across: x * c - z * s,
      up: clamp(f.vy / 1.6, -1, 1),
      k: this.blow.k || 1,
    };
    this.hitNow = true;
  }

  private enter(f: Fighter, still: boolean, air: number, bounced: boolean): void {
    const { p } = this;
    this.entry = {
      state: this.state,
      fall: Math.max(0, this.dress.fall),
      speed: this.dress.speed,
      tumble: wrap(p.tumble),
      spin: wrap(p.spin),
      screw: wrap(p.screw),
      grounded: this.grounded,
      at: bounced ? f.stateFrame : 0,
      air,
      fate: fateOf(f, this.blow),
      sunk: bounced ? this.entry.sunk : f.vy < -0.4,
    };
    if (f.state === ST.down && Math.abs(this.entry.tumble) < 0.3) this.entry.tumble = 1;
    if (f.state !== ST.down && f.state !== ST.getUp) this.halted = still ? 1 : 0;
  }

  private steer(f: Fighter, still: boolean): void {
    if (still) return;
    const { face } = this.flight;
    const w0 =
      face !== null
        ? 44
        : f.state === ST.guard || f.state === ST.step
          ? 38
          : f.state === ST.ground || f.state === ST.land
            ? 22
            : 30;
    const x = wrap(this.yaw - (face ?? f.yaw));
    const e = Math.exp(-w0 * DT);
    const k = this.yawV + w0 * x;
    this.yawV = (this.yawV - w0 * k * DT) * e;
    this.yaw += (x + k * DT) * e - x;
  }

  private heading(f: Fighter, t: Fighter | undefined): Way {
    const front =
      t && (f.state === ST.ukemi || f.state === ST.getUp)
        ? Math.atan2(t.x - f.x, t.z - f.z)
        : f.yaw;
    const [s, c] = [Math.sin(front), Math.cos(front)];
    return { x: f.dirX * c - f.dirZ * s, z: f.dirX * s + f.dirZ * c };
  }

  private plant(side: Side, floor: number): void {
    const { k, out, fore } = this.palm[side];
    if (k < 0.02) return;
    const root = this.rig.bones["root"]!;
    const { x, z } = this.body
      .spot(`shoulder${side}`)
      .applyQuaternion(root.quaternion)
      .add(root.position);
    this.body.touch(
      side,
      this.local(new Vector3(x + SIDE[side] * out, floor + PALM, z + fore)),
      ease(k),
    );
  }

  private bank(f: Fighter, speed: number): void {
    const way = Math.atan2(f.vx, f.vz);
    const banks =
      f.state === ST.rise ||
      f.state === ST.fall ||
      (f.meleeKey !== "" && f.stateFrame > 1 && !f.meleeStage && !f.hitsLanded);
    const turn = speed > 0.9 && banks ? clamp(wrap(way - this.way), -0.06, 0.06) : 0;
    this.way = way;
    this.curl += (turn - this.curl) * 0.22;
  }

  private sight(
    w: World,
    f: Fighter,
    t: Fighter | undefined,
  ): { y: number; p: number; on: number } {
    const beam =
      f.action?.move === "free" && !f.turnedAround
        ? w.shots.find(
            (s) =>
              s.owner === f.slot && s.source === f.action!.id && s.spec.kind === "laser" && !s.dead,
          )
        : undefined;
    if (beam)
      return {
        y: clamp(wrap(Math.atan2(beam.vx, beam.vz) - this.yaw), -2.1, 2.1),
        p: Math.atan2(beam.vy, Math.hypot(beam.vx, beam.vz)),
        on: 1,
      };
    if (!t) return { y: 0, p: 0, on: 0 };
    const dx = t.x - f.x;
    const dz = t.z - f.z;
    const eye = this.body.rest["pelvis"]!.y + 3.6;
    const heart = t.y + heartOf(t);
    const high = f.action?.spawns?.[0]?.shot.mirror
      ? 2 * surfaceAt(w.stage, t.x, t.z) - heart
      : heart;
    return {
      y: clamp(wrap(Math.atan2(dx, dz) - this.yaw), -2.1, 2.1),
      p: Math.atan2(high - f.y - eye, Math.max(5, Math.hypot(dx, dz))),
      on: 1,
    };
  }

  private link(f: Fighter, enters: boolean): void {
    const { swung } = this.deed ?? {};
    this.spent = swung ? 0 : this.spent + 1;
    this.swung = swung ?? this.swung;
    if (f.state !== ST.act) this.linked = null;
    else if (enters) this.linked = this.spent <= BLINK ? this.swung : null;
  }

  private dive(f: Fighter, t: Fighter | undefined, floor: number): number {
    const a = f.action;
    const d = a?.dive;
    if (!d || f.moveFrame < d.from - SWOOP - 1 || f.moveFrame > d.from + 1) return (this.swoop = 0);
    if (f.hitstop > 0) return this.swoop;
    if (f.grounded && f.moveFrame >= d.from) return (this.swoop = Math.max(1.2, this.swoop));
    if (MIGHT[a.id]?.strike.dart)
      return (this.swoop = f.moveFrame < d.from ? 0 : Math.min(1, this.swoop + 0.3));
    const goal =
      f.hitsLanded > 0 ? 1.8 : 1 - clamp((this.soon(f, t, a, d, floor) - 1) / SWOOP, 0, 1);
    return (this.swoop = clamp(goal, this.swoop, this.swoop + 0.28));
  }

  private soon(
    f: Fighter,
    t: Fighter | undefined,
    a: ActionDef,
    d: NonNullable<ActionDef["dive"]>,
    floor: number,
  ): number {
    const { start, reach } = a.blow!;
    const [dx, dz] = t ? [t.x - f.x, t.z - f.z] : [0, 0];
    let far = t ? Math.hypot(dx, dz) : 999;
    let over = t ? f.y - t.y : 999;
    let high = -floor;
    const run = (vx: number, vz: number): number =>
      t && far > 0.1 ? ((vx - t.vx) * dx + (vz - t.vz) * dz) / far : 0;
    const closing = run(f.vx, f.vz);
    const q = { at: f.moveFrame, vy: f.vy };
    for (let k = 1; k <= SWOOP + 1; k++) {
      if (f.moveFrame + k >= start && far <= reach && Math.abs(over) <= SYSTEM.melee.bladeTall)
        return k;
      leapStep(a, q);
      far = Math.max(4, far - closing);
      over += q.vy;
      high += q.vy;
      if (q.at >= d.from && high <= 0) return k;
    }
    return 99;
  }

  private prey(
    f: Fighter,
    t: Fighter | null,
    o?: Motion,
  ): { mark: Vector3 | null; live: Vector3 | null } {
    const stage = f.meleePhase === 1 ? meleeOf(f)?.stages[f.meleeStage] : undefined;
    const live = t && this.centre(f, t, o);
    if (!t) this.foe = null;
    else if (
      !this.foe ||
      !stage ||
      (this.held <= 1 && (f.moveFrame <= stage.start || stage.active > 8))
    ) {
      this.foe = live;
      this.deep = o ? o.body.depth(Math.cos(t.yaw - f.yaw) < 0) : DEEP;
    }
    return { mark: this.foe?.clone() ?? null, live: live?.clone() ?? null };
  }

  private centre(f: Fighter, t: Fighter, o?: Motion): Vector3 {
    const at = o ? o.heart : { x: 0, y: HEART + SINK, z: 0 };
    const [dx, dz] = [t.x + at.x - this.now.x, t.z + at.z - this.now.z];
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    return new Vector3(dx * c - dz * s, t.y + at.y - SINK - f.y, dx * s + dz * c);
  }

  private beat(): void {
    const root = this.rig.bones["root"]!;
    const { x, y, z } = this.body.spot("chest").applyQuaternion(root.quaternion).add(root.position);
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    this.heart.set(x * c + z * s, y, z * c - x * s);
  }

  private extras(w: World, f: Fighter, p: Pose, deed: Deed | null, plan: Plan): void {
    if (f.grounded && deed?.aim && this.jolt > 0) add(p, { pz: -1.2, pitch: -0.1 }, this.jolt);
    if (f.burstLeft > 0) p.heat = Math.max(p.heat, 0.7);
    if (f.mode === 1 && this.rig.model.id === "halyard") {
      p.sail = Math.max(p.sail, 0) + 0.55;
      p.sailUp += 0.25;
    }
    if (this.floats && !deed && f.state !== ST.down)
      add(p, EMPTY, this.floats.away * (1 - plan.limp));
    p.skirt = clamp(-f.vy * 0.3 + Math.hypot(f.vx, f.vz) * 0.1, -0.1, 0.6);
    const thrown =
      (this.style.wield?.always && f.mode === 1) ||
      w.shots.some(
        (o) =>
          !o.dead && o.owner === f.slot && o.spec.kind === "boomerang" && o.spec.look === "blade",
      );
    p.gun = 1;
    p.blade = this.style.swap
      ? deed?.armed || (f.state === ST.recoil && this.p.blade > 0.5)
        ? 1
        : 0
      : thrown || !this.rig.bones["blade"]
        ? 0
        : 1;
  }

  private join(
    goal: Pose,
    {
      cut,
      jumped,
      frozen,
      firm,
      whirl,
      ...paces
    }: {
      cut: boolean;
      jumped: boolean;
      frozen: boolean;
      firm: boolean;
      whirl: boolean;
      stiff: number;
      arms: number;
      flap: number;
    },
  ): void {
    const { p, gap, rush, shove, aimed, prior } = this;
    const soft = this.yielding();
    const springs = PACES.map(([pace, z]) => spring(paces[pace] * soft, z));
    RULES.forEach(({ c, far, round, pace }, i) => {
      const from = p[c];
      const to = goal[c];
      let now = to;
      if (jumped || c === "gun" || (c === "blade" && !this.style.swap)) gap[i] = rush[i] = 0;
      else if (c === "blade") now = clamp(from + (to > 0.5 ? 0.26 : -0.2), 0, 1);
      else if (c === "heat") now = from + (to - from) * (to > from ? 0.5 : 0.3);
      else {
        if (cut || (!frozen && !firm && Math.abs(to - aimed[i]!) > far)) {
          gap[i] = round ? wrap(from - to) : from - to;
          rush[i] =
            cut && !(round && (firm || whirl)) ? clamp((from - prior[i]!) * 33, -22, 22) : 0;
        }
        const { xx, xv, vx, vv } = springs[pace]!;
        const x = gap[i]!,
          v = rush[i]! + shove[i]!;
        gap[i] = frozen ? x * BRUNT : x * xx + v * xv;
        rush[i] = frozen ? v : x * vx + v * vv;
        now = to + gap[i]!;
      }
      p[c] = now;
      prior[i] = jumped ? now : from;
      shove[i] = 0;
      aimed[i] = to;
    });
  }

  private yielding(): number {
    return 0.42 + 0.58 * Math.min(1, this.since / 3);
  }

  private grasp(
    f: Fighter,
    hands: Hands,
    deed: Deed | null,
    o: { cut: boolean; jumped: boolean; frozen: boolean; limp: number },
  ): void {
    const kit = this.style.wield;
    if (!kit) return;
    const bare = kit.always && f.mode === 1 && !f.meleeKey && !hands.R;
    const resting = kit.always && !bare && !deed?.loose && o.limp < 0.75 && f.state !== ST.down;
    const both =
      hands.two > 0
        ? hands.two
        : resting &&
            !deed &&
            this.rig.model.id === "harpoon" &&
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
          const w0 = (hands.firm ? 34 : deed ? 25 : 15) * this.style.heavy * this.yielding();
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

  private hitch(hands: Hands, bout: string, jumped: boolean): void {
    if (this.held > 1) return;
    const { jab } = this;
    if (hands.jab) jab.muzzle = hands.jab.muzzle;
    jab.k = jumped ? 0 : jab.k + clamp((hands.jab?.k ?? 0) - jab.k, -0.4, 0.5);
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
    if (hands.meet) Object.assign(meet, { R: undefined, L: undefined }, hands.meet, { k: meet.k });
    meet.k = jumped ? 0 : meet.k + clamp((hands.meet?.k ?? 0) - meet.k, -0.3, 0.7);
    past.k = jumped ? 0 : Math.max(0, past.k - 0.3);
    for (const m of BOTH) {
      const pull = this.slack[m];
      [pull.k, pull.v] = jumped ? [0, 0] : settle(pull.k, pull.v, LOOSEN * this.style.heavy, 0.9);
    }
    if (jumped) this.step.set(0, 0, 0);
  }

  private carry(f: Fighter): Grip {
    const { state } = f;
    let name: HoldName = "trail";
    if (state === ST.ground || state === ST.enter) name = "rest";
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
    return carryHold(this.style, name);
  }

  private recoil(
    w: World,
    f: Fighter,
    deed: Deed | null,
    sight: { y: number; p: number },
    still: boolean,
  ): void {
    const a = this.aim;
    const on = deed?.aim;
    const lost = Math.max(a.R, a.L) < 0.05;
    for (const k of BOTH)
      a[k] += ((on === k || on === "both" ? deed!.aimK : 0) - a[k]) * (on ? 0.4 : 0.2);
    a.y = lost ? sight.y : a.y + wrap(sight.y - a.y) * 0.5;
    a.p = lost ? sight.p : a.p + (sight.p - a.p) * 0.5;
    a.fan += ((deed?.fan ?? 0) - a.fan) * 0.5;
    if (still) return;
    const swing =
      this.lead && this.folded === 1 && f.action?.spawns ? clamp(sight.y, -TURRET, TURRET) : 0;
    this.turret += (swing - this.turret) * 0.2;
    const kick =
      (deed
        ? deed.kick
        : this.folded && f.action && !f.meleeKey
          ? actOf(f.action.id, f.action.weapon).kick
          : 0) ?? 0;
    const volley = (f.meleeKey ? stageOf(f) : f.action)?.spawns?.length ?? 1;
    if (kick)
      for (const e of w.events)
        if (fired(e, f)) {
          const hit = (kick * 7.5) / Math.sqrt(volley);
          this.joltV += this.style.twin ? hit * 0.4 : hit;
          if (this.style.twin)
            this.knockV[
              (e.x - f.x) * Math.cos(f.yaw) > (e.z - f.z) * Math.sin(f.yaw) ? "L" : "R"
            ] += kick * 10;
        }
    const w0 = 15 * this.style.heavy;
    this.joltV += (-w0 * w0 * this.jolt - 2 * 0.55 * w0 * this.joltV) * DT;
    this.jolt = clamp(this.jolt + this.joltV * DT, -0.2, 0.6);
    for (const s of BOTH) {
      const [x, v] = this.style.twin
        ? settle(this.knock[s], this.knockV[s], 25, 0.62)
        : [this.jolt, 0];
      this.knock[s] = clamp(x, -0.2, 0.6);
      this.knockV[s] = v;
    }
  }

  private stand(
    w: World,
    f: Fighter,
    goal: Pose,
    mode: Footing,
    plan: Plan,
    deed: Deed | null,
    jumped: boolean,
    floor: number,
  ): void {
    this.foot = mode;
    const { rest } = this.body;
    const put = (s: Side): Rest => ({
      x: Math.abs(rest[`hip${s}`]!.x) + goal[`${s}x`],
      z: goal[`${s}z`],
      out: goal[`${s}k`],
      pitch: goal[`${s}p`],
    });
    const off = this.near - this.lag;
    const ground = {
      x: f.x + Math.sin(f.yaw) * off,
      y: f.y + Math.max(floor, -3),
      z: f.z + Math.cos(f.yaw) * off,
      yaw: this.yaw + this.p.spin,
      vx: f.vx,
      vz: f.vz,
      at: (x: number, z: number) => groundAt(w.stage, x, z, f.y + 2),
    };
    const frozen = this.held > 1;
    if (frozen && !this.feet.s.fresh) this.feet.hold(ground);
    else {
      this.feet.step(mode, ground, { L: put("L"), R: put("R") }, WALK, plan.pace, plan.slack);
      this.marks = this.feet.marks;
      this.scrape = this.feet.s.scrape;
      for (const m of this.marks) this.dress.stamp((m.hard > 0.5 ? 9 : 2.2) * this.style.gait.bob);
    }
    for (const s of BOTH) {
      const loose = mode === "free" || deed?.step === (s === "L" ? 1 : 2);
      const before = this.free[s];
      if (!frozen)
        this.free[s] = clamp(before + (loose ? 0.19 : mode === "ride" ? -0.22 : -0.4), 0, 1);
      if (jumped) this.free[s] = loose ? 1 : 0;
      const { x, y, z } = this.feet.s.sole[s];
      if (deed && !jumped && !loose && before > 0.6 && this.free[s] <= 0.6)
        this.marks.push({ side: s, hard: 0.8, x, y, z });
    }
  }

  private build(
    f: Fighter,
    floor: number,
    sight: { y: number; p: number; on: number },
    look: number,
    sunk: number,
    still: boolean,
    jumped: boolean,
  ): void {
    const { body, dress, aim } = this;
    const b = this.rig.bones;
    const r = body.rest;
    const jolt = this.jolt;
    const p = { ...this.p };
    add(p, dress.ride(jolt, aim, this.knock));
    const over = Math.max(0, p.waistX + p.chestX - (this.style.stoop ?? Infinity));
    add(p, { pitch: over, chestX: -over });
    body.settle();
    body.torso(p, dress.thud);
    const touches = this.close(p);
    this.poke(p);
    const kicks: Partial<Record<Side, Kick>> = {};
    for (const { tool, goal, k } of touches)
      if (tool === "legR" || tool === "legL") kicks[tool === "legR" ? "R" : "L"] = { goal, k };
    this.gaze(p, sight, look);
    body.legs(p, this.now, floor, this.feet.s.sole, this.free, kicks);
    body.arms(p);
    for (const m of BOTH)
      if (this.slack[m].k > FELT) body.pull(m, this.slack[m].turns, this.slack[m].k);
    for (const { tool, goal, k } of touches) {
      const s = FIST[tool];
      if (!s) continue;
      const o: Side = s === "R" ? "L" : "R";
      this.taut[s] = body.pulled(s, () => {
        if (!this.strikeWith(s, goal, k)) body.meet(s, goal, k);
        else if (this.grown?.head(o))
          this.strikeWith(o, goal.clone().add(new Vector3(SIDE[o] * 1.6, 0, 0)), k);
      });
    }
    for (const m of BOTH)
      body.level(
        m,
        aim[m],
        aim.y + wrap((this.jab.yaw[m] ?? aim.y) - aim.y) * this.jab.k + SIDE[m] * aim.fan,
        aim.p + this.knock[m] * (this.style.twin ? 0.4 : 0.6),
      );
    if (this.lay && !(this.style.dome && p.tumble > 0))
      body.sprawl(
        floor,
        ease(this.lay),
        { R: !!b["blade"] && (!this.style.swap || p.blade > 0.5), L: !!b["pole"] },
        this.floats ? KEEL : 0,
      );
    for (const m of BOTH) this.plant(m, floor);
    dress.wear(p, f, jolt, aim);
    this.lead?.guns(this.knock);
    this.lead?.hang(this.now, floor, still, jumped);
    this.floats?.pose(p, aim, this.limp);
    this.winch?.pose(this.now, still, jumped);
    const chest = new Vector3().setFromMatrixPosition(chain(b["chest"]!, new Matrix4()));
    for (const s of BOTH) {
      const { on, now } = this.holds[s];
      const tool = r[s === "R" ? "blade" : "pole"];
      if (on <= 0.02 || !tool) continue;
      const at = now.h.clone().add(chest);
      const plans = touches.flatMap(({ plan, at: mark, k }) =>
        plan[s] ? [{ plan: plan[s], mark, k }] : [],
      );
      for (const { plan, mark, k } of plans)
        at.addScaledVector(this.hilt(plan, s, mark).sub(plan.h).sub(chest), k);
      let way = now.d;
      if (s === "R") {
        const { grasp } = this.style;
        way = this.toward(at, now.d);
        if (grasp !== undefined)
          this.easy = body.comfort(body.leash(at, way, grasp, 1).addScaledVector(way, grasp));
        const free = at.clone();
        at.copy(body.leash(at, way, grasp ?? 0, grasp === undefined ? 0 : ease(this.two)));
        const off = free.sub(at);
        way = plans.length
          ? plans.reduce((d, { plan, k }) => this.across(plan, off.clone(), d, k), now.d)
          : this.toward(at, now.d);
      }
      const [co, si] = s === "R" ? [Math.cos(p.twirl), Math.sin(p.twirl)] : [1, 0];
      const d = way.clone().multiplyScalar(co).addScaledVector(now.e, si);
      const e = now.e.clone().multiplyScalar(-co).addScaledVector(way, si);
      body.wield(s, tool, at, this.skim(at, d.normalize(), s, floor), e, ease(on));
    }
    this.clasp();
    const fore =
      this.rig.model.muzzles["fore"] ?? (this.style.fore && { bone: "gun", at: this.style.fore });
    if (p.hold > 0.02 && fore)
      body.touch(
        "L",
        new Vector3(...fore.at).applyMatrix4(chain(b[fore.bone]!, new Matrix4())),
        ease(p.hold),
      );
    body.steady(this.firm);
    body.pads();
    const flow = { x: f.vx, y: f.vy, z: f.vz };
    if (!this.folded) dress.trail(this.now, flow);
    if (this.style.swap) this.trade();
    this.sheathe();
    this.unship(true);
    const root = b["root"]!;
    if (this.folded < 1) {
      const gun = b["gun"];
      const drawn = !this.dock && this.stow > 0.3 && this.p.blade <= 0.5;
      if (gun && drawn) {
        gun.position.copy(body.rest["gun"]!);
        gun.quaternion.identity();
      }
      const away = drawn ? undefined : this.slung > 0.3 ? gun : this.dock && b["blade"];
      const size = away?.scale.x ?? 1;
      away?.scale.setScalar(NIL);
      this.floats?.ghost(NIL);
      const ground = root.parent!.getWorldPosition(new Vector3()).y + Math.max(-40, floor);
      const lying = Math.abs(p.tumble) > FALLEN;
      if (lying) root.updateWorldMatrix(true, true);
      this.drape.lay(
        ground,
        new Vector3(0, -1, 0).transformDirection(root.matrixWorld).multiply(FLAT).normalize(),
        lying,
      );
      this.idle = !jumped && (this.heed === "none" || (this.heed === "half" && !this.idle));
      if (this.idle || this.posed) this.clear.coast();
      else this.clear.solve(root, ground - sunk, this.firm);
      away?.scale.setScalar(size);
      this.floats?.ghost(1);
      this.clasp(true);
      this.sheathe();
      this.unship();
      this.lead?.seat(floor);
      this.floats?.seat(this.now);
      this.davits?.pose(floor);
      this.davits?.seat(this.now);
    }
    if (this.folded) {
      this.floats?.cast();
      fold(this.rig.model, this.folded, b);
      if (this.lead) this.deck();
      this.floats?.deck(this.folded);
      this.winch?.turn(this.folded);
      this.unship();
      this.helm!.pose(root, this.folded, floor, jolt);
      dress.trail(this.now, flow);
    }
    this.beat();
  }

  private deck(): void {
    const b = this.rig.bones;
    const k = this.folded;
    const turn = new Quaternion().setFromAxisAngle(UP, this.turret * k);
    b["waist"]!.quaternion.multiply(turn);
    b["rail"]!.quaternion.multiply(turn.invert());
    b["gun"]!.position.y += this.knock.R * k;
    b["gunL"]!.position.y += this.knock.L * k;
  }

  private local(v: Vector3): Vector3 {
    const root = this.rig.bones["root"]!;
    return v.clone().sub(root.position).applyQuaternion(root.quaternion.clone().invert());
  }

  private hilt(plan: Grip, side: Side, at: Vector3): Vector3 {
    return this.local(at).addScaledVector(this.bearing(plan), -this.edge[side]);
  }

  private bearing(plan: Grip): Vector3 {
    return this.staff ? plan.d.clone().applyAxisAngle(UP, SKEW) : plan.d;
  }

  private across(plan: Grip, off: Vector3, d: Vector3, k: number): Vector3 {
    const fix = new Quaternion().setFromUnitVectors(
      plan.d,
      off.addScaledVector(this.bearing(plan), this.edge.R).normalize(),
    );
    return d.clone().applyQuaternion(new Quaternion().slerp(fix, k)).normalize();
  }

  private close(p: Pose): Touch[] {
    const { step } = this;
    const want = new Vector3();
    const touches = [this.past, this.meet].flatMap((m) => {
      if (m.k < FELT) return [];
      const { goal, lack, least } = this.reach(m);
      if (m === this.meet) want.set(lack.x, clamp(lack.y, -1.4, 1.4), lack.z);
      return [{ tool: m.tool, goal, least, k: m.k, plan: { R: m.R, L: m.L }, at: m.at }];
    });
    this.landed ||= this.held > 1;
    const rate =
      want.length() > step.length() ? (this.landed ? 0 : STEP.out) : this.held > 1 ? 0 : STEP.back;
    step.add(want.sub(step).clampLength(0, rate));
    if (step.lengthSq() > 1e-6) {
      p.px += step.x;
      p.py += step.y;
      p.pz += step.z;
      this.body.torso(p, this.dress.thud);
    }
    for (const { tool, goal, least, at } of touches)
      if (FIST[tool])
        this.deepen(
          goal,
          this.body.spot(JOINT[tool]),
          this.local(at).multiply(FLAT).normalize(),
          least,
        );
    return touches;
  }

  private deepen(goal: Vector3, from: Vector3, way: Vector3, least: number): void {
    const arm = goal.clone().sub(from);
    const along = arm.dot(way);
    const need = Math.sqrt(Math.max(0, least * least - arm.lengthSq() + along * along));
    if (along < need) goal.addScaledVector(way, need - along);
  }

  private reach({ tool, k, at, ...plans }: Meet): { goal: Vector3; lack: Vector3; least: number } {
    const { body } = this;
    const from = body.spot(JOINT[tool]);
    const side: Side =
      tool === "pole" || tool === "fistL" || tool === "legL" || tool === "body" ? "L" : "R";
    const head = tool === "fistR" || tool === "fistL" ? this.grown?.head(side) : null;
    const { upper, fore } = this.arm(side, head);
    const bent = (a: number): number =>
      Math.sqrt(upper * upper + fore * fore + 2 * upper * fore * Math.cos(a));
    const plan = plans[side];
    const goal = plan ? this.hilt(plan, side, at) : this.local(at);
    if (!plan)
      goal.addScaledVector(goal.clone().multiply(FLAT).normalize(), -this.stop(tool) - this.deep);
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

  private poke(p: Pose): void {
    const { jab, body } = this;
    jab.yaw.R = jab.yaw.L = null;
    const guns = jab.muzzle.split("+").flatMap((m) => this.barrels[m] ?? []);
    const [gun] = guns;
    if (jab.k < 0.01 || !this.foe || !gun) return;
    const { side } = gun;
    const { k } = jab;
    const goal = this.local(this.foe);
    const roads = guns.map((g) => {
      const at = goal.clone();
      if (g.side && guns.length > 1) at.x += SIDE[g.side] * PINCH;
      return at
        .sub(g.side ? body.spot(`shoulder${g.side}`) : body.spot(g.bone, g.at.clone()))
        .multiply(FLAT);
    });
    const way = roads.reduce((v, r) => v.add(r), new Vector3()).divideScalar(roads.length);
    const far = way.length() - this.deep - MUZZLE - (side && this.grown ? this.grown.jut(side) : 0);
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
      jab.yaw[g.side] = Math.atan2(roads[n]!.x, roads[n]!.z);
    }
  }

  private skim(at: Vector3, d: Vector3, side: Side, floor: number): Vector3 {
    const { quaternion, position } = this.rig.bones["root"]!;
    const up = UP.clone().applyQuaternion(quaternion.clone().invert());
    const high = at.dot(up) + position.y - floor - SCRAPE;
    const [butt, tip] = this.body.span[side];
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

  private toward(at: Vector3, d: Vector3): Vector3 {
    const { k } = this.mark;
    if (k < 0.01) return d;
    const root = this.rig.bones["root"]!;
    const to = this.mark.at.clone();
    if (Number.isNaN(to.y))
      to.y = root.position.y + at.y + (d.y / Math.max(0.2, d.z)) * (to.z - at.z);
    to.sub(root.position).applyQuaternion(root.quaternion.clone().invert()).sub(at);
    return d.clone().lerp(to.normalize(), k).normalize();
  }

  private clasp(checked = false): void {
    if (
      (!this.both && this.two <= 0.02) ||
      this.style.grasp === undefined ||
      this.holds.R.on <= 0.5 ||
      this.holds.L.on >= 0.1
    )
      return;
    const real = chain(this.rig.bones["blade"]!, new Matrix4());
    const d = new Vector3(0, 0, 1).transformDirection(real);
    const edge = new Vector3(0, 1, 0).transformDirection(real);
    const tool = this.body.rest["blade"]!.clone();
    tool.x *= -1;
    const at = new Vector3(0, 0, this.style.grasp).applyMatrix4(real);
    const go = this.body.moved("L", () =>
      this.body.wield("L", tool, at, d, edge.multiplyScalar(0.2), 1),
    );
    const most = ease(this.two);
    if (!checked) return go(most);
    const root = this.rig.bones["shoulderL"]!;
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

  private gaze(p: Pose, sight: { y: number; p: number; on: number }, look: number): void {
    const h = this.head;
    const chest = this.rig.bones["root"]!.quaternion.clone().multiply(
      new Quaternion().setFromRotationMatrix(chain(this.rig.bones["chest"]!, new Matrix4())),
    );
    const dir = new Vector3(
      Math.sin(sight.y) * Math.cos(sight.p),
      Math.sin(sight.p),
      Math.cos(sight.y) * Math.cos(sight.p),
    ).applyQuaternion(chest.invert());
    const want = {
      y: clamp(Math.atan2(dir.x, dir.z), -1.15, 1.15),
      x: clamp(-Math.asin(clamp(dir.y, -1, 1)), -0.95, 0.6),
    };
    h.k += (look * sight.on - h.k) * 0.16;
    const w0 = 17 * this.style.heavy;
    const [x, vx] = settle(h.x - want.x, h.vx, w0, 0.85);
    const [y, vy] = settle(h.y - want.y, h.vy, w0, 0.85);
    Object.assign(h, { x: want.x + x, y: want.y + y, vx, vy });
    const hx = mix(p.headX, h.x, h.k);
    const hy = mix(p.headY, h.y, h.k);
    this.body.set("neck", hx * 0.35, hy * 0.35, p.headZ * 0.4);
    this.body.set("head", hx * 0.65, hy * 0.65, p.headZ * 0.6);
  }

  private trade(): void {
    this.stow = clamp(this.stow + (this.p.blade > 0.5 ? 0.22 : -0.22), 0, 1);
    if (!this.dock) return;
    const busy = !!this.deed && !this.deed.armed;
    this.clutch = clamp(
      this.clutch + (this.deed?.armed ? 0.34 : busy ? -0.34 : this.stow > 0 ? 0 : -0.17),
      0,
      1,
    );
  }

  private sheathe(): void {
    const gun = this.rig.bones["gun"];
    const k = ease(this.slung);
    if (!gun || k < 0.01) return;
    gun.position.copy(this.body.rest["gun"]!);
    const chest = chain(this.rig.bones["chest"]!, new Matrix4());
    const hand = chain(this.rig.bones["wristR"]!, new Matrix4());
    const pos = new Vector3();
    const q = new Quaternion();
    const one = new Vector3(1, 1, 1);
    chest
      .clone()
      .invert()
      .multiply(hand)
      .multiply(new Matrix4().makeTranslation(gun.position))
      .decompose(pos, q, new Vector3());
    const arc = Math.sin(k * Math.PI);
    const { at, turn } = this.style.sling ?? SLING;
    pos.lerp(new Vector3(...at), k);
    const round = this.body.around(
      pos.clone().add(new Vector3(-3 * arc, -0.6 * arc, 0)),
      -1,
      1.7,
      0,
    );
    pos.lerp(round, ease(arc * 1.6));
    q.slerp(new Quaternion().setFromEuler(new Euler(...turn)), k * k);
    hand
      .invert()
      .multiply(chest)
      .multiply(new Matrix4().compose(pos, q, one))
      .decompose(gun.position, gun.quaternion, new Vector3());
  }

  private unship(hold = false): void {
    const { blade, wristR } = this.rig.bones;
    const { body, dock } = this;
    if (!dock || !blade || !wristR) return;
    const home = body.rest["blade"]!;
    const k = ease(this.stow);
    dock.bone.scale.setScalar(1);
    const berth = chain(dock.bone, new Matrix4());
    dock.bone.scale.setScalar(k > 0.01 ? NIL : 1);
    blade.scale.setScalar(k > 0.01 ? mix(dock.size, 1, k) : NIL);
    blade.position.copy(home);
    blade.quaternion.identity();
    if (k > 0.99) return;
    const pose = (m: Matrix4): [Vector3, Quaternion] => {
      const [at, turn] = [new Vector3(), new Quaternion()];
      m.decompose(at, turn, new Vector3());
      return [at, turn];
    };
    const one = new Vector3(1, 1, 1);
    const chest = chain(this.rig.bones["chest"]!, new Matrix4());
    const inv = chest.clone().invert();
    const [, way] = pose(berth);
    const slot = dock.at.clone().applyMatrix4(berth);
    way.multiply(dock.way);
    const hand = chain(wristR, new Matrix4());
    const [palm, turn] = pose(hand.clone().multiply(new Matrix4().makeTranslation(home)));
    const arc = Math.sin(k * Math.PI);
    const at = slot.lerp(palm, k).applyMatrix4(inv);
    const round = body.around(
      at.clone().add(new Vector3(-1.4 * arc, 2.4 * arc, -0.4 * arc)),
      -1,
      1.1,
      0,
    );
    at.lerp(round, ease(arc * 1.4));
    way.slerp(turn, k);
    if (hold && this.clutch > 0.02)
      return body.wield(
        "R",
        home,
        body.around(at, -1, 1.1, 0).applyMatrix4(chest),
        new Vector3(0, 0, 1).applyQuaternion(way),
        new Vector3(0, 1, 0).applyQuaternion(way),
        ease(this.clutch),
      );
    at.applyMatrix4(chest);
    if (k > 0.01)
      hand
        .invert()
        .multiply(new Matrix4().compose(at, way, one))
        .decompose(blade.position, blade.quaternion, new Vector3());
  }

  private capture(): void {
    const o = this.now.bones;
    this.list.forEach((b, i) => {
      b.quaternion.toArray(o, i * FIELDS);
      b.position.toArray(o, i * FIELDS + 4);
      o[i * FIELDS + 7] = b.scale.x;
    });
  }

  apply(alpha: number): void {
    const a = this.was.bones;
    const c = this.now.bones;
    this.list.forEach((b, n) => {
      const i = n * FIELDS;
      if (alpha >= 1) b.quaternion.fromArray(c, i);
      else {
        b.quaternion.fromArray(a, i);
        b.quaternion.slerp(Q.fromArray(c, i), alpha);
      }
      b.position.set(
        mix(a[i + 4]!, c[i + 4]!, alpha),
        mix(a[i + 5]!, c[i + 5]!, alpha),
        mix(a[i + 6]!, c[i + 6]!, alpha),
      );
      b.scale.setScalar(mix(a[i + 7]!, c[i + 7]!, alpha));
    });
    this.rig.uniforms.heat.value = mix(this.was.heat, this.now.heat, alpha);
  }
}

const Q = new Quaternion();

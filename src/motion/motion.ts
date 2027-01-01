import { Matrix4, Vector3 } from "three/webgpu";
import { clamp, wrap } from "#/math.ts";
import { fold } from "#/mech/index.ts";
import {
  ST,
  aimedAt,
  alive,
  bySlot,
  climbOf,
  legsOf,
  spec,
  stageOf,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { Anchor } from "./anchor.ts";
import { Body } from "./body.ts";
import { Bore } from "./bore.ts";
import { joined, stiffen } from "./chassis.ts";
import { Cannon } from "./cannon.ts";
import { Clearance } from "./clearance.ts";
import { Contact } from "./contact.ts";
import { Davits } from "./davits.ts";
import { Drape } from "./drape.ts";
import { Dress } from "./dress.ts";
import type { FootMark, Footing } from "./feet.ts";
import { Flight } from "./flight.ts";
import { Floats } from "./floats.ts";
import { Felt } from "./felt.ts";
import { Frames } from "./frames.ts";
import { Gaze, type Sighting } from "./gaze.ts";
import { Grasp } from "./grasp.ts";
import { Heading } from "./heading.ts";
import { Helm } from "./helm.ts";
import { Hilt } from "./hilt.ts";
import { Holster, NIL } from "./holster.ts";
import { Jab } from "./jab.ts";
import { ease } from "./keyframes.ts";
import type { Kit } from "./kit.ts";
import { Lead, type Reacher } from "./lead.ts";
import { SIDE, chain, type Side } from "./leg.ts";
import type { Strike } from "./melee-kit.ts";
import { Palms } from "./palms.ts";
import { perform, turned, type Deed, type Hands } from "./perform.ts";
import { armL, armR, zero, type Channel, type Part, type Pose, type Style } from "./pose.ts";
import { add, type Blow, type Ctx, type Plan } from "./posing.ts";
import { Prey } from "./prey.ts";
import { Recoil } from "./recoil.ts";
import type { MechRig } from "./rig.ts";
import { present, type Playing } from "./shows.ts";
import { Springs } from "./springs.ts";
import { Stand, WALK } from "./stand.ts";
import { stance } from "./state-poses.ts";
import { styleOf } from "./styles.ts";
import { Swoop } from "./swoop.ts";
import { Winch } from "./winch.ts";

const BOTH = ["L", "R"] as const;
const ALIGHT = 0.14;
const BLINK = 2;
const FALLEN = 0.5;
const KEEL = 2;
const ASIDE = 0.25;
const FLAT = new Vector3(1, 0, 1);
const EMPTY: Part = {
  ...armR([-0.24, 0.26, 0.5]),
  ...armL([-0.24, 0.26, 0.5]),
  rg: -0.9,
  lg: -0.9,
};

export type Heed = "whole" | "half" | "none";

export class Motion extends Frames {
  readonly style: Style;
  readonly body: Body;
  readonly p: Pose = { ...zero(), gun: 1 };
  deed: Deed | null = null;
  before: Deed | null = null;
  show: Playing | null = null;
  heed: Heed = "whole";
  folded = 0;
  readonly helm: Helm | null;
  readonly lead: Lead | null;
  readonly floats: Floats | null;
  readonly davits: Davits | null;
  readonly winch: Winch | null;
  readonly cannon: Cannon | null;
  readonly grown: Reacher | null;
  readonly flight = new Flight();
  private readonly dress: Dress;
  private readonly clear: Clearance;
  private readonly drape: Drape;
  private readonly heading = new Heading();
  private readonly swoop = new Swoop();
  private readonly springs: Springs;
  private readonly felt: Felt;
  private readonly gaze: Gaze;
  private readonly bore = new Bore();
  private readonly prey: Prey;
  private readonly grasp: Grasp;
  private readonly contact: Contact;
  private readonly jab: Jab;
  private readonly recoil: Recoil;
  private readonly anchor = new Anchor();
  private readonly stand: Stand;
  private readonly palms: Palms;
  private readonly holster: Holster;
  private readonly bare: Readonly<Record<Side, boolean>>;
  private firm = false;
  private lay = 0;
  private limp = 0;
  private sole = 1;
  private level = 0;
  private swung: Strike | null = null;
  private linked: Strike | null = null;
  private spent = 99;
  private posed = false;
  private grounded = true;
  private born = false;
  private idle: boolean;

  constructor(rig: MechRig, seed = 0) {
    super(rig);
    const { bones, model } = rig;
    this.idle = seed % 2 === 1;
    this.style = styleOf(model.id, model.bones);
    this.body = new Body(rig, this.style);
    this.helm = model.craft ? new Helm(model, this.style.heavy) : null;
    this.lead = bones["weightA"] ? new Lead(this.body) : null;
    this.floats = bones["floatL"] ? new Floats(this.body) : null;
    this.davits = bones["davitL"] ? new Davits(this.body) : null;
    this.winch = bones["barrel"] ? new Winch(this.body) : null;
    this.cannon = bones["slide"] ? new Cannon(this.body) : null;
    this.grown = this.lead ?? this.floats ?? this.cannon;
    const kit: Kit = {
      rig,
      style: this.style,
      body: this.body,
      grown: this.grown,
      p: this.p,
    };
    this.holster = new Holster(kit);
    this.dress = new Dress(this.body, seed);
    this.stand = new Stand(kit, this.dress, this.heading);
    this.clear = new Clearance(model, bones);
    this.drape = new Drape(model, bones);
    this.springs = new Springs(kit);
    this.felt = new Felt(kit, this.dress);
    this.gaze = new Gaze(kit);
    this.prey = new Prey(kit);
    this.recoil = new Recoil(kit);
    this.palms = new Palms(kit);
    const parts = { dress: this.dress, hilt: new Hilt(kit), prey: this.prey };
    this.grasp = new Grasp(kit, parts.hilt, this.clear);
    this.contact = new Contact(kit, parts);
    this.jab = new Jab(kit, parts);
    const holding = (...names: string[]): boolean => names.some((n) => n in this.body.rest);
    this.bare = {
      L: !holding("gunL", "pole", "floatL"),
      R: !holding("gun", "slide", "floatR") && (!!this.style.swap || !holding("blade")),
    };
    this.capture(true);
  }

  get cur(): Pose {
    return this.p;
  }
  get slung(): number {
    return this.holster.slung;
  }
  get marks(): readonly FootMark[] {
    return this.stand.marks;
  }
  get scrape(): number {
    return this.stand.scrape;
  }
  get foot(): Footing {
    return this.stand.foot;
  }
  get blow(): Blow {
    return this.felt.blow;
  }
  get awake(): number {
    return this.felt.awake;
  }

  kick(c: Channel, v: number): void {
    this.springs.kick(c, v);
  }

  struck(ahead: number, across: number, k: number, melee: boolean): void {
    this.felt.struck(ahead, across, k, melee);
  }

  override mirror(o: Motion): void {
    super.mirror(o);
    Object.assign(this.p, o.p);
    this.before = o.before;
    this.deed = o.deed;
  }

  reset(): void {
    this.born = false;
  }

  tick(w: World, f: Fighter, other?: (slot: number) => Motion | undefined): void {
    const { style: s, heading, felt, springs, stand, prey, flight, dress } = this;
    const { id } = this.rig.model;
    [this.was, this.now] = [this.now, this.was];
    const { was, now } = this;
    stand.marks = [];
    const beyond = heading.leap(f);
    const jumped = !this.born || beyond > 9;
    if (beyond > 3) stand.feet.s.fresh = true;
    const still = felt.halt(f);
    if (jumped) this.start(f);
    const before = heading.yaw;
    flight.tick(w, f, jumped, turned(id, f));
    heading.turn(f, flight.face, still);
    heading.linger(f, jumped);
    Object.assign(now, heading.place(f));
    const { yaw } = heading;
    if (jumped) Object.assign(was, { x: now.x, y: now.y, z: now.z, yaw });
    const floor = heading.floor(w, f, now, jumped);
    const [sn, cs] = [Math.sin(yaw), Math.cos(yaw)];
    const { vx, vz } = (f.grip && bySlot(w, f.grippedBy)) || f;
    const ahead = vx * sn + vz * cs;
    const side = vx * cs - vz * sn;
    const speed = Math.hypot(vx, vz);
    if (!still) heading.bank(f, speed);
    this.embark(f, wrap(yaw - before), speed, still);
    if (spec(f).skip && w.events.some((e) => e.t === "skip" && e.a === f.slot)) felt.bound = 0;
    else if (!still) felt.bound++;
    const hurting =
      f.state === ST.stagger ||
      f.state === ST.stun ||
      f.state === ST.knock ||
      f.state === ST.recoil ||
      f.state === ST.guardHit;
    const creep = felt.creep(f, still);
    const enters = felt.notice(w, f, { floor, still, grounded: this.grounded });
    const target = w.fighters.find((o) => o.slot === aimedAt(f));
    const living = target && alive(target) ? target : undefined;
    heading.aim(f, target, enters);
    const ctx: Ctx = {
      f,
      s,
      way: heading.way,
      legs: legsOf(spec(f), f.mode),
      climb: climbOf(spec(f), f.mode),
      size: this.body.scale,
      bare: this.bare,
      t: dress.t,
      stateFrame: hurting ? felt.reel(f, still) : f.stateFrame + creep,
      ahead,
      side,
      speed,
      walk: WALK,
      veer: speed > 0.5 ? wrap(Math.atan2(f.vx, f.vz) - yaw) : 0,
      curl: heading.curl,
      drop: Math.max(0, -floor),
      phase: stand.feet.s.phase,
      blow: felt.blow,
      from: felt.entry,
      bound: felt.bound,
      air: felt.air,
      aloft: felt.aloft,
      awake: felt.awake,
      snag: felt.snag,
      hung: felt.hung,
    };
    const eyes = this.gaze.sight(f, living, yaw);
    const sight = this.show ? eyes : this.bore.sight(w, f, eyes, yaw);
    if (!f.meleeKey || !f.hitsLanded || (flight.riding && f.moveFrame < (stageOf(f)?.start ?? 0)))
      this.level = sight.p;
    const goal = zero();
    this.link(f, enters);
    const plan = stance(goal, ctx);
    const hands: Hands = { R: null, L: null, two: 0, firm: false };
    const seen = prey.seek(f, living ?? null, target && other?.(target.slot)?.prey, {
      me: now,
      held: felt.held,
    });
    if (!flight.riding || jumped) this.sole = f.grounded;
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
            jolt: this.recoil.jolt,
            speed,
            ahead,
            across: side,
            curl: heading.curl,
            flow: flight.riding ? flight.seen(yaw) : null,
            swoop: this.swoop.tick(f, living, floor),
            linked: this.linked,
            ...seen,
          });
    this.before = this.deed;
    this.deed = deed;
    this.gear(w, f, { deed, plan, mark: seen.mark, ahead, still, jumped });
    const touched = f.grounded === 1 && !this.grounded && !jumped;
    if (touched) {
      this.lead?.thud(dress.fall);
      if (f.state === ST.land) this.kick("py", -45 * dress.fall);
    }
    heading.near = jumped
      ? 0
      : heading.near + (this.contact.orbit(deed, heading.near) - heading.near) * 0.5;
    this.extras(w, f, goal, deed, plan);
    this.anchor.tick(goal, deed, f.grounded === 1);
    const cut = felt.cuts(f, (deed ?? plan).key ?? "", enters);
    const frozen = still && !hurting && f.state !== ST.down;
    this.posed = frozen && felt.held > 2;
    springs.age(cut, (touched && f.state === ST.land) || f.state === ST.step, still);
    const drive = deed ?? plan;
    springs.join(goal, {
      cut,
      jumped,
      frozen,
      firm: hands.firm,
      whirl: deed?.whirl ?? false,
      stiff: drive.stiff * s.heavy,
      arms: drive.arms * s.heavy,
      flap: deed?.flap ?? 9,
    });
    if (felt.held <= 1) {
      this.jab.hitch(hands, jumped);
      this.contact.hitch(hands, deed?.key ?? "", jumped);
      this.cannon?.tick(this.contact.pressed("fistR"), jumped);
    }
    this.firm = hands.firm;
    this.lay = jumped
      ? +(f.state === ST.down)
      : clamp(this.lay + (f.state === ST.down && f.stateFrame > 3 ? 0.075 : -0.11), 0, 1);
    this.limp = plan.limp;
    this.palms.tick(deed?.palm, jumped);
    this.grasp.tick(f, hands, deed, { cut, jumped, frozen, limp: plan.limp, give: springs.give });
    if (!still) dress.drag(f.vy, ahead, side);
    this.recoil.tick(w, f, deed, { sight, folded: this.folded, still });
    stand.tick(w, f, goal, plan, {
      mode: deed?.foot ?? plan.foot,
      step: deed?.step,
      span: deed?.span,
      jumped,
      frozen: felt.held > 1,
      floor,
    });
    this.build(f, {
      floor,
      sight: eyes,
      look: this.show ? 0 : deed ? Math.max(plan.look, 0.9) : plan.look,
      sunk: deed?.sunk ?? 0,
      still,
      jumped,
    });
    this.grounded = f.grounded === 1;
    this.born = true;
    now.heat = clamp(this.p.heat, 0, 1);
    this.capture(jumped);
  }

  private start(f: Fighter): void {
    this.heading.start(f);
    this.springs.rest();
    this.stand.feet.s.fresh = true;
    this.felt.start();
    this.dress.reset();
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

  private link(f: Fighter, enters: boolean): void {
    const { swung } = this.deed ?? {};
    this.spent = swung ? 0 : this.spent + 1;
    this.swung = swung ?? this.swung;
    if (f.state !== ST.act) this.linked = null;
    else if (enters) this.linked = this.spent <= BLINK ? this.swung : null;
  }

  private gear(
    w: World,
    f: Fighter,
    {
      deed,
      plan,
      mark,
      ahead,
      still,
      jumped,
    }: {
      deed: Deed | null;
      plan: Plan;
      mark: Vector3 | null;
      ahead: number;
      still: boolean;
      jumped: boolean;
    },
  ): void {
    const { heat } = this.p;
    if (jumped) this.lead?.reset();
    this.lead?.tick(f, deed ?? {}, mark, still);
    this.floats?.tick(w, f, deed ?? {}, { ahead, heat, way: this.bore.way }, still, jumped);
    this.davits?.tick(w, f, { show: this.show, limp: plan.limp, mark, ahead, heat }, still, jumped);
    this.winch?.tick(w, f, deed?.reel, still, jumped);
    for (const n of this.floats?.docked ?? []) this.kick(n === "R" ? "rz" : "lz", -7);
    for (const n of this.floats?.left ?? []) this.kick(n === "R" ? "rz" : "lz", 9);
  }

  private extras(w: World, f: Fighter, p: Pose, deed: Deed | null, plan: Plan): void {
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

  private build(
    f: Fighter,
    {
      floor,
      sight,
      look,
      sunk,
      still,
      jumped,
    }: {
      floor: number;
      sight: Sighting;
      look: number;
      sunk: number;
      still: boolean;
      jumped: boolean;
    },
  ): void {
    const { body, dress, contact, jab, recoil, style } = this;
    const { aim, jolt, knock } = recoil;
    const b = this.rig.bones;
    const p = { ...this.p };
    add(p, dress.ride(recoil.lean, aim, knock, recoil.twist));
    this.bore.twist(p, aim);
    const { chassis } = style;
    const bow = this.bore.bow(p, aim, style);
    body.bow = chassis ? joined(bow, chassis) : bow;
    const over = Math.max(0, p.waistX + p.chestX - (style.stoop ?? Infinity));
    add(p, { pitch: over, chestX: -over });
    if (chassis) stiffen(p, chassis, dress.thud);
    body.settle();
    body.torso(p, dress.thud);
    const touches = contact.close(p, this.felt.held);
    jab.poke(p);
    this.gaze.turn(p, sight, look);
    body.legs(p, this.now, floor, this.stand.feet.s.sole, this.stand.free, contact.kicks(touches));
    body.arms(p);
    contact.punch(touches);
    this.train();
    if (this.lay && !(style.dome && p.tumble > 0))
      body.sprawl(
        floor,
        ease(this.lay),
        { R: !!b["blade"] && (!style.swap || p.blade > 0.5), L: !!b["pole"] },
        this.floats ? KEEL : 0,
      );
    this.palms.press(floor);
    dress.wear(p, f, jolt, aim);
    this.lead?.guns(knock);
    this.cannon?.pose(jolt);
    this.lead?.hang(this.now, floor, still, jumped);
    this.floats?.pose(p, aim, this.limp);
    this.winch?.pose(this.now, still, jumped);
    this.grasp.wield(p, touches, floor);
    this.grasp.clasp();
    this.support(p);
    body.steady(this.firm);
    body.pads();
    const flow = { x: f.vx, y: f.vy, z: f.vz };
    if (!this.folded) dress.trail(this.now, flow);
    if (style.swap) this.holster.trade(this.deed);
    this.holster.sheathe();
    this.holster.unship(true);
    if (this.folded < 1) this.tidy(p, { floor, sunk, jumped });
    if (this.folded) this.nest(floor, flow);
    this.prey.beat(this.heading.yaw);
  }

  private train(): void {
    const { body, jab, style } = this;
    const { aim, knock } = this.recoil;
    for (const m of BOTH)
      body.level(
        m,
        aim[m],
        aim.y +
          clamp(wrap((jab.yaw[m] ?? aim.y) - aim.y), -ASIDE, ASIDE) * jab.k +
          SIDE[m] * aim.fan,
        aim.p + knock[m] * (style.twin ? 0.4 : 0.6),
      );
  }

  private support(p: Pose): void {
    if (this.cannon && p.hold > 0.02) return this.cannon.brace(ease(p.hold));
    const { model, bones } = this.rig;
    const fore = model.muzzles["fore"] ?? (this.style.fore && { bone: "gun", at: this.style.fore });
    if (p.hold > 0.02 && fore)
      this.body.touch(
        "L",
        new Vector3(...fore.at).applyMatrix4(chain(bones[fore.bone]!, new Matrix4())),
        ease(p.hold),
      );
  }

  private tidy(
    p: Pose,
    { floor, sunk, jumped }: { floor: number; sunk: number; jumped: boolean },
  ): void {
    const { floats, davits, holster } = this;
    const root = this.rig.bones["root"]!;
    holster.unseen(() => {
      floats?.ghost(NIL);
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
      if (!this.deed?.point) this.train();
      this.support(p);
      floats?.ghost(1);
    });
    this.grasp.clasp(true);
    holster.sheathe();
    holster.unship();
    this.lead?.seat(floor);
    floats?.seat(this.now);
    davits?.pose(floor);
    davits?.seat(this.now);
  }

  private nest(floor: number, flow: { x: number; y: number; z: number }): void {
    const { floats, folded, recoil } = this;
    const { bones, model } = this.rig;
    floats?.cast();
    fold(model, folded, bones);
    if (this.lead) recoil.deck(folded);
    floats?.deck(folded);
    this.winch?.turn(folded);
    this.holster.unship();
    this.helm!.pose(bones["root"]!, folded, floor, recoil.jolt);
    this.dress.trail(this.now, flow);
  }
}

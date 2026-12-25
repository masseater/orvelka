import { BURSTS, CARDS, CMD, SLIDES, SYSTEM, arrival, charges, collapses, formAfter, gainOf, isMelee, leapFrames, leapShare, leapStep, leaveOf, rebounds, stays, swerve, windup, type ActionDef, type Button, type Cmd, type Fork, type Green, type Leaping, type Legs, type MeleeDef, type MeleeKey, type MeleeStage, type MoveKey, type PathKind, type Weapon } from "../tuning.ts";
import { DEG, atan2, clamp, cos, len2, len3, sin, turnTo, wrap } from "./math.ts";
import { armOf } from "./arms.ts";
import { callAssists, echo } from "./assist.ts";
import { beat, burstOpen, cutOpen, emptied, firesAt, forkFor, forkLive, forkOpen, hefty, leanOf, missed, poised, routeLive, routeOpen, steadiesAt, strikesIn, striking } from "./cancel.ts";
import { BTN, gripped, joined, pass } from "./input.ts";
import { holds, legOf, openSide, roomAhead, spilled, spinOf, spotAt, steer, strideOf, type Leg, type Spot } from "./course.ts";
import { endAction, hoist, setState, swingHit, toss, type Hit } from "./hit.ts";
import { climbOf, dashSpeed, glideSpeed, halting, legsOf, stepSpeed } from "./legs.ts";
import { load, regain, reloadAll, unloaded } from "./magazine.ts";
import { flail, floored, helpless, limp, limpOrLying, rouseIn } from "./rouse.ts";
import { bearing, drop, fire, goalOf, lockOn, relay } from "./shots.ts";
import { groundAt } from "./stage.ts";
import { ORDER, ST, UKEMI, type Fighter, type World, actionsOf, alive, allyOf, ammoSlot, burstOf, bySlot, emit, fixed, isFree, isReacting, meleeOf, noCmd, pickTarget, spec, stepLeft } from "./state.ts";
import { cleave } from "./walls.ts";

const M = SYSTEM.move;
const B = SYSTEM.boost;
const D = SYSTEM.drag;
const I = SYSTEM.inertia;
const L = SYSTEM.lift;
const T = SYSTEM.step;
const G = SYSTEM.glide;
const S = SYSTEM.sink;
const R = SYSTEM.react;
const V = SYSTEM.morph;
const DIVE = SYSTEM.dive;
const RUSH = SYSTEM.melee.rush;
const SWING = SYSTEM.melee.swing;
const PATH = SYSTEM.melee.path;

function drag(f: Fighter, keep: number): void {
  f.vx *= keep;
  f.vz *= keep;
}

export const speedRate = (f: Fighter): number => (burstOf(f)?.speed ?? 1) * spec(f).modes[f.mode]!.speed * (f.slow > 0 ? R.slow : 1);
export const rushRate = (f: Fighter): number => speedRate(f) * (1 + ((burstOf(f)?.chase ?? 1) - 1) * RUSH.chaseShare);
export const dashCost = (f: Fighter): number => Math.round((SYSTEM.boostMax / spec(f).modes[f.mode]!.dashes) * (burstOf(f)?.boostCost ?? 1));

function spend(f: Fighter, amount: number): void {
  f.boost = Math.max(0, f.boost - amount * (burstOf(f)?.boostCost ?? 1));
}

interface Basis {
  fx: number;
  fz: number;
  rx: number;
  rz: number;
}

function facing(f: Fighter, x: number, z: number): Basis {
  const [dx, dz] = [x - f.x, z - f.z];
  const d = len2(dx, dz);
  const [fx, fz] = d > 0.5 ? [dx / d, dz / d] : [sin(f.yaw), cos(f.yaw)];
  return { fx, fz, rx: -fz, rz: fx };
}

function basis(w: World, f: Fighter): Basis {
  const { x, z } = bySlot(w, f.target) ?? f;
  return facing(f, x, z);
}

function toGoal(w: World, f: Fighter): Basis {
  const { x, z } = goalOf(w, f);
  return facing(f, x, z);
}

export function lever(w: World, f: Fighter, x = f.input.x, y = f.input.y): [number, number] {
  if (!x && !y) return [0, 0];
  const b = basis(w, f);
  const l = len2(x, y);
  return [(b.fx * y + b.rx * x) / l, (b.fz * y + b.rz * x) / l];
}

export function landingFrames(f: Fighter): number {
  const L = SYSTEM.landing;
  const left = f.boost / SYSTEM.boostMax;
  let n = L.base;
  if (f.boost <= 0) n = L.overheat;
  else if (left < L.growsBelow) n = L.base + (L.nearEmpty - L.base) * (1 - left / L.growsBelow);
  return Math.round(n * (f.burstLeft > 0 ? SYSTEM.ex.landingRate : 1));
}

function touchDown(w: World, f: Fighter): void {
  emit(w, "land", f, f.boost <= 0 ? 1 : 0);
  setState(f, ST.land, landingFrames(f));
  f.vy = 0;
  f.grounded = 1;
}

function stand(w: World, f: Fighter): void {
  f.hurt = "";
  f.corr = 0;
  f.taken = 0;
  f.downValue = 0;
  f.boost = SYSTEM.boostMax;
  emit(w, "wake", f, 1);
}

function lie(w: World, f: Fighter): void {
  emit(w, "down", f, len3(f.vx, 0, f.vz));
  setState(f, ST.down);
}

function toFree(f: Fighter): void {
  f.hurt = "";
  if (f.grounded) {
    f.boost = SYSTEM.boostMax;
    setState(f, ST.ground);
  } else setState(f, ST.fall);
}

function see(f: Fighter, t: Fighter): void {
  f.aimX = t.x;
  f.aimY = t.y;
  f.aimZ = t.z;
}

function lookAhead(f: Fighter, far: number): void {
  f.aimX = f.x + sin(f.yaw) * far;
  f.aimY = f.y;
  f.aimZ = f.z + cos(f.yaw) * far;
}

function cutHoming(w: World, f: Fighter): void {
  let cut = 0;
  for (const s of w.shots) {
    if (s.target === f.slot && s.team !== f.team && s.track) {
      s.track = 0;
      cut = 1;
    }
  }
  for (const o of w.fighters) {
    if (o.team === f.team || o.mark !== f.slot || !o.actTrack) continue;
    o.actTrack = 0;
    see(o, f);
  }
  for (const q of w.assists) if (q.team !== f.team && q.target === f.slot && q.spec.style === "rush") q.track = 0;
  if (cut) emit(w, "cut", f);
}


function recover(w: World, f: Fighter): void {
  const q = R.ukemi;
  const [lx, lz] = lever(w, f);
  const still = lx === 0 && lz === 0;
  const low = f.grounded === 1 || f.y - groundAt(w.stage, f.x, f.z, f.y) < q.low;
  const { speed } = low ? q.slide : q.leap;
  noCmd(f);
  cutHoming(w, f);
  f.rouse = 0;
  f.hurt = "";
  f.boost = Math.max(f.boost, SYSTEM.boostMax * q.refill);
  setState(f, ST.ukemi, q.frames);
  f.ukemi = low ? (still ? UKEMI.kneel : UKEMI.slide) : still ? UKEMI.spot : UKEMI.leap;
  f.dirX = lx;
  f.dirZ = lz;
  f.vx = lx * speed;
  f.vz = lz * speed;
  f.vy = low ? Math.min(0, f.vy) : q.leap.lift;
  emit(w, "ukemi", f, f.ukemi);
}

function regard(w: World, f: Fighter): void {
  const b = basis(w, f);
  f.yaw = turnTo(f.yaw, atan2(b.fx, b.fz), M.stopTurn);
}

const meleeKey = (f: Fighter, fromDash: boolean): MeleeKey => {
  if (f.input.cmdX !== 0) return "s";
  if (f.input.cmdY > 0) return fromDash ? "d" : "f";
  if (f.input.cmdY < 0) return "b";
  return fromDash ? "d" : "n";
};
const bladeOf = (f: Fighter, fromDash: boolean): MeleeKey | "fly" => (f.st === ST.morph && spec(f).morph?.arms.melee ? "fly" : meleeKey(f, fromDash));

const ARM: Partial<Record<Cmd, Weapon>> = {
  [CMD.main]: "main", [CMD.sub]: "sub", [CMD.spShot]: "spShot", [CMD.spMelee]: "spMelee", [CMD.chargeShot]: "chargeShot", [CMD.chargeMelee]: "chargeMelee",
};
function actionFor(f: Fighter, cmd: Cmd): ActionDef | undefined {
  const by = ARM[cmd];
  return by && (armOf(f, by, leanOf(f.input.cmdX, f.input.cmdY)) as ActionDef | undefined);
}

const isMeleeAct = (f: Fighter): boolean => f.mk !== "" || f.act?.weapon === "melee";

function canCancel(f: Fighter, cmd: Cmd, to: MoveKey): boolean {
  return !fixed(f) && (burstOpen(f, PRESS[cmd] ?? "") || routeOpen(f, to));
}

function part(f: Fighter): void {
  if (!poised(f)) return endAction(f);
  f.parting = 1;
  f.actTurned = 0;
}

function startDash(w: World, f: Fighter): void {
  const [lx, lz] = lever(w, f, f.input.x, f.input.y);
  const base = basis(w, f);
  let dx = lx;
  let dz = lz;
  let cost = dashCost(f);
  if (!lx && !lz) {
    dx = base.fx;
    dz = base.fz;
  }
  const back = dx * base.fx + dz * base.fz < -B.backDash.cone;
  if (back && spec(f).cost >= B.backDash.from) cost = Math.round((cost * spec(f).dashes) / (spec(f).dashes - 1));
  if (f.st === ST.rise && f.sf <= SYSTEM.input.doubleTap + 1) f.boost = Math.max(f.boost, f.tapBoost);
  f.boost = Math.max(0, f.boost - cost);
  part(f);
  setState(f, ST.dash);
  f.dirX = dx;
  f.dirZ = dz;
  f.rainbow = back ? 1 : 0;
  f.yaw = atan2(dx, dz);
  f.vy = 0;
  if (!spec(f).crawler || !f.grounded) f.grounded = 0;
  emit(w, "dash", f);
}

const stride = (f: Fighter): number => (f.rainbow ? T.rainbow : 1) * speedRate(f);
const slant = (f: Fighter, x: number, y: number): number => (x !== 0 && y !== 0 && burstOf(f)?.key !== "E" ? 0 : y);
const stepWay = (f: Fighter, x: number, y: number): number => (x + 1) * 3 + slant(f, x, y) + 2;
export const stepShut = (f: Fighter, x: number, y: number): boolean => f.stepRest > 0 && f.stepWay === stepWay(f, x, y);

function startStep(w: World, f: Fighter): void {
  const rainbow = isMeleeAct(f) || (f.act !== null && burstOf(f)?.shotStep === true);
  const x = f.input.cmdX;
  const y = slant(f, x, f.input.cmdY);
  const was = len2(f.vx, f.vz) * (f.stepRest > 0 ? 1 : T.carryOver);
  const { snap } = legs(f);
  spend(f, B.step);
  const b = basis(w, f);
  const l = Math.max(1, len2(x, y));
  part(f);
  setState(f, ST.step);
  f.dirX = (b.fx * y + b.rx * x) / l;
  f.dirZ = (b.fz * y + b.rz * x) / l;
  f.rainbow = rainbow ? 1 : 0;
  f.stepWay = stepWay(f, x, y);
  f.stepRun = 0;
  f.stepKick = Math.max(T.kick * snap, Math.min(was, T.kickMax * snap * speedRate(f)) / stride(f));
  f.stepRest = T.end;
  f.cut = T.cutFrames;
  f.vy = 0;
  cutHoming(w, f);
  emit(w, "step", f, rainbow ? 1 : 0);
}

function startMorph(w: World, f: Fighter): void {
  const [lx, lz] = lever(w, f, f.input.cmdX, f.input.cmdY);
  part(f);
  spend(f, spec(f).morph!.cost);
  setState(f, ST.morph);
  f.yaw = atan2(lx, lz);
  f.vy = 0;
  f.veer = 0;
  f.plunge = 0;
  f.grounded = 0;
  emit(w, "morph", f, 1);
}

const HOP = { none: 0, high: 1, low: 2 } as const;
const skids = (f: Fighter): boolean => f.st === ST.dash || f.st === ST.dashEnd || f.st === ST.slide;

function startJump(w: World, f: Fighter): void {
  const i = f.input;
  f.tapBoost = f.boost;
  if (f.st === ST.act) endAction(f);
  if (f.stepRest > 0) drag(f, T.jumpKeep);
  f.hop = len2(f.vx, f.vz) < legs(f).walk * M.hopAboveWalk ? HOP.none : skids(f) && i.cmdRest > SYSTEM.input.lowHopRest ? HOP.low : HOP.high;
  if (f.hop) f.hopAge = 0;
  else emit(w, "jump", f);
  setState(f, ST.rise);
  f.grounded = 0;
}

const brim = (f: Fighter, vy: number): number => Math.min(vy, Math.max(0, M.ceiling - f.y) * L.ceilingEase);
const legs = (f: Fighter): Legs => legsOf(spec(f), f.mode);

function soar(f: Fighter, g: Legs, lx: number, lz: number, rate: number): void {
  const { ride, steer } = g;
  const steered = lx !== 0 || lz !== 0;
  const v = len2(f.vx, f.vz);
  const along = v > 1e-6 ? (f.vx * lx + f.vz * lz) / v : 0;
  const top = glideSpeed(g) * rate * (1 + Math.max(0, along) * I.leverGain);
  if (v > 1e-6) {
    const worn = steered ? ((1 - Math.max(0, along)) * I.lose.side) / ride + Math.max(0, -along) * I.lose.against : 0;
    if (steered && along > M.bendCos) {
      const to = turnTo(atan2(f.vx, f.vz), atan2(lx, lz), I.bend * steer);
      f.vx = sin(to) * v;
      f.vz = cos(to) * v;
    }
    drag(f, (v > top ? 1 - (I.lose.over * (v - top)) / v : 1) * (1 - worn));
  }
  const gain = clamp(top - f.vx * lx - f.vz * lz, 0, I.steerPush * steer * rate);
  f.vx += lx * gain;
  f.vz += lz * gain;
}

const opens = (a: ActionDef): number => Math.min(a.start, a.glide?.from ?? a.start, a.evade?.from ?? a.start);

const LINK = { none: 0, route: 1, cut: 2, fork: 3 } as const;
type Link = (typeof LINK)[keyof typeof LINK];
type Held = Pick<Fighter, "mark" | "red" | "actTrack">;

const held = (f: Fighter): Held => ({ mark: f.mark, red: f.red, actTrack: f.actTrack });

function lockIn(w: World, f: Fighter, link: Link, was: Held, green: Green): void {
  const old = link === LINK.route || link === LINK.fork ? bySlot(w, was.mark) : undefined;
  const kept = old !== undefined && !floored(old);
  const { target, red } = lockOn(w, f, kept ? old : bySlot(w, f.target));
  f.mark = target ? target.slot : -1;
  f.red = kept ? was.red : red ? 1 : 0;
  f.actTrack = kept && link === LINK.fork ? was.actTrack : f.red;
  if (target && (f.red || green === "turn")) see(f, target);
  else lookAhead(f, spec(f).lock);
}

function loosen(f: Fighter): void {
  setState(f, f.grounded ? ST.ground : ST.fall);
  f.vy = Math.min(f.vy, 0);
}

function startAction(w: World, f: Fighter, a: ActionDef, link: Link = LINK.none, penal = false, x = f.input.cmdX, y = f.input.cmdY): boolean {
  const slot = ammoSlot(a);
  const stock = actionsOf(spec(f))[slot]?.ammo;
  if ((stock && f.ammo[slot]! < 1) || (f.boost <= 0 && a.cost && a.weapon === "special")) {
    emit(w, "empty", f);
    return false;
  }
  const lean = CARDS.get(a.id)!.lever;
  const [lx, lz] = lean || link === LINK.fork || a.weapon === "melee" ? lever(w, f, x, y) : lever(w, f);
  const was = held(f);
  endAction(f);
  f.act = a;
  f.af = 0;
  f.actSent = f.sent;
  if (link !== LINK.fork) f.side = lean === "side" && x < 0 ? -1 : 1;
  f.actCancelled = penal ? 1 : 0;
  lockIn(w, f, link, was, a.green);
  const aim = bearing(f, goalOf(w, f));
  const turned = a.move === "free" && a.face === "arc" && Math.abs(wrap(aim - f.yaw)) > (a.arc ?? SYSTEM.lock.sideArc);
  f.actTurned = turned ? 1 : 0;
  if (a.cost) spend(f, a.cost);
  if (f.inv > 0 && f.st !== ST.enter) f.inv = Math.min(f.inv, R.wakeInvincibleAttack);
  if (a.move === "stop" || turned) {
    if (a.glide?.toward === "lever") {
      const b = toGoal(w, f);
      f.dirX = lx || lz ? lx : b.fx;
      f.dirZ = lx || lz ? lz : b.fz;
    }
    setState(f, ST.act);
    f.vy *= M.stopLift;
    if (a.face === "snap") f.yaw = aim;
    if (a.face === "lever") f.yaw = atan2(f.dirX, f.dirZ);
  } else if (f.st === ST.act) loosen(f);
  if (link === LINK.route || link === LINK.cut) emit(w, "cancel", f, link === LINK.cut ? 1 : 0, a.id);
  emit(w, a === spec(f).actions.super ? "super" : "charge", f, 0, a.id);
  return true;
}

function refill(w: World, f: Fighter, a: ActionDef): void {
  endAction(f);
  if (f.st === ST.act) loosen(f);
  load(w, f, a);
}

export const rebound = (w: World, f: Fighter, a: ActionDef): boolean => startAction(w, f, a, LINK.none, false, f.input.x, f.input.y);

function setOff(w: World, f: Fighter, d: MeleeDef): void {
  const t = bySlot(w, f.mark);
  f.mPace = t && limp(t) ? d.speed : clamp(d.brace ? 0 : f.vx * f.dirX + f.vz * f.dirZ, d.early, d.speed);
  f.mRan = 0;
  f.mAway = 0;
  f.mShun = 0;
  f.mCut = 0;
  f.mLift = 0;
}

function startMelee(w: World, f: Fighter, link: Link): void {
  const { melee, morph } = spec(f);
  const key = bladeOf(f, f.st === ST.dash || f.st === ST.dashEnd);
  const d: MeleeDef | ActionDef = key === "fly" ? morph!.arms.melee! : melee[key];
  if (isMelee(d)) rushIn(w, f, key, d, link);
  else startAction(w, f, d, link);
}

function rushIn(w: World, f: Fighter, key: string, d: MeleeDef, link: Link): void {
  const side = f.input.cmdX;
  const caught = f.mHits > 0;
  const was = held(f);
  endAction(f);
  f.mk = key;
  f.mSide = side;
  f.mPhase = 0;
  lockIn(w, f, link, was, d.green);
  if (link === LINK.route && caught) f.actTrack = 1;
  if (f.inv > 0) f.inv = Math.min(f.inv, R.wakeInvincibleAttack);
  setState(f, ST.act);
  const b = toGoal(w, f);
  f.yaw = atan2(b.fx, b.fz);
  f.vy = 0;
  if (link) emit(w, "cancel", f, 0, d.id);
  const { x, z } = goalOf(w, f);
  const way = f.yaw - side * swerve(d, len2(x - f.x, z - f.z));
  f.dirX = sin(way);
  f.dirZ = cos(way);
  setOff(w, f, d);
}

function fork(w: World, f: Fighter, b: Fork, x: number, y: number): void {
  const { to } = b;
  if (!isMelee(to)) {
    if (unloaded(f, to)) refill(w, f, to);
    else startAction(w, f, to, LINK.fork, false, x, y);
    return;
  }
  const side = x || (to.stages[0]!.path ? 0 : f.mk ? f.mSide : f.side);
  const caught = f.mHits > 0;
  const was = held(f);
  endAction(f);
  f.mk = b.key.slice(b.key.indexOf(".") + 1);
  f.mSide = side;
  lockIn(w, f, LINK.fork, was, to.green);
  if (caught) f.actTrack = 1;
  if (f.st !== ST.act) setState(f, ST.act);
  const base = toGoal(w, f);
  f.dirX = base.fx;
  f.dirZ = base.fz;
  setOff(w, f, to);
  if (charges(to)) {
    f.yaw = atan2(base.fx, base.fz);
    return;
  }
  enter(w, f, to, 0, PATH.trackWithin);
  emit(w, "charge", f, 1, to.id);
}

const NO_REFILL: ReadonlySet<string> = new Set(["spMelee", "chargeMelee"]);

export function tryBurst(w: World, f: Fighter): boolean {
  const b = SYSTEM.ex;
  if (w.halt > 0 || f.burstLeft > 0 || f.st === ST.dead || f.st === ST.enter) return false;
  const type = burstTypeOf(f);
  const escaping = isReacting(f);
  if (f.ex < 50 || (escaping && f.ex < type.escapeAt) || f.hp <= 0) return false;
  const full = f.ex >= 100;
  const base = full ? type.full : type.half;
  f.burstLeft = Math.round(base * (escaping ? b.escapeTimeRate : 1));
  f.boost = Math.min(SYSTEM.boostMax, f.boost + SYSTEM.boostMax * (full && !escaping ? type.boostFull : type.boostHalf));
  f.ex = 0;
  f.superUsed = 0;
  endAction(f);
  actionsOf(spec(f)).forEach((a, i) => {
    if (a?.ammo && a.weapon !== "melee" && !NO_REFILL.has(CARDS.get(a.id)!.weapon)) f.ammo[i] = a.ammo.max;
  });
  if (escaping) {
    f.inv = b.escapeInvincible;
    f.yellow = 0;
    f.hurt = "";
    f.corr = 0;
    f.taken = 0;
    f.downValue = 0;
    setState(f, ST.burst, b.escapeLock);
    f.vx = 0; f.vy = b.escapeLift; f.vz = 0;
  } else {
    f.inv = Math.max(f.inv, b.startLock);
    setState(f, ST.burst, b.startLock);
    f.vy = 0;
    for (const v of w.fighters) if (v.team !== f.team && v.lastHitBy === f.slot) hoist(w, f, v, b.startLock + b.foeHeld);
  }
  cutHoming(w, f);
  emit(w, "burst", f, full ? 1 : 0, type.key);
  if (!w.over) [w.halt, w.haltBy] = [b.halt, f.slot];
  return true;
}
const burstTypeOf = (f: Fighter) => BURSTS[f.burstType]!;

const PRESS: Partial<Record<Cmd, Button>> = { [CMD.main]: "main", [CMD.sub]: "sub", [CMD.spShot]: "spShot", [CMD.spMelee]: "spMelee", [CMD.melee]: "melee" };
const CHAIN = CMD.melee * 9 + 4;

function runNext(w: World, f: Fighter): void {
  if (!f.next || (!f.act && !f.mk)) return;
  const x = (Math.floor(f.next / 3) % 3) - 1;
  const y = (f.next % 3) - 1;
  const b = forkFor(f, PRESS[Math.floor(f.next / 9) as Cmd]!, x, y);
  if (!b || !forkOpen(f, b)) return;
  f.next = 0;
  fork(w, f, b, x, y);
}

function unleash(w: World, f: Fighter): void {
  const a = spec(f).actions.super;
  f.superUsed = 1;
  if (isMelee(a)) rushIn(w, f, "super", a, LINK.none);
  else startAction(w, f, a);
  const foe = bySlot(w, f.mark);
  if (foe) hoist(w, f, foe, (isMelee(a) ? arrival(a, len2(foe.x - f.x, foe.z - f.z), rushRate(f), a.speed) : firesAt(a)) + R.superHold);
}

function plan(f: Fighter, next: number): void {
  const { cmdX, cmdY, leanAge } = f.input;
  const led = Math.floor(f.next / 9) === Math.floor(next / 9) && f.next % 9 !== 4 && leanAge <= SYSTEM.input.leanBuffer;
  if (cmdX || cmdY || !led) f.next = next;
  noCmd(f);
}

const keepPress = (f: Fighter): void => void (f.input.cmdAge = 0);

function insteadOfPlanned(f: Fighter): void {
  keepPress(f);
  f.next = 0;
}

function beaten(w: World, f: Fighter): boolean {
  const foe = bySlot(w, f.mark);
  return foe !== undefined && floored(foe);
}

function aimsAtFallen(w: World, f: Fighter): boolean {
  if (striking(f)) return f.mark === f.target && beaten(w, f);
  const foe = bySlot(w, f.target);
  return foe !== undefined && !alive(foe) && w.fighters.some((o) => o.team !== f.team && alive(o));
}

function afterPlanned(w: World, f: Fighter): void {
  if (!missed(f) && (!meleeOf(f)?.auto || beaten(w, f))) keepPress(f);
}

const slipped = (f: Fighter, a: ActionDef): boolean => !f.rounds && (f.mk ? f.sf : f.af) <= SYSTEM.input.chord && joined(f.input, CARDS.get(a.id)!.weapon as Weapon);

function command(w: World, f: Fighter): void {
  const i = f.input;
  const cmd = i.cmd;
  if (cmd === CMD.none) return;
  if (cmd === CMD.burst) {
    if (f.burstLeft > 0) {
      if (!f.superUsed && !isReacting(f) && (isFree(f) || f.st === ST.act)) {
        noCmd(f);
        unleash(w, f);
      }
      return;
    }
    if (tryBurst(w, f)) noCmd(f);
    return;
  }
  const a = cmd === CMD.melee ? undefined : actionFor(f, cmd);
  const cut = a !== undefined && (cmd === CMD.chargeShot || cmd === CMD.chargeMelee);
  const early = f.st === ST.ukemi && f.sf < R.ukemi.lock;
  if (cut && (early || f.st === ST.land || f.st === ST.guard || f.st === ST.getUp)) {
    if (!cutOpen(f, a)) return;
    noCmd(f);
    if (f.st === ST.getUp) stand(w, f);
    startAction(w, f, a, LINK.cut);
    return;
  }
  const free = isFree(f);
  const acting = f.st === ST.act;
  if (f.st === ST.recoil && cmd !== CMD.step && cmd !== CMD.dash) return;
  if (!free && !acting && f.st !== ST.recoil) return;
  if (f.st === ST.step && f.sf < SYSTEM.input.stepHold) return;
  if (early) return;

  if (f.st === ST.morph && (cmd === CMD.morph || cmd === CMD.step || cmd === CMD.dash || cmd === CMD.jump || cmd === CMD.guard)) {
    if (cmd === CMD.dash) f.plunge = 1;
    if ((cmd === CMD.morph || cmd === CMD.step) && i.cmdY > 0 && !i.cmdX) f.veer = V.veer.frames;
    noCmd(f);
    return;
  }
  if (cmd === CMD.morph) {
    if (f.boost <= 0 || (acting && (fixed(f) || !routeOpen(f, "morph")))) return;
    noCmd(f);
    startMorph(w, f);
    return;
  }
  if (cmd === CMD.guard) {
    if (!free || f.guardCool > 0 || f.act) return;
    noCmd(f);
    endAction(f);
    setState(f, ST.guard, R.guardFrames);
    f.guardDrain = 0;
    f.guardGain = 0;
    const b = basis(w, f);
    f.yaw = atan2(b.fx, b.fz);
    f.vy = 0;
    return;
  }
  if (cmd === CMD.step) {
    if (f.boost <= 0 || fixed(f) || (acting && !isMeleeAct(f) && burstOf(f)?.shotStep !== true && !routeOpen(f, "step"))) return pass(i);
    if (stepShut(f, i.cmdX, i.cmdY)) {
      i.cmd = CMD.none;
      return pass(i);
    }
    if (f.st === ST.step && f.sf < T.repeatAfter) return;
    noCmd(f);
    startStep(w, f);
    return;
  }
  if (cmd === CMD.dash) {
    if (f.boost <= 0 || fixed(f)) return pass(i);
    noCmd(f);
    startDash(w, f);
    return;
  }
  if (cmd === CMD.jump) {
    if (f.boost <= 0 || (acting && (fixed(f) || !routeOpen(f, "jump")))) return pass(i);
    if (f.st === ST.dash && f.sf < SYSTEM.input.dashHold) return;
    noCmd(f);
    startJump(w, f);
    return;
  }
  const busy = f.act !== null || f.mk !== "";
  const press = busy ? PRESS[cmd] : undefined;
  const b = press && forkFor(f, press, i.cmdX, i.cmdY);
  if (b && forkLive(f, b)) return plan(f, cmd * 9 + (i.cmdX + 1) * 3 + i.cmdY + 1);
  if (cmd === CMD.melee) {
    const key = bladeOf(f, false);
    const to: MoveKey = `melee.${key}`;
    if (aimsAtFallen(w, f)) return;
    const still = stays(meleeOf(f), f.mk, f.mStage, key as MeleeKey);
    if (f.mk && !missed(f) && (still || !routeLive(f, to))) return f.mStage + 1 < meleeOf(f)!.stages.length && !beaten(w, f) ? plan(f, CHAIN) : afterPlanned(w, f);
    if (busy && (still || !canCancel(f, cmd, to))) return striking(f) && !missed(f) ? insteadOfPlanned(f) : undefined;
    noCmd(f);
    startMelee(w, f, busy ? LINK.route : LINK.none);
    return;
  }
  if (!a) {
    noCmd(f);
    return;
  }
  const spent = unloaded(f, a);
  const slip = busy && !cut && slipped(f, a);
  const to = CARDS.get(a.id)!.key as MoveKey;
  const open = !busy || slip || (cut ? cutOpen(f, a) : canCancel(f, cmd, to));
  if (!open && !(spent && f.act && ammoSlot(f.act) === ammoSlot(a) && emptied(f.act, f.af))) {
    if (cut || fixed(f) || !striking(f)) return;
    return routeLive(f, to) ? insteadOfPlanned(f) : afterPlanned(w, f);
  }
  if (spent) {
    noCmd(f);
    refill(w, f, a);
    return;
  }
  if (slip) f.boost = Math.min(SYSTEM.boostMax, f.boost + (f.act?.cost ?? 0));
  const thin = busy && !slip && !cut && cmd !== CMD.main && a.weapon === "shot" && f.burstLeft === 0 && !a.spawns?.every((s) => s.shot.kind === "drone");
  noCmd(f);
  startAction(w, f, a, busy && !slip ? (cut ? LINK.cut : LINK.route) : LINK.none, thin);
}

function roomBefore(f: Fighter, t: Fighter | undefined, x: number, z: number, wide: number): number {
  if (!t || !alive(t)) return Infinity;
  const [dx, dz] = [t.x - f.x, t.z - f.z];
  const along = dx * x + dz * z;
  return along > 0 && Math.abs(dx * z - dz * x) < wide ? along : Infinity;
}

function levelAhead(w: World, f: Fighter, t: Fighter, x: number, z: number): number {
  const { radius, vault } = SYSTEM.body;
  const far = 2 * radius + len2(f.vx, f.vz);
  return Math.max(t.y, groundAt(w.stage, f.x + x * far, f.z + z * far, f.y + vault));
}

function slowly(f: Fighter, [vx, vz]: readonly [number, number], dx: number, dz: number, stop: number): void {
  const v = len2(vx, vz);
  if (v < 0.01) return;
  const [x, z] = [vx / v, vz / v];
  const lack = Math.min(v - RUSH.brake, dx * x + dz * z - stop) - f.vx * x - f.vz * z;
  if (lack <= 0) return;
  f.vx += x * lack;
  f.vz += z * lack;
}

const straight = (): number => 0;

function chase(w: World, f: Fighter, speed: number, bend: number, hold = 0, led = true, veer: (far: number) => number = straight): number {
  const t = bySlot(w, f.mark);
  const homing = f.actTrack > 0 && led;
  let ty = led || !f.actTrack ? 0 : f.vy;
  let dist = 999;
  if (t && alive(t)) {
    const dx = t.x - f.x;
    const dz = t.z - f.z;
    dist = len2(dx, dz);
    if (homing) {
      f.yaw = turnTo(f.yaw, atan2(dx, dz), bend);
      const way = f.yaw + veer(dist);
      f.dirX = sin(way);
      f.dirZ = cos(way);
      ty = clamp(t.vy + (levelAhead(w, f, t, f.dirX, f.dirZ) - f.y) * RUSH.climb, -speed * RUSH.climbMax, speed * RUSH.climbMax);
    }
  }
  if (!homing) f.yaw = turnTo(f.yaw, atan2(f.dirX, f.dirZ), Math.max(bend, SWING.turn));
  const v = Math.min(speed, Math.max(0, (homing ? dist : roomBefore(f, t, f.dirX, f.dirZ, hold)) - hold));
  f.vx = f.dirX * v;
  f.vz = f.dirZ * v;
  f.vy = ty;
  if (ty > 0.02) f.grounded = 0;
  return dist;
}

const climbsBy = (f: Fighter, s: MeleeStage): number => (s.path ? PATH.trackHeight : SYSTEM.melee.bladeTall + SWING.climbMax * (strikesIn(f, s) - 1));

function inReach(w: World, f: Fighter, d: MeleeDef, scale: number): boolean {
  const t = bySlot(w, f.mark);
  return t !== undefined && alive(t) && Math.abs(t.y - f.y) < climbsBy(f, d.stages[0]!) && len2(t.x - f.x - f.vx, t.z - f.z - f.vz) <= windup(d, f.mPace) * scale;
}

function fleeing(w: World, f: Fighter): number {
  const t = bySlot(w, f.mark);
  if (!t || !limp(t)) return 0;
  const [dx, dz] = [t.x - f.x, t.z - f.z];
  return Math.max(0, (t.vx * dx + t.vz * dz) / Math.max(1, len2(dx, dz)));
}

function short(w: World, f: Fighter): number {
  const t = bySlot(w, f.mark);
  const v = len2(f.vx, f.vz);
  return t && limp(t) && v >= 0.1 ? clamp((roomBefore(f, t, f.vx / v, f.vz / v, G.foe.stop) - G.foe.stop) / v, 0, 1) : 1;
}

const tail = (f: Fighter, s: MeleeStage, at: number): MeleeStage => (s.hits && (f.mHits === s.hits - 1 || f.af + s.every! >= at + s.active) ? { ...s, ...s.end } : s);

export function glideOf(d: MeleeDef, pace: number, along: number): number {
  const far = windup(d, pace);
  return along > 0 ? clamp(along, d.hold, far) : far;
}

function onward(w: World, f: Fighter, d: MeleeDef): number {
  const t = bySlot(w, f.mark) ?? f;
  return Math.max(d.hold, roomAhead(w, f, glideOf(d, f.mPace, (t.x - f.x) * sin(f.yaw) + (t.z - f.z) * cos(f.yaw))));
}

function enter(w: World, f: Fighter, d: MeleeDef, stage: number, near: number): void {
  const { path, start } = d.stages[stage]!;
  f.mPhase = 1;
  f.mStage = stage;
  f.af = 0;
  f.mHits = 0;
  f.actSent = f.sent;
  spend(f, B.meleeSwing);
  const t = bySlot(w, f.mark);
  if (t?.gripBy !== f.slot) {
    if (t && f.actTrack && alive(t) && (!path || (len2(t.x - f.x, t.z - f.z) <= near && Math.abs(t.y - f.y) < PATH.trackHeight))) see(f, t);
    else {
      f.actTrack = 0;
      lookAhead(f, stage || !charges(d) ? d.hold + SWING.missAhead * start : onward(w, f, d));
    }
  }
  if (path && !d.stages[stage - 1]?.path) f.mTurn = atan2(f.x - f.aimX, f.z - f.aimZ);
  f.mSide ||= path ? openSide(w, f) : 1;
}

const ONWARD: ReadonlySet<PathKind> = new Set<PathKind>(["through", "over", "carry"]);
const fade = (k: number): number => 1 - k * k * (3 - 2 * k);
const ease = (k: number): number => (1 - k) * (1 - k);
const steady = (k: number): number => 1 - k;
const settling = (f: Fighter, way: PathKind): ((k: number) => number) => (f.mStage ? fade : ONWARD.has(way) ? steady : ease);

function ride(w: World, f: Fighter, d: MeleeDef, whole: Leg, at: number, past: number): void {
  const s = d.stages[f.mStage]!;
  const t = bySlot(w, f.mark);
  const loose = spilled(w, f);
  const freed = f.af > at || loose ? whole.freed : undefined;
  const leg = freed ?? whole;
  if (freed && f.af === at + 1) {
    if (t) see(f, t);
    f.mTurn = atan2(f.x - f.aimX, f.z - f.aimZ);
    f.mShun = 0;
    f.mCut = 0;
    f.mLift = 0;
  }
  const clock = (k: number): number => (k < at ? ((k - at) * s.start) / at : ((k - at) * leaveOf(s)) / (past - at));
  const whirl = spinOf(w, f);
  f.yaw = wrap(f.yaw + whirl);
  const until = loose ? at : leg.last ? Infinity : past;
  if (f.af > until || leg.hit + clock(f.af) >= leg.rows.at(-1)![0]) {
    drag(f, SYSTEM.melee.brake);
    const { gravity, sink } = climbOf(spec(f), f.mode);
    f.vy = f.grounded ? 0 : leg.last ? Math.max(-sink, f.vy - gravity) : f.vy * SYSTEM.melee.sink;
    return;
  }
  if (f.af <= at && f.actTrack && t && alive(t) && t.gripBy !== f.slot) see(f, t);
  if (loose) f.mTurn = atan2(f.x - f.aimX, f.z - f.aimZ);
  const now = spotAt(w, f, leg, clock(f.af));
  steer(w, f, leg, clock(f.af + 1));
  const next = spotAt(w, f, leg, clock(f.af + 1));
  const left = settling(f, s.path!.way);
  const pushing = s.path!.way === "carry" && !s.grip;
  const keep = f.af < at ? left((f.af + 1) / at) / left(f.af / at) : pushing ? 1 : PATH.keep;
  const was = [f.vx, f.vz] as const;
  f.vx = next.x + (f.x - now.x) * keep - f.x;
  f.vz = next.z + (f.z - now.z) * keep - f.z;
  if (!f.mStage && f.af < at) {
    const goal = spotAt(w, f, leg, 0);
    slowly(f, was, goal.x - f.x, goal.z - f.z, 0);
  }
  f.vy = clamp(next.y + (f.y - now.y) * keep - f.y, -PATH.climbMax, PATH.climbMax);
  const [v, most] = [len2(f.vx, f.vz), d.pace * PATH.overspeed];
  if (v > most) drag(f, most / v);
  for (let i = 0, n = strideOf(w, f); n > most && i < PATH.halvings; i++, n = strideOf(w, f)) drag(f, most / n);
  if (f.vy > 0.02) f.grounded = 0;
  if (whirl) return;
  const ahead = holds(w, f) || (f.af > at && ONWARD.has(s.path!.way));
  const [dx, dz] = ahead ? [f.vx, f.vz] : [f.aimX - f.x, f.aimZ - f.z];
  if (len2(dx, dz) <= (ahead ? 1 : PATH.faceFrom)) return;
  const to = atan2(dx, dz);
  const due = Math.min(at, ...(s.spawns ?? []).map((q) => at + q.at).filter((k) => k >= f.af));
  f.yaw = turnTo(f.yaw, to, f.af > at ? PATH.turn : Math.max(PATH.turn, Math.abs(wrap(to - f.yaw)) / (due - f.af + 1)));
}

export const runOf = (f: Fighter, d: MeleeDef, far: number): number => (far - windup(d)) * (burstOf(f)?.chase ?? 1) + f.mAway;

function brace(w: World, f: Fighter): void {
  const { fx, fz } = toGoal(w, f);
  f.dirX = fx;
  f.dirZ = fz;
  f.yaw = turnTo(f.yaw, atan2(fx, fz), M.stopTurn);
  drag(f, SYSTEM.melee.brake);
  f.vy *= SYSTEM.melee.sink;
}

function ahead(w: World, f: Fighter): boolean {
  const t = bySlot(w, f.mark);
  return t !== undefined && Math.abs(wrap(atan2(t.x - f.x, t.z - f.z) - atan2(f.dirX, f.dirZ))) <= RUSH.frontCone * DEG;
}

function updateMelee(w: World, f: Fighter, hits: Hit[]): void {
  const d = meleeOf(f)!;
  const scale = spec(f).modes[f.mode]!.reach ?? 1;
  f.af++;
  if (f.mPhase === 0) {
    if (f.af === 1) emit(w, d === spec(f).actions.super ? "super" : "charge", f, 1, d.id);
    const waits = d.brace ?? 0;
    if (f.af <= waits) return brace(w, f);
    const rate = rushRate(f);
    f.mAway += fleeing(w, f) / rate;
    const left = runOf(f, d, d.track) - f.mRan;
    const led = left > 0;
    if (f.boost > 0) spend(f, B.meleeRushDrain);
    const [t, was] = [bySlot(w, f.mark), [f.vx, f.vz] as const];
    chase(w, f, f.mPace * rate, d.bend, d.hold * scale, led, (far) => -f.mSide * swerve(d, Math.min(far, d.hold + left)));
    if (t) slowly(f, was, t.x - f.x, t.z - f.z, G.foe.stop);
    f.mRan += f.mPace * (f.dirX * sin(f.yaw) + f.dirZ * cos(f.yaw));
    f.mPace = Math.min(d.speed, f.mPace + gainOf(d));
    const met = inReach(w, f, d, scale) && (led || ahead(w, f));
    if (f.af >= 2 && (met || (f.actTrack ? f.mRan >= runOf(f, d, d.stretch) : f.af - waits >= RUSH.noTargetFrames))) {
      if (charges(d) && !met) f.actTrack = 0;
      enter(w, f, d, 0, charges(d) ? Infinity : PATH.trackWithin);
      f.vy *= RUSH.climbKeep;
    }
    return;
  }
  const s = d.stages[f.mStage]!;
  const { at, past, end } = beat(f);
  if (s.reach > 0 && f.af === Math.max(1, at - SWING.warn)) emit(w, "swing", f, at - f.af, d.id);
  const leg = legOf(d, f.mStage);
  if (leg) ride(w, f, d, leg, at, past);
  else lunge(w, f, d, s, scale, at, past);
  for (const q of s.spawns ?? []) if (f.af === at + q.at) fire(w, f, q, d.id, 1, goalOf(w, f));
  if (s.reach > 0 && f.af >= at && f.af < at + s.active && (s.hits ? (f.af - at) % (s.every ?? 99) === 0 && f.mHits < s.hits : f.mHits === 0)) {
    const from = s.far ? { x: f.aimX, y: f.aimY, z: f.aimZ, yaw: atan2(f.aimX - f.x, f.aimZ - f.z) } : f;
    if (f.af === at || s.hits) cleave(w, from, s, { by: f.slot, source: d.id }, scale);
    if (swingHit(w, from, f, tail(f, s, at), hits, hefty(f), d.id, scale, s.far)) f.mHits++;
  }
  if (f.af >= past && (d.auto || f.next === CHAIN) && f.mHits > 0 && f.mStage + 1 < d.stages.length && !beaten(w, f)) {
    f.actTrack = 1;
    f.next = 0;
    enter(w, f, d, f.mStage + 1, PATH.trackWithin);
  } else if (f.af >= end) {
    endAction(f);
    toFree(f);
  }
}

function lunge(w: World, f: Fighter, d: MeleeDef, s: MeleeStage, scale: number, at: number, past: number): void {
  if (f.af >= past) {
    drag(f, SYSTEM.melee.brake);
    f.vy *= SYSTEM.melee.sink;
    return;
  }
  const every = s.every ?? 0;
  const due = f.af < at ? at : at + (Math.floor((f.af - at) / every) + 1) * every;
  if (f.af >= at && !(s.hits && f.mHits > 0 && f.mHits < s.hits && due < at + s.active)) {
    drag(f, SWING.drag);
    f.vy *= SWING.sink;
    return;
  }
  const t = bySlot(w, f.mark);
  const foe = t && f.actTrack && alive(t) ? t : undefined;
  const [dx, dz] = foe ? [foe.x - f.x, foe.z - f.z] : [f.aimX - f.x, f.aimZ - f.z];
  const gap = len2(dx, dz);
  if (foe) f.yaw = turnTo(f.yaw, atan2(dx, dz), SWING.turn);
  const flown = foe && gap > 0 ? (foe.vx * dx + foe.vz * dz) / gap : 0;
  const step = (2 * (gap - d.hold * scale)) / Math.max(2, due - f.af + 2);
  const push = s.lunge * SWING.lunge;
  const most = foe && limp(foe) ? push + Math.max(0, flown) : Math.min(push, len2(f.vx, f.vz) + SWING.speedGain);
  const close = clamp(step + flown, foe ? -SWING.backSpeed : 0, most);
  const was = [f.vx, f.vz] as const;
  const way = f.yaw - (foe && !f.mStage && f.af < at ? f.mSide * swerve(d, gap) : 0);
  f.vx = sin(way) * close;
  f.vz = cos(way) * close;
  if (f.af < at) slowly(f, was, dx, dz, G.foe.stop);
  f.vy = foe ? clamp(foe.vy + (levelAhead(w, f, foe, sin(f.yaw), cos(f.yaw)) - f.y) * SWING.climb, -SWING.climbMax, SWING.climbMax) : 0;
  if (f.vy > 0.02) f.grounded = 0;
}

function again(w: World, f: Fighter, a: ActionDef): boolean {
  const r = a.loop!;
  const c = CARDS.get(a.id)!;
  const button = c.weapon === "branch" ? c.forks[0]!.press : (c.weapon as Weapon);
  const mashed = PRESS[f.input.cmd] === button;
  if ((!mashed && !gripped(f.input.btn, button) && f.rounds + 1 >= (r.least ?? 1)) || (r.max !== undefined && f.rounds + 1 >= r.max)) return false;
  if (actionsOf(spec(f))[c.slot]?.ammo) {
    if (f.ammo[c.slot]! < 1) return false;
    f.ammo[c.slot]!--;
  }
  if (r.swap) f.side = -f.side;
  f.red = lockOn(w, f, bySlot(w, f.mark)).red ? 1 : 0;
  f.actTrack = f.red;
  f.rounds++;
  return true;
}

function reform(w: World, f: Fighter, a: ActionDef): void {
  const q = a.mode!;
  const form = formAfter(a, f.mode);
  if (form === f.mode && q.set === undefined) return;
  f.modeLeft = (q.frames ?? 0) * (q.release ? f.mode : 1);
  f.mode = form;
  emit(w, "mode", f, form);
}

function recoil(f: Fighter, kick: number, yaw: number): void {
  f.kickX -= sin(yaw) * kick;
  f.kickZ -= cos(yaw) * kick;
}

function landingSpot(w: World, f: Fighter, a: ActionDef, now: Leaping): Spot {
  const foe = f.actTrack ? bySlot(w, f.mark) : undefined;
  return foe && limpOrLying(foe) ? drop(w, foe, leapFrames(a, 0, f.y - groundAt(w.stage, foe.x, foe.z, foe.y), now)) : goalOf(w, f);
}

export function leapPace(w: World, f: Fighter, a: ActionDef, now: Leaping): [rate: number, share: number] {
  const rate = speedRate(f) * (f.mHits > 0 ? DIVE.afterHit : 1);
  const spot = landingSpot(w, f, a, now);
  const [dx, dz, gap] = [spot.x - f.x, spot.z - f.z, a.dive!.gap ?? DIVE.gap];
  const [ahead, aside] = [dx * f.dirX + dz * f.dirZ, Math.abs(dx * f.dirZ - dz * f.dirX)];
  if (a.glide?.toward === "lever" && (ahead < 0 || aside > gap)) return [rate, 1];
  return [rate, leapShare(a, now, ahead - gap, f.y - spot.y, rate)];
}

function leap(w: World, f: Fighter, a: ActionDef, was: number): void {
  const foe = bySlot(w, f.mark);
  if (f.actTrack && !(foe && limpOrLying(foe))) {
    if (foe) see(f, foe);
    f.actTrack = 0;
  }
  const now = { at: f.af - 1, vy: f.vy };
  if (a.glide?.toward !== "lever" && (f.actTrack || was < (a.glide ?? a.dive!).from)) {
    const { x, z } = landingSpot(w, f, a, now);
    const b = facing(f, x, z);
    f.dirX = b.fx;
    f.dirZ = b.fz;
  }
  const [rate, share] = leapPace(w, f, a, now);
  const v = leapStep(a, now, share) * rate;
  f.vx = f.dirX * v;
  f.vz = f.dirZ * v;
  f.vy = now.vy;
  f.yaw = atan2(f.dirX, f.dirZ);
  f.grounded = 0;
}

const hurried = (f: Fighter, a: ActionDef, was: number): boolean => f.burstLeft > 0 && was < a.start && was > 0 && was % SYSTEM.ex.quickenEvery === 0 && !a.noDash;

function sweep(w: World, f: Fighter, a: ActionDef, blow: MeleeStage, was: number): void {
  const from = Math.max(1, blow.start - SWING.warn);
  const every = blow.every ?? Infinity;
  const turn = (af: number): number => Math.floor((af - from) / every);
  if (f.af < from || f.af >= from + blow.active || (was >= from && turn(f.af) === turn(was))) return;
  const lands = blow.start + (turn(f.af) && turn(f.af) * every);
  let left = 0;
  for (let af = f.af; af < lands; left++) af += hurried(f, a, af) ? 2 : 1;
  emit(w, "swing", f, left, a.id);
}

function updateAction(w: World, f: Fighter, hits: Hit[]): void {
  const a = f.act!;
  const was = f.af;
  const quick = hurried(f, a, was);
  f.af += quick ? 2 : 1;
  const begins = f.af >= a.start && was < a.start;
  const slot = ammoSlot(a);
  if (!f.rounds && was < opens(a) && f.af >= opens(a) && actionsOf(spec(f))[slot]?.ammo) f.ammo[slot]!--;
  if (a.loop && f.af >= a.loop.to && was < a.loop.to && again(w, f, a)) f.af = a.loop.from;
  const d = a.dive;
  const diving = d !== undefined && was === d.from + 1;
  if (diving) f.af = f.grounded ? a.total - landingFrames(f) : f.sf < DIVE.maxFrames ? was : a.total;
  if (a.evade && f.af >= a.evade.from && f.af <= a.evade.to) cutHoming(w, f);
  const still = steadiesAt(a);
  const foe = f.actTrack && was < still && f.af >= still ? bySlot(w, f.mark) : undefined;
  if (foe && alive(foe)) see(f, foe);
  for (const s of a.spawns ?? []) {
    if (f.af === s.at || (quick && f.af === s.at + 1)) {
      if (a.rehome) f.actTrack = f.red;
      const g = goalOf(w, f);
      if (a.face === "follow" && g.slot >= 0) f.yaw = bearing(f, g);
      fire(w, f, s, a.id, f.actCancelled ? SYSTEM.damage.cancelRate : 1, g);
      if (s === a.spawns![0]) {
        const live = goalOf(w, f, false);
        echo(w, f, a.id, live);
        relay(w, f, a.id, live);
      }
      if (a.kick && s.at !== a.spawns![a.spawns!.indexOf(s) - 1]?.at) recoil(f, a.kick, s.nose === undefined && g.slot >= 0 ? bearing(f, g) : f.yaw);
    }
  }
  if (begins && (a.assist || !a.spawns?.length)) {
    const g = goalOf(w, f);
    if (a.assist) callAssists(w, f, a.id, a.assist, g, a.join);
    relay(w, f, a.id, g);
  }
  if (begins) regain(f, CARDS.get(a.id)!.key as MoveKey);
  if (a.mode && begins) reform(w, f, a);
  if (a.aid && begins) {
    const m = allyOf(w, f);
    if (m && alive(m)) {
      m.boost = Math.min(SYSTEM.boostMax, m.boost + SYSTEM.boostMax * a.aid.boost);
      actionsOf(spec(m)).forEach((q, i) => {
        if (q?.ammo) m.ammo[i] = Math.min(q.ammo.max, m.ammo[i]! + (CARDS.get(q.id)!.weapon === "main" ? a.aid!.ammo : 1));
      });
      emit(w, "tow", f, 2, "", m.slot);
      emit(w, "mode", m, 0, "aid");
    }
  }
  if (a.tow && f.af === a.start) {
    const m = allyOf(w, f);
    if (m && isReacting(m) && !m.yellow) {
      const dx = f.x - m.x;
      const dz = f.z - m.z;
      const d = Math.max(1, len2(dx, dz));
      const T = SYSTEM.tow;
      const pull = Math.min(T.reach, Math.max(0, d - T.stop));
      m.vx = (dx / d) * pull * T.speed;
      m.vz = (dz / d) * pull * T.speed;
      m.vy = T.lift;
      m.grounded = 0;
      m.stop = 0;
      f.dirX = 0;
      f.dirZ = 0;
      emit(w, "tow", f, 1, "", m.slot);
    } else if (m && alive(m)) emit(w, "tow", f, 0, "", m.slot);
  }
  const blow = a.blow;
  const most = blow?.hits ?? 1;
  const slam = d !== undefined && f.grounded === 1 && (diving || (was > d.from + 1 && len2(f.vx, f.vz) > DIVE.slamSpeed));
  if (blow && f.mHits < most) sweep(w, f, a, blow, was);
  if (blow && f.mHits < most && (slam || (f.af >= blow.start && f.af < blow.start + blow.active && (!blow.hits || (f.af - blow.start) % (blow.every ?? 99) === 0)))) {
    if ((slam && diving) || blow.hits || was < blow.start) cleave(w, f, blow, { by: f.slot, source: a.id });
    if (swingHit(w, f, f, tail(f, blow, blow.start), hits, true, a.id)) {
      f.mHits++;
      if (blow.hits) f.actTrack = 1;
    }
  }
  const stopped = a.move === "stop" || f.actTurned === 1;
  if (stopped && f.st === ST.act) {
    const mark = goalOf(w, f);
    const aim = mark.slot >= 0 ? bearing(f, mark) : f.yaw;
    const g = a.glide;
    const struck = blow !== undefined && f.mHits >= most;
    if (d && f.af <= d.from + 1 && (f.af < d.from ? g !== undefined : !f.grounded)) leap(w, f, a, was);
    else if (g && (!struck || g.from > blow.start) && f.af >= g.from && f.af <= g.to) {
      if (g.toward === "ally") {
        const m = allyOf(w, f);
        if (m && alive(m) && !(f.dirX === 0 && f.dirZ === 0)) {
          const dx = m.x - f.x;
          const dy = m.y - f.y;
          const dz = m.z - f.z;
          const d = Math.max(0.01, len3(dx, dy, dz));
          const v = d < G.ally.stop ? 0 : g.speed;
          f.vx = (dx / d) * v;
          f.vz = (dz / d) * v;
          f.vy = (dy / d) * v + g.lift;
          f.yaw = atan2(dx, dz);
          f.grounded = 0;
        } else if (!m) {
          const [lx, lz] = lever(w, f);
          f.vx = lx * g.speed;
          f.vz = lz * g.speed;
        }
      } else if (g.toward === "lever" || g.toward === "away") {
        const k = (f.af - g.from) / (g.to - g.from);
        const v = g.speed * speedRate(f) * (1 - k * k * G.fade);
        const away = g.toward === "away";
        f.vx = (away ? -sin(aim) : f.dirX) * v;
        f.vz = (away ? -cos(aim) : f.dirZ) * v;
        f.vy = g.lift * (1 - k);
        if (g.lift) f.grounded = 0;
        if (away || a.face === "follow") f.yaw = turnTo(f.yaw, aim, G.turn);
      } else {
        if (f.af === g.from) {
          const b = toGoal(w, f);
          f.dirX = b.fx;
          f.dirZ = b.fz;
          f.yaw = atan2(b.fx, b.fz);
        }
        const rise = f.vy;
        const v = g.speed * speedRate(f);
        const upon = f.actTrack === 1 && len2(mark.x - f.x, mark.z - f.z) <= G.foe.stop;
        chase(w, f, v, upon ? G.turn : blow?.hits && f.mHits > 0 ? SWING.turn : g.bend ?? G.bend);
        const ahead = f.actTrack ? (mark.x - f.x) * f.dirX + (mark.z - f.z) * f.dirZ : roomBefore(f, bySlot(w, f.mark), f.dirX, f.dirZ, G.foe.stop);
        drag(f, clamp((ahead - G.foe.stop) / v, upon && blow && f.af < blow.start ? 0 : G.foe.brake, 1));
        if (g.lift) {
          const k = (f.af - g.from) / (g.to - g.from);
          const top = v * RUSH.climbMax;
          f.vy = !f.actTrack ? g.lift * (1 - k * G.leap) : clamp((mark.y - f.y) / (g.to - f.af + 1), -top, top) + (g.lift * G.leap * (1 - k)) / 2;
          f.grounded = 0;
        } else if (!f.actTrack) f.vy = rise * G.float;
      }
    } else {
      const slip = 1 - M.stopGrip / SLIDES[a.slip ?? M.stopSlip].coast;
      drag(f, Math.min(struck ? SYSTEM.melee.brake : slip, short(w, f)));
      const left = a.start - M.toGround.ahead - f.af;
      if (a.ground && !f.grounded && (left < 0 || !g)) f.vy = Math.max(-Math.max(M.toGround.sink, left > 0 ? (f.y - groundAt(w.stage, f.x, f.z, f.y)) / left : 0), f.vy - M.toGround.gravity);
      else f.vy *= M.stopSink;
      if ((a.face === "follow" || f.actTurned) && f.af <= a.start) f.yaw = turnTo(f.yaw, aim, M.stopTurn);
    }
    if (!f.grounded) spend(f, B.stopActionDrain);
  }
  if (f.af >= a.total || (f.parting && f.af >= firesAt(a))) {
    const back = f.st === ST.act;
    endAction(f);
    if (back) toFree(f);
  }
}

function updateBody(w: World, f: Fighter): void {
  const m = spec(f);
  const g = legs(f);
  const i = f.input;
  const rate = speedRate(f);
  const [lx, lz] = lever(w, f);
  const steered = lx !== 0 || lz !== 0;
  const holdJump = (i.btn & BTN.jump) !== 0;
  f.sf++;
  switch (f.st) {
    case ST.ground: {
      f.boost = SYSTEM.boostMax;
      f.skips = m.skip?.times ?? 0;
      const v = g.walk * rate;
      const grip = f.stepRest > 0 && !steered ? T.endLoss / g.ride : M.walkGrip;
      f.vx += (lx * v - f.vx) * grip;
      f.vz += (lz * v - f.vz) * grip;
      if (steered) f.yaw = turnTo(f.yaw, atan2(lx, lz), g.turn * M.walkTurn);
      break;
    }
    case ST.rise: {
      if (f.hop === HOP.low && f.sf <= SYSTEM.input.lowHopUndo && !steered) f.hop = HOP.high;
      const { rise, kick } = climbOf(m, f.mode);
      f.vy = brim(f, f.vy + (rise * rate * (f.hop === HOP.low ? g.low : 1) - f.vy) * kick);
      soar(f, g, lx, lz, rate);
      if (steered) f.yaw = turnTo(f.yaw, atan2(lx, lz), g.turn);
      spend(f, SYSTEM.boostMax / B.riseFrames);
      if ((!holdJump && f.sf > M.riseMin) || f.boost <= 0) setState(f, ST.fall);
      break;
    }
    case ST.fall: {
      const { gravity, sink } = climbOf(m, f.mode);
      f.vy = f.vy > 0 ? brim(f, f.vy - L.releaseLoss) : Math.max(-sink, f.vy - gravity);
      soar(f, g, lx, lz, rate);
      break;
    }
    case ST.dash: {
      if (steered) {
        const a = turnTo(atan2(f.dirX, f.dirZ), atan2(lx, lz), g.veer);
        f.dirX = sin(a);
        f.dirZ = cos(a);
        f.yaw = a;
      }
      const v = dashSpeed(g, f.sf) * rate * (f.rainbow ? B.backDash.speed : 1);
      f.vx = f.dirX * v;
      f.vz = f.dirZ * v;
      f.vy = m.crawler ? (f.grounded ? 0 : Math.max(M.crawl.terminal, f.vy - M.crawl.gravity)) : f.sf < M.dashLiftFrames ? M.dashLift : 0;
      const hold = steered || holdJump;
      if (f.sf > B.cruiseStart) spend(f, B.cruisePerFrame);
      if ((f.sf >= M.dashMin && !hold) || (f.boost <= 0 && f.sf > B.cruiseStart)) {
        if (f.grounded) setState(f, ST.slide, M.slideFrames);
        else setState(f, ST.dashEnd, M.dashEnd);
      }
      break;
    }
    case ST.morph: {
      const q = m.morph!;
      const a = f.act;
      if (f.veer > 0) {
        f.veer--;
        const b = basis(w, f);
        f.yaw = turnTo(f.yaw, atan2(b.fx, b.fz), V.veer.turn);
      } else if (steered) f.yaw = turnTo(f.yaw, atan2(lx, lz), q.turn);
      const k = clamp(1 - f.sf / V.burstFade, 0, 1);
      const v = (q.speed + (q.burst - q.speed) * k * (2 - k)) * rate * (a?.pace ?? 1);
      if (!holdJump) f.plunge = 0;
      const climb = !holdJump ? 0 : f.plunge ? -q.dive : q.climb;
      f.vx = sin(f.yaw) * v;
      f.vz = cos(f.yaw) * v;
      f.vy += (climb * rate - f.vy) * V.climbGrip;
      spend(f, q.drain);
      if ((f.sf >= V.minFrames && !holdJump && i.still > V.exitRest) || f.boost <= 0) setState(f, ST.dashEnd, q.slide);
      break;
    }
    case ST.dashEnd: {
      drag(f, halting(g, f.sf, f.sd));
      f.vy = -M.dashEndSink * f.sf;
      if (f.sf >= f.sd) setState(f, ST.fall);
      break;
    }
    case ST.slide: {
      drag(f, halting(g, f.sf, f.sd));
      if (f.sf >= f.sd) {
        if (f.boost <= 0) touchDown(w, f);
        else toFree(f);
      }
      break;
    }
    case ST.step: {
      const left = stepLeft(f);
      const v = stepSpeed(g, f.stepRun, f.stepKick);
      if (f.stepRun >= T.distance * g.stride) spend(f, B.cruisePerFrame);
      f.stepRun += v;
      f.vx = f.dirX * v * stride(f);
      f.vz = f.dirZ * v * stride(f);
      f.vy = 0;
      if (f.cut > 0) {
        f.cut--;
        cutHoming(w, f);
      }
      if (left <= v * 1.5) {
        if (f.grounded && f.boost > 0) toFree(f);
        else if (f.grounded) {
          f.vy = T.emptyLift;
          f.grounded = 0;
          setState(f, ST.fall);
        } else setState(f, ST.stepEnd, T.end);
      }
      break;
    }
    case ST.stepEnd: {
      drag(f, 1 - T.endLoss / g.ride);
      f.vy = -T.sink * f.sf;
      if (f.sf >= f.sd) setState(f, ST.fall);
      break;
    }
    case ST.land: {
      drag(f, 1 - I.lose.land);
      f.vy = 0;
      if (f.sf >= f.sd) {
        f.boost = SYSTEM.boostMax;
        f.airborneOver = 0;
        setState(f, ST.ground);
      }
      break;
    }
    case ST.guard: {
      drag(f, D.guard);
      f.vy *= S.guard;
      const active = f.sf < f.sd - R.guardEnd;
      if (active && f.sf >= f.sd - R.guardEnd - 1 && i.y > 0 && f.boost > 0 && f.guardDrain < B.guardHoldMax) {
        f.sd++;
        f.guardDrain += B.guardDrain;
        spend(f, B.guardDrain);
      }
      if (f.sf >= f.sd) toFree(f);
      break;
    }
    case ST.guardHit: {
      drag(f, D.guardHit);
      f.vy = 0;
      if (f.sf >= f.sd) toFree(f);
      break;
    }
    case ST.recoil:
    case ST.burst: {
      drag(f, D.recoil);
      f.vy *= S.recoil;
      if (f.sf >= f.sd) toFree(f);
      break;
    }
    case ST.stagger:
    case ST.stun: {
      flail(f);
      if (f.sf < f.sd) break;
      if (collapses(f.hurt)) {
        if (f.grounded) lie(w, f);
        else toss(w, f, "dust", 0, 0, 0);
        break;
      }
      f.boost = Math.max(f.boost, B.staggerFloor);
      toFree(f);
      break;
    }
    case ST.knock: {
      flail(f);
      if (f.rouse > 0 && rouseIn(f) === 0) recover(w, f);
      break;
    }
    case ST.ukemi: {
      const q = f.ukemi >= UKEMI.slide ? R.ukemi.slide : R.ukemi.leap;
      drag(f, q.drag);
      f.vy = f.grounded ? 0 : f.vy - q.gravity;
      regard(w, f);
      if (f.sf >= f.sd) setState(f, f.grounded ? ST.land : ST.fall, f.grounded ? landingFrames(f) : 0);
      break;
    }
    case ST.down: {
      drag(f, D.down);
      f.vy = 0;
      const pop = steered || f.rouse > 0;
      if (f.sf >= R.downMin && (pop || f.sf >= R.downMax)) {
        setState(f, ST.getUp, pop ? R.popUp.frames : R.getUp);
        f.rainbow = pop ? 1 : 0;
        f.rouse = 0;
        f.dirX = lx;
        f.dirZ = lz;
        f.inv = f.sd + R.wakeInvincible;
        f.yellow = 0;
        noCmd(f);
      }
      break;
    }
    case ST.getUp: {
      const q = R.popUp;
      f.yellow = 0;
      if (f.rainbow) regard(w, f);
      if (f.rainbow && f.sf === q.from) {
        f.vx = f.dirX * q.speed;
        f.vz = f.dirZ * q.speed;
        f.vy = q.lift;
        f.grounded = 0;
        emit(w, "jump", f, 3);
      } else if (f.grounded) {
        f.vx = 0;
        f.vz = 0;
        f.vy = 0;
      } else f.vy -= climbOf(m, f.mode).gravity;
      if (f.sf >= f.sd) {
        stand(w, f);
        setState(f, f.grounded ? ST.ground : ST.fall);
      }
      break;
    }
    case ST.enter: {
      f.vy = Math.max(M.enter.terminal, f.vy - M.enter.gravity);
      break;
    }
    default:
  }
}

const mashesBurst = (w: World, f: Fighter): boolean => f.input.cmd === CMD.burst && w.haltBy === f.slot && w.halt > SYSTEM.ex.halt - SYSTEM.ex.superMash;

export function heed(w: World, f: Fighter): void {
  const i = f.input;
  if (f.st === ST.dead) return;
  if (i.searchHit) {
    f.target = pickTarget(w, f, f.target);
    emit(w, "search", f, 0, "", f.target);
  }
  if (i.orderHit) {
    f.order = i.y > 0 ? ORDER.forward : i.y < 0 ? ORDER.back : i.x !== 0 ? ORDER.free : ORDER.focus;
    emit(w, "order", f, f.order);
  }
  if (i.jumpEdge && isReacting(f)) f.rouse = SYSTEM.input.ukemiBuffer - (w.halt > 0 ? 1 : 0);
  if (mashesBurst(w, f)) noCmd(f);
}

export function stepFighter(w: World, f: Fighter, hits: Hit[]): boolean {
  const i = f.input;
  if (f.st === ST.dead) return false;
  heed(w, f);
  const t = w.fighters.find((o) => o.slot === f.target);
  if (t && !alive(t)) {
    f.targetHold++;
    if (f.targetHold > SYSTEM.input.retargetDelay) {
      const next = pickTarget(w, f, f.target);
      if (next !== f.target) f.target = next;
      f.targetHold = 0;
    }
  } else f.targetHold = 0;

  reloadAll(w, f);
  if (f.inv > 0) f.inv--;
  if (f.guardCool > 0) f.guardCool--;
  if (f.guardBuff > 0) f.guardBuff--;
  if (f.slow > 0) f.slow--;
  if (f.st === ST.morph) f.fold = Math.min(V.foldFrames, f.fold + 1);
  else if (f.fold > 0) {
    if (f.fold === V.foldFrames) emit(w, "morph", f, 0);
    f.fold--;
  }
  if (f.modeLeft > 0 && --f.modeLeft === 0) {
    f.mode = 0;
    emit(w, "mode", f, 0);
  }
  if (f.burstLeft > 0) {
    f.burstLeft--;
    if (f.burstLeft === 0) emit(w, "burstEnd", f);
  }
  if (!isReacting(f)) {
    f.comboAge++;
    if (f.comboAge > SYSTEM.damage.resetFrames && (f.corr || f.downValue || f.taken)) {
      f.corr = 0;
      f.downValue = 0;
      f.taken = 0;
    }
    if (f.comboAge > R.flinchFrames) f.flinch = 0;
  }
  if (!isReacting(f)) f.rouse = 0;
  else if (f.rouse > 0 && !(i.btn & BTN.jump)) f.rouse = f.rouse === SYSTEM.input.ukemiBuffer && f.st === ST.knock && f.sf < SYSTEM.input.ukemiAfter ? 0 : f.rouse - 1;
  if (f.stop > 0) {
    f.stop--;
    if (i.cmd === CMD.burst) command(w, f);
    return false;
  }
  if (f.boost <= 0 && !f.grounded && isFree(f)) f.airborneOver++;
  if (f.airborneOver < M.overheatPenalty) command(w, f);
  runNext(w, f);
  updateBody(w, f);
  if (f.stepRest > 0 && f.st !== ST.step) f.stepRest = !f.mk && !f.act && (f.st === ST.stepEnd || f.st === ST.ground || f.st === ST.fall) ? f.stepRest - 1 : 0;
  if (f.hop && ++f.hopAge === SYSTEM.input.hopSettled) emit(w, "jump", f, f.hop === HOP.low ? 2 : 1);
  if (f.mk) updateMelee(w, f, hits);
  else if (f.act) updateAction(w, f, hits);
  return true;
}

export function travel(f: Fighter): void {
  f.x += f.vx + f.kickX;
  if (f.vy > 0 && f.y + f.vy > M.ceiling) f.vy = Math.max(0, M.ceiling - f.y);
  f.y += f.vy;
  f.z += f.vz + f.kickZ;
  f.kickX *= M.recoilKeep;
  f.kickZ *= M.recoilKeep;
}

const pooled = (w: World, f: Fighter): boolean =>
  w.shots.some((s) => s.spec.kind === "pool" && !s.dead && s.team === f.team && len2(f.x - s.x, f.z - s.z) < s.spec.radius && Math.abs(f.y - s.y) < 1);

function skim(w: World, f: Fighter): boolean {
  const q = spec(f).skip;
  if (!q || !f.input.rest) return false;
  if (pooled(w, f)) drag(f, q.keep);
  else {
    if (f.skips <= 0) return false;
    f.skips--;
    const [lx, lz] = lever(w, f);
    const v = Math.max(q.push, len2(f.vx, f.vz) * q.keep);
    f.vx = lx * v;
    f.vz = lz * v;
  }
  f.vy = q.lift;
  actionsOf(spec(f)).forEach((a, k) => {
    if (a?.ammo?.mode === "land") f.ammo[k] = a.ammo.max;
  });
  emit(w, "skip", f, f.skips);
  return true;
}

export function settle(w: World, f: Fighter): void {
  if (f.st === ST.dead) return;
  const floor = groundAt(w.stage, f.x, f.z, f.y - Math.min(0, f.vy));
  if (f.grounded) {
    if (f.y - floor > SYSTEM.body.stepUp) {
      f.grounded = 0;
      if (f.st === ST.slide) setState(f, ST.dashEnd, M.dashEnd);
      else if (f.st === ST.ground || f.st === ST.land) setState(f, ST.fall);
      else if (f.st === ST.act && f.act && emptied(f.act, f.af)) {
        endAction(f);
        setState(f, ST.fall);
      }
    } else f.y = floor;
    return;
  }
  const hover = f.st === ST.morph || (f.st === ST.dash && !spec(f).crawler);
  if (hover && f.y < floor + M.hover.height) {
    f.y = Math.min(floor + M.hover.height, f.y + M.hover.rise);
    if (f.y < floor) f.y = floor;
    return;
  }
  if (f.y > floor) return;
  f.y = floor;
  if (f.vy > 0) return;
  switch (f.st) {
    case ST.fall:
    case ST.dashEnd:
    case ST.stepEnd:
      if (f.act && f.actTurned) return;
      if (skim(w, f)) setState(f, ST.fall);
      else touchDown(w, f);
      break;
    case ST.ukemi:
      if (f.act && f.actTurned) return;
      if (f.ukemi < UKEMI.slide) return touchDown(w, f);
      f.vy = 0;
      f.grounded = 1;
      emit(w, "land", f, 0);
      break;
    case ST.act:
      if (f.act?.dive) {
        const { bounce } = f.act.dive;
        if (bounce) {
          f.vy = bounce;
          emit(w, "skip", f, f.skips);
        }
        if (bounce || skim(w, f)) {
          endAction(f);
          setState(f, ST.fall);
          return;
        }
        emit(w, "land", f, f.boost <= 0 ? 1 : 0);
      }
      f.grounded = 1;
      f.vy = 0;
      break;
    case ST.dash:
      f.grounded = 1;
      f.vy = 0;
      break;
    case ST.knock:
      if (rebounds(f.hurt) && !f.yellow) {
        f.hurt = "dust";
        f.vy = R.bounce;
        emit(w, "down", f, 0);
        return;
      }
      f.vy = 0;
      f.grounded = 1;
      if (f.rouse > 0 && f.sf >= f.sd && !helpless(f)) {
        recover(w, f);
        emit(w, "land", f, 0);
        return;
      }
      lie(w, f);
      break;
    case ST.enter:
      f.grounded = 1;
      f.boost = SYSTEM.boostMax;
      f.inv = R.wakeInvincible;
      emit(w, "land", f, 1);
      setState(f, ST.ground);
      break;
    case ST.rise:
      break;
    default:
      f.grounded = 1;
      f.vy = 0;
  }
}

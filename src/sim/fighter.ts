import { BURSTS, CARDS, CMD, SYSTEM, formAfter, isMelee, type ActionDef, type Button, type Cmd, type Fork, type MeleeDef, type MeleeKey, type MeleeStage, type MoveKey, type Weapon } from "../tuning.ts";
import { atan2, clamp, cos, len2, len3, sin, turnTo, wrap } from "./math.ts";
import { armOf } from "./arms.ts";
import { callAssists, echo } from "./assist.ts";
import { beat, burstOpen, cutOpen, forkFor, forkLive, forkOpen, leanOf, routeOpen } from "./cancel.ts";
import { BTN, gripped } from "./input.ts";
import { endAction, setState, swingHit, type Hit } from "./hit.ts";
import { bearing, fire, goalOf, lockOn, relay } from "./shots.ts";
import { groundAt } from "./stage.ts";
import { ST, UKEMI, type Fighter, type World, actionsOf, alive, allyOf, ammoSlot, burstOf, bySlot, emit, fixed, isFree, isReacting, meleeOf, noCmd, pickTarget, spec } from "./state.ts";

const M = SYSTEM.move;
const B = SYSTEM.boost;
const D = SYSTEM.drag;
const I = SYSTEM.inertia;
const G = SYSTEM.glide;
const S = SYSTEM.sink;
const R = SYSTEM.react;
const V = SYSTEM.morph;
const DIVE = SYSTEM.dive;
const RUSH = SYSTEM.melee.rush;
const SWING = SYSTEM.melee.swing;

function drag(f: Fighter, keep: number): void {
  f.vx *= keep;
  f.vz *= keep;
}

export const speedRate = (f: Fighter): number => (burstOf(f)?.speed ?? 1) * spec(f).modes[f.mode]!.speed * (f.slow > 0 ? R.slow : 1);
export const rushRate = (f: Fighter): number => speedRate(f) * (1 + ((burstOf(f)?.chase ?? 1) - 1) * RUSH.burst);
export const dashCost = (f: Fighter): number => Math.round((SYSTEM.boostMax / spec(f).modes[f.mode]!.dashes) * (burstOf(f)?.boostCost ?? 1));

function spend(f: Fighter, amount: number): void {
  f.boost = Math.max(0, f.boost - amount * (burstOf(f)?.boostCost ?? 1));
}

export function basis(w: World, f: Fighter, slot = f.target): { fx: number; fz: number; rx: number; rz: number } {
  const t = bySlot(w, slot);
  let fx = sin(f.yaw);
  let fz = cos(f.yaw);
  if (t) {
    const dx = t.x - f.x;
    const dz = t.z - f.z;
    const d = len2(dx, dz);
    if (d > 0.5) {
      fx = dx / d;
      fz = dz / d;
    }
  }
  return { fx, fz, rx: -fz, rz: fx };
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
  else if (left < L.knee) n = L.base + (L.red - L.base) * (1 - left / L.knee);
  return Math.round(n * (f.burstLeft > 0 ? SYSTEM.ex.tempo : 1));
}

function touchDown(w: World, f: Fighter): void {
  emit(w, "land", f, f.boost <= 0 ? 1 : 0);
  setState(f, ST.land, landingFrames(f));
  f.vy = 0;
  f.grounded = 1;
}

function stand(w: World, f: Fighter): void {
  f.hard = 0;
  f.corr = 0;
  f.taken = 0;
  f.downValue = 0;
  f.boost = SYSTEM.boostMax;
  emit(w, "wake", f, 1);
}

function toFree(f: Fighter): void {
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

const willing = (f: Fighter): boolean => f.rouse > 0 && !f.hard && f.hp > 0;

function recover(w: World, f: Fighter): void {
  const q = R.ukemi;
  const [lx, lz] = lever(w, f);
  const still = lx === 0 && lz === 0;
  const low = f.grounded === 1 || f.y - groundAt(w.stage, f.x, f.z, f.y) < q.low;
  const { speed } = low ? q.slide : q.leap;
  noCmd(f);
  cutHoming(w, f);
  f.rouse = 0;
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
  endAction(f);
  setState(f, ST.dash);
  f.dirX = dx;
  f.dirZ = dz;
  f.rainbow = back ? 1 : 0;
  f.yaw = atan2(dx, dz);
  f.vy = 0;
  if (!spec(f).crawler || !f.grounded) f.grounded = 0;
  emit(w, "dash", f);
}

const stride = (f: Fighter): number => M.stepSpeed * (f.rainbow ? M.rainbowRate : 1) * speedRate(f);
const slant = (f: Fighter, x: number, y: number): number => (x !== 0 && y !== 0 && burstOf(f)?.key !== "E" ? 0 : y);
const stepWay = (f: Fighter, x: number, y: number): number => (x + 1) * 3 + slant(f, x, y) + 2;
export const stepShut = (f: Fighter, x: number, y: number): boolean => f.stepRest > 0 && f.stepWay === stepWay(f, x, y);
const pressing = (f: Fighter): boolean => {
  const way = f.stepWay - 1;
  return f.input.x * (Math.floor(way / 3) - 1) + f.input.y * ((way % 3) - 1) > 0;
};

function startStep(w: World, f: Fighter): void {
  const rainbow = isMeleeAct(f) || (f.act !== null && burstOf(f)?.shotStep === true);
  const x = f.input.cmdX;
  const y = slant(f, x, f.input.cmdY);
  spend(f, B.step);
  const b = basis(w, f);
  const l = Math.max(1, len2(x, y));
  endAction(f);
  setState(f, ST.step, M.stepFrames);
  f.dirX = (b.fx * y + b.rx * x) / l;
  f.dirZ = (b.fz * y + b.rz * x) / l;
  f.rainbow = rainbow ? 1 : 0;
  f.stepWay = stepWay(f, x, y);
  f.stepRest = M.stepRest;
  f.cut = M.stepCut;
  f.vy = 0;
  cutHoming(w, f);
  emit(w, "step", f, rainbow ? 1 : 0);
}

function startMorph(w: World, f: Fighter): void {
  const [lx, lz] = lever(w, f, f.input.cmdX, f.input.cmdY);
  endAction(f);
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
  if (f.stepRest > 0) {
    const v = Math.max((stride(f) * M.stepLeap * f.stepRest) / M.stepRest, len2(f.vx, f.vz));
    f.vx = f.dirX * v;
    f.vz = f.dirZ * v;
  }
  f.hop = len2(f.vx, f.vz) < spec(f).walk * M.hopFrom ? HOP.none : skids(f) && i.cmdRest > SYSTEM.input.hopRest ? HOP.low : HOP.high;
  if (f.hop) f.hopAge = 0;
  else emit(w, "jump", f);
  setState(f, ST.rise);
  f.grounded = 0;
}

const coast = (f: Fighter, lose: number): void => drag(f, 1 - lose / spec(f).inertia.ride);

function soar(f: Fighter, lx: number, lz: number, rate: number, { push, more }: { push: number; more: number }): void {
  const m = spec(f);
  const { ride, steer } = m.inertia;
  const steered = lx !== 0 || lz !== 0;
  const top = m.dash * rate;
  const v = len2(f.vx, f.vz);
  if (v > 1e-6) {
    const along = (f.vx * lx + f.vz * lz) / v;
    if (steered && along > M.bendCone) {
      const to = turnTo(atan2(f.vx, f.vz), atan2(lx, lz), I.bend * steer);
      f.vx = sin(to) * v;
      f.vz = cos(to) * v;
    }
    const lose = (I.lose.air / ride) * (along > 0 ? 1 - (1 - I.lose.along) * along : 1) + (along < 0 ? -along * I.lose.against : 0);
    drag(f, (v > top ? 1 - (I.lose.over * (v - top)) / v : 1) * (1 - lose));
  }
  if (!steered) return;
  const ahead = f.vx * lx + f.vz * lz;
  const drift = m.cruise * rate * I.drift;
  const gain = (ahead < drift ? Math.min(push * steer, drift - ahead) : ahead < top ? Math.min(more * steer, top - ahead) : 0) * rate;
  f.vx += lx * gain;
  f.vz += lz * gain;
}

const LINK = { none: 0, route: 1, cut: 2, fork: 3 } as const;
type Link = (typeof LINK)[keyof typeof LINK];
type Held = Pick<Fighter, "mark" | "red" | "actTrack">;

const held = (f: Fighter): Held => ({ mark: f.mark, red: f.red, actTrack: f.actTrack });

function lockIn(w: World, f: Fighter, link: Link, was: Held): Fighter | undefined {
  const old = link === LINK.route || link === LINK.fork ? bySlot(w, was.mark) : undefined;
  const kept = old !== undefined && alive(old);
  const { target, red } = lockOn(w, f, kept ? old : bySlot(w, f.target));
  f.mark = target ? target.slot : -1;
  f.red = kept ? was.red : red ? 1 : 0;
  f.actTrack = kept && link === LINK.fork ? was.actTrack : f.red;
  if (target) see(f, target);
  return target;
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
  if (stock) f.ammo[slot]!--;
  f.act = a;
  f.af = 0;
  f.actSent = f.sent;
  if (link !== LINK.fork) f.side = lean === "side" && x < 0 ? -1 : 1;
  f.actCancelled = penal ? 1 : 0;
  const target = lockIn(w, f, link, was);
  const aim = target ? bearing(f, target) : f.yaw;
  const turned = a.move === "free" && a.face === "arc" && Math.abs(wrap(aim - f.yaw)) > (a.arc ?? SYSTEM.lock.sideArc);
  f.actTurned = turned ? 1 : 0;
  if (a.cost) spend(f, a.cost);
  if (f.inv > 0 && f.st !== ST.enter) f.inv = Math.min(f.inv, R.wakeInvincibleAttack);
  if (a.move === "stop" || turned) {
    if (a.glide?.toward === "lever") {
      const b = basis(w, f, f.mark);
      f.dirX = lx || lz ? lx : b.fx;
      f.dirZ = lx || lz ? lz : b.fz;
    }
    setState(f, ST.act);
    f.vy *= M.stopLift;
    if (a.face === "snap") f.yaw = aim;
    if (a.face === "lever") f.yaw = atan2(f.dirX, f.dirZ);
  } else if (f.st === ST.act) {
    setState(f, f.grounded ? ST.ground : ST.fall);
    f.vy = Math.min(f.vy, 0);
  }
  if (link === LINK.route || link === LINK.cut) emit(w, "cancel", f, link === LINK.cut ? 1 : 0, a.id);
  if (a.id === spec(f).actions.super.id) {
    f.superUsed = 1;
    emit(w, "super", f, 0, a.id);
  } else emit(w, "charge", f, 0, a.id);
  return true;
}

export const rebound = (w: World, f: Fighter, a: ActionDef): boolean => startAction(w, f, a, LINK.none, false, f.input.x, f.input.y);

function startMelee(w: World, f: Fighter, link: Link = LINK.none): void {
  const { melee, morph } = spec(f);
  const fly = f.st === ST.morph ? morph?.arms.melee : undefined;
  const key = fly ? "fly" : meleeKey(f, f.st === ST.dash || f.st === ST.dashEnd);
  const d: MeleeDef | ActionDef = fly ?? melee[key as MeleeKey];
  if (!isMelee(d)) {
    startAction(w, f, d, link);
    return;
  }
  const side = f.input.cmdX || 1;
  const was = held(f);
  endAction(f);
  f.mk = key;
  f.mSide = side;
  f.mPhase = 0;
  lockIn(w, f, link, was);
  if (f.inv > 0) f.inv = Math.min(f.inv, R.wakeInvincibleAttack);
  setState(f, ST.act);
  const b = basis(w, f, f.mark);
  f.yaw = atan2(b.fx, b.fz);
  f.vy = 0;
  if (link) emit(w, "cancel", f, 0, d.id);
  if (key === "s") {
    const [fore, wide] = RUSH.side as [number, number];
    f.dirX = b.fx * fore + b.rx * side * wide;
    f.dirZ = b.fz * fore + b.rz * side * wide;
  } else {
    f.dirX = b.fx;
    f.dirZ = b.fz;
  }
}

function fork(w: World, f: Fighter, b: Fork, x: number, y: number): void {
  const { to } = b;
  if (!isMelee(to)) {
    startAction(w, f, to, LINK.fork, false, x, y);
    return;
  }
  const side = x || (f.mk ? f.mSide : f.side);
  const caught = f.mHits > 0;
  const was = held(f);
  endAction(f);
  f.mk = b.key.slice(b.key.indexOf(".") + 1);
  f.mSide = side;
  lockIn(w, f, LINK.fork, was);
  if (caught) f.actTrack = 1;
  if (f.st !== ST.act) setState(f, ST.act);
  const base = basis(w, f, f.mark);
  f.dirX = base.fx;
  f.dirZ = base.fz;
  if (to.rush > 0) return;
  f.mPhase = 1;
  spend(f, B.meleeSwing);
  emit(w, "charge", f, 1, to.id);
}

const NO_REFILL: ReadonlySet<string> = new Set(["spMelee", "chargeMelee"]);

export function tryBurst(w: World, f: Fighter): boolean {
  const b = SYSTEM.ex;
  if (f.burstLeft > 0 || f.st === ST.dead || f.st === ST.enter) return false;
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
    f.hard = 0;
    f.corr = 0;
    f.taken = 0;
    f.downValue = 0;
    setState(f, ST.burst, b.escapeLock);
    f.vx = 0; f.vy = b.escapeLift; f.vz = 0;
  } else {
    f.inv = Math.max(f.inv, b.startLock);
    setState(f, ST.burst, b.startLock);
    f.vy = 0;
  }
  cutHoming(w, f);
  emit(w, "burst", f, full ? 1 : 0, type.key);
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

function command(w: World, f: Fighter): void {
  const i = f.input;
  const cmd = i.cmd;
  if (cmd === CMD.none) return;
  if (cmd === CMD.burst) {
    if (f.burstLeft > 0) {
      if (!f.superUsed && !isReacting(f) && (isFree(f) || f.st === ST.act)) {
        noCmd(f);
        startAction(w, f, spec(f).actions.super);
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
    if (f.boost <= 0) return;
    if (acting && !isMeleeAct(f) && burstOf(f)?.shotStep !== true && !routeOpen(f, "step")) return;
    if (fixed(f)) return;
    const next = i.follow;
    if (stepShut(f, i.cmdX, i.cmdY)) {
      i.cmd = next;
      i.follow = CMD.none;
      return;
    }
    if (f.st === ST.step && f.sf < M.stepRechain) return;
    noCmd(f);
    startStep(w, f);
    if (next !== CMD.none) {
      i.cmd = next;
      i.cmdAge = 0;
      i.follow = CMD.none;
    }
    return;
  }
  if (cmd === CMD.dash) {
    if (f.boost <= 0 || fixed(f)) return;
    noCmd(f);
    startDash(w, f);
    return;
  }
  if (cmd === CMD.jump) {
    if (f.boost <= 0 || (acting && (fixed(f) || !routeOpen(f, "jump")))) return;
    if (f.st === ST.dash && f.sf < SYSTEM.input.dashHold) return;
    noCmd(f);
    startJump(w, f);
    return;
  }
  const busy = f.act !== null || f.mk !== "";
  const press = busy ? PRESS[cmd] : undefined;
  const b = press && forkFor(f, press, i.cmdX, i.cmdY);
  if (b && forkLive(f, b)) {
    f.next = cmd * 9 + (i.cmdX + 1) * 3 + i.cmdY + 1;
    noCmd(f);
    return;
  }
  if (cmd === CMD.melee) {
    if (f.mk) {
      if (f.mStage + 1 === meleeOf(f)!.stages.length) return;
      f.next = CHAIN;
      noCmd(f);
      return;
    }
    if (busy && !canCancel(f, cmd, "melee")) return;
    noCmd(f);
    startMelee(w, f, busy ? LINK.route : LINK.none);
    return;
  }
  if (!a) {
    noCmd(f);
    return;
  }
  if (busy && !(cut ? cutOpen(f, a) : canCancel(f, cmd, CARDS.get(a.id)!.key as MoveKey))) return;
  const thin = busy && !cut && cmd !== CMD.main && a.weapon === "shot" && f.burstLeft === 0 && !a.spawns?.every((s) => s.shot.kind === "drone");
  noCmd(f);
  startAction(w, f, a, busy ? (cut ? LINK.cut : LINK.route) : LINK.none, thin);
}

function chase(w: World, f: Fighter, speed: number, bend: number): number {
  const t = bySlot(w, f.mark);
  let ty = 0;
  let dist = 999;
  if (t && alive(t)) {
    const dx = t.x - f.x;
    const dz = t.z - f.z;
    dist = len2(dx, dz);
    if (f.actTrack) {
      const a = turnTo(atan2(f.dirX, f.dirZ), atan2(dx, dz), bend);
      f.dirX = sin(a);
      f.dirZ = cos(a);
      ty = clamp((t.y - f.y) * RUSH.climb, -speed * RUSH.climbMax, speed * RUSH.climbMax);
    }
  }
  f.yaw = atan2(f.dirX, f.dirZ);
  f.vx = f.dirX * speed;
  f.vz = f.dirZ * speed;
  f.vy = ty;
  if (ty > 0.02) f.grounded = 0;
  return dist;
}

const tail = (f: Fighter, s: MeleeStage): MeleeStage => (s.hits && f.mHits === s.hits - 1 ? { ...s, ...s.end } : s);

function sweep(f: Fighter, speed: number): void {
  f.vx = sin(f.yaw) * speed;
  f.vz = cos(f.yaw) * speed;
}

function updateMelee(w: World, f: Fighter, hits: Hit[]): void {
  const d = meleeOf(f)!;
  const scale = spec(f).modes[f.mode]!.reach ?? 1;
  f.af++;
  if (f.mPhase === 0) {
    if (f.af === 1) emit(w, "charge", f, 1, d.id);
    const limit = f.actTrack ? Math.round(d.rush * (burstOf(f)?.chase ?? 1)) : RUSH.lost;
    if (f.boost > 0) spend(f, B.meleeRushDrain);
    const dist = chase(w, f, d.speed * rushRate(f), d.bend);
    if (f.af >= 2 && (dist <= d.approach * scale || f.af >= limit)) {
      f.mPhase = 1;
      f.af = 0;
      spend(f, B.meleeSwing);
      f.vy *= RUSH.halt;
    }
    return;
  }
  const s = d.stages[f.mStage]!;
  const { at, past, end } = beat(f);
  const heavy = s.hit === "hard" || (f.mStage > 0 && f.mStage === d.stages.length - 1);
  if (f.af === Math.max(1, at - SWING.warn)) emit(w, "swing", f, heavy ? 3 : Math.min(f.mStage, 1), d.id);
  if (f.af < at) {
    const t = bySlot(w, f.mark);
    if (t && f.actTrack && alive(t)) {
      const dx = t.x - f.x;
      const dz = t.z - f.z;
      const dd = Math.max(0.01, len2(dx, dz));
      f.yaw = turnTo(f.yaw, atan2(dx, dz) - (s.pass ? f.mSide * atan2(SYSTEM.melee.beside, dd) : 0), SWING.turn);
      const left = Math.max(1, at - f.af + 1);
      const close = s.pass ? clamp((dd - s.reach * scale * SWING.passReach) / left, -SWING.passBack, s.pass) : clamp((dd - d.hold * scale) / left, -SWING.back, s.lunge * SWING.lunge);
      f.vx = sin(f.yaw) * close;
      f.vz = cos(f.yaw) * close;
      f.vy = clamp((t.y - f.y) * SWING.climb, -SWING.climbMax, SWING.climbMax);
      if (f.vy > 0.02) f.grounded = 0;
    } else {
      const v = s.pass ?? Math.max(s.lunge * SWING.miss, len2(f.vx, f.vz) * (1 - I.lose.miss));
      f.vx = sin(f.yaw) * v;
      f.vz = cos(f.yaw) * v;
      f.vy = 0;
    }
  } else if (f.af < past) {
    const every = s.every ?? 99;
    if (s.hits ? (f.af - at) % every === 0 && f.mHits < s.hits : f.mHits === 0) {
      if (swingHit(w, f, f, tail(f, s), hits, heavy, d.id, scale)) f.mHits++;
    }
    if (s.pass) sweep(f, s.pass);
    else drag(f, SWING.drag);
    f.vy *= SWING.sink;
  } else {
    if (s.pass && f.af < past + SYSTEM.melee.carry) sweep(f, s.pass);
    else drag(f, f.mHits ? SYSTEM.melee.brake : 1 - I.lose.miss);
    f.vy *= SYSTEM.melee.sink;
    if ((d.auto || f.next === CHAIN) && f.mHits > 0 && f.mStage + 1 < d.stages.length) {
      f.mStage++;
      f.af = 0;
      f.mHits = 0;
      f.next = 0;
      f.actTrack = 1;
      spend(f, B.meleeSwing);
      return;
    }
  }
  if (f.af >= end) {
    endAction(f);
    toFree(f);
  }
}

function again(w: World, f: Fighter, a: ActionDef): boolean {
  const r = a.loop!;
  const c = CARDS.get(a.id)!;
  const grip = gripped(f.input.btn, c.weapon === "branch" ? c.forks[0]!.press : (c.weapon as Weapon));
  if ((!grip && f.rounds + 1 >= (r.least ?? 1)) || (r.max !== undefined && f.rounds + 1 >= r.max)) return false;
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

function updateAction(w: World, f: Fighter, hits: Hit[]): void {
  const a = f.act!;
  const was = f.af;
  const quick = f.burstLeft > 0 && was < a.start && was > 0 && was % SYSTEM.ex.haste === 0 && !a.noDash;
  f.af += quick ? 2 : 1;
  const begins = f.af >= a.start && was < a.start;
  if (a.loop && f.af >= a.loop.to && was < a.loop.to && again(w, f, a)) f.af = a.loop.from;
  const d = a.dive;
  const diving = d !== undefined && was === d.from + 1;
  if (diving) f.af = f.grounded ? a.total - landingFrames(f) : f.sf < DIVE.limit ? was : a.total;
  if (a.evade && f.af >= a.evade.from && f.af <= a.evade.to) cutHoming(w, f);
  for (const s of a.spawns ?? []) {
    if (f.af === s.at || (quick && f.af === s.at + 1)) {
      if (a.rehome) f.actTrack = f.red;
      const g = goalOf(w, f);
      if (a.face === "follow" && g.slot >= 0) f.yaw = bearing(f, g);
      fire(w, f, s, a.id, f.actCancelled ? SYSTEM.damage.cancelRate : 1, g);
      if (s === a.spawns![0]) {
        echo(w, f, a.id, g);
        relay(w, f, a.id, g);
      }
      if (a.kick && s.at !== a.spawns![a.spawns!.indexOf(s) - 1]?.at) recoil(f, a.kick, s.nose === undefined && g.slot >= 0 ? bearing(f, g) : f.yaw);
    }
  }
  if (a.assist && begins) {
    const g = goalOf(w, f);
    callAssists(w, f, a.id, a.assist, g, a.join);
    relay(w, f, a.id, g);
  }
  if (a.mode && begins) reform(w, f, a);
  if (a.aid && begins) {
    const m = allyOf(w, f);
    if (m && alive(m)) {
      m.boost = Math.min(SYSTEM.boostMax, m.boost + SYSTEM.boostMax * a.aid.boost);
      actionsOf(spec(m)).forEach((q, i) => {
        if (q?.ammo) m.ammo[i] = Math.min(q.ammo.max, m.ammo[i]! + (i < 2 ? a.aid!.ammo : 1));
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
  const slam = d !== undefined && f.grounded === 1 && (diving || (was > d.from + 1 && len2(f.vx, f.vz) > DIVE.live));
  if (blow && f.mHits < most && (slam || (f.af >= blow.start && f.af < blow.start + blow.active && (!blow.hits || (f.af - blow.start) % (blow.every ?? 99) === 0)))) {
    if (f.af === blow.start || blow.hits) emit(w, "swing", f, 3, a.id);
    if (swingHit(w, f, f, tail(f, blow), hits, true, a.id)) f.mHits++;
  }
  const stopped = a.move === "stop" || f.actTurned === 1;
  if (stopped && f.st === ST.act) {
    const mark = goalOf(w, f);
    const aim = mark.slot >= 0 ? bearing(f, mark) : f.yaw;
    const g = a.glide;
    const struck = blow !== undefined && f.mHits >= most;
    if (d && !f.grounded && (f.af === d.from || f.af === d.from + 1)) {
      const free = g?.toward === "lever";
      if (was < d.from && !free) {
        const b = basis(w, f, f.mark);
        f.dirX = b.fx;
        f.dirZ = b.fz;
      }
      const v = d.speed * speedRate(f) * (struck ? DIVE.struck : 1);
      const far = free ? 999 : chase(w, f, v, d.bend ?? DIVE.bend);
      const k = f.actTrack && !free ? clamp((far - DIVE.over) / v, 0, 1) : 1;
      f.vx = f.dirX * v * k;
      f.vz = f.dirZ * v * k;
      f.vy = -d.sink;
    } else if (g && (!struck || g.from > blow.start) && f.af >= g.from && f.af <= g.to) {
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
      } else if (g.toward === "lever") {
        const k = (f.af - g.from) / (g.to - g.from);
        const v = g.speed * speedRate(f) * (1 - k * k * G.fade);
        f.vx = f.dirX * v;
        f.vz = f.dirZ * v;
        f.vy = g.lift * (1 - k);
        if (g.lift) f.grounded = 0;
        if (a.face === "follow") f.yaw = turnTo(f.yaw, aim, G.turn);
      } else {
        if (f.af === g.from) {
          const b = basis(w, f, f.mark);
          f.dirX = b.fx;
          f.dirZ = b.fz;
        }
        const rise = f.vy;
        const dist = chase(w, f, g.speed * speedRate(f), g.bend ?? G.bend);
        if (dist < G.foe.stop) drag(f, G.foe.brake);
        if (g.lift) {
          const k = (f.af - g.from) / (g.to - g.from);
          f.vy = g.lift * (1 - k * G.leap);
          f.grounded = 0;
        } else if (!f.actTrack) f.vy = rise * G.float;
      }
    } else {
      drag(f, struck ? SYSTEM.melee.brake : 1 - (1 - (a.slip ?? M.stopSlip)) * (a.dive ? 1 : I.lose.act));
      if (a.ground && f.af > a.start - M.plunge.ahead && !f.grounded) f.vy = Math.max(M.terminal * M.plunge.terminal, f.vy - M.gravity * M.plunge.gravity);
      else f.vy *= M.stopSink;
      if ((a.face === "follow" || f.actTurned) && f.af <= a.start) f.yaw = turnTo(f.yaw, aim, M.stopTurn);
    }
    if (!f.grounded) spend(f, B.stopActionDrain);
  }
  if (f.af >= a.total) {
    const back = f.st === ST.act;
    endAction(f);
    if (back) toFree(f);
  }
}

function updateBody(w: World, f: Fighter): void {
  const m = spec(f);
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
      const v = m.walk * rate;
      f.vx += (lx * v - f.vx) * M.walkGrip;
      f.vz += (lz * v - f.vz) * M.walkGrip;
      if (steered) f.yaw = turnTo(f.yaw, atan2(lx, lz), m.turn * M.walkTurn);
      break;
    }
    case ST.rise: {
      if (f.hop === HOP.low && f.sf <= SYSTEM.input.hopFix && !steered) f.hop = HOP.high;
      f.vy += (m.rise * rate * (f.hop === HOP.low ? m.inertia.low : 1) - f.vy) * M.riseAccel;
      soar(f, lx, lz, rate, I.rise);
      if (steered) f.yaw = turnTo(f.yaw, atan2(lx, lz), m.turn);
      spend(f, SYSTEM.boostMax / B.riseFrames);
      if ((!holdJump && f.sf > M.riseMin) || f.boost <= 0) setState(f, ST.fall);
      break;
    }
    case ST.fall: {
      const sink = m.modes[f.mode]!.sink ?? 1;
      f.vy = Math.max(M.terminal * sink, f.vy - M.gravity * sink);
      soar(f, lx, lz, rate, I.fall);
      break;
    }
    case ST.dash: {
      if (steered) {
        const a = turnTo(atan2(f.dirX, f.dirZ), atan2(lx, lz), M.dashTurn);
        f.dirX = sin(a);
        f.dirZ = cos(a);
        f.yaw = a;
      }
      const k = clamp(1 - f.sf / M.dashBurst, 0, 1);
      const v = (m.cruise + (m.dash - m.cruise) * k * (2 - k)) * rate * (f.rainbow ? B.backDash.speed : 1);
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
      const k = clamp(1 - f.sf / V.fade, 0, 1);
      const v = (q.speed + (q.burst - q.speed) * k * (2 - k)) * rate * (a?.pace ?? 1);
      if (!holdJump) f.plunge = 0;
      const climb = !holdJump ? 0 : f.plunge ? -q.dive : q.climb;
      f.vx = sin(f.yaw) * v;
      f.vz = cos(f.yaw) * v;
      f.vy += (climb * rate - f.vy) * V.grip;
      spend(f, q.drain);
      if ((f.sf >= V.least && !holdJump && i.still > V.still) || f.boost <= 0) setState(f, ST.dashEnd, q.slide);
      break;
    }
    case ST.dashEnd: {
      coast(f, I.lose.dashEnd);
      f.vy = -M.dashEndSink * f.sf;
      if (f.sf >= f.sd) setState(f, ST.fall);
      break;
    }
    case ST.slide: {
      drag(f, 1 - I.lose.slide);
      if (f.sf >= f.sd) {
        if (f.boost <= 0) touchDown(w, f);
        else toFree(f);
      }
      break;
    }
    case ST.step: {
      if (f.sf >= M.stepMore.from && f.sd < M.stepFrames + M.stepMore.frames && f.boost > 0 && pressing(f)) {
        f.sd++;
        spend(f, B.cruisePerFrame);
      }
      const k = 1 - (f.sd - f.sf) / M.stepFrames;
      const v = stride(f) * (1 - k * k * M.stepFade);
      f.vx = f.dirX * v;
      f.vz = f.dirZ * v;
      f.vy = 0;
      if (f.cut > 0) {
        f.cut--;
        cutHoming(w, f);
      }
      if (f.sf >= f.sd) {
        if (f.grounded && f.boost > 0) toFree(f);
        else if (f.grounded) {
          f.vy = M.stepSpent;
          f.grounded = 0;
          setState(f, ST.fall);
        } else setState(f, ST.stepEnd, M.stepEnd);
      }
      break;
    }
    case ST.stepEnd: {
      coast(f, I.lose.stepEnd);
      f.vy = -M.stepEndSink * f.sf;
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
    case ST.stagger: {
      drag(f, D.stagger);
      f.vy = f.grounded ? 0 : Math.max(S.stagger.terminal, f.vy * S.stagger.keep - S.stagger.gravity);
      if (f.sf >= f.sd) {
        f.boost = Math.max(f.boost, B.staggerFloor);
        toFree(f);
      }
      break;
    }
    case ST.stun: {
      drag(f, D.stun);
      f.vy = f.grounded ? 0 : f.vy * S.stun.keep - S.stun.gravity;
      if (f.sf >= f.sd) {
        f.boost = Math.max(f.boost, B.staggerFloor);
        toFree(f);
      }
      break;
    }
    case ST.knock: {
      drag(f, D.knock);
      f.vy = Math.max(M.terminal, f.vy - R.knockGravity);
      if (f.sf >= R.knockLock && willing(f)) recover(w, f);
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
      } else f.vy -= M.gravity;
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

function reloadAll(w: World, f: Fighter): void {
  const rate = burstOf(f)?.reload ?? 1;
  const using = f.act ? ammoSlot(f.act) : -1;
  const away = w.assists.filter((q) => q.owner === f.slot).map((q) => CARDS.get(q.source)!.slot);
  actionsOf(spec(f)).forEach((a, k) => {
    const d = a?.ammo;
    if (!d || f.ammo[k]! >= d.max || k === using || away.includes(k)) return;
    if (d.mode === "land") {
      if (f.st === ST.ground || f.st === ST.land) f.ammo[k] = d.max;
      return;
    }
    if (d.mode === "all" && f.ammo[k]! > 0) return;
    if (a.mode?.frames && f.modeLeft > 0) return;
    f.reload[k]! += rate;
    if (f.reload[k]! >= d.reload) {
      f.reload[k] = 0;
      f.ammo[k] = d.mode === "all" ? d.max : f.ammo[k]! + 1;
    }
  });
}

export function stepFighter(w: World, f: Fighter, hits: Hit[]): boolean {
  const i = f.input;
  if (f.st === ST.dead) return false;
  if (i.searchHit) {
    f.target = pickTarget(w, f, f.target);
    emit(w, "search", f, 0, "", f.target);
  }
  if (i.orderHit) {
    f.order = i.y > 0 ? 1 : i.y < 0 ? 2 : i.x !== 0 ? 0 : 3;
    emit(w, "order", f, f.order);
  }
  const t = w.fighters.find((o) => o.slot === f.target);
  if (t && !alive(t)) {
    f.targetHold++;
    if (f.targetHold > SYSTEM.input.retarget) {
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
  if (f.st === ST.morph) f.fold = Math.min(V.fold, f.fold + 1);
  else if (f.fold > 0) {
    if (f.fold === V.fold) emit(w, "morph", f, 0);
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
  else if (i.jumpEdge) f.rouse = SYSTEM.input.rouse;
  else if (f.rouse > 0 && !(i.btn & BTN.jump)) f.rouse--;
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
  if (f.hop && ++f.hopAge === SYSTEM.input.hopSure) emit(w, "jump", f, f.hop === HOP.low ? 2 : 1);
  if (f.mk) updateMelee(w, f, hits);
  else if (f.act) updateAction(w, f, hits);
  return true;
}

export function travel(f: Fighter): void {
  f.x += f.vx + f.kickX;
  if (f.vy > 0 && f.y + f.vy > M.ceiling) f.vy = Math.max(0, M.ceiling - f.y);
  f.y += f.vy;
  f.z += f.vz + f.kickZ;
  f.kickX *= M.kickKeep;
  f.kickZ *= M.kickKeep;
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
      if (f.st === ST.ground) setState(f, ST.fall);
      if (f.st === ST.slide) setState(f, ST.dashEnd, M.dashEnd);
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
      if (f.hard === 2 && !f.yellow) {
        f.hard = 1;
        f.vy = R.bounce;
        emit(w, "down", f, 0);
        return;
      }
      f.vy = 0;
      f.grounded = 1;
      if (willing(f)) {
        recover(w, f);
        emit(w, "land", f, 0);
        return;
      }
      emit(w, "down", f, len3(f.vx, 0, f.vz));
      setState(f, ST.down);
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

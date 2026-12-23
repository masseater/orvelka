import { BURSTS, CMD, HEAVY, SYSTEM, type ActionDef, type Cmd, type MeleeDef, type MeleeStage } from "../tuning.ts";
import { atan2, clamp, cos, len2, len3, sin, turnTo, wrap } from "./math.ts";
import { BTN } from "./input.ts";
import { endAction, setState, type Hit } from "./hit.ts";
import { fire, lockState } from "./shots.ts";
import { groundAt } from "./stage.ts";
import {
  ST, type Fighter, type MeleeKey, type World, actionsOf, alive, allyOf, ammoSlot, burstOf, emit, isFree, isReacting, noCmd, pickTarget, spec,
} from "./state.ts";

const M = SYSTEM.move;
const B = SYSTEM.boost;

export const speedRate = (f: Fighter): number => (burstOf(f)?.speed ?? 1) * spec(f).modes[f.mode]!.speed;
export const dashCost = (f: Fighter): number => Math.round((SYSTEM.boostMax / spec(f).modes[f.mode]!.dashes) * (burstOf(f)?.boostCost ?? 1));

function spend(f: Fighter, amount: number): void {
  f.boost = Math.max(0, f.boost - amount * (burstOf(f)?.boostCost ?? 1));
}

export function basis(w: World, f: Fighter): { fx: number; fz: number; rx: number; rz: number } {
  const t = lockState(w, f).target;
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

function toFree(f: Fighter): void {
  if (f.grounded) {
    f.boost = SYSTEM.boostMax;
    setState(f, ST.ground);
  } else setState(f, ST.fall);
}

function cutHoming(w: World, f: Fighter): void {
  let cut = 0;
  for (const s of w.shots) {
    if (s.target === f.slot && s.team !== f.team && s.track) {
      s.track = 0;
      cut = 1;
    }
  }
  for (const o of w.fighters) if (o.team !== f.team && o.target === f.slot && o.actTrack) o.actTrack = 0;
  if (cut) emit(w, "cut", f);
}

const meleeKey = (f: Fighter, fromDash: boolean): MeleeKey => {
  if (f.input.cmdX !== 0) return "s";
  if (f.input.cmdY > 0) return fromDash ? "d" : "f";
  if (f.input.cmdY < 0) return "b";
  return fromDash ? "d" : "n";
};

export function meleeOf(f: Fighter): MeleeDef | null {
  return f.mk ? spec(f).melee[f.mk] : null;
}

function actionFor(f: Fighter, cmd: Cmd): ActionDef | undefined {
  const a = spec(f).actions;
  if (f.burstLeft > 0 && cmd === CMD.burst) return f.superUsed ? undefined : a.super;
  switch (cmd) {
    case CMD.main: return a.main[f.mode] ?? a.main[0];
    case CMD.sub: return a.sub[f.mode] ?? a.sub[0];
    case CMD.spShot: return a.spShot;
    case CMD.spMelee: return a.spMelee;
    case CMD.chargeShot: return a.chargeShot;
    case CMD.chargeMelee: return a.chargeMelee;
    default: return undefined;
  }
}

const isMeleeAct = (f: Fighter): boolean => f.mk !== "" || f.act?.weapon === "melee";

function canCancel(f: Fighter, cmd: Cmd): boolean {
  const b = burstOf(f);
  if (f.mk) {
    const d = meleeOf(f)!;
    return (d.into ?? []).includes(cmd);
  }
  const a = f.act;
  if (!a) return true;
  if (a.noDash) return false;
  const fired = !a.spawns?.length || f.af >= a.spawns[0]!.at;
  if (cmd === CMD.melee) return a.cancels.includes(cmd) || (b?.shotToMelee === true && a.weapon === "shot" && fired);
  if (!fired && a.weapon !== "special") return false;
  if (a.cancels.includes(cmd)) return true;
  return b?.shotChain === true && a.weapon === "shot" && (cmd === CMD.main || cmd === CMD.sub || cmd === CMD.spShot);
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
  const back = dx * base.fx + dz * base.fz < -0.6;
  if (back && spec(f).cost >= 2500) cost = Math.round((cost * spec(f).dashes) / (spec(f).dashes - 1));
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

function startStep(w: World, f: Fighter): void {
  const rainbow = isMeleeAct(f) || (f.act !== null && burstOf(f)?.shotStep === true);
  const x = f.input.cmdX;
  const y = f.input.cmdX !== 0 && f.input.cmdY !== 0 && burstOf(f)?.key !== "E" ? 0 : f.input.cmdY;
  spend(f, B.step);
  const b = basis(w, f);
  const l = Math.max(1, len2(x, y));
  endAction(f);
  setState(f, ST.step, M.stepFrames);
  f.dirX = (b.fx * y + b.rx * x) / l;
  f.dirZ = (b.fz * y + b.rz * x) / l;
  f.rainbow = rainbow ? 1 : 0;
  f.yaw = atan2(b.fx, b.fz);
  f.cut = M.stepCut;
  f.vy = 0;
  cutHoming(w, f);
  emit(w, "step", f, rainbow ? 1 : 0);
}

function startJump(w: World, f: Fighter): void {
  f.tapBoost = f.boost;
  const steered = f.input.x !== 0 || f.input.y !== 0;
  if (f.st === ST.dash || f.st === ST.dashEnd || f.st === ST.step || f.st === ST.slide) {
    const k = steered && f.st !== ST.step ? M.hopCarrySteered : M.hopCarry;
    f.vx *= k;
    f.vz *= k;
  }
  setState(f, ST.rise);
  f.grounded = 0;
  emit(w, "jump", f);
}

function startAction(w: World, f: Fighter, a: ActionDef, cancelled: boolean): boolean {
  const slot = ammoSlot(f, a);
  if (a.ammo) {
    if (f.ammo[slot]! < (a.ammo.use ?? 1)) {
      emit(w, "empty", f);
      return false;
    }
  }
  const [lx, lz] = lever(w, f);
  endAction(f);
  if (a.ammo) f.ammo[slot]! -= a.ammo.use ?? 1;
  f.act = a;
  f.af = 0;
  f.actCancelled = cancelled ? 1 : 0;
  const lock = lockState(w, f);
  f.actTrack = lock.red ? 1 : 0;
  const off = lock.target ? Math.abs(wrap(atan2(lock.target.x - f.x, lock.target.z - f.z) - f.yaw)) : 0;
  const turned = a.move === "free" && off > SYSTEM.lock.sideArc;
  f.actTurned = turned ? 1 : 0;
  if (a.cost) spend(f, a.cost);
  if (f.inv > 0 && f.st !== ST.enter) f.inv = Math.min(f.inv, SYSTEM.react.wakeInvincibleAttack);
  if (a.move === "stop" || turned) {
    if (a.glide?.toward === "lever") {
      const b = basis(w, f);
      f.dirX = lx || lz ? lx : b.fx;
      f.dirZ = lx || lz ? lz : b.fz;
    }
    setState(f, ST.act);
    f.vy *= 0.2;
  } else if (f.st === ST.act) setState(f, f.grounded ? ST.ground : ST.fall);
  if (a.id.endsWith(".super")) {
    f.superUsed = 1;
    emit(w, "super", f, 0, a.id);
  } else emit(w, "charge", f, 0, a.id);
  return true;
}

function startMelee(w: World, f: Fighter): void {
  const key = meleeKey(f, f.st === ST.dash || f.st === ST.dashEnd);
  const side = f.input.cmdX || 1;
  endAction(f);
  f.mk = key;
  f.mSide = side;
  f.mPhase = 0;
  f.actTrack = lockState(w, f).red ? 1 : 0;
  if (f.inv > 0) f.inv = Math.min(f.inv, SYSTEM.react.wakeInvincibleAttack);
  setState(f, ST.act);
  const b = basis(w, f);
  f.yaw = atan2(b.fx, b.fz);
  f.vy = 0;
  if (key === "s") {
    f.dirX = b.fx * 0.8 + b.rx * side * 0.6;
    f.dirZ = b.fz * 0.8 + b.rz * side * 0.6;
  } else {
    f.dirX = b.fx;
    f.dirZ = b.fz;
  }
}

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
  spec(f).actions.main.concat(spec(f).actions.sub, [spec(f).actions.spShot, spec(f).actions.chargeShot]).forEach((a) => {
    if (a.ammo) f.ammo[ammoSlot(f, a)] = a.ammo.max;
  });
  if (escaping) {
    f.inv = b.escapeInvincible;
    f.yellow = 0;
    f.hard = 0;
    f.corr = 0;
    f.taken = 0;
    f.downValue = 0;
    setState(f, ST.burst, b.escapeLock);
    f.vx = 0; f.vy = 0.3; f.vz = 0;
  } else {
    f.inv = Math.max(f.inv, 14);
    setState(f, ST.burst, 14);
    f.vy = 0;
  }
  cutHoming(w, f);
  emit(w, "burst", f, full ? 1 : 0, type.key);
  return true;
}
const burstTypeOf = (f: Fighter) => BURSTS[f.burstType]!;

function command(w: World, f: Fighter): void {
  const i = f.input;
  const cmd = i.cmd;
  if (cmd === CMD.none) return;
  if (cmd === CMD.burst) {
    if (f.burstLeft > 0) {
      if (!f.superUsed && !isReacting(f) && (isFree(f) || f.st === ST.act)) {
        noCmd(f);
        startAction(w, f, spec(f).actions.super, false);
      }
      return;
    }
    if (tryBurst(w, f)) noCmd(f);
    return;
  }
  const free = isFree(f) || (f.st === ST.haul && f.sf >= SYSTEM.line.haulFree);
  const acting = f.st === ST.act;
  if (f.st === ST.recoil && cmd !== CMD.step && cmd !== CMD.dash) return;
  if (!free && !acting && f.st !== ST.recoil) return;
  if (f.st === ST.step && f.sf < 2) return;
  if (f.st === ST.ukemi && f.sf < 10) return;

  if (cmd === CMD.guard) {
    if (!free || f.guardCool > 0 || f.act) return;
    noCmd(f);
    endAction(f);
    setState(f, ST.guard, SYSTEM.react.guardFrames);
    f.guardDrain = 0;
    f.guardGain = 0;
    const b = basis(w, f);
    f.yaw = atan2(b.fx, b.fz);
    f.vy = 0;
    return;
  }
  if (cmd === CMD.step) {
    if (f.boost <= 0) return;
    if (acting && !isMeleeAct(f) && !f.act?.stepOk && burstOf(f)?.shotStep !== true) return;
    if (f.act?.noDash) return;
    if (f.st === ST.step && f.sf < M.stepRechain) return;
    const next = i.follow;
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
    if (f.boost <= 0 || f.act?.noDash) return;
    noCmd(f);
    startDash(w, f);
    return;
  }
  if (cmd === CMD.jump) {
    if (acting || f.boost <= 0) return;
    if (f.st === ST.dash && f.sf < 3) return;
    noCmd(f);
    startJump(w, f);
    return;
  }
  if (cmd === CMD.melee) {
    if (f.mk) {
      f.mNext = 1;
      noCmd(f);
      return;
    }
    if (f.act && !canCancel(f, cmd)) return;
    noCmd(f);
    startMelee(w, f);
    return;
  }
  const a = actionFor(f, cmd);
  if (!a) {
    noCmd(f);
    return;
  }
  const busy = f.act !== null || f.mk !== "";
  if (busy && !canCancel(f, cmd)) return;
  const wasShot = f.act?.weapon === "shot" || f.act?.weapon === "special";
  const penal = busy && wasShot && a.weapon === "shot" && cmd !== CMD.main && cmd !== CMD.chargeShot;
  noCmd(f);
  startAction(w, f, a, penal);
}

function swingHit(w: World, f: Fighter, s: MeleeStage, hits: Hit[], heavy: boolean, source: string, reachBonus = 0): number {
  let n = 0;
  for (const v of w.fighters) {
    if (v.team === f.team || !alive(v) || v.inv > 0 || v.yellow) continue;
    const dx = v.x - f.x;
    const dz = v.z - f.z;
    const d = len2(dx, dz);
    if (d > s.reach + reachBonus || Math.abs(v.y - f.y) > 12) continue;
    if (d > 4 && Math.abs(wrap(atan2(dx, dz) - f.yaw)) > s.arc) continue;
    const nx = d > 0.1 ? dx / d : sin(f.yaw);
    const nz = d > 0.1 ? dz / d : cos(f.yaw);
    n++;
    hits.push({
      victim: v, attacker: f, dmg: s.dmg, corr: s.corr, down: s.down, hit: s.hit, flinch: 1, fromX: f.x, fromZ: f.z, dirX: nx, dirZ: nz,
      push: s.launch[0], lift: s.launch[1], melee: true, rate: 1, heavy, source, x: f.x + nx * Math.max(3, d - 2), y: f.y + 11, z: f.z + nz * Math.max(3, d - 2),
    });
  }
  return n;
}

function chase(w: World, f: Fighter, speed: number, bend: number): number {
  const t = lockState(w, f).target;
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
      ty = clamp((t.y - f.y) * 0.14, -speed * 0.75, speed * 0.75);
    }
  }
  f.yaw = atan2(f.dirX, f.dirZ);
  f.vx = f.dirX * speed;
  f.vz = f.dirZ * speed;
  f.vy = ty;
  if (ty > 0.02) f.grounded = 0;
  return dist;
}

function updateMelee(w: World, f: Fighter, hits: Hit[]): void {
  const d = meleeOf(f)!;
  const b = burstOf(f);
  const rate = b ? b.chase : 1;
  f.af++;
  if (f.mPhase === 0) {
    if (f.af === 1) emit(w, "charge", f, 1, d.id);
    const limit = f.actTrack ? Math.round(d.rush * rate) : 6;
    if (f.boost > 0) spend(f, B.meleeRushDrain);
    const dist = chase(w, f, d.speed * speedRate(f) * (b ? 1 + (rate - 1) * 0.6 : 1), d.bend);
    if (f.af >= 2 && (dist <= d.approach || f.af >= limit)) {
      f.mPhase = 1;
      f.af = 0;
      spend(f, B.meleeSwing);
      f.vy *= 0.3;
    }
    return;
  }
  const s = d.stages[f.mStage]!;
  const tempo = f.burstLeft > 0 ? 0.9 : 1;
  const at = Math.round(s.start * tempo);
  const end = Math.round(s.total * tempo);
  if (f.af === Math.max(1, at - 5)) emit(w, "swing", f, f.mStage, d.id);
  if (f.af < at) {
    const t = lockState(w, f).target;
    if (t && f.actTrack && alive(t)) {
      const dx = t.x - f.x;
      const dz = t.z - f.z;
      const dd = Math.max(0.01, len2(dx, dz));
      f.yaw = turnTo(f.yaw, atan2(dx, dz), 0.16);
      const close = clamp((dd - d.hold) / Math.max(1, at - f.af + 1), -0.9, s.lunge * 1.6);
      f.vx = sin(f.yaw) * close;
      f.vz = cos(f.yaw) * close;
      f.vy = clamp((t.y - f.y) * 0.2, -2, 2);
      if (f.vy > 0.02) f.grounded = 0;
    } else {
      f.vx = sin(f.yaw) * s.lunge * 0.7;
      f.vz = cos(f.yaw) * s.lunge * 0.7;
      f.vy = 0;
    }
  } else if (f.af < at + s.active) {
    const every = s.every ?? 99;
    if (s.hits ? (f.af - at) % every === 0 && f.mHits < s.hits : f.mHits === 0) {
      const n = swingHit(w, f, s, hits, s.hit === "hard" || (f.mStage > 0 && f.mStage === d.stages.length - 1), d.id);
      if (n) f.mHits++;
    }
    f.vx *= 0.86;
    f.vz *= 0.86;
    f.vy *= 0.6;
  } else {
    f.vx *= 0.84;
    f.vz *= 0.84;
    f.vy *= 0.7;
    if (f.mNext && f.mHits > 0 && f.mStage + 1 < d.stages.length) {
      f.mStage++;
      f.af = 0;
      f.mHits = 0;
      f.mNext = 0;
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

function updateAction(w: World, f: Fighter, hits: Hit[]): void {
  const a = f.act!;
  const quick = f.burstLeft > 0 && f.af < a.start && f.af > 0 && f.af % 7 === 0 && !a.noDash;
  f.af += quick ? 2 : 1;
  for (const s of a.spawns ?? []) {
    if (f.af === s.at || (quick && f.af === s.at + 1)) {
      const lock = lockState(w, f);
      if (s.shot.kind !== "drone" && s.shot.kind !== "mine") f.actTrack = lock.red ? 1 : 0;
      if (a.turn && lock.target) f.yaw = atan2(lock.target.x - f.x, lock.target.z - f.z);
      fire(w, f, s, a.id, f.actCancelled ? SYSTEM.damage.cancelRate : 1, lock.red);
    }
  }
  if (a.mode && f.af >= a.start && f.af - (quick ? 2 : 1) < a.start) {
    f.mode = a.mode.toggle ? 1 - f.mode : (a.mode.set ?? 0);
    f.modeLeft = a.mode.frames ?? 0;
    emit(w, "mode", f, f.mode);
  }
  if (a.aid && f.af >= a.start && f.af - (quick ? 2 : 1) < a.start) {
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
      const pull = Math.min(70, Math.max(0, d - 14));
      m.vx = (dx / d) * pull * 0.075;
      m.vz = (dz / d) * pull * 0.075;
      m.vy = 0.5;
      m.grounded = 0;
      m.stop = 0;
      f.dirX = 0;
      f.dirZ = 0;
      emit(w, "tow", f, 1, "", m.slot);
    } else if (m && alive(m)) emit(w, "tow", f, 0, "", m.slot);
  }
  const heavy = HEAVY[a.id];
  if (heavy && f.af >= heavy.start && f.af < heavy.start + heavy.active) {
    const every = heavy.every ?? 99;
    if (heavy.hits ? (f.af - heavy.start) % every === 0 && f.mHits < heavy.hits : f.mHits === 0) {
      if (f.af === heavy.start || heavy.hits) emit(w, "swing", f, 3, a.id);
      const last = heavy.hits !== undefined && f.mHits === heavy.hits - 1;
      if (swingHit(w, f, last ? { ...heavy, dmg: heavy.dmg * 3, down: 5, hit: "hard", launch: [2.8, 0.9] } : heavy, hits, true, a.id)) f.mHits++;
    }
  }
  const stopped = a.move === "stop" || f.actTurned === 1;
  if (stopped && f.st === ST.act) {
    const lock = lockState(w, f);
    const g = a.glide;
    if (g && f.af >= g.from && f.af <= g.to && f.boost >= 0) {
      if (g.toward === "ally") {
        const m = allyOf(w, f);
        if (m && alive(m) && !(f.dirX === 0 && f.dirZ === 0)) {
          const dx = m.x - f.x;
          const dy = m.y - f.y;
          const dz = m.z - f.z;
          const d = Math.max(0.01, len3(dx, dy, dz));
          const v = d < 16 ? 0 : g.speed;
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
        const v = g.speed * speedRate(f) * (1 - k * k * 0.55);
        f.vx = f.dirX * v;
        f.vz = f.dirZ * v;
        f.vy = g.lift * (1 - k);
        if (g.lift) f.grounded = 0;
        if (lock.target) f.yaw = turnTo(f.yaw, atan2(lock.target.x - f.x, lock.target.z - f.z), 0.3);
      } else {
        if (f.af === g.from) {
          const b = basis(w, f);
          f.dirX = b.fx;
          f.dirZ = b.fz;
        }
        const rise = f.vy;
        const dist = chase(w, f, g.speed * speedRate(f), g.bend ?? 0.03);
        if (dist < 7) {
          f.vx *= 0.2;
          f.vz *= 0.2;
        }
        if (g.lift) {
          const k = (f.af - g.from) / (g.to - g.from);
          f.vy = g.lift * (1 - k * 2.1);
          f.grounded = 0;
        } else if (!f.actTrack) f.vy = rise * 0.8;
      }
    } else {
      const slip = a.slip ?? M.stopSlip;
      f.vx *= slip;
      f.vz *= slip;
      if (a.ground && f.af > a.start - 2 && !f.grounded) f.vy = Math.max(M.terminal * 1.3, f.vy - M.gravity * 2);
      else f.vy *= 0.72;
      if (a.turn || f.actTurned) {
        if (lock.target && f.af <= a.start) f.yaw = turnTo(f.yaw, atan2(lock.target.x - f.x, lock.target.z - f.z), 0.24);
      }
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
      const v = m.walk * rate;
      f.vx += (lx * v - f.vx) * 0.22;
      f.vz += (lz * v - f.vz) * 0.22;
      if (steered) f.yaw = turnTo(f.yaw, atan2(lx, lz), m.turn * 1.6);
      break;
    }
    case ST.rise: {
      f.vy += (m.rise * rate - f.vy) * M.riseAccel;
      f.vx *= M.riseDrag;
      f.vz *= M.riseDrag;
      if (steered) {
        const v = m.walk * 1.25 * rate;
        f.vx += (lx * v - f.vx) * M.riseSteer;
        f.vz += (lz * v - f.vz) * M.riseSteer;
        f.yaw = turnTo(f.yaw, atan2(lx, lz), m.turn);
      }
      spend(f, SYSTEM.boostMax / B.riseFrames);
      if ((!holdJump && f.sf > 4) || f.boost <= 0) setState(f, ST.fall);
      break;
    }
    case ST.fall: {
      f.vy = Math.max(M.terminal, f.vy - M.gravity);
      f.vx = f.vx * M.airDrag + lx * M.airDrift;
      f.vz = f.vz * M.airDrag + lz * M.airDrift;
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
      const v = (m.cruise + (m.dash - m.cruise) * k * (2 - k)) * rate * (f.rainbow ? B.backDashSpeed : 1);
      f.vx = f.dirX * v;
      f.vz = f.dirZ * v;
      f.vy = m.crawler ? (f.grounded ? 0 : Math.max(-0.7, f.vy - 0.03)) : f.sf < 10 ? M.dashLift : 0;
      const hold = steered || holdJump;
      if (f.sf > B.cruiseStart) spend(f, B.cruisePerFrame);
      if ((f.sf >= M.dashMin && !hold) || (f.boost <= 0 && f.sf > B.cruiseStart)) {
        if (f.grounded) setState(f, ST.slide, M.slideFrames);
        else setState(f, ST.dashEnd, M.dashEnd);
      }
      break;
    }
    case ST.dashEnd: {
      f.vx *= 0.95;
      f.vz *= 0.95;
      f.vy = -0.03 * f.sf;
      if (f.sf >= f.sd) setState(f, ST.fall);
      break;
    }
    case ST.slide: {
      f.vx *= 0.945;
      f.vz *= 0.945;
      if (f.sf >= f.sd) {
        if (f.boost <= 0) touchDown(w, f);
        else toFree(f);
      }
      break;
    }
    case ST.step: {
      const k = f.sf / M.stepFrames;
      const v = M.stepSpeed * (f.rainbow ? M.rainbowRate : 1) * rate * (1 - k * k * 0.75);
      const b = basis(w, f);
      f.yaw = atan2(b.fx, b.fz);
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
          f.vy = 0.45;
          f.grounded = 0;
          setState(f, ST.fall);
        } else setState(f, ST.stepEnd, M.stepEnd);
      }
      break;
    }
    case ST.stepEnd: {
      f.vx *= 0.9;
      f.vz *= 0.9;
      f.vy = -0.02 * f.sf;
      if (f.sf >= f.sd) setState(f, ST.fall);
      break;
    }
    case ST.land: {
      f.vx *= 0.8;
      f.vz *= 0.8;
      f.vy = 0;
      if (f.sf >= f.sd) {
        f.boost = SYSTEM.boostMax;
        f.airborneOver = 0;
        setState(f, ST.ground);
      }
      break;
    }
    case ST.guard: {
      f.vx *= 0.9;
      f.vz *= 0.9;
      f.vy *= 0.6;
      const active = f.sf < f.sd - SYSTEM.react.guardEnd;
      if (active && f.sf >= f.sd - SYSTEM.react.guardEnd - 1 && i.y > 0 && f.boost > 0 && f.guardDrain < B.guardHoldMax) {
        f.sd++;
        f.guardDrain += B.guardDrain;
        spend(f, B.guardDrain);
      }
      if (f.sf >= f.sd) toFree(f);
      break;
    }
    case ST.guardHit: {
      f.vx *= 0.88;
      f.vz *= 0.88;
      f.vy = 0;
      if (f.sf >= f.sd) toFree(f);
      break;
    }
    case ST.recoil:
    case ST.burst: {
      f.vx *= 0.88;
      f.vz *= 0.88;
      f.vy *= 0.8;
      if (f.sf >= f.sd) toFree(f);
      break;
    }
    case ST.stagger: {
      f.vx *= 0.88;
      f.vz *= 0.88;
      f.vy = f.grounded ? 0 : Math.max(-0.4, f.vy * 0.9 - 0.012);
      if (f.sf >= f.sd) {
        f.boost = Math.max(f.boost, B.staggerFloor);
        toFree(f);
      }
      break;
    }
    case ST.stun: {
      f.vx *= 0.94;
      f.vz *= 0.94;
      f.vy = f.grounded ? 0 : f.vy * 0.93 - 0.004;
      if (f.sf >= f.sd) {
        f.boost = Math.max(f.boost, B.staggerFloor);
        toFree(f);
      }
      break;
    }
    case ST.knock: {
      f.vx *= 0.978;
      f.vz *= 0.978;
      f.vy = Math.max(M.terminal, f.vy - 0.048);
      if (!f.hard && f.sf >= SYSTEM.react.knockLock && (i.btn & ~i.prev & 7) !== 0 && f.hp > 0) {
        noCmd(f);
        cutHoming(w, f);
        f.boost = Math.min(SYSTEM.boostMax, f.boost + B.ukemi);
        setState(f, ST.ukemi, SYSTEM.react.ukemi);
        f.vx = lx * 1.1;
        f.vz = lz * 1.1;
        f.vy = 0.7;
        emit(w, "wake", f, 0);
      }
      break;
    }
    case ST.haul: {
      f.vx *= 0.975;
      f.vz *= 0.975;
      f.vy -= 0.05;
      if (f.sf >= f.sd) setState(f, ST.fall);
      break;
    }
    case ST.ukemi: {
      f.vx *= 0.96;
      f.vz *= 0.96;
      f.vy -= 0.035;
      if (f.sf >= f.sd) setState(f, ST.fall);
      break;
    }
    case ST.down: {
      f.vx *= 0.88;
      f.vz *= 0.88;
      f.vy = 0;
      const press = (i.btn & ~i.prev) !== 0 || steered;
      if (f.sf >= SYSTEM.react.downMin && (press || f.sf >= SYSTEM.react.downMax)) {
        const pop = (i.btn & BTN.jump) !== 0;
        setState(f, ST.getUp, pop ? SYSTEM.react.popUp : SYSTEM.react.getUp);
        f.rainbow = pop ? 1 : 0;
        f.inv = f.sd + SYSTEM.react.wakeInvincible;
        f.yellow = 0;
        noCmd(f);
      }
      break;
    }
    case ST.getUp: {
      f.vx = 0;
      f.vz = 0;
      f.yellow = 0;
      if (f.rainbow) {
        f.vy = f.sf < f.sd - 8 ? 0 : 0.9;
        if (f.vy > 0) f.grounded = 0;
      } else f.vy = 0;
      if (f.sf >= f.sd) {
        f.hard = 0;
        f.corr = 0;
        f.taken = 0;
        f.downValue = 0;
        f.boost = SYSTEM.boostMax;
        emit(w, "wake", f, 1);
        setState(f, f.grounded ? ST.ground : ST.fall);
      }
      break;
    }
    case ST.enter: {
      f.vy = Math.max(-2.4, f.vy - 0.05);
      break;
    }
    default:
  }
}

function reloadAll(f: Fighter): void {
  const rate = burstOf(f)?.reload ?? 1;
  const a = spec(f).actions;
  const list = [a.main[0], a.main[1], a.sub[0], a.sub[1], a.spShot, a.spMelee, a.chargeShot, a.chargeMelee];
  for (let k = 0; k < list.length; k++) {
    const d = list[k]?.ammo;
    if (!d || f.ammo[k]! >= d.max) continue;
    if (d.mode === "all" && f.ammo[k]! > 0) continue;
    if (list[k] === f.act) continue;
    if (list[k]!.mode?.frames && f.modeLeft > 0) continue;
    f.reload[k]! += rate;
    if (f.reload[k]! >= d.reload) {
      f.reload[k] = 0;
      f.ammo[k] = d.mode === "all" ? d.max : f.ammo[k]! + 1;
    }
  }
}

export function stepFighter(w: World, f: Fighter, hits: Hit[]): void {
  const i = f.input;
  if (f.st === ST.dead) return;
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
    if (f.targetHold > 40) {
      const next = pickTarget(w, f, f.target);
      if (next !== f.target) f.target = next;
      f.targetHold = 0;
    }
  } else f.targetHold = 0;

  reloadAll(f);
  if (f.inv > 0) f.inv--;
  if (f.guardCool > 0) f.guardCool--;
  if (f.guardBuff > 0) f.guardBuff--;
  if (f.spliceBy >= 0 && ++f.spliceAge > SYSTEM.splice.window) f.spliceBy = -1;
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
    if (f.comboAge > 60) f.flinch = 0;
  }
  if (f.stop > 0) {
    f.stop--;
    if (i.cmd === CMD.burst) command(w, f);
    return;
  }
  if (f.boost <= 0 && !f.grounded && isFree(f)) f.airborneOver++;
  if (f.airborneOver < M.overheatPenalty) command(w, f);
  updateBody(w, f);
  if (f.mk) updateMelee(w, f, hits);
  else if (f.act) updateAction(w, f, hits);

  f.x += f.vx;
  f.y += f.vy;
  f.z += f.vz;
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
  const hover = f.st === ST.dash && !spec(f).crawler;
  if (hover && f.y < floor + 1.4) {
    f.y = Math.min(floor + 1.4, f.y + 0.5);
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
    case ST.ukemi:
    case ST.haul:
      if (f.act && f.actTurned) return;
      touchDown(w, f);
      break;
    case ST.dash:
      f.grounded = 1;
      f.vy = 0;
      break;
    case ST.knock:
      f.vy = 0;
      f.grounded = 1;
      emit(w, "down", f, len3(f.vx, 0, f.vz));
      setState(f, ST.down);
      break;
    case ST.enter:
      f.grounded = 1;
      f.boost = SYSTEM.boostMax;
      f.inv = SYSTEM.react.wakeInvincible;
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

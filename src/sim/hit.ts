import { SYSTEM, type HitKind, type MeleeStage } from "../tuning.ts";
import { DEG, atan2, clamp, cos, len2, sin, wrap } from "./math.ts";
import { ST, type Assist, type Fighter, type Shot, type World, alive, allyOf, burstOf, bySlot, emit, isReacting, spec } from "./state.ts";

export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface Hit {
  victim: Fighter;
  attacker: Fighter;
  dmg: number;
  corr: number;
  down: number;
  hit: HitKind;
  flinch: number;
  fromX: number;
  fromZ: number;
  dirX: number;
  dirZ: number;
  push: number;
  lift: number;
  melee: boolean;
  rate: number;
  heavy: boolean;
  remote: boolean;
  source: string;
  x: number;
  y: number;
  z: number;
}

const GUTS_ATTACK: [number, number][] = [[0.1, 1.15], [0.2, 1.11], [0.3, 1.08], [0.5, 1.04]];
const GUTS_GUARD: Record<number, [number, number][]> = {
  3000: [[0.05, 0.9], [0.2, 0.93], [0.4, 0.96]],
  2500: [[0.05, 0.9], [0.2, 0.92], [0.4, 0.95]],
  2000: [[0.1, 0.86], [0.25, 0.9], [0.45, 0.94]],
  1500: [[0.1, 0.8], [0.3, 0.85], [0.5, 0.9]],
};
const tier = (table: [number, number][], ratio: number): number => {
  for (const [limit, rate] of table) if (ratio <= limit) return rate;
  return 1;
};

export function facingError(f: Fighter, x: number, z: number): number {
  return Math.abs(wrap(atan2(x - f.x, z - f.z) - f.yaw));
}

export function gainEx(f: Fighter, amount: number): void {
  if (f.burstLeft > 0) return;
  f.ex = clamp(f.ex + amount, 0, 100);
}

export function endAction(f: Fighter): void {
  f.act = null;
  f.af = 0;
  f.mk = "";
  f.mStage = 0;
  f.mPhase = 0;
  f.mHits = 0;
  f.mNext = 0;
  f.actTrack = 0;
  f.actTurned = 0;
}

export function setState(f: Fighter, st: Fighter["st"], frames = 0): void {
  if (st !== ST.rise && st !== ST.fall) f.hop = 0;
  f.st = st;
  f.sf = 0;
  f.sd = frames;
}

export function applyHit(w: World, h: Hit): "miss" | "hit" | "guard" | "deflect" | "counter" {
  const v = h.victim;
  if (v.inv > 0 || v.yellow || v.st === ST.dead || v.st === ST.enter) return "miss";
  const angle = facingError(v, h.fromX, h.fromZ);
  if ((v.st === ST.guard && v.sf < v.sd - SYSTEM.react.guardEnd) && angle <= 60 * DEG) {
    const strong = h.melee && !h.remote && burstOf(h.attacker)?.key === "F";
    setState(v, ST.guardHit, strong ? 60 : SYSTEM.react.guardLock);
    v.yaw = atan2(h.fromX - v.x, h.fromZ - v.z);
    v.vx = h.dirX * 0.6;
    v.vz = h.dirZ * 0.6;
    v.vy = 0;
    v.guardCool = SYSTEM.react.guardCooldown;
    if (!v.guardGain) {
      v.guardGain = 1;
      gainEx(v, SYSTEM.ex.guard);
      if (!strong) v.boost = Math.min(SYSTEM.boostMax, v.boost + SYSTEM.boost.guardReward);
    }
    if (v.corr === 0) v.guardBuff = SYSTEM.damage.guardBuffFrames;
    emit(w, "guard", v, strong ? 1 : 0, "", h.attacker.slot, h);
    return "guard";
  }
  if (v.act?.barrier && !h.melee && v.af >= v.act.barrier.from && v.af <= v.act.barrier.to && (v.act.barrier.around || angle < 75 * DEG)) {
    emit(w, "deflect", v, 0, "", h.attacker.slot, h);
    return "deflect";
  }
  if (v.act?.counter && h.melee && v.af >= v.act.counter.from && v.af <= v.act.counter.to) {
    emit(w, h.remote ? "deflect" : "counter", v, 0, "", h.attacker.slot, h);
    return h.remote ? "deflect" : "counter";
  }

  const vb = burstOf(v);
  const ab = burstOf(h.attacker);
  const lying = v.st === ST.down;
  let rate = h.rate * (vb ? vb.guard : 1);
  if (ab) rate *= h.melee ? ab.melee : ab.shot;
  rate *= tier(GUTS_ATTACK, h.attacker.hp / h.attacker.hpMax) * tier(GUTS_GUARD[spec(v).cost]!, v.hp / v.hpMax);
  if (lying) rate *= SYSTEM.damage.downedRate;
  const additive = Math.max(SYSTEM.damage.floor, 1 - v.corr - (v.guardBuff > 0 && v.corr === 0 ? SYSTEM.damage.guardBuff : 0));
  let dmg = h.dmg * additive * rate;
  const room = SYSTEM.damage.bigThreshold - v.taken;
  if (dmg > room) dmg = Math.max(0, room) + (dmg - Math.max(0, room)) * SYSTEM.damage.bigRate;
  dmg = Math.min(v.hp, Math.ceil(dmg - 1e-6));

  const spliced = !w.setup.noSplice && v.spliceBy >= 0 && v.spliceBy !== h.attacker.slot && v.spliceAge < SYSTEM.splice.window && bySlot(w, v.spliceBy)?.team === h.attacker.team;
  v.corr = Math.min(1 - SYSTEM.damage.floor, v.corr + h.corr * (spliced ? SYSTEM.splice.corrRate : 1));
  if (spliced) {
    emit(w, "splice", h.attacker, 0, "", v.slot, h);
    gainEx(h.attacker, SYSTEM.splice.ex);
    const mate = allyOf(w, h.attacker);
    if (mate) gainEx(mate, SYSTEM.splice.ex);
    const line = w.lines[h.attacker.team as 0 | 1];
    if (line.cool > 1) line.cool = Math.max(1, line.cool - SYSTEM.splice.wind);
  }
  v.spliceBy = h.attacker.slot;
  v.spliceAge = 0;
  const downRate = ab ? (h.melee ? ab.meleeDown : SYSTEM.ex.downRate) : 1;
  v.downValue = Math.ceil((v.downValue + h.down * downRate) * 100 - 1e-6) / 100;
  v.comboAge = 0;
  v.taken += dmg;
  if (w.setup.training) v.hp = Math.max(1, v.hp - dmg);
  else v.hp -= dmg;
  v.lastHitBy = h.attacker.slot;
  h.attacker.dealt += dmg;
  if (v.st === ST.land) {
    h.attacker.landHits++;
    if (v.taken === dmg) {
      h.attacker.caughtOn++;
      v.caught++;
    }
  }
  gainEx(h.attacker, (dmg / 100) * SYSTEM.ex.dealtPer100);
  gainEx(v, (dmg / v.hpMax) * 100 * SYSTEM.ex.hurtPerPercent[spec(v).cost]!);

  const forced = v.downValue >= SYSTEM.damage.downLimit - 1e-9;
  emit(w, "hit", v, dmg, h.source, h.attacker.slot, h);
  if (h.melee) {
    v.stop = h.heavy ? SYSTEM.react.heavyHitstop : SYSTEM.react.hitstop;
  }
  const armored = v.act?.armor && v.af >= v.act.armor.from && v.af <= v.act.armor.to;
  if (v.hp <= 0) return "hit";
  if (armored && !forced) return "hit";
  if (forced) {
    v.yellow = 1;
    emit(w, "forced", v, 0, "", h.attacker.slot);
  }
  if (lying) {
    if (forced) v.sf = 0;
    return "hit";
  }
  if (!forced && h.flinch < 1) {
    v.flinch += h.flinch;
    if (v.flinch < 1 - 1e-9 && !isReacting(v)) return "hit";
    v.flinch = 0;
  }

  endAction(v);
  const falling = v.st === ST.knock;
  const knock = forced || h.hit === "knock" || h.hit === "hard" || falling;
  if (knock) {
    setState(v, ST.knock, 0);
    v.hard = h.hit === "hard" || forced ? 1 : 0;
    const soft = falling && (h.hit === "stagger" || h.hit === "stun");
    v.vx = h.dirX * (soft ? 0.35 : h.push || 1.1);
    v.vz = h.dirZ * (soft ? 0.35 : h.push || 1.1);
    v.vy = soft ? 0.72 : h.lift || 0.8;
    v.grounded = 0;
  } else if (h.hit === "stun") {
    setState(v, ST.stun, SYSTEM.react.stun);
    v.vx = 0; v.vy = 0; v.vz = 0;
  } else if (h.hit === "pull") {
    setState(v, ST.stun, 54);
    const dx = h.attacker.x - v.x;
    const dz = h.attacker.z - v.z;
    const d = Math.max(1, len2(dx, dz));
    const reach = Math.max(0, d - 13);
    v.vx = (dx / d) * reach * 0.061;
    v.vz = (dz / d) * reach * 0.061;
    v.vy = clamp((h.attacker.y - v.y) * 0.05, -1, 1);
    if (v.vy > 0) v.grounded = 0;
  } else {
    setState(v, ST.stagger, h.melee ? SYSTEM.react.hardStagger : SYSTEM.react.stagger);
    v.vx = h.dirX * (h.melee ? h.push : 0.55);
    v.vz = h.dirZ * (h.melee ? h.push : 0.55);
    v.vy = h.melee && !v.grounded ? h.lift : 0;
  }
  return "hit";
}

export function dismiss(w: World, q: Assist, gone: Exclude<Assist["gone"], "">): void {
  if (q.state === "go") return;
  q.state = "go";
  q.sf = 0;
  q.gone = gone;
  emit(w, "leave", bySlot(w, q.owner)!, gone === "done" ? 0 : gone === "broken" ? 1 : 2, `${q.source}|${q.spec.unit}`, q.id, { x: q.x, y: q.y + SYSTEM.body.center, z: q.z });
}

export function hurtAssist(w: World, q: Assist, dmg: number): void {
  if (q.state !== "work") return;
  q.hp -= dmg;
  if (q.hp <= 0) dismiss(w, q, "broken");
}

export function hurtShot(w: World, q: Shot, dmg: number): void {
  if (q.dead || q.hp <= 0) return;
  q.hp -= dmg;
  if (q.hp > 0) return;
  q.dead = 1;
  emit(w, "fizzle", null, 0, q.spec.look, q.owner, q);
}

export function swingHit(w: World, o: Pose, by: Fighter, s: MeleeStage, hits: Hit[], heavy: boolean, source: string, scale = 1, remote = false): number {
  let n = 0;
  const reach = s.reach * scale;
  const inside = (x: number, y: number, z: number, pad: number): number => {
    const d = len2(x - o.x, z - o.z);
    if (d > reach + pad || Math.abs(y - o.y) > SYSTEM.melee.tall) return -1;
    return d > 4 && Math.abs(wrap(atan2(x - o.x, z - o.z) - o.yaw)) > s.arc ? -1 : d;
  };
  for (const v of w.fighters) {
    if (v.team === by.team || !alive(v) || v.inv > 0 || v.yellow) continue;
    const d = inside(v.x, v.y, v.z, 0);
    if (d < 0) continue;
    const nx = d > 0.1 ? (v.x - o.x) / d : sin(o.yaw);
    const nz = d > 0.1 ? (v.z - o.z) / d : cos(o.yaw);
    n++;
    hits.push({
      victim: v, attacker: by, dmg: s.dmg, corr: s.corr, down: s.down, hit: s.hit, flinch: 1, fromX: o.x, fromZ: o.z, dirX: nx, dirZ: nz,
      push: s.launch[0], lift: s.launch[1], melee: true, rate: 1, heavy, remote, source, x: o.x + nx * Math.max(3, d - 2), y: o.y + 11, z: o.z + nz * Math.max(3, d - 2),
    });
  }
  for (const q of w.assists) if (q.team !== by.team && q.state === "work" && inside(q.x, q.y, q.z, 0) >= 0) hurtAssist(w, q, s.dmg);
  for (const q of w.shots) if (q.team !== by.team && q.hp > 0 && q.spec.kind === "drone" && inside(q.x, q.y - 9, q.z, q.spec.radius) >= 0) hurtShot(w, q, s.dmg);
  return n;
}

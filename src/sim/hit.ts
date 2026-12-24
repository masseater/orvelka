import { SYSTEM, type Fells, type Grip, type HitKind, type MeleeStage } from "../tuning.ts";
import { atan2, clamp, cos, len2, sin, wrap } from "./math.ts";
import { spinOf } from "./course.ts";
import { groundAt } from "./stage.ts";
import { limp } from "./rouse.ts";
import { ST, type Assist, type Fighter, type Shot, type World, alive, burstOf, bySlot, emit, isReacting, meleeOf, spec } from "./state.ts";

const R = SYSTEM.react;
const SWEPT = SYSTEM.melee.swept;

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
  pin?: number | undefined;
  stop?: number | undefined;
  grip?: Grip | undefined;
  fells?: Fells | undefined;
  held?: boolean;
  flinch: number;
  slow: number;
  unblockable?: true | undefined;
  fromX: number;
  fromZ: number;
  above: boolean;
  dirX: number;
  dirZ: number;
  push: number;
  lift: number;
  melee: boolean;
  rate: number;
  heavy: boolean;
  remote: boolean;
  source: string;
  shot: number;
  x: number;
  y: number;
  z: number;
}

const tier = (table: readonly (readonly [number, number])[], ratio: number): number => {
  for (const [limit, rate] of table) if (ratio <= limit) return rate;
  return 1;
};

export function facingError(f: Fighter, x: number, z: number): number {
  return Math.abs(wrap(atan2(x - f.x, z - f.z) - f.yaw));
}

const during = (f: Fighter, span: { from: number; to: number } | undefined): boolean => span !== undefined && f.af >= span.from && f.af <= span.to;
export const shielded = (f: Fighter, angle: number): boolean => f.st === ST.guard && f.sf < f.sd - R.guardEnd && angle <= R.guardArc;
export const walled = (f: Fighter, angle: number): boolean => during(f, f.act?.barrier) && (f.act!.barrier!.around === true || angle < R.barrierArc);
export const braced = (f: Fighter): boolean => during(f, f.act?.counter);

export function armored(f: Fighter): boolean {
  const d = meleeOf(f);
  if (!d) return during(f, f.act?.armor);
  const [first] = d.stages;
  return d.armor === true && f.mStage === 0 && (f.mPhase === 0 || f.af < first!.start + first!.active);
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
  f.next = 0;
  f.actTrack = 0;
  f.mark = -1;
  f.red = 0;
  f.actTurned = 0;
  f.parting = 0;
  f.rounds = 0;
  f.grip = null;
  f.gripBy = -1;
}

export function setState(f: Fighter, st: Fighter["st"], frames = 0): void {
  if (st !== ST.rise && st !== ST.fall) f.hop = 0;
  f.st = st;
  f.sf = 0;
  f.sd = frames;
}

export function pile(down: number, add: number, fells: Fells = "always"): number {
  const { brink, downLimit } = SYSTEM.damage;
  const sum = Math.ceil((down + add) * 100 - 1e-6) / 100;
  if (fells === "must") return Math.max(sum, downLimit);
  return fells === "never" || (fells === "late" && down < brink) ? Math.max(down, Math.min(sum, brink)) : sum;
}

const loft = (w: World, v: Fighter, frames: number): number =>
  Math.sqrt(2 * R.knockGravity * Math.max(0, R.launched.sink * frames - v.y + groundAt(w.stage, v.x, v.z, v.y))) - R.launched.sink;

export function hoist(w: World, by: Fighter, v: Fighter, frames: number): void {
  if (!limp(v) || v.yellow || v.hp <= 0) return;
  if (v.gripBy === by.slot) {
    endAction(v);
    setState(v, ST.knock);
    v.grounded = 0;
  }
  v.hard = 0;
  v.sd = Math.max(v.sd, v.sf + frames);
  if (v.st === ST.knock) v.vy = Math.max(v.vy, loft(w, v, frames));
}

export const launches = (hit: HitKind): boolean => hit === "knock" || hit === "hard" || hit === "bounce";
export const stopOf = (h: Hit): number => h.stop ?? (h.heavy ? R.heavyHitstop : R.hitstop);

export function downRate(by: Fighter, melee: boolean): number {
  const b = burstOf(by);
  return b ? (melee ? b.meleeDown : SYSTEM.ex.downRate) : 1;
}

export function applyHit(w: World, h: Hit): "miss" | "hit" | "guard" | "deflect" | "counter" {
  const v = h.victim;
  if (v.inv > 0 || v.yellow || v.st === ST.dead || v.st === ST.enter) return "miss";
  const angle = h.above ? Math.PI : facingError(v, h.fromX, h.fromZ);
  if (!h.unblockable && shielded(v, angle)) {
    const strong = h.melee && !h.remote && burstOf(h.attacker)?.key === "F";
    setState(v, ST.guardHit, strong ? R.guardBreak : R.guardLock);
    v.yaw = atan2(h.fromX - v.x, h.fromZ - v.z);
    v.vx = h.dirX * R.guardPush;
    v.vz = h.dirZ * R.guardPush;
    v.vy = 0;
    v.guardCool = R.guardCooldown;
    if (!v.guardGain) {
      v.guardGain = 1;
      gainEx(v, SYSTEM.ex.guard);
      if (!strong) v.boost = Math.min(SYSTEM.boostMax, v.boost + SYSTEM.boost.guardReward);
    }
    if (v.corr === 0) v.guardBuff = SYSTEM.damage.guardBuffFrames;
    emit(w, "guard", v, strong ? 1 : 0, "", h.attacker.slot, h);
    return "guard";
  }
  if (!h.melee && walled(v, angle) && (!h.unblockable || v.act!.barrier!.around)) {
    emit(w, "deflect", v, 0, "", h.attacker.slot, h);
    return "deflect";
  }
  if (h.melee && braced(v)) {
    emit(w, h.remote ? "deflect" : "counter", v, 0, "", h.attacker.slot, h);
    return h.remote ? "deflect" : "counter";
  }

  const vb = burstOf(v);
  const ab = burstOf(h.attacker);
  const lying = v.st === ST.down;
  let rate = h.rate * (vb ? vb.guard : 1);
  if (ab) rate *= h.melee ? ab.melee : ab.shot;
  rate *= tier(SYSTEM.guts.attack, h.attacker.hp / h.attacker.hpMax) * tier(SYSTEM.guts.guard[spec(v).cost]!, v.hp / v.hpMax);
  if (lying) rate *= SYSTEM.damage.downedRate;
  const additive = Math.max(SYSTEM.damage.floor, 1 - v.corr - (v.guardBuff > 0 && v.corr === 0 ? SYSTEM.damage.guardBuff : 0));
  let dmg = h.dmg * additive * rate;
  const room = SYSTEM.damage.bigThreshold - v.taken;
  if (dmg > room) dmg = Math.max(0, room) + (dmg - Math.max(0, room)) * SYSTEM.damage.bigRate;
  const astray = h.attacker.team === v.team;
  dmg = Math.min(astray ? v.hp - 1 : v.hp, Math.ceil(dmg - 1e-6));

  v.corr = Math.min(1 - SYSTEM.damage.floor, v.corr + h.corr);
  v.downValue = pile(v.downValue, h.down * downRate(h.attacker, h.melee), h.fells);
  v.comboAge = 0;
  v.taken += dmg;
  if (w.setup.training) v.hp = Math.max(1, v.hp - dmg);
  else v.hp -= dmg;
  if (h.slow) v.slow = Math.max(v.slow, h.slow);
  if (!astray) {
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
  }
  gainEx(v, (dmg / v.hpMax) * 100 * SYSTEM.ex.hurtPerPercent[spec(v).cost]!);

  const forced = v.downValue >= SYSTEM.damage.downLimit - 1e-9;
  emit(w, "hit", v, dmg, h.source, h.attacker.slot, h);
  if (h.melee) v.stop = stopOf(h);
  if (v.hp <= 0) return "hit";
  if (!forced && armored(v)) return "hit";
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
  const falling = v.st === ST.knock && (!h.melee || h.remote);
  const knock = forced || launches(h.hit) || falling;
  if (knock) {
    const light = h.hit === "stagger" || h.hit === "stun";
    const soft = light && !forced;
    const far = !forced && !h.held && (!h.melee || h.remote);
    const push = soft ? (h.held ? R.push.beam : R.push.soft) : (!light && h.push) || R.push.knock;
    const lift = soft ? (h.held ? R.push.hover : R.push.softLift) : (!light && h.lift) || R.push.lift;
    const pin = far ? h.pin ?? R.launched.pin : 0;
    setState(v, ST.knock, light ? Math.min(pin, R.launched.pin) : h.pin ?? pin);
    v.hard = h.hit === "bounce" ? 2 : h.hit === "hard" || forced ? 1 : 0;
    v.vx = h.dirX * push;
    v.vz = h.dirZ * push;
    v.vy = far ? Math.max(lift, loft(w, v, v.sd + R.launched.spare)) : lift;
    v.grounded = 0;
  } else if (h.hit === "stun") {
    setState(v, ST.stun, h.pin ?? R.stun);
    v.vx = 0; v.vy = 0; v.vz = 0;
    if (h.grip) {
      v.grip = h.grip;
      v.gripBy = h.attacker.slot;
    }
  } else if (h.hit === "pull") {
    setState(v, ST.stun, h.pin ?? R.pull.frames);
    const dx = h.attacker.x - v.x;
    const dz = h.attacker.z - v.z;
    const d = Math.max(1, len2(dx, dz));
    const reach = Math.max(0, d - R.pull.stop);
    v.vx = (dx / d) * reach * R.pull.speed;
    v.vz = (dz / d) * reach * R.pull.speed;
    v.vy = clamp((h.attacker.y - v.y) * R.pull.lift, -R.pull.liftMax, R.pull.liftMax);
    if (v.vy > 0) v.grounded = 0;
  } else {
    setState(v, ST.stagger, h.pin ?? (h.melee ? R.hardStagger : R.stagger));
    const push = h.melee ? h.push : h.held ? R.push.beam : R.push.stagger;
    v.vx = h.dirX * push;
    v.vz = h.dirZ * push;
    if (h.melee && h.lift >= SYSTEM.melee.liftsFrom) v.grounded = 0;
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
  const whirl = remote ? 0 : spinOf(w, by);
  const inside = (x: number, y: number, z: number, pad: number): number => {
    const d = len2(x - o.x, z - o.z);
    if (d > reach + pad || Math.abs(y - o.y) > SYSTEM.melee.bladeTall) return -1;
    return d > 4 && Math.abs(wrap(atan2(x - o.x, z - o.z) - o.yaw)) > s.arc ? -1 : d;
  };
  for (const v of w.fighters) {
    if (v.team === by.team || !alive(v) || v.inv > 0 || v.yellow) continue;
    const d = inside(v.x, v.y, v.z, 0);
    if (d < 0) continue;
    const nx = d > 0.1 ? (v.x - o.x) / d : sin(o.yaw);
    const nz = d > 0.1 ? (v.z - o.z) / d : cos(o.yaw);
    n++;
    const swept = s.grip !== undefined && v.slot !== by.mark;
    const [ax, az] = whirl && v.gripBy === by.slot ? [sin(o.yaw), cos(o.yaw)] : [nx, nz];
    const [dirX, dirZ] = whirl > 0 ? [az, -ax] : whirl < 0 ? [-az, ax] : [nx, nz];
    hits.push({
      victim: v, attacker: by, dmg: s.dmg, corr: s.corr, down: s.down, hit: swept ? "knock" : s.hit, pin: s.pin, stop: s.stop, grip: swept ? undefined : s.grip, fells: s.fells, flinch: 1, slow: 0, fromX: o.x, fromZ: o.z, above: false, dirX, dirZ,
      push: swept ? SWEPT.push : s.launch[0], lift: swept ? SWEPT.lift : s.launch[1], melee: true, rate: 1, heavy, remote, source, shot: 0, x: o.x + ax * Math.max(3, d - 2), y: o.y + 11, z: o.z + az * Math.max(3, d - 2),
    });
  }
  for (const q of w.assists) if (q.team !== by.team && q.state === "work" && inside(q.x, q.y, q.z, 0) >= 0) hurtAssist(w, q, s.dmg);
  for (const q of w.shots) if (q.team !== by.team && q.hp > 0 && q.spec.kind === "drone" && inside(q.x, q.y - 9, q.z, q.spec.radius) >= 0) hurtShot(w, q, s.dmg);
  return n;
}

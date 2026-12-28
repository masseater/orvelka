import { atan2, clamp, len2 } from "#/math.ts";
import { endAction, helpless, isReacting, limp, setState } from "#/sim/condition.ts";
import { groundAt } from "#/sim/stage.ts";
import { ST, burstOf, emit, spec, type Fighter, type World } from "#/sim/state.ts";
import {
  FALLS,
  REACTIONS,
  SYSTEM,
  fallOf,
  launches,
  type Fall,
  type Fells,
  type Grip,
  type HitKind,
  type ReactionKind,
} from "#/tuning/index.ts";
import { armored, barrierOf, braced, facingError, shielded, tier, walled } from "./defence.ts";
import { makeStand, onLastStand, soaks, standing } from "./stand.ts";

export interface Hit {
  victim: Fighter;
  attacker: Fighter;
  dmg: number;
  corr: number;
  down: number;
  hit: HitKind;
  stop?: number;
  freeze?: number | undefined;
  grip?: Grip | undefined;
  fells?: Fells | undefined;
  held?: boolean;
  fall?: Fall;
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
  remote: boolean;
  source: string;
  shot: number;
  x: number;
  y: number;
  z: number;
}

export function gainEx(w: World, f: Fighter, amount: number): void {
  if (f.burstLeft > 0) return;
  f.ex = clamp(f.ex + amount * (onLastStand(w, f) ? SYSTEM.ex.lastStandRate : 1), 0, 100);
}

export function pile(down: number, add: number, fells: Fells = "always"): number {
  const { brink, downLimit } = SYSTEM.damage;
  const sum = Math.ceil((down + add) * 100 - 1e-6) / 100;
  if (fells === "must") return Math.max(sum, downLimit);
  return fells === "never" || (fells === "late" && down < brink)
    ? Math.max(down, Math.min(sum, brink))
    : sum;
}

const loft = (w: World, v: Fighter, frames: number): number =>
  Math.sqrt(
    2 *
      SYSTEM.react.knockGravity *
      Math.max(0, SYSTEM.react.launched.sink * frames - v.y + groundAt(w.stage, v.x, v.z, v.y)),
  ) - SYSTEM.react.launched.sink;

export function suffer(f: Fighter, kind: ReactionKind, bladed = false): void {
  const r = REACTIONS[kind];
  const held = r.state === "knock" ? (r.ukemi ?? 0) : (bladed && r.bladed) || r.frames;
  setState(f, ST[r.state], held);
  f.reaction = kind;
  f.fall = fallOf(kind);
}

export function toss(
  w: World,
  v: Fighter,
  kind: ReactionKind,
  vx: number,
  lift: number,
  vz: number,
  aloft = true,
): void {
  suffer(v, kind);
  if (!aloft) v.stateLength = 0;
  v.grounded = 0;
  [v.vx, v.vy, v.vz] = [
    vx,
    v.stateLength ? Math.max(lift, loft(w, v, v.stateLength + SYSTEM.react.launched.spare)) : lift,
    vz,
  ];
}

export function slipOut(w: World, v: Fighter): void {
  if (v.stateLength || v.stateFrame !== SYSTEM.react.launched.slip || helpless(v)) return;
  const { reaction, stateFrame, vx, vy, vz } = v;
  toss(w, v, reaction as ReactionKind, vx, vy, vz);
  v.stateFrame = stateFrame;
}

export function hoist(w: World, by: Fighter, v: Fighter, frames: number): void {
  if (!limp(v) || v.yellowLock || v.hp <= 0) return;
  if (v.grippedBy === by.slot) {
    endAction(v);
    suffer(v, "float");
    v.grounded = 0;
  }
  v.stateLength = Math.max(v.stateLength, v.stateFrame + frames);
  if (v.state !== ST.knock) return;
  v.reaction = "float";
  v.vy = Math.max(v.vy, loft(w, v, frames));
}

export function downRate(by: Fighter, melee: boolean): number {
  const b = burstOf(by);
  return b ? (melee ? b.meleeDown : SYSTEM.ex.downRate) : 1;
}

export function applyHit(w: World, h: Hit): "miss" | "hit" | "guard" | "deflect" | "counter" {
  const v = h.victim;
  if (v.invincibleLeft > 0 || v.yellowLock || v.state === ST.dead || v.state === ST.enter)
    return "miss";
  const angle = h.above ? Math.PI : facingError(v, h.fromX, h.fromZ);
  if (!h.unblockable && shielded(v, angle)) {
    const strong = h.melee && !h.remote && burstOf(h.attacker)?.key === "F";
    setState(v, ST.guardHit, strong ? SYSTEM.react.guardBreak : SYSTEM.react.guardLock);
    v.yaw = atan2(h.fromX - v.x, h.fromZ - v.z);
    v.vx = h.dirX * SYSTEM.react.guardPush;
    v.vz = h.dirZ * SYSTEM.react.guardPush;
    v.vy = 0;
    v.guardCooldown = SYSTEM.react.guardCooldown;
    if (!v.guardGain) {
      v.guardGain = 1;
      gainEx(w, v, SYSTEM.ex.guard);
      if (!strong) v.boost = Math.min(SYSTEM.boostMax, v.boost + SYSTEM.boost.guardReward);
    }
    if (v.correction === 0) v.guardBuff = SYSTEM.damage.guardBuffFrames;
    emit(w, "guard", v, strong ? 1 : 0, "", h.attacker.slot, h);
    return "guard";
  }
  if (!h.melee && walled(v, angle) && (!h.unblockable || barrierOf(v)!.around)) {
    emit(w, "deflect", v, 0, "", h.attacker.slot, h);
    return "deflect";
  }
  if (h.melee && braced(v)) {
    emit(w, h.remote ? "deflect" : "counter", v, 0, "", h.attacker.slot, h);
    return h.remote ? "deflect" : "counter";
  }

  const vb = burstOf(v);
  const ab = burstOf(h.attacker);
  const lying = v.state === ST.down;
  const astray = h.attacker.team === v.team;
  if (!astray) for (const f of [v, h.attacker]) makeStand(w, f);
  let rate = h.rate * (vb ? vb.guard : 1);
  if (ab) rate *= h.melee ? ab.melee : ab.shot;
  if (standing(h.attacker)) rate *= SYSTEM.stand.attack;
  rate *=
    tier(SYSTEM.guts.attack, h.attacker.hp / h.attacker.hpMax) *
    tier(SYSTEM.guts.guard[spec(v).cost]!, v.hp / v.hpMax);
  if (lying) rate *= SYSTEM.damage.downedRate;
  const additive = Math.max(
    SYSTEM.damage.floor,
    1 - v.correction - (v.guardBuff > 0 && v.correction === 0 ? SYSTEM.damage.guardBuff : 0),
  );
  let dmg = h.dmg * additive * rate;
  const room = SYSTEM.damage.bigThreshold - v.comboDamage;
  if (dmg > room) dmg = Math.max(0, room) + (dmg - Math.max(0, room)) * SYSTEM.damage.bigRate;
  dmg = Math.min(astray ? v.hp - 1 : v.hp, Math.ceil(dmg - 1e-6));
  const { stop = 0, freeze = 0 } = h;
  v.hitstop = h.melee ? stop + freeze : Math.max(v.hitstop, freeze);
  if (soaks(w, v, dmg)) return "hit";

  v.correction = Math.min(1 - SYSTEM.damage.floor, v.correction + h.corr);
  v.downValue = pile(v.downValue, h.down * downRate(h.attacker, h.melee), h.fells);
  v.sinceHurt = 0;
  v.comboDamage += dmg;
  if (w.setup.training) v.hp = Math.max(1, v.hp - dmg);
  else v.hp -= dmg;
  if (h.slow) v.slowLeft = Math.max(v.slowLeft, h.slow);
  if (!astray) {
    v.lastHitBy = h.attacker.slot;
    h.attacker.dealt += dmg;
    if (standing(h.attacker))
      h.attacker.hp = Math.min(
        h.attacker.hpMax,
        h.attacker.hp + Math.ceil(dmg * SYSTEM.stand.mends),
      );
    if (v.state === ST.land) {
      h.attacker.landHits++;
      if (v.comboDamage === dmg) {
        h.attacker.landingsCaught++;
        v.caughtOnLanding++;
      }
    }
    gainEx(w, h.attacker, (dmg / 100) * SYSTEM.ex.dealtPer100);
  }
  gainEx(w, v, (dmg / v.hpMax) * 100 * SYSTEM.ex.hurtPerPercent);

  const forced = v.downValue >= SYSTEM.damage.downLimit - 1e-9;
  emit(w, "hit", v, dmg, h.source, h.attacker.slot, h);
  if (v.hp <= 0) return "hit";
  if (!forced && armored(v)) return "hit";
  if (forced) {
    v.yellowLock = 1;
    emit(w, "forced", v, 0, "", h.attacker.slot);
  }
  if (lying) {
    if (forced) v.stateFrame = 0;
    return "hit";
  }
  if (!forced && h.flinch < 1) {
    if (v.state === ST.stagger && !SYSTEM.react.rapidRenews) return "hit";
    v.flinch += h.flinch;
    if (v.flinch < 1 - 1e-9 && !isReacting(v)) return "hit";
    v.flinch = 0;
  }

  endAction(v);
  const own = launches(h.hit);
  const falling = v.state === ST.knock && (!h.melee || h.remote);
  if (forced || own || falling) {
    const fall = fallOf(h.hit, h.fall ?? (h.melee && h.hit !== "spin" ? "sweep" : "drill"));
    const [push, lift] =
      own && !h.held
        ? [h.push, h.lift]
        : forced
          ? FALLS[fall].launch
          : h.held
            ? [
                SYSTEM.react.push.beam,
                Math.max(SYSTEM.react.push.hover, loft(w, v, SYSTEM.react.launched.held)),
              ]
            : [SYSTEM.react.push.soft, SYSTEM.react.push.softLift];
    toss(
      w,
      v,
      forced ? "forced" : own ? h.hit : "float",
      h.dirX * push,
      lift,
      h.dirZ * push,
      !h.held,
    );
    v.fall = fall;
    return "hit";
  }
  suffer(v, h.hit, h.melee && !h.remote);
  if (v.state === ST.stagger) {
    const push = h.held ? SYSTEM.react.push.beam : h.push;
    const carry = h.melee || h.held ? 0 : SYSTEM.react.push.carry;
    v.vx = v.vx * carry + h.dirX * push;
    v.vz = v.vz * carry + h.dirZ * push;
    if (h.melee && h.lift >= SYSTEM.melee.liftsFrom) v.grounded = 0;
    v.vy = h.melee && !v.grounded ? h.lift : 0;
    return "hit";
  }
  [v.vx, v.vy, v.vz] = [0, 0, 0];
  if (h.hit === "hold") [v.grip, v.grippedBy] = [h.grip!, h.attacker.slot];
  else if (h.hit === "kneel") {
    const dx = h.attacker.x - v.x;
    const dz = h.attacker.z - v.z;
    const d = Math.max(1, len2(dx, dz));
    const reach = Math.max(0, d - SYSTEM.react.pull.stop);
    v.vx = (dx / d) * reach * SYSTEM.react.pull.speed;
    v.vz = (dz / d) * reach * SYSTEM.react.pull.speed;
    v.vy = clamp(
      (h.attacker.y - v.y) * SYSTEM.react.pull.lift,
      -SYSTEM.react.pull.liftMax,
      SYSTEM.react.pull.liftMax,
    );
    if (v.vy > 0) v.grounded = 0;
  }
  return "hit";
}

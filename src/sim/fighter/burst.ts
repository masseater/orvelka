import { len2 } from "#/math.ts";
import { LINK, startAction } from "#/sim/action/index.ts";
import { endAction, isReacting, setState } from "#/sim/condition.ts";
import { hoist } from "#/sim/hit/index.ts";
import { startRush } from "#/sim/melee/index.ts";
import { cutHoming, rushRate } from "#/sim/move/index.ts";
import { ST, bySlot, emit, spec, type Fighter, type World } from "#/sim/state.ts";
import { firesAt } from "#/sim/timing.ts";
import { BURSTS, CARDS, SYSTEM, actionsOf, arrival, isMelee } from "#/tuning/index.ts";

const NO_REFILL: ReadonlySet<string> = new Set(["spMelee", "chargeMelee"]);

export function tryBurst(w: World, f: Fighter): boolean {
  const b = SYSTEM.ex;
  if (w.halt > 0 || f.burstLeft > 0 || f.state === ST.dead || f.state === ST.enter) return false;
  const type = burstTypeOf(f);
  const escaping = isReacting(f);
  if (f.ex < 50 || (escaping && f.ex < type.escapeAt) || f.hp <= 0) return false;
  const full = f.ex >= 100;
  const base = full ? type.full : type.half;
  f.burstLeft = Math.round(base * (escaping ? b.escapeTimeRate : 1));
  f.boost =
    full && !escaping
      ? SYSTEM.boostMax
      : Math.min(
          SYSTEM.boostMax,
          f.boost + SYSTEM.boostMax * (escaping ? b.escapeBoost : type.boostHalf),
        );
  if (full) f.hp = Math.min(f.hpMax, f.hp + b.fullMends);
  f.ex = 0;
  f.superUsed = 0;
  endAction(f);
  actionsOf(spec(f)).forEach((a, i) => {
    if (a?.ammo && a.weapon !== "melee" && !NO_REFILL.has(CARDS.get(a.id)!.weapon))
      f.ammo[i] = a.ammo.max;
  });
  if (escaping) {
    f.invincibleLeft = b.escapeInvincible;
    f.yellowLock = 0;
    f.reaction = "";
    f.correction = 0;
    f.comboDamage = 0;
    f.downValue = 0;
    setState(f, ST.burst, b.escapeLock);
    f.vx = 0;
    f.vy = b.escapeLift;
    f.vz = 0;
  } else {
    f.invincibleLeft = Math.max(f.invincibleLeft, b.startLock);
    setState(f, ST.burst, b.startLock);
    f.vy = 0;
    for (const v of w.fighters)
      if (v.team !== f.team && v.lastHitBy === f.slot) hoist(w, f, v, b.startLock + b.foeHeld);
  }
  cutHoming(w, f);
  emit(w, "burst", f, full ? 1 : 0, type.key);
  if (!w.over) [w.halt, w.haltBy] = [b.halt, f.slot];
  return true;
}
const burstTypeOf = (f: Fighter) => BURSTS[f.burstType]!;

export function startSuper(w: World, f: Fighter): void {
  const a = spec(f).actions.super;
  f.superUsed = 1;
  if (isMelee(a)) startRush(w, f, "super", a, LINK.none);
  else startAction(w, f, a);
  const foe = bySlot(w, f.moveTarget);
  if (foe)
    hoist(
      w,
      f,
      foe,
      (isMelee(a) ? arrival(a, len2(foe.x - f.x, foe.z - f.z), rushRate(f), a.speed) : firesAt(a)) +
        SYSTEM.react.superHold,
    );
}

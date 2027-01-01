import { atan2, len2, len3 } from "#/math.ts";
import {
  DUTY,
  ST,
  aimedAt,
  allyOf,
  armourOf,
  braced,
  bySlot,
  climbOf,
  dashCost,
  facingError,
  groundAt,
  hiddenByFog,
  homingRate,
  lockState,
  meleeOf,
  radiusOf,
  shielded,
  spec,
  usesSuper,
  walled,
  type Assist,
  type Climb,
  type Fighter,
  type Shot,
  type World,
} from "#/sim/index.ts";
import { SYSTEM, arrival, leaveOf, type ShotSpec } from "#/tuning/index.ts";
import { PLAYS, spreads, widest } from "./book.ts";
import type { Wound } from "./combo.ts";

export interface Shape {
  slot: number;
  machine: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  state: Fighter["state"];
  stateFrame: number;
  move: string;
  moveAge: number;
  busyFor: number;
  swinging: number;
  untouchable: number;
  shielded: boolean;
  counters: boolean;
  armored: boolean;
  hidden: boolean;
  hp: number;
  wound: Wound;
  target: number;
  lockRange: number;
  climb: Climb;
  evadesFor: number;
  skims: boolean;
  stands: boolean;
  boostUse: number;
}
export interface Foe extends Shape {
  since: number;
  began: number;
  boostLeft: number;
}
export interface Threat {
  id: number;
  by: number;
  source: string;
  kind: "shot" | "beam" | "mine" | "trap" | "turret" | "melee" | "pulse";
  target: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  homing: number;
  lungesIn: number;
  lungeSpeed: number;
  hitsIn: number;
  endsIn: number;
  since: number;
  hunts?: boolean;
}
export type Mate = Pick<
  Fighter,
  | "slot"
  | "machine"
  | "x"
  | "y"
  | "z"
  | "state"
  | "grounded"
  | "yellowLock"
  | "boost"
  | "hp"
  | "target"
  | "order"
> & { cutting: number };
export interface Own {
  gauge: number;
  burstGauge: number;
  stands: boolean;
  redLock: boolean;
  yaw: number;
  turnsByLever: boolean | undefined;
  shotsOut: readonly string[];
  placedShots: readonly { id: string; dmg: number }[];
  assistOut: boolean;
  beam: { x: number; z: number; yaw: number; turn: number } | undefined;
}
export interface View<F extends Shape = Shape> {
  foes: F[];
  threats: Threat[];
  mate: Mate | undefined;
  foeGauge: number;
  own: Own;
}
export interface Sight extends View<Foe> {
  framesLate: number;
}
export type Place = Pick<World, "frame" | "stage">;

export interface Opening {
  from: number;
  to: number;
  isLanding: boolean;
}

const TURRET_SIGHT_FRAMES = 12;
const TURRET_HITS_SOON = 20;
const HELPLESS_STATES: ReadonlySet<number> = new Set([
  ST.land,
  ST.stagger,
  ST.stun,
  ST.recoil,
  ST.slide,
]);
const LINGERS_AFTER_FIRING = 8;

function boostUsePerFrame(f: Fighter): number {
  switch (f.state) {
    case ST.dash:
      return f.stateFrame === 1
        ? dashCost(f)
        : f.stateFrame > SYSTEM.boost.cruiseStart
          ? SYSTEM.boost.cruisePerFrame
          : 0;
    case ST.step:
      return f.stateFrame === 1 ? SYSTEM.boost.step : 0;
    case ST.rise:
      return SYSTEM.boostMax / SYSTEM.boost.riseFrames;
    case ST.act:
      return f.meleeKey ? SYSTEM.boost.meleeRushDrain : SYSTEM.boost.stopActionDrain;
    case ST.morph:
      return spec(f).morph!.drain;
    case ST.ground:
    case ST.land:
    case ST.down:
    case ST.getUp:
    case ST.enter:
      return -SYSTEM.boostMax;
    default:
      return 0;
  }
}

function busyFor(f: Fighter): number {
  if (f.state !== ST.act) return f.stateLength - f.stateFrame;
  if (!f.action) return 24;
  return (
    (f.action.noDash
      ? f.action.total
      : Math.min(
          f.action.total,
          (PLAYS.get(f.action.id)?.doneAt ?? f.action.total) + LINGERS_AFTER_FIRING,
        )) - f.moveFrame
  );
}

const moveAge = ({ action: a, moveFrame, rounds, stateFrame }: Fighter): number =>
  a ? moveFrame + (a.loop ? rounds * (a.loop.to - a.loop.from) : 0) : stateFrame;

const framesToReach = (
  a: { x: number; z: number },
  b: { x: number; z: number },
  near: number,
  speed: number,
): number => Math.max(0, len2(a.x - b.x, a.z - b.z) - near) / speed;

type SwingTiming = Pick<Threat, "hitsIn" | "endsIn" | "radius">;

function swingTimingOf(w: World, f: Fighter): SwingTiming {
  const t = bySlot(w, aimedAt(f));
  const d = meleeOf(f);
  if (d) {
    const s = d.stages[f.meleeStage]!;
    const due =
      f.meleePhase === 0
        ? arrival(d, t ? len2(t.x - f.x, t.z - f.z) : d.stretch, 1, f.rushPace) -
          Math.min(f.moveFrame, d.brace ?? 0)
        : s.start - f.moveFrame;
    return {
      hitsIn: due,
      endsIn: due + (s.spawns ? leaveOf(s) : s.active),
      radius: s.path && f.meleePhase ? SYSTEM.melee.path.trackWithin : s.reach,
    };
  }
  const b = f.action?.blow;
  return b
    ? { hitsIn: b.start - f.moveFrame, endsIn: b.start + b.active - f.moveFrame, radius: b.reach }
    : { hitsIn: 0, endsIn: f.action!.total - f.moveFrame, radius: 0 };
}

function assistSwingTimingOf(w: World, q: Assist): SwingTiming {
  const t = bySlot(w, q.target);
  const b = q.spec.blow!;
  const due =
    q.phase === DUTY.blow
      ? b.start - q.motionFrame
      : (t ? framesToReach(t, q, q.spec.approach!, q.spec.speed!) : q.spec.stay) +
        b.start +
        (q.phase === DUTY.open ? q.spec.opens! - q.motionFrame : 0);
  return { hitsIn: due, endsIn: due + b.active, radius: b.reach };
}

function lungeOf({
  spec: { phases },
  age,
  tracking,
  vx,
  vy,
  vz,
}: Shot): Pick<Threat, "lungesIn" | "lungeSpeed"> {
  const v = len3(vx, vy, vz);
  const next =
    phases?.find((p) => p.from > age && p.speed > v * 2) ??
    phases?.findLast((p) => p.from <= age && p.speed > v * 1.1);
  return tracking && next
    ? { lungesIn: Math.max(0, next.from - age), lungeSpeed: next.speed }
    : { lungesIn: 0, lungeSpeed: 0 };
}

export function turretVolley(
  { child, relay, delay = 0, every = 40, shots = 1 }: ShotSpec,
  age: number,
): Pick<Threat, "hitsIn" | "endsIn" | "radius"> | undefined {
  const fired = age < delay ? 0 : Math.floor((age - delay) / every) + 1;
  return child?.dmg && !relay && fired < shots
    ? {
        hitsIn: delay + fired * every - age,
        endsIn: delay + (shots - 1) * every - age,
        radius: child.speed * TURRET_SIGHT_FRAMES,
      }
    : undefined;
}

function threatOfShot(s: Shot): Threat {
  const { kind: k, wary, delay = 0 } = s.spec;
  const flat = {
    id: s.id,
    by: s.owner,
    source: s.source,
    target: s.target,
    x: s.x,
    y: s.y,
    z: s.z,
    vx: s.vx,
    vy: s.vy,
    vz: s.vz,
    hitsIn: 0,
    since: 0,
    hunts: s.spec.hunts !== undefined,
  };
  if (wary)
    return {
      ...flat,
      kind: "trap",
      target: -1,
      radius: wary,
      homing: 0,
      lungesIn: 0,
      lungeSpeed: 0,
      hitsIn: Math.max(0, delay - s.age),
      endsIn: 0,
    };
  if (k === "drone")
    return {
      ...flat,
      kind: "turret",
      homing: 0,
      lungesIn: 0,
      lungeSpeed: 0,
      ...turretVolley(s.spec, s.age)!,
    };
  return spreads(s.spec)
    ? {
        ...flat,
        kind: "pulse",
        radius: widest(s.spec),
        homing: 0,
        lungesIn: 0,
        lungeSpeed: 0,
        endsIn: s.spec.life - s.age,
      }
    : {
        ...flat,
        kind:
          k === "mine" || (k === "shot" && !s.spec.speed)
            ? "mine"
            : k === "laser"
              ? "beam"
              : "shot",
        radius: radiusOf(s),
        homing: s.tracking ? homingRate(s) : 0,
        ...lungeOf(s),
        endsIn: 0,
      };
}

const foeUnderSuperOf = (w: World, f: Fighter): number =>
  w.shots.find((s) => !s.dead && s.owner === f.slot && s.source === spec(f).actions.super.id)
    ?.target ?? -1;
const foeBeingCutBy = (w: World, f: Fighter): number =>
  usesSuper(f) ||
  (f.hitsLanded + f.meleeStage > 0 && (f.meleeKey !== "" || f.action?.weapon === "melee"))
    ? f.moveTarget
    : foeUnderSuperOf(w, f);
const mateOf = (w: World, f: Fighter): Mate => ({
  slot: f.slot,
  machine: f.machine,
  x: f.x,
  y: f.y,
  z: f.z,
  state: f.state,
  grounded: f.grounded,
  yellowLock: f.yellowLock,
  boost: f.boost,
  hp: f.hp,
  target: f.target,
  order: f.order,
  cutting: foeBeingCutBy(w, f),
});

function turnsByLever({ state, action, input }: Fighter): boolean | undefined {
  if (state === ST.morph) return true;
  if (action) return false;
  if (
    state === ST.dash ||
    ((state === ST.ground || state === ST.rise) && (input.x !== 0 || input.y !== 0))
  )
    return true;
  return state <= ST.land || state === ST.slide ? undefined : false;
}

function ownOf(w: World, me: Fighter): Own {
  const shots = w.shots.filter((s) => s.owner === me.slot && !s.dead);
  const beam = shots.find((s) => s.spec.bend);
  return {
    gauge: w.gauge[me.team as 0 | 1],
    burstGauge: me.ex,
    stands: me.standLeft > 0,
    redLock: me.moveTarget >= 0 ? me.redLock === 1 : lockState(w, me).red,
    yaw: me.yaw,
    turnsByLever: turnsByLever(me),
    shotsOut: shots.map((s) => s.source),
    placedShots: shots.flatMap((s) =>
      s.hits < (s.spec.shots ?? 1)
        ? (s.spec.relay ?? []).map((id) => ({ id, dmg: s.spec.child!.dmg }))
        : [],
    ),
    assistOut: w.assists.some((q) => q.owner === me.slot && q.state !== "go"),
    beam: beam && {
      x: beam.x - me.x,
      z: beam.z - me.z,
      yaw: atan2(beam.vx, beam.vz),
      turn: me.input.x * beam.spec.bend!,
    },
  };
}

export function look(w: World, me: Fighter): View {
  const foes: Shape[] = [];
  const threats: Threat[] = [];
  const mate = allyOf(w, me);
  for (const f of w.fighters) {
    if (f.team === me.team) continue;
    const move = meleeOf(f)?.id ?? f.action?.id ?? "";
    const swinging = f.state === ST.act && (f.meleeKey !== "" || f.action?.weapon === "melee");
    const angle = facingError(f, me.x, me.z);
    const isShielded = shielded(f, angle);
    foes.push({
      slot: f.slot,
      machine: f.machine,
      x: f.x,
      y: f.y,
      z: f.z,
      vx: f.vx,
      vy: f.vy,
      vz: f.vz,
      state: f.state,
      stateFrame: f.stateFrame,
      move,
      moveAge: moveAge(f),
      busyFor: busyFor(f),
      swinging: swinging ? 1 : 0,
      untouchable:
        f.state === ST.dead ||
        f.state === ST.enter ||
        f.yellowLock ||
        f.invincibleLeft > 0 ||
        f.state === ST.getUp
          ? 1
          : 0,
      hp: f.hp,
      wound: {
        corr: f.correction,
        down: f.downValue,
        taken: f.comboDamage,
        hp: f.yellowLock ? 0 : f.hp,
        at: 0,
        gain: 0,
      },
      target: aimedAt(f),
      lockRange: spec(f).lock,
      climb: climbOf(spec(f), f.mode),
      shielded: isShielded || walled(f, angle),
      counters: isShielded || braced(f),
      armored: armourOf(w, f) !== undefined,
      hidden: hiddenByFog(w, f, me.x, me.y, me.z),
      evadesFor: f.action?.evade?.to ?? 0,
      skims: f.skipsLeft > 0,
      stands: f.standLeft > 0,
      boostUse: boostUsePerFrame(f) / SYSTEM.boostMax,
    });
    if (swinging)
      threats.push({
        id: -1 - f.slot,
        by: f.slot,
        source: move,
        kind: "melee",
        target: aimedAt(f),
        x: f.x,
        y: f.y,
        z: f.z,
        vx: f.vx,
        vy: f.vy,
        vz: f.vz,
        homing: 0,
        lungesIn: 0,
        lungeSpeed: 0,
        since: 0,
        ...swingTimingOf(w, f),
      });
  }
  for (const s of w.shots) {
    const k = s.spec.kind;
    if (
      s.team === me.team ||
      (k === "drone" && !s.spec.wary && !turretVolley(s.spec, s.age)) ||
      (k === "wall" && !s.spec.dmg) ||
      k === "fog" ||
      k === "pool"
    )
      continue;
    threats.push(threatOfShot(s));
  }
  for (const q of w.assists) {
    if (q.team !== me.team && q.spec.style === "rush" && q.state === "work")
      threats.push({
        id: q.id,
        by: q.owner,
        source: q.source,
        kind: "melee",
        target: q.target,
        x: q.x,
        y: q.y,
        z: q.z,
        vx: q.vx,
        vy: q.vy,
        vz: q.vz,
        homing: 0,
        lungesIn: 0,
        lungeSpeed: 0,
        since: 0,
        ...assistSwingTimingOf(w, q),
      });
  }
  return {
    foes,
    threats,
    mate: mate && mateOf(w, mate),
    foeGauge: w.gauge[(1 - me.team) as 0 | 1],
    own: ownOf(w, me),
  };
}

export interface Life {
  cost: number;
  full: number;
  hp: number;
}

export function hpUntilGaugeIsGone(gauge: number, first: Life, other: Life): number {
  const left = gauge - first.cost;
  if (left <= 0) return first.hp;
  const back = { ...first, hp: Math.ceil(first.full * Math.min(1, left / first.cost)) };
  return (
    first.hp +
    Math.min(hpUntilGaugeIsGone(left, back, other), hpUntilGaugeIsGone(left, other, back))
  );
}

export function bestShareOfHits(
  gauge: number,
  a: Life,
  b: Life,
  shares: readonly number[],
): { most: number; share: number } {
  let best = { most: -1, share: 0.5 };
  for (const share of shares) {
    const first = a.hp / share <= b.hp / (1 - share);
    const [q, part, o] = first ? [a, share, b] : [b, 1 - share, a];
    const taken = q.hp / part;
    const left = gauge - q.cost;
    let most = taken;
    if (left > 0) {
      const back = { ...q, hp: Math.ceil(q.full * Math.min(1, left / q.cost)) };
      const rest = { ...o, hp: Math.max(1, o.hp - taken * (1 - part)) };
      most += first
        ? bestShareOfHits(left, back, rest, shares).most
        : bestShareOfHits(left, rest, back, shares).most;
    }
    if (most > best.most + 1e-6) best = { most, share };
  }
  return best;
}

export function landsIn(w: Place, foe: Foe): number {
  let y = foe.y - groundAt(w.stage, foe.x, foe.z, foe.y);
  let v = Math.min(0, foe.vy);
  let n =
    foe.state === ST.dashEnd || foe.state === ST.stepEnd || foe.state === ST.ukemi
      ? Math.max(0, foe.busyFor)
      : 0;
  while (y > 0 && n < 90) {
    v = Math.max(-foe.climb.sink, v - foe.climb.gravity);
    y += v;
    n++;
  }
  return n;
}

export function openingOf(w: Place, foe: Foe, me: number): Opening | null {
  if (foe.untouchable) return null;
  if (HELPLESS_STATES.has(foe.state))
    return foe.busyFor > 1 ? { from: 0, to: foe.busyFor, isLanding: false } : null;
  if (foe.state === ST.act) {
    if (foe.swinging && foe.target !== me)
      return { from: 0, to: Math.max(26, foe.busyFor), isLanding: false };
    return foe.busyFor > 6 ? { from: foe.evadesFor, to: foe.busyFor, isLanding: false } : null;
  }
  if (foe.state === ST.knock) return { from: 0, to: Math.max(18, foe.busyFor), isLanding: false };
  if (
    foe.state !== ST.fall &&
    foe.state !== ST.dashEnd &&
    foe.state !== ST.stepEnd &&
    foe.state !== ST.ukemi
  )
    return null;
  if (foe.state !== ST.ukemi && (foe.vy > 0.1 || foe.skims)) return null;
  const at = landsIn(w, foe);
  return { from: at, to: at + SYSTEM.landing.base + 4, isLanding: true };
}

export function closestPass(
  threat: Threat,
  me: Fighter,
): { at: number; off: number; dx: number; dz: number } {
  const cy = me.y + SYSTEM.body.center;
  if (threat.kind === "beam") {
    const l = Math.max(0.01, len3(threat.vx, threat.vy, threat.vz));
    const along =
      ((me.x - threat.x) * threat.vx +
        (cy - threat.y) * threat.vy +
        (me.z - threat.z) * threat.vz) /
      l;
    const dx = threat.x + (threat.vx / l) * along - me.x;
    const dy = threat.y + (threat.vy / l) * along - cy;
    const dz = threat.z + (threat.vz / l) * along - me.z;
    return { at: along > 0 ? threat.hitsIn : -99, off: len3(dx, dy, dz) - threat.radius, dx, dz };
  }
  if (threat.lungeSpeed)
    return {
      at:
        threat.lungesIn + len3(me.x - threat.x, cy - threat.y, me.z - threat.z) / threat.lungeSpeed,
      off: -threat.radius,
      dx: 0,
      dz: 0,
    };
  const v2 = threat.vx * threat.vx + threat.vy * threat.vy + threat.vz * threat.vz || 1;
  const at =
    ((me.x - threat.x) * threat.vx + (cy - threat.y) * threat.vy + (me.z - threat.z) * threat.vz) /
    v2;
  const dx = threat.x + threat.vx * at - me.x - me.vx * at;
  const dy = threat.y + threat.vy * at - cy - me.vy * at;
  const dz = threat.z + threat.vz * at - me.z - me.vz * at;
  const bend = 0.5 * Math.sqrt(v2) * threat.homing * at * at;
  return { at, off: Math.max(0, len3(dx, dy, dz) - bend) - threat.radius, dx, dz };
}

export function isUnderFire(
  sight: Sight,
  slot: number,
  x: number,
  z: number,
  rush = true,
): boolean {
  return sight.threats.some((threat) => {
    if (threat.kind === "pulse")
      return threat.endsIn > 0 && len2(x - threat.x, z - threat.z) < threat.radius;
    if (threat.target !== slot || threat.kind === "mine" || (threat.kind === "melee" && !rush))
      return false;
    if (threat.kind === "beam" && threat.hitsIn > 0) return true;
    const dx = x - threat.x;
    const dz = z - threat.z;
    if (threat.kind === "turret")
      return threat.endsIn > 0 && threat.hitsIn < TURRET_HITS_SOON && len2(dx, dz) < threat.radius;
    if (threat.kind === "melee") return len2(dx, dz) < 70;
    return len2(dx, dz) < 120 && dx * threat.vx + dz * threat.vz > 0;
  });
}

export const isWatched = (sight: Sight, me: Fighter, from = 0): boolean =>
  sight.foes.some((foe) => {
    const d = len2(foe.x - me.x, foe.z - me.z);
    return (
      foe.target === me.slot &&
      !foe.untouchable &&
      !HELPLESS_STATES.has(foe.state) &&
      foe.state !== ST.knock &&
      foe.state !== ST.down &&
      d >= from &&
      d < foe.lockRange
    );
  });

export const isClosingIn = (foe: Foe, me: Fighter): boolean => {
  const [dx, dz] = [me.x - foe.x, me.z - foe.z];
  return foe.vx * dx + foe.vz * dz > 0.7 * Math.max(1, len2(dx, dz));
};
